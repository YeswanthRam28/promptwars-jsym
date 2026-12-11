import {
  DeskDatabase,
  PaperPortfolioState,
  PortfolioPosition,
  PortfolioTransaction,
  RiskViolation,
} from '../types';
import { makeId } from '../storage/repository';

export function recalculatePortfolioValuations(
  db: DeskDatabase
): PaperPortfolioState {
  const p = db.portfolio;
  let investedValue = 0;

  for (const pos of p.positions) {
    const latestMkt = [...db.marketSnapshots]
      .reverse()
      .find((s) => s.ticker === pos.ticker && s.currentPrice !== null);
    if (latestMkt && latestMkt.currentPrice !== null) {
      pos.lastPrice = latestMkt.currentPrice;
    }
    pos.marketValue = Number((pos.quantity * pos.lastPrice).toFixed(2));
    pos.unrealizedPnl = Number(
      ((pos.lastPrice - pos.avgCost) * pos.quantity).toFixed(2)
    );
    pos.unrealizedPnlPct =
      pos.avgCost > 0
        ? Number((((pos.lastPrice - pos.avgCost) / pos.avgCost) * 100).toFixed(2))
        : 0;
    investedValue += pos.marketValue;
  }

  const totalValue = Number((p.cash + investedValue).toFixed(2));
  if (totalValue > p.peakValue) {
    p.peakValue = totalValue;
  }

  for (const pos of p.positions) {
    pos.allocationPct =
      totalValue > 0
        ? Number(((pos.marketValue / totalValue) * 100).toFixed(2))
        : 0;
  }

  const drawdownPct =
    p.peakValue > 0
      ? Number((((p.peakValue - totalValue) / p.peakValue) * 100).toFixed(2))
      : 0;

  const lastSnap = p.snapshots[p.snapshots.length - 1];
  if (
    !lastSnap ||
    Math.abs(lastSnap.totalValue - totalValue) > 1 ||
    lastSnap.cash !== p.cash
  ) {
    p.snapshots.push({
      snapshotId: makeId('PSNAP'),
      timestamp: new Date().toISOString(),
      totalValue,
      cash: Number(p.cash.toFixed(2)),
      investedValue: Number(investedValue.toFixed(2)),
      drawdownPct,
    });
    if (p.snapshots.length > 200) {
      p.snapshots = p.snapshots.slice(-200);
    }
  }

  return p;
}

export function executeSimulatedTrade(
  db: DeskDatabase,
  params: {
    ticker: string;
    side: 'BUY' | 'SELL';
    quantity: number;
    price?: number;
    thesis: string;
    linkedRunId?: string;
    linkedForecastId?: string;
  }
): {
  ok: boolean;
  transaction?: PortfolioTransaction;
  violation?: RiskViolation;
  portfolio: PaperPortfolioState;
  error?: string;
} {
  const p = recalculatePortfolioValuations(db);
  const qty = Math.floor(Number(params.quantity));
  if (!Number.isFinite(qty) || qty <= 0) {
    return { ok: false, portfolio: p, error: 'Quantity must be a positive integer.' };
  }

  const company = db.companies.find((c) => c.ticker === params.ticker);
  const latestMkt = [...db.marketSnapshots]
    .reverse()
    .find((s) => s.ticker === params.ticker && s.currentPrice !== null);

  const execPrice = params.price ?? latestMkt?.currentPrice ?? null;
  if (execPrice === null || !Number.isFinite(execPrice) || execPrice <= 0) {
    return {
      ok: false,
      portfolio: p,
      error: `No validated market price available for ${params.ticker}. Run research first.`,
    };
  }

  const totalValue = Number((qty * execPrice).toFixed(2));
  const investedValue = p.positions.reduce((s, pos) => s + pos.marketValue, 0);
  const portfolioTotal = p.cash + investedValue;
  const currentDrawdownPct =
    p.peakValue > 0
      ? ((p.peakValue - portfolioTotal) / p.peakValue) * 100
      : 0;

  if (params.side === 'BUY') {
    // Check drawdown limit
    if (currentDrawdownPct >= p.riskLimits.maxDrawdownPct) {
      const violation: RiskViolation = {
        violationId: makeId('RISK'),
        timestamp: new Date().toISOString(),
        ticker: params.ticker,
        rule: 'MAX_DRAWDOWN_LIMIT',
        attemptedAction: `BUY ${qty} ${params.ticker} @ ₹${execPrice}`,
        message: `Blocked BUY: portfolio drawdown ${currentDrawdownPct.toFixed(
          2
        )}% breaches configured ${p.riskLimits.maxDrawdownPct}% limit.`,
      };
      p.riskViolations.push(violation);
      return { ok: false, violation, portfolio: p, error: violation.message };
    }

    // Check available virtual cash
    if (totalValue > p.cash) {
      const violation: RiskViolation = {
        violationId: makeId('RISK'),
        timestamp: new Date().toISOString(),
        ticker: params.ticker,
        rule: 'INSUFFICIENT_VIRTUAL_CASH',
        attemptedAction: `BUY ${qty} ${params.ticker} (₹${totalValue})`,
        message: `Blocked BUY: order value ₹${totalValue.toFixed(
          2
        )} exceeds available virtual cash ₹${p.cash.toFixed(2)}.`,
      };
      p.riskViolations.push(violation);
      return { ok: false, violation, portfolio: p, error: violation.message };
    }

    const existing = p.positions.find((pos) => pos.ticker === params.ticker);
    const newPositionValue = (existing?.marketValue ?? 0) + totalValue;
    const projectedPositionPct =
      portfolioTotal > 0 ? (newPositionValue / portfolioTotal) * 100 : 100;

    if (projectedPositionPct > p.riskLimits.maxPositionPct) {
      const violation: RiskViolation = {
        violationId: makeId('RISK'),
        timestamp: new Date().toISOString(),
        ticker: params.ticker,
        rule: 'MAX_POSITION_SIZE_LIMIT',
        attemptedAction: `BUY ${qty} ${params.ticker}`,
        message: `Blocked BUY: projected position weight ${projectedPositionPct.toFixed(
          1
        )}% exceeds max single-position limit of ${p.riskLimits.maxPositionPct}%.`,
      };
      p.riskViolations.push(violation);
      return { ok: false, violation, portfolio: p, error: violation.message };
    }

    const sector = company?.sector || 'Indian Equities';
    const currentSectorVal = p.positions
      .filter((pos) => pos.sector === sector)
      .reduce((s, pos) => s + pos.marketValue, 0);
    const projectedSectorPct =
      portfolioTotal > 0
        ? ((currentSectorVal + totalValue) / portfolioTotal) * 100
        : 100;

    if (projectedSectorPct > p.riskLimits.maxSectorPct) {
      const violation: RiskViolation = {
        violationId: makeId('RISK'),
        timestamp: new Date().toISOString(),
        ticker: params.ticker,
        rule: 'MAX_SECTOR_EXPOSURE_LIMIT',
        attemptedAction: `BUY ${qty} ${params.ticker} (${sector})`,
        message: `Blocked BUY: projected ${sector} sector exposure ${projectedSectorPct.toFixed(
          1
        )}% exceeds max sector limit of ${p.riskLimits.maxSectorPct}%.`,
      };
      p.riskViolations.push(violation);
      return { ok: false, violation, portfolio: p, error: violation.message };
    }

    p.cash = Number((p.cash - totalValue).toFixed(2));
    if (existing) {
      const newQty = existing.quantity + qty;
      existing.avgCost = Number(
        ((existing.avgCost * existing.quantity + totalValue) / newQty).toFixed(2)
      );
      existing.quantity = newQty;
      existing.lastPrice = execPrice;
      existing.thesisSummary = params.thesis || existing.thesisSummary;
      existing.linkedRunId = params.linkedRunId || existing.linkedRunId;
      existing.linkedForecastId =
        params.linkedForecastId || existing.linkedForecastId;
    } else {
      const newPos: PortfolioPosition = {
        ticker: params.ticker,
        companyName: company?.name || params.ticker,
        sector,
        quantity: qty,
        avgCost: execPrice,
        lastPrice: execPrice,
        marketValue: totalValue,
        unrealizedPnl: 0,
        unrealizedPnlPct: 0,
        allocationPct: 0,
        thesisSummary:
          params.thesis || 'Simulated research-backed entry (no guarantee of return).',
        linkedRunId: params.linkedRunId,
        linkedForecastId: params.linkedForecastId,
      };
      p.positions.push(newPos);
    }

    const tx: PortfolioTransaction = {
      txId: makeId('TX'),
      timestamp: new Date().toISOString(),
      ticker: params.ticker,
      side: 'BUY',
      quantity: qty,
      price: execPrice,
      totalValue,
      thesis: params.thesis || 'Research-backed simulated allocation',
      linkedRunId: params.linkedRunId,
      linkedForecastId: params.linkedForecastId,
    };
    p.ledger.push(tx);
    return {
      ok: true,
      transaction: tx,
      portfolio: recalculatePortfolioValuations(db),
    };
  }

  // SELL
  const existing = p.positions.find((pos) => pos.ticker === params.ticker);
  if (!existing || existing.quantity < qty) {
    const violation: RiskViolation = {
      violationId: makeId('RISK'),
      timestamp: new Date().toISOString(),
      ticker: params.ticker,
      rule: 'INSUFFICIENT_HOLDINGS',
      attemptedAction: `SELL ${qty} ${params.ticker}`,
      message: `Blocked SELL: requested ${qty} shares, held ${
        existing?.quantity ?? 0
      }. Short-selling is disabled in paper portfolio.`,
    };
    p.riskViolations.push(violation);
    return { ok: false, violation, portfolio: p, error: violation.message };
  }

  const realizedPnl = Number(((execPrice - existing.avgCost) * qty).toFixed(2));
  p.cash = Number((p.cash + totalValue).toFixed(2));
  p.realizedPnl = Number((p.realizedPnl + realizedPnl).toFixed(2));

  if (existing.quantity === qty) {
    p.positions = p.positions.filter((pos) => pos.ticker !== params.ticker);
  } else {
    existing.quantity -= qty;
    existing.lastPrice = execPrice;
  }

  const tx: PortfolioTransaction = {
    txId: makeId('TX'),
    timestamp: new Date().toISOString(),
    ticker: params.ticker,
    side: 'SELL',
    quantity: qty,
    price: execPrice,
    totalValue,
    realizedPnl,
    thesis: params.thesis || 'Simulated position exit / trim',
    linkedRunId: params.linkedRunId,
    linkedForecastId: params.linkedForecastId,
  };
  p.ledger.push(tx);
  return {
    ok: true,
    transaction: tx,
    portfolio: recalculatePortfolioValuations(db),
  };
}
