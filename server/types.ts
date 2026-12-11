export type MarketExchange = 'NSE' | 'BSE';
export type QuoteFreshness = 'live' | 'delayed' | 'historical' | 'unavailable';
export type SourceType = 'primary' | 'secondary';
export type EvidenceCategory =
  | 'filing'
  | 'announcement'
  | 'market_data'
  | 'news'
  | 'macro'
  | 'financial_statement'
  | 'user_shock';

export type VerificationStatus = 'verified' | 'unverified' | 'disproven';
export type SecurityDecision = 'clean' | 'sanitized' | 'quarantined' | 'rejected';

export interface CompanyInfo {
  ticker: string; // e.g. RELIANCE.NS
  symbol: string; // e.g. RELIANCE
  exchange: MarketExchange;
  name: string;
  sector: string;
  industry: string;
  benchmarkTicker: string; // e.g. ^NSEI
  isin?: string;
}

export interface OhlcvBar {
  date: string; // YYYY-MM-DD
  open: number;
  high: number;
  low: number;
  close: number;
  adjClose: number;
  volume: number;
}

export interface MarketValidationReport {
  isValid: boolean;
  nullRecordsRemoved: number;
  malformedRecordsRemoved: number;
  discontinuitiesDetected: Array<{
    date: string;
    prevClose: number;
    close: number;
    pctChange: number;
    note: string;
  }>;
  missingSessionsCount: number;
  corporateActionsDetected: string[];
  staleQuote: boolean;
  warnings: string[];
}

export interface MarketDataSnapshot {
  snapshotId: string;
  ticker: string;
  provider: string;
  freshness: QuoteFreshness;
  retrievedAt: string;
  lastTradeDate: string | null;
  currency: string;
  currentPrice: number | null;
  previousClose: number | null;
  dayChangePct: number | null;
  marketCap: number | null;
  peRatio: number | null;
  pbRatio: number | null;
  roe: number | null;
  debtToEquity: number | null;
  fiftyTwoWeekHigh: number | null;
  fiftyTwoWeekLow: number | null;
  adjustedPricesUsed: boolean;
  bars: OhlcvBar[];
  benchmarkBars: OhlcvBar[];
  validation: MarketValidationReport;
  rawProviderMeta?: Record<string, unknown>;
}

export interface FinancialPeriodStatement {
  period: string; // e.g. FY25, Q3FY26
  periodType: 'annual' | 'quarterly';
  revenue: number | null;
  operatingProfit: number | null;
  netProfit: number | null;
  operatingMarginPct: number | null;
  netMarginPct: number | null;
  eps: number | null;
  totalDebt: number | null;
  equity: number | null;
  operatingCashFlow: number | null;
  freeCashFlow: number | null;
  interestExpense: number | null;
  sourceEvidenceId?: string;
}

export interface IngestedDocument {
  docId: string;
  companyTicker: string;
  docType:
    | 'annual_report'
    | 'quarterly_result'
    | 'exchange_filing'
    | 'corporate_announcement'
    | 'investor_presentation'
    | 'earnings_transcript'
    | 'regulatory_doc'
    | 'financial_news'
    | 'user_shock_item';
  title: string;
  publisher: string;
  sourceUrl: string;
  sourceType: SourceType;
  publishedAt: string | null;
  retrievedAt: string;
  reportingPeriod: string | null;
  pageOrSection: string;
  rawText: string;
  sanitizedText: string;
  contentHash: string;
  securityDecision: SecurityDecision;
  quarantinedPassages: string[];
  extractedFacts: string[];
  managementOpinions: string[];
  guidanceStatements: string[];
}

export interface EvidenceItem {
  evidenceId: string; // EV-0001
  companyTicker: string;
  category: EvidenceCategory;
  sourceType: SourceType;
  publisher: string;
  sourceUrl: string;
  publishedAt: string | null;
  retrievedAt: string;
  reportingPeriod: string | null;
  pageOrSection: string;
  passage: string;
  rawExtracted: string;
  normalizedInterpretation: string;
  claimHash: string;
  docId?: string;
  contradictsIds: string[];
  verificationStatus: VerificationStatus;
}

export interface SecurityAuditLog {
  logId: string;
  timestamp: string;
  docId: string;
  companyTicker: string;
  sourceUrl: string;
  publisher: string;
  detectedPatterns: string[];
  isolatedPassages: string[];
  decision: SecurityDecision;
  reason: string;
}

export type AgentRoleId =
  | 'financial_analyst'
  | 'news_sentiment'
  | 'macro_sector'
  | 'bullish'
  | 'bearish'
  | 'judge'
  | 'shock_evaluator';

export interface AgentFinding {
  agentId: AgentRoleId;
  agentName: string;
  status: 'completed' | 'failed' | 'retried' | 'skipped';
  startedAt: string;
  completedAt: string;
  usedGemini: boolean;
  summary: string;
  keyPoints: Array<{
    claim: string;
    evidenceIds: string[];
    verified: boolean;
    strength?: 'high' | 'medium' | 'low';
  }>;
  risksOrLimitations: string[];
  contradictingPoints?: string[];
  disagreementsWithPeers?: string[];
  structuredMetrics?: Record<string, unknown>;
  errorMessage?: string;
}

export interface JudgeSynthesis {
  balancedThesis: string;
  stance: 'constructive' | 'neutral' | 'cautious' | 'insufficient_evidence';
  convictionLevel: 'low' | 'moderate' | 'high';
  strongestBullArgument: string;
  strongestBearArgument: string;
  conflictsDetected: string[];
  reasoningErrorsOrAssumptions: string[];
  missingEvidence: string[];
  rejectedClaims: string[];
  uncertaintyAssessment: string;
  plainLanguageBrief: {
    summaryForBeginners: string;
    whyItMatters: string;
    keyTermsExplained: Array<{ term: string; explanation: string }>;
    whatCouldGoRight: string;
    whatCouldGoWrong: string;
    probabilityMeaning: string;
    disclaimer: string;
  };
  evidenceIdsUsed: string[];
}

export interface QuantitativeForecast {
  forecastId: string;
  ticker: string;
  horizonDays: number;
  horizonLabel: string;
  benchmark: string;
  createdAt: string;
  expiresAt: string;
  basePriceAtForecast: number;
  benchmarkPriceAtForecast: number;
  predictedDirection: 'up' | 'down' | 'sideways';
  probabilityUp: number; // 0..1
  probabilityOutperformBenchmark: number; // 0..1
  expectedReturnPct: number;
  uncertaintyIntervalPct: { low: number; high: number };
  calibrationType: 'empirical_historical';
  methodology: string;
  indicators: {
    sma20: number | null;
    sma50: number | null;
    sma200: number | null;
    rsi14: number | null;
    annualizedVolatilityPct: number | null;
    momentum20dPct: number | null;
    relativeStrengthVsBenchmarkPct: number | null;
    volumeRatio20d: number | null;
  };
  assumptions: string[];
  limitations: string[];
  revisionOfId?: string;
  revisionReason?: string;
}

export interface ForecastEvaluation {
  evaluationId: string;
  forecastId: string;
  ticker: string;
  evaluatedAt: string;
  horizonDays: number;
  predictedProbUp: number;
  predictedDirection: 'up' | 'down' | 'sideways';
  realizedPrice: number;
  realizedReturnPct: number;
  realizedBenchmarkReturnPct: number;
  actualUp: boolean;
  actualOutperformed: boolean;
  directionalCorrect: boolean;
  brierScoreUp: number;
  brierScoreOutperform: number;
  calibrationNote: 'well_calibrated' | 'overconfident' | 'underconfident';
}

export interface ResearchSnapshot {
  runId: string;
  ticker: string;
  company: CompanyInfo;
  createdAt: string;
  parentRunId?: string;
  shockId?: string;
  marketSnapshotId: string;
  evidenceIds: string[];
  financialStatements: FinancialPeriodStatement[];
  agents: Record<string, AgentFinding>;
  judge: JudgeSynthesis;
  forecasts: QuantitativeForecast[];
}

export interface ShockEvent {
  shockId: string;
  ticker: string;
  baseRunId: string;
  newRunId?: string;
  injectedAt: string;
  headline: string;
  content: string;
  publisher: string;
  sourceUrl: string;
  classification: 'real_shock' | 'fake_shock' | 'poisoned_document';
  verificationOutcome: VerificationStatus;
  materiality: 'material' | 'immaterial' | 'quarantined';
  affectedAgents: AgentRoleId[];
  changedConclusions: string[];
  unchangedConclusions: string[];
  explanation: string;
  securityLogId?: string;
}

export interface PortfolioPosition {
  ticker: string;
  companyName: string;
  sector: string;
  quantity: number;
  avgCost: number;
  lastPrice: number;
  marketValue: number;
  unrealizedPnl: number;
  unrealizedPnlPct: number;
  allocationPct: number;
  thesisSummary: string;
  linkedRunId?: string;
  linkedForecastId?: string;
}

export interface PortfolioTransaction {
  txId: string;
  timestamp: string;
  ticker: string;
  side: 'BUY' | 'SELL';
  quantity: number;
  price: number;
  totalValue: number;
  realizedPnl?: number;
  thesis: string;
  linkedRunId?: string;
  linkedForecastId?: string;
}

export interface RiskViolation {
  violationId: string;
  timestamp: string;
  ticker: string;
  rule: string;
  attemptedAction: string;
  message: string;
}

export interface PortfolioSnapshot {
  snapshotId: string;
  timestamp: string;
  totalValue: number;
  cash: number;
  investedValue: number;
  drawdownPct: number;
}

export interface PaperPortfolioState {
  initialCapital: number;
  cash: number;
  peakValue: number;
  realizedPnl: number;
  riskLimits: {
    maxPositionPct: number;
    maxSectorPct: number;
    maxDrawdownPct: number;
  };
  positions: PortfolioPosition[];
  ledger: PortfolioTransaction[];
  riskViolations: RiskViolation[];
  snapshots: PortfolioSnapshot[];
  disclaimer: string;
}

export interface DeskDatabase {
  companies: CompanyInfo[];
  marketSnapshots: MarketDataSnapshot[];
  documents: IngestedDocument[];
  evidence: EvidenceItem[];
  securityLogs: SecurityAuditLog[];
  researchRuns: ResearchSnapshot[];
  forecasts: QuantitativeForecast[];
  forecastEvaluations: ForecastEvaluation[];
  shockEvents: ShockEvent[];
  portfolio: PaperPortfolioState;
}
