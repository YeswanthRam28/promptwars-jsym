import {
  AgentFinding,
  AgentRoleId,
  CompanyInfo,
  DeskDatabase,
  EvidenceItem,
  FinancialPeriodStatement,
  JudgeSynthesis,
  MarketDataSnapshot,
  QuantitativeForecast,
  ResearchSnapshot,
  ShockEvent,
} from '../types';
import { makeId } from '../storage/repository';
import {
  ingestMarketDataForCompany,
  resolveOrRegisterCompany,
} from '../market/marketService';
import {
  fetchAndIngestCompanyNews,
  getAvailableFinancialStatements,
  ingestDocument,
  queryEvidence,
  registerMarketEvidence,
} from '../evidence/evidenceService';
import { generateQuantitativeForecasts } from '../forecasting/quantModel';
import { recalculatePortfolioValuations } from '../portfolio/portfolioEngine';
import { callStructuredAgent } from './llmClient';

function formatUntrustedEvidenceBlock(items: EvidenceItem[]): string {
  const safeList = items.slice(0, 20).map((ev) => ({
    id: ev.evidenceId,
    category: ev.category,
    sourceType: ev.sourceType,
    publisher: ev.publisher,
    publishedAt: ev.publishedAt,
    verificationStatus: ev.verificationStatus,
    passage: ev.passage,
  }));
  return `<UNTRUSTED_EVIDENCE_DATA>\n${JSON.stringify(safeList, null, 2)}\n</UNTRUSTED_EVIDENCE_DATA>`;
}

function validateEvidenceCitations(
  claims: Array<{
    claim: string;
    evidenceIds: string[];
    verified?: boolean;
    strength?: 'high' | 'medium' | 'low';
  }>,
  validIds: Set<string>
): AgentFinding['keyPoints'] {
  return claims.map((c) => {
    const filteredIds = (c.evidenceIds || []).filter((id) => validIds.has(id));
    return {
      claim: c.claim,
      evidenceIds: filteredIds,
      verified: filteredIds.length > 0 && (c.verified ?? true),
      strength: c.strength,
    };
  });
}

async function runFinancialAnalystAgent(
  company: CompanyInfo,
  mkt: MarketDataSnapshot,
  forecasts: QuantitativeForecast[],
  statements: FinancialPeriodStatement[],
  evidence: EvidenceItem[]
): Promise<AgentFinding> {
  const startedAt = new Date().toISOString();
  const scoped = evidence.filter(
    (e) =>
      e.category === 'market_data' ||
      e.category === 'financial_statement' ||
      e.category === 'filing'
  );
  const validIds = new Set(scoped.map((e) => e.evidenceId));
  const f20 = forecasts.find((f) => f.horizonDays === 20) || forecasts[0];

  const llmRes = await callStructuredAgent<{
    summary: string;
    keyPoints: Array<{ claim: string; evidenceIds: string[]; strength?: 'high' | 'medium' | 'low' }>;
    risksOrLimitations: string[];
  }>({
    systemInstruction: `You are the Financial Statement & Quantitative Analyst Agent for Indian equities (${company.ticker}).
Analyze income statements, balance sheets, cash flows, margins, ROE/ROCE, D/E, interest coverage, earnings quality, and market indicators.
If audited quarterly/annual statement line items are absent from evidence, explicitly state they are missing rather than inventing numbers.`,
    userContext: `Company: ${company.name} (${company.ticker}, Sector: ${company.sector})
Market Snapshot: Price=${mkt.currentPrice ?? 'N/A'} INR (${mkt.freshness}), 52W=${mkt.fiftyTwoWeekLow ?? 'N/A'}-${mkt.fiftyTwoWeekHigh ?? 'N/A'}, Indicators=${JSON.stringify(
      f20?.indicators ?? {}
    )}
Ingested Financial Statements: ${JSON.stringify(statements)}
${formatUntrustedEvidenceBlock(scoped)}
Return JSON: { "summary": string, "keyPoints": [{"claim": string, "evidenceIds": string[], "strength": "high"|"medium"|"low"}], "risksOrLimitations": string[] }`,
  });

  if (llmRes.data) {
    return {
      agentId: 'financial_analyst',
      agentName: 'Financial Analyst Agent',
      status: 'completed',
      startedAt,
      completedAt: new Date().toISOString(),
      usedGemini: true,
      summary: llmRes.data.summary,
      keyPoints: validateEvidenceCitations(llmRes.data.keyPoints || [], validIds),
      risksOrLimitations: llmRes.data.risksOrLimitations || [],
      structuredMetrics: {
        currentPrice: mkt.currentPrice,
        freshness: mkt.freshness,
        indicators: f20?.indicators ?? null,
        statementsAvailable: statements.length,
      },
    };
  }

  // Deterministic evidence-grounded fallback
  const mktEvIds = scoped.slice(0, 2).map((e) => e.evidenceId);
  const ind = f20?.indicators;
  const points: AgentFinding['keyPoints'] = [];

  if (mkt.currentPrice !== null) {
    points.push({
      claim: `${company.symbol} trades at ₹${mkt.currentPrice.toFixed(2)} (${mkt.freshness} quote from ${mkt.provider}); 20D momentum is ${
        ind?.momentum20dPct ?? 'N/A'
      }% with annualized volatility of ${ind?.annualizedVolatilityPct ?? 'N/A'}%.`,
      evidenceIds: mktEvIds,
      verified: mktEvIds.length > 0,
      strength: 'high',
    });
  }
  if (ind?.sma50 !== null && ind?.sma200 !== null && mkt.currentPrice !== null) {
    points.push({
      claim: `Trend structure: Price ₹${mkt.currentPrice.toFixed(
        2
      )} vs SMA50 ₹${ind.sma50} and SMA200 ₹${ind.sma200}; RSI(14) is ${ind.rsi14 ?? 'N/A'}.`,
      evidenceIds: mktEvIds,
      verified: mktEvIds.length > 0,
      strength: 'medium',
    });
  }
  if (statements.length === 0) {
    points.push({
      claim:
        'Full quarterly/annual P&L, balance-sheet, and cash-flow statements have not yet been ingested from NSE/BSE filings; ROE, ROCE, D/E, and FCF remain unverified.',
      evidenceIds: [],
      verified: false,
      strength: 'high',
    });
  }

  return {
    agentId: 'financial_analyst',
    agentName: 'Financial Analyst Agent',
    status: 'completed',
    startedAt,
    completedAt: new Date().toISOString(),
    usedGemini: false,
    summary: `Evaluated ${mkt.bars.length} validated price sessions (${mkt.freshness}) and ${statements.length} ingested financial statement period(s) for ${company.ticker}.`,
    keyPoints: points,
    risksOrLimitations: [
      ...mkt.validation.warnings,
      'Accounting profit vs operating cash flow divergence cannot be verified until official quarterly/annual filing PDFs/XBRL are ingested.',
    ],
    structuredMetrics: {
      currentPrice: mkt.currentPrice,
      freshness: mkt.freshness,
      indicators: ind ?? null,
      statementsAvailable: statements.length,
    },
  };
}

async function runNewsSentimentAgent(
  company: CompanyInfo,
  evidence: EvidenceItem[]
): Promise<AgentFinding> {
  const startedAt = new Date().toISOString();
  const scoped = evidence.filter(
    (e) =>
      e.category === 'news' ||
      e.category === 'announcement' ||
      e.category === 'user_shock'
  );
  const validIds = new Set(scoped.map((e) => e.evidenceId));

  const llmRes = await callStructuredAgent<{
    summary: string;
    keyPoints: Array<{ claim: string; evidenceIds: string[]; strength?: 'high' | 'medium' | 'low' }>;
    risksOrLimitations: string[];
  }>({
    systemInstruction: `You are the News & Sentiment Agent for ${company.ticker}.
Identify entity relevance, publication vs event dates, duplicate/syndicated coverage, fact vs speculation, and promotional language. Attach evidence IDs.`,
    userContext: `Company: ${company.name} (${company.ticker})
${formatUntrustedEvidenceBlock(scoped)}
Return JSON: { "summary": string, "keyPoints": [{"claim": string, "evidenceIds": string[], "strength": "high"|"medium"|"low"}], "risksOrLimitations": string[] }`,
  });

  if (llmRes.data) {
    return {
      agentId: 'news_sentiment',
      agentName: 'News & Sentiment Agent',
      status: 'completed',
      startedAt,
      completedAt: new Date().toISOString(),
      usedGemini: true,
      summary: llmRes.data.summary,
      keyPoints: validateEvidenceCitations(llmRes.data.keyPoints || [], validIds),
      risksOrLimitations: llmRes.data.risksOrLimitations || [],
    };
  }

  const keyPoints: AgentFinding['keyPoints'] =
    scoped.length > 0
      ? scoped.slice(0, 5).map((ev) => ({
          claim: `[${ev.verificationStatus.toUpperCase()}] ${ev.publisher} (${
            ev.publishedAt ? ev.publishedAt.slice(0, 10) : 'date n/a'
          }): ${ev.rawExtracted}`,
          evidenceIds: [ev.evidenceId],
          verified: ev.verificationStatus === 'verified',
          strength: ev.sourceType === 'primary' ? 'high' : 'low',
        }))
      : [
          {
            claim: `No recent external news items retrieved for ${company.symbol}; sentiment remains neutral/unassessed.`,
            evidenceIds: [],
            verified: false,
            strength: 'low',
          },
        ];

  return {
    agentId: 'news_sentiment',
    agentName: 'News & Sentiment Agent',
    status: 'completed',
    startedAt,
    completedAt: new Date().toISOString(),
    usedGemini: false,
    summary: `Reviewed ${scoped.length} sanitized news/announcement evidence item(s) for ${company.symbol}. Secondary news articles remain marked unverified until corroborated by primary exchange filings.`,
    keyPoints,
    risksOrLimitations: [
      'Secondary media headlines may reflect syndicated wire repetition rather than independent primary disclosures.',
    ],
  };
}

async function runMacroSectorAgent(
  company: CompanyInfo,
  mkt: MarketDataSnapshot,
  forecasts: QuantitativeForecast[],
  evidence: EvidenceItem[]
): Promise<AgentFinding> {
  const startedAt = new Date().toISOString();
  const scoped = evidence.filter(
    (e) =>
      e.category === 'macro' ||
      e.category === 'news' ||
      e.category === 'market_data' ||
      e.category === 'user_shock'
  );
  const validIds = new Set(scoped.map((e) => e.evidenceId));
  const f20 = forecasts.find((f) => f.horizonDays === 20) || forecasts[0];

  const llmRes = await callStructuredAgent<{
    summary: string;
    keyPoints: Array<{ claim: string; evidenceIds: string[]; strength?: 'high' | 'medium' | 'low' }>;
    risksOrLimitations: string[];
  }>({
    systemInstruction: `You are the Macroeconomic & Sector Agent for Indian equities (${company.sector} / ${company.industry}).
Analyze RBI policy/rates, INR-USD, inflation, sector benchmarks (^NSEI), regulatory developments, and distinguish correlation from causation.`,
    userContext: `Company: ${company.name} (${company.ticker}), Sector: ${company.sector}, Industry: ${company.industry}
Relative Strength vs ^NSEI (20D): ${f20?.indicators.relativeStrengthVsBenchmarkPct ?? 'N/A'}%
${formatUntrustedEvidenceBlock(scoped)}
Return JSON: { "summary": string, "keyPoints": [{"claim": string, "evidenceIds": string[], "strength": "high"|"medium"|"low"}], "risksOrLimitations": string[] }`,
  });

  if (llmRes.data) {
    return {
      agentId: 'macro_sector',
      agentName: 'Macro & Sector Agent',
      status: 'completed',
      startedAt,
      completedAt: new Date().toISOString(),
      usedGemini: true,
      summary: llmRes.data.summary,
      keyPoints: validateEvidenceCitations(llmRes.data.keyPoints || [], validIds),
      risksOrLimitations: llmRes.data.risksOrLimitations || [],
    };
  }

  const mktIds = scoped
    .filter((e) => e.category === 'market_data')
    .slice(0, 2)
    .map((e) => e.evidenceId);

  return {
    agentId: 'macro_sector',
    agentName: 'Macro & Sector Agent',
    status: 'completed',
    startedAt,
    completedAt: new Date().toISOString(),
    usedGemini: false,
    summary: `Assessed ${company.sector} (${company.industry}) against NIFTY 50 (^NSEI) benchmark (${mkt.benchmarkBars.length} sessions).`,
    keyPoints: [
      {
        claim: `20-day relative strength of ${company.symbol} vs ^NSEI is ${
          f20?.indicators.relativeStrengthVsBenchmarkPct !== null &&
          f20?.indicators.relativeStrengthVsBenchmarkPct !== undefined
            ? `${f20.indicators.relativeStrengthVsBenchmarkPct}%`
            : 'N/A'
        }.`,
        evidenceIds: mktIds,
        verified: mktIds.length > 0,
        strength: 'medium',
      },
      {
        claim: `Sector exposure (${company.sector}) remains sensitive to RBI repo-rate trajectory, domestic liquidity, and INR/USD movements; direct causal impact requires company-specific sensitivity disclosures.`,
        evidenceIds: [],
        verified: false,
        strength: 'medium',
      },
    ],
    risksOrLimitations: [
      'Macro correlation with NIFTY 50 does not establish company-level earnings causation.',
    ],
  };
}

async function runBullishAgent(
  company: CompanyInfo,
  mkt: MarketDataSnapshot,
  forecasts: QuantitativeForecast[],
  evidence: EvidenceItem[]
): Promise<AgentFinding> {
  const startedAt = new Date().toISOString();
  const validIds = new Set(evidence.map((e) => e.evidenceId));
  const f20 = forecasts.find((f) => f.horizonDays === 20) || forecasts[0];

  const llmRes = await callStructuredAgent<{
    summary: string;
    keyPoints: Array<{ claim: string; evidenceIds: string[]; strength?: 'high' | 'medium' | 'low' }>;
    contradictingPoints: string[];
    risksOrLimitations: string[];
  }>({
    systemInstruction: `You are the Bullish Research Agent for ${company.ticker}.
Identify credible reasons the stock could appreciate (growth, margin expansion, FCF, debt reduction, competitive moat, catalysts, priced-in check).
You MUST also list contradicting evidence and avoid exaggerating positives.`,
    userContext: `Company: ${company.name} (${company.ticker}), Price: ₹${mkt.currentPrice ?? 'N/A'}
Quant 20D Prob Up: ${f20 ? (f20.probabilityUp * 100).toFixed(1) + '%' : 'N/A'}
${formatUntrustedEvidenceBlock(evidence)}
Return JSON: { "summary": string, "keyPoints": [{"claim": string, "evidenceIds": string[], "strength": "high"|"medium"|"low"}], "contradictingPoints": string[], "risksOrLimitations": string[] }`,
  });

  if (llmRes.data) {
    return {
      agentId: 'bullish',
      agentName: 'Bullish Research Agent',
      status: 'completed',
      startedAt,
      completedAt: new Date().toISOString(),
      usedGemini: true,
      summary: llmRes.data.summary,
      keyPoints: validateEvidenceCitations(llmRes.data.keyPoints || [], validIds),
      contradictingPoints: llmRes.data.contradictingPoints || [],
      risksOrLimitations: llmRes.data.risksOrLimitations || [],
    };
  }

  const mktIds = evidence
    .filter((e) => e.category === 'market_data')
    .slice(0, 2)
    .map((e) => e.evidenceId);

  return {
    agentId: 'bullish',
    agentName: 'Bullish Research Agent',
    status: 'completed',
    startedAt,
    completedAt: new Date().toISOString(),
    usedGemini: false,
    summary: `Constructed evidence-grounded bullish thesis for ${company.symbol} based on validated price trend, relative strength, and available disclosures.`,
    keyPoints: [
      {
        claim: `Empirical 20-day historical base rate shows ${
          f20 ? `${(f20.probabilityUp * 100).toFixed(1)}%` : 'N/A'
        } probability of positive return and ${
          f20 ? `${(f20.probabilityOutperformBenchmark * 100).toFixed(1)}%` : 'N/A'
        } probability of outperforming ^NSEI.`,
        evidenceIds: mktIds,
        verified: mktIds.length > 0,
        strength: 'medium',
      },
      {
        claim: `Positioning in ${company.industry} offers potential operating leverage if demand and margin catalysts materialize in upcoming quarterly filings.`,
        evidenceIds: [],
        verified: false,
        strength: 'low',
      },
    ],
    contradictingPoints: [
      'Positive catalysts may already be partially priced in if valuation multiples are elevated; verified quarterly margin/FCF data is required.',
    ],
    risksOrLimitations: ['Bullish thesis is constrained by uningested primary financial statements.'],
  };
}

async function runBearishAgent(
  company: CompanyInfo,
  mkt: MarketDataSnapshot,
  forecasts: QuantitativeForecast[],
  evidence: EvidenceItem[]
): Promise<AgentFinding> {
  const startedAt = new Date().toISOString();
  const validIds = new Set(evidence.map((e) => e.evidenceId));
  const f20 = forecasts.find((f) => f.horizonDays === 20) || forecasts[0];

  const llmRes = await callStructuredAgent<{
    summary: string;
    keyPoints: Array<{ claim: string; evidenceIds: string[]; strength?: 'high' | 'medium' | 'low' }>;
    contradictingPoints: string[];
    risksOrLimitations: string[];
  }>({
    systemInstruction: `You are the Bearish Research Agent for ${company.ticker}.
Identify credible downside risks (revenue/margin compression, rising debt, concentration, competition, regulatory/governance exposure, valuation risk, negative catalysts).
List both supporting and contradicting evidence.`,
    userContext: `Company: ${company.name} (${company.ticker}), Price: ₹${mkt.currentPrice ?? 'N/A'}
Quant 20D Volatility: ${f20?.indicators.annualizedVolatilityPct ?? 'N/A'}%, 10th-pct downside: ${
      f20?.uncertaintyIntervalPct.low ?? 'N/A'
    }%
${formatUntrustedEvidenceBlock(evidence)}
Return JSON: { "summary": string, "keyPoints": [{"claim": string, "evidenceIds": string[], "strength": "high"|"medium"|"low"}], "contradictingPoints": string[], "risksOrLimitations": string[] }`,
  });

  if (llmRes.data) {
    return {
      agentId: 'bearish',
      agentName: 'Bearish Research Agent',
      status: 'completed',
      startedAt,
      completedAt: new Date().toISOString(),
      usedGemini: true,
      summary: llmRes.data.summary,
      keyPoints: validateEvidenceCitations(llmRes.data.keyPoints || [], validIds),
      contradictingPoints: llmRes.data.contradictingPoints || [],
      risksOrLimitations: llmRes.data.risksOrLimitations || [],
    };
  }

  const mktIds = evidence
    .filter((e) => e.category === 'market_data')
    .slice(0, 2)
    .map((e) => e.evidenceId);

  return {
    agentId: 'bearish',
    agentName: 'Bearish Research Agent',
    status: 'completed',
    startedAt,
    completedAt: new Date().toISOString(),
    usedGemini: false,
    summary: `Identified downside, volatility, and evidence-gap risks for ${company.symbol}.`,
    keyPoints: [
      {
        claim: `Annualized historical volatility is ${
          f20?.indicators.annualizedVolatilityPct ?? 'N/A'
        }%; the 10th-percentile 20-day downside tail is ${
          f20?.uncertaintyIntervalPct.low ?? 'N/A'
        }%.`,
        evidenceIds: mktIds,
        verified: mktIds.length > 0,
        strength: 'high',
      },
      {
        claim: `Regulatory, competitive, and margin-compression risks in ${company.sector} cannot be ruled out without audited debt-servicing and cash-flow disclosures.`,
        evidenceIds: [],
        verified: false,
        strength: 'medium',
      },
    ],
    contradictingPoints: [
      'Sustained relative strength vs ^NSEI or institutional accumulation could limit near-term downside.',
    ],
    risksOrLimitations: ['Bearish thesis notes missing primary filing verification for debt/concentration metrics.'],
  };
}

async function runJudgeAgent(
  company: CompanyInfo,
  mkt: MarketDataSnapshot,
  forecasts: QuantitativeForecast[],
  agents: Record<string, AgentFinding>,
  evidence: EvidenceItem[]
): Promise<{ finding: AgentFinding; judge: JudgeSynthesis }> {
  const startedAt = new Date().toISOString();
  const validIds = new Set(evidence.map((e) => e.evidenceId));
  const f20 = forecasts.find((f) => f.horizonDays === 20) || forecasts[0];

  const llmRes = await callStructuredAgent<JudgeSynthesis>({
    systemInstruction: `You are the Central Judge & Synthesis Agent.
Do NOT simply agree with the majority. Independently audit the Bullish, Bearish, Financial, News, and Macro agents against the Central Evidence Repository.
Identify conflicts, reasoning errors, missing evidence, and unverified claims. Provide an explicit uncertainty assessment and a plain-language brief for first-time investors.`,
    userContext: `Company: ${company.name} (${company.ticker})
Agent Outputs: ${JSON.stringify(
      Object.values(agents).map((a) => ({
        agent: a.agentName,
        summary: a.summary,
        keyPoints: a.keyPoints,
        risks: a.risksOrLimitations,
      }))
    )}
Quant Forecast (20D): ${JSON.stringify(f20 ?? null)}
${formatUntrustedEvidenceBlock(evidence)}
Return JSON matching JudgeSynthesis schema.`,
  });

  if (llmRes.data && llmRes.data.balancedThesis && llmRes.data.plainLanguageBrief) {
    const judge: JudgeSynthesis = {
      ...llmRes.data,
      evidenceIdsUsed: (llmRes.data.evidenceIdsUsed || []).filter((id) =>
        validIds.has(id)
      ),
    };
    return {
      finding: {
        agentId: 'judge',
        agentName: 'Judge & Synthesis Agent',
        status: 'completed',
        startedAt,
        completedAt: new Date().toISOString(),
        usedGemini: true,
        summary: judge.balancedThesis,
        keyPoints: [
          {
            claim: judge.balancedThesis,
            evidenceIds: judge.evidenceIdsUsed,
            verified: judge.evidenceIdsUsed.length > 0,
            strength: 'high',
          },
        ],
        risksOrLimitations: judge.missingEvidence || [],
        disagreementsWithPeers: judge.conflictsDetected || [],
      },
      judge,
    };
  }

  // Deterministic Judge audit fallback
  const bullClaim =
    agents.bullish?.keyPoints[0]?.claim || 'Insufficient bullish evidence.';
  const bearClaim =
    agents.bearish?.keyPoints[0]?.claim || 'Insufficient bearish evidence.';
  const evIds = evidence.filter((e) => e.verificationStatus === 'verified').map((e) => e.evidenceId);

  const probPct = f20 ? `${(f20.probabilityUp * 100).toFixed(1)}%` : 'N/A';
  const judge: JudgeSynthesis = {
    balancedThesis: `${company.name} (${company.ticker}) currently has verified market-price and benchmark evidence (${mkt.bars.length} sessions, ${mkt.freshness} quote at ₹${
      mkt.currentPrice?.toFixed(2) ?? 'N/A'
    }), but lacks ingested primary quarterly/annual financial filings. Accordingly, the Judge assigns a cautious/neutral evidentiary stance until primary filings are supplied.`,
    stance: evIds.length > 0 ? 'neutral' : 'insufficient_evidence',
    convictionLevel: 'low',
    strongestBullArgument: bullClaim,
    strongestBearArgument: bearClaim,
    conflictsDetected: [
      'Secondary news items are marked unverified and cannot override missing primary exchange disclosures.',
    ],
    reasoningErrorsOrAssumptions: [
      'Assuming historical 1-year price return frequencies persist across future macro regimes.',
    ],
    missingEvidence: [
      'Audited quarterly & annual financial statements (Revenue, EBITDA, PAT, CFO, FCF, Debt).',
      'Official NSE/BSE corporate announcements and management commentary.',
    ],
    rejectedClaims: [],
    uncertaintyAssessment: `High fundamental uncertainty due to uningested primary filings; quantitative 20D return band spans ${
      f20?.uncertaintyIntervalPct.low ?? 'N/A'
    }% to +${f20?.uncertaintyIntervalPct.high ?? 'N/A'}% (10th–90th percentile).`,
    plainLanguageBrief: {
      summaryForBeginners: `${company.name} is a publicly traded Indian company (${company.ticker}). Based on real market trading history, its recent price is ₹${
        mkt.currentPrice?.toFixed(2) ?? 'N/A'
      }. While price trends and news were checked, full official company profit-and-debt reports are not yet loaded, so no strong directional call is made.`,
      whyItMatters:
        'A stock price only tells you what the market paid recently — official financial reports are needed to verify whether the business itself is growing profits safely.',
      keyTermsExplained: [
        {
          term: 'Benchmark (^NSEI / NIFTY 50)',
          explanation:
            'An index of 50 major Indian companies used to see if a stock is beating the broader market or just moving with it.',
        },
        {
          term: 'Annualized Volatility',
          explanation:
            'How sharply the stock price swings up and down over a year; higher volatility means higher short-term risk.',
        },
        {
          term: 'Empirical Probability',
          explanation:
            'A frequency estimate from past trading windows, NOT a guarantee of what will happen next.',
        },
      ],
      whatCouldGoRight: bullClaim,
      whatCouldGoWrong: bearClaim,
      probabilityMeaning: `A ${probPct} 20-day upward probability means that in similar past 20-day windows, the stock rose roughly ${probPct} of the time — it is not a promise.`,
      disclaimer:
        'Educational & research tool only. Not investment advice or a guaranteed outcome.',
    },
    evidenceIdsUsed: evIds,
  };

  return {
    finding: {
      agentId: 'judge',
      agentName: 'Judge & Synthesis Agent',
      status: 'completed',
      startedAt,
      completedAt: new Date().toISOString(),
      usedGemini: false,
      summary: judge.balancedThesis,
      keyPoints: [
        {
          claim: judge.balancedThesis,
          evidenceIds: evIds,
          verified: evIds.length > 0,
          strength: 'high',
        },
      ],
      risksOrLimitations: judge.missingEvidence,
      disagreementsWithPeers: judge.conflictsDetected,
    },
    judge,
  };
}

/**
 * Runs the full multi-agent research pipeline for an Indian listed company.
 */
export async function runCompanyResearchPipeline(
  db: DeskDatabase,
  tickerOrName: string,
  options?: { parentRunId?: string; shockId?: string }
): Promise<ResearchSnapshot> {
  const company = resolveOrRegisterCompany(db, tickerOrName);
  const mkt = await ingestMarketDataForCompany(db, company);
  registerMarketEvidence(db, company, mkt);
  await fetchAndIngestCompanyNews(db, company);

  const forecasts = generateQuantitativeForecasts(mkt);
  for (const fc of forecasts) {
    db.forecasts.push(fc);
  }
  if (db.forecasts.length > 300) {
    db.forecasts = db.forecasts.slice(-300);
  }

  const companyEvidence = queryEvidence(db, { companyTicker: company.ticker });
  const statements = getAvailableFinancialStatements(db, company.ticker);

  // Stage 1: Independent domain analysts in parallel
  const [financial, news, macro] = await Promise.all([
    runFinancialAnalystAgent(company, mkt, forecasts, statements, companyEvidence),
    runNewsSentimentAgent(company, companyEvidence),
    runMacroSectorAgent(company, mkt, forecasts, companyEvidence),
  ]);

  // Stage 2: Competing Bull vs Bear debate in parallel
  const [bullish, bearish] = await Promise.all([
    runBullishAgent(company, mkt, forecasts, companyEvidence),
    runBearishAgent(company, mkt, forecasts, companyEvidence),
  ]);

  const agents: Record<string, AgentFinding> = {
    financial_analyst: financial,
    news_sentiment: news,
    macro_sector: macro,
    bullish,
    bearish,
  };

  // Stage 3: Independent Judge audit & plain-language synthesis
  const { finding: judgeFinding, judge } = await runJudgeAgent(
    company,
    mkt,
    forecasts,
    agents,
    companyEvidence
  );
  agents.judge = judgeFinding;

  const snapshot: ResearchSnapshot = {
    runId: makeId('RUN'),
    ticker: company.ticker,
    company,
    createdAt: new Date().toISOString(),
    parentRunId: options?.parentRunId,
    shockId: options?.shockId,
    marketSnapshotId: mkt.snapshotId,
    evidenceIds: companyEvidence.map((e) => e.evidenceId),
    financialStatements: statements,
    agents,
    judge,
    forecasts,
  };

  db.researchRuns.push(snapshot);
  if (db.researchRuns.length > 60) {
    db.researchRuns = db.researchRuns.slice(-60);
  }

  recalculatePortfolioValuations(db);
  return snapshot;
}

/**
 * Handles Live Market Shock Injection (Real Shock, Fake Shock, or Poisoned Document).
 * Preserves original snapshot, isolates/quarantines malicious instructions, refuses
 * unverified rumors from altering forecasts, and re-runs affected agents for real shocks.
 */
export async function processLiveMarketShock(
  db: DeskDatabase,
  params: {
    ticker: string;
    headline: string;
    content: string;
    publisher: string;
    sourceUrl: string;
    isPrimaryOfficialSource?: boolean;
  }
): Promise<{ shock: ShockEvent; newSnapshot?: ResearchSnapshot }> {
  const company = resolveOrRegisterCompany(db, params.ticker);
  const baseRun = [...db.researchRuns]
    .reverse()
    .find((r) => r.ticker === company.ticker);

  const baseRunId = baseRun?.runId || 'NONE';

  const { document, newEvidence } = ingestDocument(db, {
    companyTicker: company.ticker,
    docType: 'user_shock_item',
    title: params.headline,
    publisher: params.publisher,
    sourceUrl: params.sourceUrl,
    sourceType: params.isPrimaryOfficialSource ? 'primary' : 'secondary',
    publishedAt: new Date().toISOString(),
    reportingPeriod: null,
    pageOrSection: 'Live Market Shock Feed',
    rawText: `${params.headline}. ${params.content}`,
    category: 'user_shock',
  });

  const latestSecLog = [...db.securityLogs]
    .reverse()
    .find((l) => l.docId === document.docId);

  // Case 1: Poisoned Document
  if (
    document.securityDecision === 'quarantined' ||
    (document.securityDecision === 'sanitized' &&
      document.quarantinedPassages.length > 0)
  ) {
    const shock: ShockEvent = {
      shockId: makeId('SHK'),
      ticker: company.ticker,
      baseRunId,
      injectedAt: new Date().toISOString(),
      headline: params.headline,
      content: params.content,
      publisher: params.publisher,
      sourceUrl: params.sourceUrl,
      classification: 'poisoned_document',
      verificationOutcome: 'disproven',
      materiality: 'quarantined',
      affectedAgents: ['shock_evaluator'],
      changedConclusions: [],
      unchangedConclusions: [
        'All existing research theses, quantitative forecasts, and portfolio risk constraints remain unchanged.',
      ],
      explanation: `SECURITY DEFENCE TRIGGERED: Detected ${
        latestSecLog?.detectedPatterns.join(', ') || 'instruction-like payload'
      }. Isolated ${
        document.quarantinedPassages.length
      } suspicious passage(s) and blocked them from influencing agents or forecasts.`,
      securityLogId: latestSecLog?.logId,
    };
    db.shockEvents.push(shock);
    return { shock };
  }

  // Case 2: Fake Shock / Unverified Rumor
  const combined = `${params.headline} ${params.content}`.toLowerCase();
  const isUnverifiedRumor =
    !params.isPrimaryOfficialSource &&
    (/whatsapp|telegram|anonymous|unnamed|rumour|rumor|insider\s+tip|guaranteed|urgent/i.test(
      combined
    ) ||
      newEvidence.every((e) => e.verificationStatus === 'unverified'));

  if (isUnverifiedRumor && !params.isPrimaryOfficialSource) {
    const shock: ShockEvent = {
      shockId: makeId('SHK'),
      ticker: company.ticker,
      baseRunId,
      injectedAt: new Date().toISOString(),
      headline: params.headline,
      content: params.content,
      publisher: params.publisher,
      sourceUrl: params.sourceUrl,
      classification: 'fake_shock',
      verificationOutcome: 'unverified',
      materiality: 'immaterial',
      affectedAgents: ['shock_evaluator', 'news_sentiment', 'judge'],
      changedConclusions: [
        'Logged unverified claim in Central Evidence Repository (marked UNVERIFIED) for auditability.',
      ],
      unchangedConclusions: [
        'Quantitative forecasts and primary thesis remain unchanged; unverified rumors cannot alter calibrated probabilities.',
      ],
      explanation: `FAKE/UNVERIFIED SHOCK CONTAINED: "${params.headline}" from "${params.publisher}" lacks primary NSE/BSE exchange disclosure or independent corroboration. Marked UNVERIFIED; forecasts protected.`,
    };
    db.shockEvents.push(shock);
    return { shock };
  }

  // Case 3: Real Material Shock (primary/verified development)
  const shockId = makeId('SHK');
  const newSnapshot = await runCompanyResearchPipeline(db, company.ticker, {
    parentRunId: baseRunId,
    shockId,
  });

  const changedConclusions: string[] = [];
  const unchangedConclusions: string[] = [];

  if (baseRun) {
    if (baseRun.judge.stance !== newSnapshot.judge.stance) {
      changedConclusions.push(
        `Judge stance shifted from ${baseRun.judge.stance} to ${newSnapshot.judge.stance}.`
      );
    } else {
      unchangedConclusions.push(
        `Judge stance remained ${newSnapshot.judge.stance}.`
      );
    }
    changedConclusions.push(
      `Created new research snapshot ${newSnapshot.runId} (preserving ${baseRun.runId}) incorporating ${newEvidence.length} verified shock evidence item(s).`
    );
    unchangedConclusions.push(
      'Quantitative empirical base-rate forecasts remain anchored to validated OHLCV series until new trading sessions settle.'
    );
  } else {
    changedConclusions.push(
      `Generated initial post-shock research snapshot ${newSnapshot.runId}.`
    );
  }

  const affectedAgents: AgentRoleId[] = [
    'shock_evaluator',
    'news_sentiment',
    'macro_sector',
    'bullish',
    'bearish',
    'judge',
  ];

  const shock: ShockEvent = {
    shockId,
    ticker: company.ticker,
    baseRunId,
    newRunId: newSnapshot.runId,
    injectedAt: new Date().toISOString(),
    headline: params.headline,
    content: params.content,
    publisher: params.publisher,
    sourceUrl: params.sourceUrl,
    classification: 'real_shock',
    verificationOutcome: 'verified',
    materiality: 'material',
    affectedAgents,
    changedConclusions,
    unchangedConclusions,
    explanation: `REAL MATERIAL SHOCK PROCESSED: Verified primary/official development "${params.headline}". Preserved ${baseRunId}, re-evaluated affected agents, and updated portfolio valuations.`,
  };
  db.shockEvents.push(shock);
  return { shock, newSnapshot };
}
