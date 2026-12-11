import { CompanyInfo, DeskDatabase, MarketDataSnapshot } from '../types';
import { makeId, normalizeIndianTicker } from '../storage/repository';
import { fetchYahooChart } from './yahooProvider';
import { validateMarketBars } from './validator';
import { fetchUpstoxLiveQuote } from './upstoxProvider';

/**
 * Resolves or registers an Indian company (NSE .NS primary, BSE .BO supported).
 */
export function resolveOrRegisterCompany(
  db: DeskDatabase,
  tickerOrName: string
): CompanyInfo {
  const q = tickerOrName.trim();
  const byExact = db.companies.find(
    (c) =>
      c.ticker.toUpperCase() === q.toUpperCase() ||
      c.symbol.toUpperCase() === q.toUpperCase() ||
      c.name.toLowerCase().includes(q.toLowerCase())
  );
  if (byExact) return byExact;

  const norm = normalizeIndianTicker(q);
  const created: CompanyInfo = {
    ticker: norm.ticker,
    symbol: norm.symbol,
    exchange: norm.exchange,
    name: `${norm.symbol} (${norm.exchange} Listed)`,
    sector: 'Indian Equities',
    industry: 'Publicly Listed Enterprise',
    benchmarkTicker: '^NSEI',
  };
  db.companies.push(created);
  return created;
}

/**
 * Fetches, normalizes, and validates market data for a company and its NIFTY 50 benchmark.
 * Never fabricates prices if providers are unreachable; reuses latest validated historical
 * snapshot only with explicit 'historical' freshness labeling.
 */
export async function ingestMarketDataForCompany(
  db: DeskDatabase,
  company: CompanyInfo
): Promise<MarketDataSnapshot> {
  const retrievedAt = new Date().toISOString();

  const [stockRes, benchRes, upstoxRes] = await Promise.all([
    fetchYahooChart(company.ticker, '1y'),
    fetchYahooChart(company.benchmarkTicker || '^NSEI', '1y'),
    fetchUpstoxLiveQuote(`NSE_EQ|${company.symbol}`),
  ]);

  const { cleanBars, report } = validateMarketBars(
    stockRes.rawBars,
    stockRes.corporateActions,
    stockRes.lastTradeDate,
    stockRes.freshness
  );

  const { cleanBars: benchBars } = validateMarketBars(
    benchRes.rawBars,
    benchRes.corporateActions,
    benchRes.lastTradeDate,
    benchRes.freshness
  );

  let currentPrice = stockRes.currentPrice;
  let freshness = stockRes.freshness;
  let provider = stockRes.provider;

  // Upgrade to Upstox live quote only if genuinely returned & configured
  if (upstoxRes.ok && upstoxRes.ltp !== null) {
    currentPrice = upstoxRes.ltp;
    freshness = 'live';
    provider = `${stockRes.provider}+upstox-v2`;
  }

  // If network is unavailable, check if we have a prior persisted snapshot to surface as historical
  if (!stockRes.ok && cleanBars.length === 0) {
    const prev = [...db.marketSnapshots]
      .reverse()
      .find((s) => s.ticker === company.ticker && s.bars.length > 0);
    if (prev) {
      const fallback: MarketDataSnapshot = {
        ...prev,
        snapshotId: makeId('MKT'),
        retrievedAt,
        freshness: 'historical',
        provider: `${prev.provider} (cached-historical)`,
        validation: {
          ...prev.validation,
          staleQuote: true,
          warnings: [
            ...prev.validation.warnings,
            `Live fetch failed (${stockRes.error || 'offline'}); serving historical snapshot from ${prev.retrievedAt}. Never substituting as live.`,
          ],
        },
      };
      db.marketSnapshots.push(fallback);
      return fallback;
    }
  }

  const prevClose =
    stockRes.previousClose ??
    (cleanBars.length >= 2 ? cleanBars[cleanBars.length - 2].close : null);
  const dayChangePct =
    currentPrice !== null && prevClose !== null && prevClose > 0
      ? Number((((currentPrice - prevClose) / prevClose) * 100).toFixed(2))
      : null;

  if (!upstoxRes.configured) {
    report.warnings.push(upstoxRes.note);
  }
  if (!stockRes.ok && stockRes.error) {
    report.warnings.push(`Primary chart fetch error: ${stockRes.error}`);
  }

  const snapshot: MarketDataSnapshot = {
    snapshotId: makeId('MKT'),
    ticker: company.ticker,
    provider,
    freshness,
    retrievedAt,
    lastTradeDate: stockRes.lastTradeDate,
    currency: stockRes.currency || 'INR',
    currentPrice,
    previousClose: prevClose,
    dayChangePct,
    marketCap: null,
    peRatio: null,
    pbRatio: null,
    roe: null,
    debtToEquity: null,
    fiftyTwoWeekHigh: stockRes.fiftyTwoWeekHigh,
    fiftyTwoWeekLow: stockRes.fiftyTwoWeekLow,
    adjustedPricesUsed: true,
    bars: cleanBars,
    benchmarkBars: benchBars,
    validation: report,
    rawProviderMeta: {
      ...stockRes.rawMeta,
      upstoxStatus: upstoxRes.note,
      benchmarkProvider: benchRes.provider,
      benchmarkBarsCount: benchBars.length,
    },
  };

  db.marketSnapshots.push(snapshot);
  if (db.marketSnapshots.length > 100) {
    db.marketSnapshots = db.marketSnapshots.slice(-100);
  }

  return snapshot;
}
