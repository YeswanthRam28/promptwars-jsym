import {
  DeskDatabase,
  ForecastEvaluation,
  QuantitativeForecast,
} from '../types';
import { makeId } from '../storage/repository';

/**
 * Evaluates expired forecasts strictly without look-ahead bias:
 * - Never evaluates a forecast before `expiresAt <= asOfDate`.
 * - Uses only price bars with `bar.date <= asOfDate.slice(0, 10)`.
 */
export function evaluateExpiredForecasts(
  db: DeskDatabase,
  asOfDate: Date = new Date()
): {
  newlyEvaluated: ForecastEvaluation[];
  summary: {
    totalEvaluated: number;
    directionalAccuracyPct: number | null;
    meanBrierScoreUp: number | null;
    meanBrierScoreOutperform: number | null;
    calibrationBias: string;
  };
} {
  const asOfIso = asOfDate.toISOString();
  const asOfDay = asOfIso.slice(0, 10);
  const newlyEvaluated: ForecastEvaluation[] = [];

  for (const fc of db.forecasts) {
    // Prevent premature evaluation
    if (fc.expiresAt > asOfIso) continue;
    // Do not duplicate evaluation for same forecast
    if (db.forecastEvaluations.some((e) => e.forecastId === fc.forecastId)) {
      continue;
    }

    const mkt = [...db.marketSnapshots]
      .reverse()
      .find((s) => s.ticker === fc.ticker && s.bars.length > 0);
    if (!mkt) continue;

    // Strictly filter bars <= asOfDay to prevent look-ahead bias
    const eligibleBars = mkt.bars.filter((b) => b.date <= asOfDay);
    const eligibleBench = mkt.benchmarkBars.filter((b) => b.date <= asOfDay);
    if (eligibleBars.length === 0) continue;

    const expiryDay = fc.expiresAt.slice(0, 10);
    const realizedBar =
      eligibleBars.find((b) => b.date >= expiryDay) ||
      eligibleBars[eligibleBars.length - 1];
    const realizedPrice = realizedBar.adjClose;
    const realizedReturnPct = Number(
      (
        ((realizedPrice - fc.basePriceAtForecast) / fc.basePriceAtForecast) *
        100
      ).toFixed(2)
    );

    const benchBar =
      eligibleBench.find((b) => b.date >= expiryDay) ||
      eligibleBench[eligibleBench.length - 1];
    const realizedBenchmarkReturnPct =
      fc.benchmarkPriceAtForecast > 0 && benchBar
        ? Number(
            (
              ((benchBar.adjClose - fc.benchmarkPriceAtForecast) /
                fc.benchmarkPriceAtForecast) *
              100
            ).toFixed(2)
          )
        : 0;

    const actualUp = realizedReturnPct > 0;
    const actualOutperformed = realizedReturnPct > realizedBenchmarkReturnPct;
    const directionalCorrect =
      (fc.predictedDirection === 'up' && actualUp) ||
      (fc.predictedDirection === 'down' && !actualUp) ||
      (fc.predictedDirection === 'sideways' && Math.abs(realizedReturnPct) < 2);

    const brierScoreUp = Number(
      Math.pow(fc.probabilityUp - (actualUp ? 1 : 0), 2).toFixed(4)
    );
    const brierScoreOutperform = Number(
      Math.pow(
        fc.probabilityOutperformBenchmark - (actualOutperformed ? 1 : 0),
        2
      ).toFixed(4)
    );

    const calibrationNote: ForecastEvaluation['calibrationNote'] =
      fc.probabilityUp > 0.65 && !actualUp
        ? 'overconfident'
        : fc.probabilityUp < 0.4 && actualUp
        ? 'underconfident'
        : 'well_calibrated';

    const ev: ForecastEvaluation = {
      evaluationId: makeId('EVAL'),
      forecastId: fc.forecastId,
      ticker: fc.ticker,
      evaluatedAt: asOfIso,
      horizonDays: fc.horizonDays,
      predictedProbUp: fc.probabilityUp,
      predictedDirection: fc.predictedDirection,
      realizedPrice,
      realizedReturnPct,
      realizedBenchmarkReturnPct,
      actualUp,
      actualOutperformed,
      directionalCorrect,
      brierScoreUp,
      brierScoreOutperform,
      calibrationNote,
    };

    db.forecastEvaluations.push(ev);
    newlyEvaluated.push(ev);
  }

  const all = db.forecastEvaluations;
  const totalEvaluated = all.length;
  if (totalEvaluated === 0) {
    return {
      newlyEvaluated,
      summary: {
        totalEvaluated: 0,
        directionalAccuracyPct: null,
        meanBrierScoreUp: null,
        meanBrierScoreOutperform: null,
        calibrationBias:
          'Insufficient expired forecasts for evaluation; no predictive superiority claimed.',
      },
    };
  }

  const directionalAccuracyPct = Number(
    (
      (all.filter((e) => e.directionalCorrect).length / totalEvaluated) *
      100
    ).toFixed(1)
  );
  const meanBrierScoreUp = Number(
    (all.reduce((s, e) => s + e.brierScoreUp, 0) / totalEvaluated).toFixed(4)
  );
  const meanBrierScoreOutperform = Number(
    (
      all.reduce((s, e) => s + e.brierScoreOutperform, 0) / totalEvaluated
    ).toFixed(4)
  );

  const overCount = all.filter((e) => e.calibrationNote === 'overconfident').length;
  const underCount = all.filter((e) => e.calibrationNote === 'underconfident').length;
  const calibrationBias =
    overCount > underCount + 1
      ? 'Slightly overconfident on upside calls'
      : underCount > overCount + 1
      ? 'Slightly underconfident on upside calls'
      : 'Within normal empirical calibration bounds';

  return {
    newlyEvaluated,
    summary: {
      totalEvaluated,
      directionalAccuracyPct,
      meanBrierScoreUp,
      meanBrierScoreOutperform,
      calibrationBias,
    },
  };
}
