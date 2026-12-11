import { MarketDataSnapshot, OhlcvBar, QuantitativeForecast } from '../types';
import { makeId } from '../storage/repository';

function mean(arr: number[]): number {
  if (arr.length === 0) return 0;
  return arr.reduce((a, b) => a + b, 0) / arr.length;
}

function stdDev(arr: number[]): number {
  if (arr.length < 2) return 0;
  const m = mean(arr);
  const variance =
    arr.reduce((acc, v) => acc + (v - m) * (v - m), 0) / (arr.length - 1);
  return Math.sqrt(variance);
}

function sma(closes: number[], period: number): number | null {
  if (closes.length < period) return null;
  const slice = closes.slice(-period);
  return Number(mean(slice).toFixed(2));
}

function computeRsi14(closes: number[]): number | null {
  if (closes.length < 15) return null;
  let gains = 0;
  let losses = 0;
  for (let i = closes.length - 14; i < closes.length; i++) {
    const diff = closes[i] - closes[i - 1];
    if (diff >= 0) gains += diff;
    else losses += Math.abs(diff);
  }
  const avgGain = gains / 14;
  const avgLoss = losses / 14;
  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  return Number((100 - 100 / (1 + rs)).toFixed(2));
}

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.max(
    0,
    Math.min(sorted.length - 1, Math.floor(p * (sorted.length - 1)))
  );
  return sorted[idx];
}

/**
 * Generates empirically calibrated probabilistic forecasts for 5D, 20D, and 60D horizons
 * strictly from historical OHLCV bars and benchmark bars. Never uses an LLM to invent probabilities.
 */
export function generateQuantitativeForecasts(
  mkt: MarketDataSnapshot,
  horizons: Array<{ days: number; label: string }> = [
    { days: 5, label: 'Short-Term (5 Trading Days)' },
    { days: 20, label: 'Medium-Term (20 Trading Days)' },
    { days: 60, label: 'Quarterly (60 Trading Days)' },
  ]
): QuantitativeForecast[] {
  const bars = mkt.bars;
  if (bars.length < 25) {
    return [];
  }

  const closes = bars.map((b) => b.adjClose);
  const volumes = bars.map((b) => b.volume);
  const latestBar = bars[bars.length - 1];
  const basePrice = mkt.currentPrice ?? latestBar.adjClose;

  const benchCloses = mkt.benchmarkBars.map((b) => b.adjClose);
  const benchBase =
    benchCloses.length > 0 ? benchCloses[benchCloses.length - 1] : 0;

  // Daily log/simple returns for annualized volatility
  const dailyReturns: number[] = [];
  for (let i = 1; i < closes.length; i++) {
    dailyReturns.push((closes[i] - closes[i - 1]) / closes[i - 1]);
  }
  const annualizedVolatilityPct = Number(
    (stdDev(dailyReturns) * Math.sqrt(252) * 100).toFixed(2)
  );

  const sma20 = sma(closes, 20);
  const sma50 = sma(closes, 50);
  const sma200 = sma(closes, 200);
  const rsi14 = computeRsi14(closes);

  const momentum20dPct =
    closes.length > 20
      ? Number(
          (
            ((closes[closes.length - 1] - closes[closes.length - 21]) /
              closes[closes.length - 21]) *
            100
          ).toFixed(2)
        )
      : null;

  const benchMom20dPct =
    benchCloses.length > 20
      ? ((benchCloses[benchCloses.length - 1] -
          benchCloses[benchCloses.length - 21]) /
          benchCloses[benchCloses.length - 21]) *
        100
      : null;

  const relativeStrengthVsBenchmarkPct =
    momentum20dPct !== null && benchMom20dPct !== null
      ? Number((momentum20dPct - benchMom20dPct).toFixed(2))
      : null;

  const avgVol20 = volumes.length >= 20 ? mean(volumes.slice(-20)) : 0;
  const volumeRatio20d =
    avgVol20 > 0 ? Number((latestBar.volume / avgVol20).toFixed(2)) : null;

  // Map benchmark bars by date for aligned excess-return calculation
  const benchMap = new Map<string, number>();
  for (const b of mkt.benchmarkBars) {
    benchMap.set(b.date, b.adjClose);
  }

  const createdAt = new Date().toISOString();

  return horizons.map((h) => {
    const horizonReturns: number[] = [];
    const excessReturns: number[] = [];

    for (let i = h.days; i < bars.length; i++) {
      const prevBar = bars[i - h.days];
      const currBar = bars[i];
      const ret = ((currBar.adjClose - prevBar.adjClose) / prevBar.adjClose) * 100;
      horizonReturns.push(ret);

      const bPrev = benchMap.get(prevBar.date);
      const bCurr = benchMap.get(currBar.date);
      if (bPrev && bCurr && bPrev > 0) {
        const bRet = ((bCurr - bPrev) / bPrev) * 100;
        excessReturns.push(ret - bRet);
      }
    }

    const sortedRet = [...horizonReturns].sort((a, b) => a - b);
    const upCount = horizonReturns.filter((r) => r > 0).length;
    const rawProbUp =
      horizonReturns.length > 0 ? upCount / horizonReturns.length : 0.5;

    const outCount = excessReturns.filter((r) => r > 0).length;
    const rawProbOutperform =
      excessReturns.length > 0 ? outCount / excessReturns.length : 0.5;

    // Gentle shrinkage toward 0.50 (Laplace-style regularization) to prevent 0% or 100% overconfidence
    const n = horizonReturns.length;
    const probabilityUp = Number(((upCount + 2) / (n + 4)).toFixed(3));
    const nEx = excessReturns.length;
    const probabilityOutperformBenchmark = Number(
      ((outCount + 2) / (nEx + 4)).toFixed(3)
    );

    const expectedReturnPct = Number(mean(horizonReturns).toFixed(2));
    const low = Number(percentile(sortedRet, 0.1).toFixed(2));
    const high = Number(percentile(sortedRet, 0.9).toFixed(2));

    const predictedDirection: QuantitativeForecast['predictedDirection'] =
      probabilityUp >= 0.54
        ? 'up'
        : probabilityUp <= 0.46
        ? 'down'
        : 'sideways';

    const expiresDate = new Date(
      Date.now() + Math.round(h.days * 1.45) * 86400000
    ).toISOString();

    return {
      forecastId: makeId('FCST'),
      ticker: mkt.ticker,
      horizonDays: h.days,
      horizonLabel: h.label,
      benchmark: '^NSEI',
      createdAt,
      expiresAt: expiresDate,
      basePriceAtForecast: Number(basePrice.toFixed(2)),
      benchmarkPriceAtForecast: Number(benchBase.toFixed(2)),
      predictedDirection,
      probabilityUp,
      probabilityOutperformBenchmark,
      expectedReturnPct,
      uncertaintyIntervalPct: { low, high },
      calibrationType: 'empirical_historical',
      methodology: `Empirical rolling ${h.days}-session return distribution (n=${n} windows) with Laplace shrinkage (k=2) over adjusted close prices; benchmarked against ^NSEI (n=${nEx}). Raw empirical up-rate=${(
        rawProbUp * 100
      ).toFixed(1)}%, raw outperform-rate=${(rawProbOutperform * 100).toFixed(1)}%.`,
      indicators: {
        sma20,
        sma50,
        sma200,
        rsi14,
        annualizedVolatilityPct,
        momentum20dPct,
        relativeStrengthVsBenchmarkPct,
        volumeRatio20d,
      },
      assumptions: [
        `Stationarity assumption: future ${h.days}-day return distribution resembles the past ${bars.length} trading sessions.`,
        'Uses adjusted close prices to account for splits/dividends.',
        'Does not incorporate unannounced corporate shocks or regime shifts.',
      ],
      limitations: [
        'Historical empirical frequency is not a guarantee of future performance.',
        'Small sample size in 1-year window limits tail-risk precision for 60D horizon.',
      ],
    };
  });
}
