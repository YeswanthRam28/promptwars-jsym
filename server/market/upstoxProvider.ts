export interface UpstoxQuoteResult {
  configured: boolean;
  ok: boolean;
  provider: 'upstox-v2';
  ltp: number | null;
  volume: number | null;
  timestamp: string | null;
  websocketEndpoint: string;
  note: string;
}

/**
 * Modular Upstox Developer API v2 integration.
 * Strictly requires UPSTOX_ACCESS_TOKEN; never bypasses OAuth/API restrictions.
 */
export async function fetchUpstoxLiveQuote(
  instrumentKey: string
): Promise<UpstoxQuoteResult> {
  const token = process.env.UPSTOX_ACCESS_TOKEN;
  const websocketEndpoint = 'wss://api.upstox.com/v2/feed/market-data-feed';

  if (!token || token === 'MY_UPSTOX_ACCESS_TOKEN') {
    return {
      configured: false,
      ok: false,
      provider: 'upstox-v2',
      ltp: null,
      volume: null,
      timestamp: null,
      websocketEndpoint,
      note: 'UPSTOX_ACCESS_TOKEN not configured; falling back to delayed/historical provider without fabricating live quotes.',
    };
  }

  try {
    const url = `https://api.upstox.com/v2/market-quote/ltp?instrument_key=${encodeURIComponent(
      instrumentKey
    )}`;
    const res = await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(6000),
    });

    if (!res.ok) {
      return {
        configured: true,
        ok: false,
        provider: 'upstox-v2',
        ltp: null,
        volume: null,
        timestamp: null,
        websocketEndpoint,
        note: `Upstox API returned HTTP ${res.status}`,
      };
    }

    const json = (await res.json()) as {
      status?: string;
      data?: Record<string, { last_price?: number }>;
    };
    const entry = json.data ? Object.values(json.data)[0] : undefined;
    const ltp = typeof entry?.last_price === 'number' ? entry.last_price : null;

    return {
      configured: true,
      ok: ltp !== null,
      provider: 'upstox-v2',
      ltp,
      volume: null,
      timestamp: new Date().toISOString(),
      websocketEndpoint,
      note: ltp !== null ? 'Live LTP from Upstox v2' : 'Instrument LTP missing in Upstox response',
    };
  } catch (err) {
    return {
      configured: true,
      ok: false,
      provider: 'upstox-v2',
      ltp: null,
      volume: null,
      timestamp: null,
      websocketEndpoint,
      note: err instanceof Error ? err.message : 'Upstox request failed',
    };
  }
}
