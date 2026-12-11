import { OhlcvBar, QuoteFreshness } from '../types';
import { isNseMarketOpenNow } from './validator';

export interface YahooChartFetchResult {
  ok: boolean;
  provider: string;
  freshness: QuoteFreshness;
  currency: string;
  currentPrice: number | null;
  previousClose: number | null;
  fiftyTwoWeekHigh: number | null;
  fiftyTwoWeekLow: number | null;
  lastTradeDate: string | null;
  rawBars: Array<Partial<OhlcvBar>>;
  corporateActions: string[];
  rawMeta?: Record<string, unknown>;
  error?: string;
}

/**
 * Fetches 1-year daily OHLCV + adjusted close + split/dividend events from Yahoo Finance v8 Chart API.
 * Supports NSE (.NS), BSE (.BO), and NIFTY 50 (^NSEI) without bypassing auth controls.
 */
export async function fetchYahooChart(
  ticker: string,
  range: string = '1y'
): Promise<YahooChartFetchResult> {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
    ticker
  )}?range=${range}&interval=1d&events=div%2Csplits`;

  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; ArcResearchDesk/1.0)',
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(10000),
    });

    if (!res.ok) {
      return {
        ok: false,
        provider: 'yahoo-finance-v8',
        freshness: 'unavailable',
        currency: 'INR',
        currentPrice: null,
        previousClose: null,
        fiftyTwoWeekHigh: null,
        fiftyTwoWeekLow: null,
        lastTradeDate: null,
        rawBars: [],
        corporateActions: [],
        error: `HTTP ${res.status} from Yahoo Finance chart API`,
      };
    }

    const json = (await res.json()) as {
      chart?: {
        result?: Array<{
          meta?: Record<string, unknown>;
          timestamp?: number[];
          indicators?: {
            quote?: Array<{
              open?: Array<number | null>;
              high?: Array<number | null>;
              low?: Array<number | null>;
              close?: Array<number | null>;
              volume?: Array<number | null>;
            }>;
            adjclose?: Array<{
              adjclose?: Array<number | null>;
            }>;
          };
          events?: {
            dividends?: Record<string, { amount: number; date: number }>;
            splits?: Record<
              string,
              { numerator: number; denominator: number; date: number; splitRatio?: string }
            >;
          };
        }>;
        error?: { description?: string };
      };
    };

    const result = json.chart?.result?.[0];
    if (!result) {
      return {
        ok: false,
        provider: 'yahoo-finance-v8',
        freshness: 'unavailable',
        currency: 'INR',
        currentPrice: null,
        previousClose: null,
        fiftyTwoWeekHigh: null,
        fiftyTwoWeekLow: null,
        lastTradeDate: null,
        rawBars: [],
        corporateActions: [],
        error: json.chart?.error?.description || 'Empty chart result',
      };
    }

    const meta = result.meta ?? {};
    const timestamps = result.timestamp ?? [];
    const quote = result.indicators?.quote?.[0] ?? {};
    const adjclose = result.indicators?.adjclose?.[0]?.adjclose ?? [];

    const rawBars: Array<Partial<OhlcvBar>> = timestamps.map((ts, idx) => {
      const dateStr = new Date(ts * 1000).toISOString().slice(0, 10);
      return {
        date: dateStr,
        open: quote.open?.[idx] ?? undefined,
        high: quote.high?.[idx] ?? undefined,
        low: quote.low?.[idx] ?? undefined,
        close: quote.close?.[idx] ?? undefined,
        adjClose: adjclose[idx] ?? quote.close?.[idx] ?? undefined,
        volume: quote.volume?.[idx] ?? 0,
      };
    });

    const corporateActions: string[] = [];
    if (result.events?.dividends) {
      for (const div of Object.values(result.events.dividends)) {
        const dStr = new Date(div.date * 1000).toISOString().slice(0, 10);
        corporateActions.push(`DIVIDEND ₹${div.amount.toFixed(2)} on ${dStr}`);
      }
    }
    if (result.events?.splits) {
      for (const sp of Object.values(result.events.splits)) {
        const dStr = new Date(sp.date * 1000).toISOString().slice(0, 10);
        corporateActions.push(
          `SPLIT ${sp.splitRatio || `${sp.numerator}:${sp.denominator}`} on ${dStr}`
        );
      }
    }

    const lastBar = rawBars[rawBars.length - 1];
    const lastTradeDate = lastBar?.date ?? null;
    const currentPrice =
      typeof meta.regularMarketPrice === 'number'
        ? meta.regularMarketPrice
        : lastBar?.close ?? null;
    const previousClose =
      typeof meta.chartPreviousClose === 'number'
        ? meta.chartPreviousClose
        : rawBars.length >= 2
        ? rawBars[rawBars.length - 2]?.close ?? null
        : null;

    const freshness: QuoteFreshness = isNseMarketOpenNow()
      ? 'delayed' // Yahoo Finance NSE quotes are ~15m delayed, never claim real-time
      : 'historical';

    return {
      ok: true,
      provider: 'yahoo-finance-v8',
      freshness,
      currency: String(meta.currency || 'INR'),
      currentPrice,
      previousClose,
      fiftyTwoWeekHigh:
        typeof meta.fiftyTwoWeekHigh === 'number' ? meta.fiftyTwoWeekHigh : null,
      fiftyTwoWeekLow:
        typeof meta.fiftyTwoWeekLow === 'number' ? meta.fiftyTwoWeekLow : null,
      lastTradeDate,
      rawBars,
      corporateActions,
      rawMeta: {
        exchangeName: meta.exchangeName,
        instrumentType: meta.instrumentType,
        regularMarketTime: meta.regularMarketTime,
        dataGranularity: meta.dataGranularity,
      },
    };
  } catch (err) {
    return {
      ok: false,
      provider: 'yahoo-finance-v8',
      freshness: 'unavailable',
      currency: 'INR',
      currentPrice: null,
      previousClose: null,
      fiftyTwoWeekHigh: null,
      fiftyTwoWeekLow: null,
      lastTradeDate: null,
      rawBars: [],
      corporateActions: [],
      error: err instanceof Error ? err.message : 'Network error',
    };
  }
}
