import { MarketValidationReport, OhlcvBar, QuoteFreshness } from '../types';

// Major recurring NSE market holidays (month-day) & known 2025/2026 fixed dates
const NSE_HOLIDAYS = new Set([
  '2025-01-26', '2025-02-26', '2025-03-14', '2025-03-31', '2025-04-10',
  '2025-04-14', '2025-04-18', '2025-05-01', '2025-08-15', '2025-08-27',
  '2025-10-02', '2025-10-21', '2025-10-22', '2025-11-05', '2025-12-25',
  '2026-01-26', '2026-03-03', '2026-03-26', '2026-03-31', '2026-04-03',
  '2026-04-14', '2026-05-01', '2026-06-26', '2026-09-14', '2026-10-02',
  '2026-10-20', '2026-11-10', '2026-11-24', '2026-12-25',
]);

export function isNseTradingDay(dateStr: string): boolean {
  const d = new Date(`${dateStr}T00:00:00Z`);
  const day = d.getUTCDay();
  if (day === 0 || day === 6) return false;
  return !NSE_HOLIDAYS.has(dateStr);
}

/**
 * Checks whether IST clock is currently inside NSE cash market hours (09:15 - 15:30 IST).
 */
export function isNseMarketOpenNow(now: Date = new Date()): boolean {
  const utcMs = now.getTime() + now.getTimezoneOffset() * 60000;
  const ist = new Date(utcMs + 5.5 * 3600000);
  const dateStr = ist.toISOString().slice(0, 10);
  if (!isNseTradingDay(dateStr)) return false;
  const mins = ist.getHours() * 60 + ist.getMinutes();
  return mins >= 9 * 60 + 15 && mins <= 15 * 60 + 30;
}

/**
 * Validates raw OHLCV bars: removes null/malformed records, detects suspicious >20%
 * single-session price discontinuities, counts missing trading sessions, and flags stale quotes.
 */
export function validateMarketBars(
  rawBars: Array<Partial<OhlcvBar>>,
  corporateActionsDetected: string[] = [],
  lastTradeDate: string | null = null,
  freshness: QuoteFreshness = 'historical'
): { cleanBars: OhlcvBar[]; report: MarketValidationReport } {
  let nullRecordsRemoved = 0;
  let malformedRecordsRemoved = 0;
  const cleanBars: OhlcvBar[] = [];

  for (const bar of rawBars) {
    if (
      !bar.date ||
      bar.open == null ||
      bar.high == null ||
      bar.low == null ||
      bar.close == null
    ) {
      nullRecordsRemoved++;
      continue;
    }
    const open = Number(bar.open);
    const high = Number(bar.high);
    const low = Number(bar.low);
    const close = Number(bar.close);
    const adjClose = bar.adjClose != null ? Number(bar.adjClose) : close;
    const volume = bar.volume != null ? Number(bar.volume) : 0;

    if (
      !Number.isFinite(open) ||
      !Number.isFinite(high) ||
      !Number.isFinite(low) ||
      !Number.isFinite(close) ||
      close <= 0 ||
      high < low ||
      volume < 0
    ) {
      malformedRecordsRemoved++;
      continue;
    }

    cleanBars.push({
      date: bar.date,
      open,
      high,
      low,
      close,
      adjClose: Number.isFinite(adjClose) && adjClose > 0 ? adjClose : close,
      volume,
    });
  }

  cleanBars.sort((a, b) => a.date.localeCompare(b.date));

  const discontinuitiesDetected: MarketValidationReport['discontinuitiesDetected'] = [];
  let missingSessionsCount = 0;

  for (let i = 1; i < cleanBars.length; i++) {
    const prev = cleanBars[i - 1];
    const curr = cleanBars[i];
    const pctChange = ((curr.adjClose - prev.adjClose) / prev.adjClose) * 100;

    if (Math.abs(pctChange) > 20) {
      discontinuitiesDetected.push({
        date: curr.date,
        prevClose: prev.adjClose,
        close: curr.adjClose,
        pctChange: Number(pctChange.toFixed(2)),
        note:
          corporateActionsDetected.length > 0
            ? 'Large move coincides with corporate action window; verify adjusted price.'
            : 'Suspicious >20% single-session price discontinuity without recorded split.',
      });
    }

    // Count expected NSE trading days skipped between prev.date and curr.date
    const d = new Date(`${prev.date}T00:00:00Z`);
    const end = new Date(`${curr.date}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + 1);
    while (d < end) {
      const ds = d.toISOString().slice(0, 10);
      if (isNseTradingDay(ds)) {
        missingSessionsCount++;
      }
      d.setUTCDate(d.getUTCDate() + 1);
    }
  }

  const warnings: string[] = [];
  if (nullRecordsRemoved > 0) {
    warnings.push(`Removed ${nullRecordsRemoved} null OHLCV bar(s).`);
  }
  if (malformedRecordsRemoved > 0) {
    warnings.push(`Removed ${malformedRecordsRemoved} malformed OHLCV bar(s).`);
  }
  if (discontinuitiesDetected.length > 0) {
    warnings.push(
      `Detected ${discontinuitiesDetected.length} >20% price discontinuity event(s).`
    );
  }
  if (missingSessionsCount > 5) {
    warnings.push(
      `${missingSessionsCount} expected NSE trading session(s) missing in series.`
    );
  }

  let staleQuote = false;
  if (lastTradeDate) {
    const lastMs = new Date(`${lastTradeDate}T00:00:00Z`).getTime();
    const ageDays = (Date.now() - lastMs) / 86400000;
    if (ageDays > 5) {
      staleQuote = true;
      warnings.push(
        `Quote may be stale: last trade date ${lastTradeDate} is ${Math.floor(ageDays)} days old.`
      );
    }
  } else if (freshness === 'unavailable') {
    staleQuote = true;
    warnings.push('No live or recent quote available from provider.');
  }

  return {
    cleanBars,
    report: {
      isValid: cleanBars.length > 0,
      nullRecordsRemoved,
      malformedRecordsRemoved,
      discontinuitiesDetected,
      missingSessionsCount,
      corporateActionsDetected,
      staleQuote,
      warnings,
    },
  };
}
