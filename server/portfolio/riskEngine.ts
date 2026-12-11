import { DeskDatabase } from '../types';
import { recalculatePortfolioValuations } from './portfolioEngine';

export interface PortfolioRiskReport {
  totalValue: number;
  cash: number;
  investedValue: number;
  cashPct: number;
  investedPct: number;
  realizedPnl: number;
  unrealizedPnl: number;
  maxDrawdownPct: number;
  currentDrawdownPct: number;
  concentrationHhi: number;
  sectorExposure: Array<{ sector: string; value: number; pct: number; limitBreached: boolean }>;
  limitBreaches: string[];
  estimatedPortfolioVolatilityPct: number | null;
  stressTests: Array<{
    scenario: string;
    estimatedImpactInr: number;
    estimatedImpactPct: number;
    note: string;
  }>;
  liquidityNote: string;
  disclaimer: string;
}

export function evaluatePortfolioRisk(db: DeskDatabase): PortfolioRiskReport {
  const p = recalculatePortfolioValuations(db);
  const investedValue = p.positions.reduce((s, pos) => s + pos.marketValue, 0);
  const totalValue = p.cash + investedValue;
  const unrealizedPnl = p.positions.reduce((s, pos) => s + pos.unrealizedPnl, 0);

  const sectorMap = new Map<string, number>();
  const limitBreaches: string[] = [];

  for (const pos of p.positions) {
    sectorMap.set(pos.sector, (sectorMap.get(pos.sector) || 0) + pos.marketValue);
    if (pos.allocationPct > p.riskLimits.maxPositionPct) {
      limitBreaches.push(
        `${pos.ticker} allocation (${pos.allocationPct}%) exceeds ${p.riskLimits.maxPositionPct}% limit.`
      );
    }
  }

  const sectorExposure = [...sectorMap.entries()].map(([sector, value]) => {
    const pct = totalValue > 0 ? Number(((value / totalValue) * 100).toFixed(2)) : 0;
    const limitBreached = pct > p.riskLimits.maxSectorPct;
    if (limitBreached) {
      limitBreaches.push(
        `Sector ${sector} (${pct}%) exceeds ${p.riskLimits.maxSectorPct}% limit.`
      );
    }
    return { sector, value: Number(value.toFixed(2)), pct, limitBreached };
  });

  // Herfindahl-Hirschman Index over invested weights (0..10000)
  const concentrationHhi =
    investedValue > 0
      ? Math.round(
          p.positions.reduce((sum, pos) => {
            const w = (pos.marketValue / investedValue) * 100;
            return sum + w * w;
          }, 0)
        )
      : 0;

  const maxDrawdownPct = p.snapshots.reduce(
    (maxD, snap) => Math.max(maxD, snap.drawdownPct),
    0
  );
  const currentDrawdownPct =
    p.peakValue > 0
      ? Number((((p.peakValue - totalValue) / p.peakValue) * 100).toFixed(2))
      : 0;

  if (currentDrawdownPct >= p.riskLimits.maxDrawdownPct) {
    limitBreaches.push(
      `Portfolio drawdown (${currentDrawdownPct}%) breaches ${p.riskLimits.maxDrawdownPct}% limit.`
    );
  }

  // Weighted average annualized volatility from latest forecasts
  let weightedVol = 0;
  let volWeightSum = 0;
  for (const pos of p.positions) {
    const fc = [...db.forecasts]
      .reverse()
      .find((f) => f.ticker === pos.ticker && f.indicators.annualizedVolatilityPct !== null);
    if (fc && fc.indicators.annualizedVolatilityPct !== null && investedValue > 0) {
      const w = pos.marketValue / investedValue;
      weightedVol += w * fc.indicators.annualizedVolatilityPct;
      volWeightSum += w;
    }
  }

  const estimatedPortfolioVolatilityPct =
    volWeightSum > 0 ? Number(weightedVol.toFixed(2)) : null;

  const stressTests = [
    {
      scenario: 'Hypothetical Broad Market Shock (-10% NIFTY 50)',
      estimatedImpactInr: Number((-investedValue * 0.1).toFixed(2)),
      estimatedImpactPct:
        totalValue > 0
          ? Number(((-investedValue * 0.1) / totalValue) * 100)
          : 0,
      note: 'Hypothetical linear beta=1.0 sensitivity; actual drawdowns may be larger during illiquid selloffs.',
    },
    {
      scenario: 'Hypothetical Largest-Sector Shock (-20% Top Sector)',
      estimatedImpactInr: Number(
        (
          -(
            sectorExposure.reduce((m, s) => Math.max(m, s.value), 0) * 0.2
          )
        ).toFixed(2)
      ),
      estimatedImpactPct:
        totalValue > 0
          ? Number(
              (
                (-(
                  sectorExposure.reduce((m, s) => Math.max(m, s.value), 0) * 0.2
                ) /
                  totalValue) *
                100
              ).toFixed(2)
            )
          : 0,
      note: 'Measures single-sector concentration vulnerability.',
    },
  ];

  return {
    totalValue: Number(totalValue.toFixed(2)),
    cash: Number(p.cash.toFixed(2)),
    investedValue: Number(investedValue.toFixed(2)),
    cashPct: totalValue > 0 ? Number(((p.cash / totalValue) * 100).toFixed(2)) : 100,
    investedPct:
      totalValue > 0 ? Number(((investedValue / totalValue) * 100).toFixed(2)) : 0,
    realizedPnl: Number(p.realizedPnl.toFixed(2)),
    unrealizedPnl: Number(unrealizedPnl.toFixed(2)),
    maxDrawdownPct: Number(maxDrawdownPct.toFixed(2)),
    currentDrawdownPct,
    concentrationHhi,
    sectorExposure,
    limitBreaches,
    estimatedPortfolioVolatilityPct,
    stressTests,
    liquidityNote:
      'Simulated paper fills assume quoted prices; real-world NSE/BSE execution is subject to bid-ask spread, circuit limits, and market-impact slippage.',
    disclaimer: p.disclaimer,
  };
}
