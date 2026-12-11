import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { CompanyInfo, DeskDatabase, PaperPortfolioState } from '../types';

export const DEFAULT_INDIAN_COMPANIES: CompanyInfo[] = [
  {
    ticker: 'RELIANCE.NS',
    symbol: 'RELIANCE',
    exchange: 'NSE',
    name: 'Reliance Industries Limited',
    sector: 'Energy & Conglomerate',
    industry: 'Oil, Gas, Telecom & Retail',
    benchmarkTicker: '^NSEI',
  },
  {
    ticker: 'TCS.NS',
    symbol: 'TCS',
    exchange: 'NSE',
    name: 'Tata Consultancy Services Limited',
    sector: 'Information Technology',
    industry: 'IT Services & Consulting',
    benchmarkTicker: '^NSEI',
  },
  {
    ticker: 'HDFCBANK.NS',
    symbol: 'HDFCBANK',
    exchange: 'NSE',
    name: 'HDFC Bank Limited',
    sector: 'Financial Services',
    industry: 'Private Sector Banking',
    benchmarkTicker: '^NSEI',
  },
  {
    ticker: 'INFY.NS',
    symbol: 'INFY',
    exchange: 'NSE',
    name: 'Infosys Limited',
    sector: 'Information Technology',
    industry: 'IT Services & Consulting',
    benchmarkTicker: '^NSEI',
  },
  {
    ticker: 'ICICIBANK.NS',
    symbol: 'ICICIBANK',
    exchange: 'NSE',
    name: 'ICICI Bank Limited',
    sector: 'Financial Services',
    industry: 'Private Sector Banking',
    benchmarkTicker: '^NSEI',
  },
  {
    ticker: 'TATAMOTORS.NS',
    symbol: 'TATAMOTORS',
    exchange: 'NSE',
    name: 'Tata Motors Limited',
    sector: 'Automobile',
    industry: 'Automobiles & EVs',
    benchmarkTicker: '^NSEI',
  },
  {
    ticker: 'BHARTIARTL.NS',
    symbol: 'BHARTIARTL',
    exchange: 'NSE',
    name: 'Bharti Airtel Limited',
    sector: 'Telecom',
    industry: 'Telecommunications',
    benchmarkTicker: '^NSEI',
  },
  {
    ticker: 'SBIN.NS',
    symbol: 'SBIN',
    exchange: 'NSE',
    name: 'State Bank of India',
    sector: 'Financial Services',
    industry: 'Public Sector Banking',
    benchmarkTicker: '^NSEI',
  },
  {
    ticker: 'ITC.NS',
    symbol: 'ITC',
    exchange: 'NSE',
    name: 'ITC Limited',
    sector: 'Consumer Goods',
    industry: 'FMCG & Hotels',
    benchmarkTicker: '^NSEI',
  },
  {
    ticker: 'LT.NS',
    symbol: 'LT',
    exchange: 'NSE',
    name: 'Larsen & Toubro Limited',
    sector: 'Industrials',
    industry: 'Engineering & Construction',
    benchmarkTicker: '^NSEI',
  },
];

function createDefaultPortfolio(): PaperPortfolioState {
  const initialCapital = 1_000_000; // ₹10,00,000 virtual capital
  return {
    initialCapital,
    cash: initialCapital,
    peakValue: initialCapital,
    realizedPnl: 0,
    riskLimits: {
      maxPositionPct: 20,
      maxSectorPct: 35,
      maxDrawdownPct: 15,
    },
    positions: [],
    ledger: [],
    riskViolations: [],
    snapshots: [
      {
        snapshotId: 'PSNAP-INIT',
        timestamp: new Date().toISOString(),
        totalValue: initialCapital,
        cash: initialCapital,
        investedValue: 0,
        drawdownPct: 0,
      },
    ],
    disclaimer:
      'SIMULATED PAPER PORTFOLIO ONLY — EDUCATIONAL & RESEARCH PURPOSES. NOT CONNECTED TO ANY LIVE BROKERAGE. NEVER GUARANTEES RETURNS.',
  };
}

export function createEmptyDb(): DeskDatabase {
  return {
    companies: [...DEFAULT_INDIAN_COMPANIES],
    marketSnapshots: [],
    documents: [],
    evidence: [],
    securityLogs: [],
    researchRuns: [],
    forecasts: [],
    forecastEvaluations: [],
    shockEvents: [],
    portfolio: createDefaultPortfolio(),
  };
}

const DB_PATH = process.env.VERCEL
  ? path.resolve('/tmp', 'desk_db.json')
  : path.resolve(process.cwd(), 'data', 'desk_db.json');

export function loadDb(): DeskDatabase {
  try {
    if (!fs.existsSync(DB_PATH)) {
      const fresh = createEmptyDb();
      saveDb(fresh);
      return fresh;
    }
    const raw = fs.readFileSync(DB_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<DeskDatabase>;
    const base = createEmptyDb();
    return {
      companies: parsed.companies?.length ? parsed.companies : base.companies,
      marketSnapshots: parsed.marketSnapshots ?? [],
      documents: parsed.documents ?? [],
      evidence: parsed.evidence ?? [],
      securityLogs: parsed.securityLogs ?? [],
      researchRuns: parsed.researchRuns ?? [],
      forecasts: parsed.forecasts ?? [],
      forecastEvaluations: parsed.forecastEvaluations ?? [],
      shockEvents: parsed.shockEvents ?? [],
      portfolio: parsed.portfolio ?? base.portfolio,
    };
  } catch {
    const fresh = createEmptyDb();
    saveDb(fresh);
    return fresh;
  }
}

export function saveDb(db: DeskDatabase): void {
  const dir = path.dirname(DB_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const tmpPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf-8');
  fs.renameSync(tmpPath, DB_PATH);
}

export function makeId(prefix: string): string {
  return `${prefix}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
}

export function sha256(text: string): string {
  return crypto.createHash('sha256').update(text).digest('hex').slice(0, 16);
}

export function normalizeIndianTicker(input: string): {
  ticker: string;
  symbol: string;
  exchange: 'NSE' | 'BSE';
} {
  const clean = input.trim().toUpperCase();
  if (clean.endsWith('.BO')) {
    return {
      ticker: clean,
      symbol: clean.replace(/\.BO$/, ''),
      exchange: 'BSE',
    };
  }
  if (clean.endsWith('.NS')) {
    return {
      ticker: clean,
      symbol: clean.replace(/\.NS$/, ''),
      exchange: 'NSE',
    };
  }
  return {
    ticker: `${clean}.NS`,
    symbol: clean,
    exchange: 'NSE',
  };
}
