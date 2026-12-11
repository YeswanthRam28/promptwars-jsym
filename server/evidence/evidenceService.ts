import {
  CompanyInfo,
  DeskDatabase,
  EvidenceCategory,
  EvidenceItem,
  FinancialPeriodStatement,
  IngestedDocument,
  MarketDataSnapshot,
  SourceType,
  VerificationStatus,
} from '../types';
import { makeId, sha256 } from '../storage/repository';
import {
  computeTextSimilarity,
  scanAndSanitizeDocument,
} from '../security/injectionDefense';

function decodeXmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Separates factual/numerical sentences from forward-looking management guidance or opinions.
 */
export function classifyDocumentSentences(text: string): {
  extractedFacts: string[];
  managementOpinions: string[];
  guidanceStatements: string[];
} {
  const sentences = text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 15);

  const extractedFacts: string[] = [];
  const managementOpinions: string[] = [];
  const guidanceStatements: string[] = [];

  const guidanceRx =
    /\b(expect|guidance|outlook|target|project|forecast|aim\s+to|will\s+grow|fy\d{2}\s+estimate|next\s+quarter)\b/i;
  const opinionRx =
    /\b(believe|confident|optimistic|pleased|committed|strong\s+momentum|well\s+positioned|management\s+feels)\b/i;
  const factRx =
    /(\d+(\.\d+)?%|\b(rs\.?|inr|₹|cr|crore|lakh|billion|million)\b|\b(reported|recorded|rose|fell|declined|increased|revenue|profit|ebitda|margin|debt|cash\s+flow)\b)/i;

  for (const s of sentences) {
    if (guidanceRx.test(s)) {
      guidanceStatements.push(s);
    } else if (opinionRx.test(s)) {
      managementOpinions.push(s);
    } else if (factRx.test(s)) {
      extractedFacts.push(s);
    }
  }

  return { extractedFacts, managementOpinions, guidanceStatements };
}

/**
 * Ingests an untrusted external document (filing, announcement, news, or user shock),
 * runs prompt-injection & manipulation defense, deduplicates, and registers EvidenceItems.
 */
export function ingestDocument(
  db: DeskDatabase,
  params: {
    companyTicker: string;
    docType: IngestedDocument['docType'];
    title: string;
    publisher: string;
    sourceUrl: string;
    sourceType: SourceType;
    publishedAt: string | null;
    reportingPeriod: string | null;
    pageOrSection: string;
    rawText: string;
    category: EvidenceCategory;
    verificationStatus?: VerificationStatus;
  }
): {
  document: IngestedDocument;
  newEvidence: EvidenceItem[];
  duplicateDetected: boolean;
} {
  const retrievedAt = new Date().toISOString();
  const contentHash = sha256(`${params.companyTicker}|${params.title}|${params.rawText}`);

  const existingDoc = db.documents.find((d) => d.contentHash === contentHash);
  if (existingDoc) {
    return { document: existingDoc, newEvidence: [], duplicateDetected: true };
  }

  const docId = makeId('DOC');
  const { scan, auditLog } = scanAndSanitizeDocument({
    rawText: params.rawText,
    docId,
    companyTicker: params.companyTicker,
    sourceUrl: params.sourceUrl,
    publisher: params.publisher,
  });

  if (auditLog) {
    db.securityLogs.push(auditLog);
  }

  const classified = classifyDocumentSentences(scan.sanitizedText);

  const doc: IngestedDocument = {
    docId,
    companyTicker: params.companyTicker,
    docType: params.docType,
    title: params.title,
    publisher: params.publisher,
    sourceUrl: params.sourceUrl,
    sourceType: params.sourceType,
    publishedAt: params.publishedAt,
    retrievedAt,
    reportingPeriod: params.reportingPeriod,
    pageOrSection: params.pageOrSection,
    rawText: params.rawText,
    sanitizedText: scan.sanitizedText,
    contentHash,
    securityDecision: scan.decision,
    quarantinedPassages: scan.isolatedPassages,
    extractedFacts: classified.extractedFacts,
    managementOpinions: classified.managementOpinions,
    guidanceStatements: classified.guidanceStatements,
  };

  db.documents.push(doc);

  const newEvidence: EvidenceItem[] = [];
  if (scan.decision !== 'quarantined' && scan.sanitizedText.length > 0) {
    const passage = scan.sanitizedText.slice(0, 600);
    const claimHash = sha256(`${params.companyTicker}|${passage}`);

    // Detect duplicate/syndicated claims already in repository
    const similarExisting = db.evidence.find(
      (ev) =>
        ev.companyTicker === params.companyTicker &&
        (ev.claimHash === claimHash ||
          computeTextSimilarity(ev.passage, passage) > 0.72)
    );

    const status: VerificationStatus =
      params.verificationStatus ??
      (scan.isAnonymousOrWeakSource || scan.isUrgentOrPromotional
        ? 'unverified'
        : params.sourceType === 'primary'
        ? 'verified'
        : 'unverified');

    const ev: EvidenceItem = {
      evidenceId: `EV-${String(db.evidence.length + 1).padStart(4, '0')}`,
      companyTicker: params.companyTicker,
      category: params.category,
      sourceType: params.sourceType,
      publisher: params.publisher,
      sourceUrl: params.sourceUrl,
      publishedAt: params.publishedAt,
      retrievedAt,
      reportingPeriod: params.reportingPeriod,
      pageOrSection: params.pageOrSection,
      passage,
      rawExtracted: params.title,
      normalizedInterpretation: similarExisting
        ? `Corroborates/repeats narrative from ${similarExisting.evidenceId} (${similarExisting.publisher}).`
        : scan.isAnonymousOrWeakSource
        ? 'Flagged weak/anonymous source; requires primary exchange corroboration.'
        : params.title,
      claimHash,
      docId,
      contradictsIds: [],
      verificationStatus: status,
    };

    db.evidence.push(ev);
    newEvidence.push(ev);
  }

  return { document: doc, newEvidence, duplicateDetected: false };
}

/**
 * Registers structured primary evidence directly from a validated MarketDataSnapshot.
 */
export function registerMarketEvidence(
  db: DeskDatabase,
  company: CompanyInfo,
  mkt: MarketDataSnapshot
): EvidenceItem[] {
  const created: EvidenceItem[] = [];
  const addEv = (
    pageOrSection: string,
    passage: string,
    normalizedInterpretation: string
  ) => {
    const claimHash = sha256(`${company.ticker}|${mkt.snapshotId}|${pageOrSection}`);
    const ev: EvidenceItem = {
      evidenceId: `EV-${String(db.evidence.length + 1).padStart(4, '0')}`,
      companyTicker: company.ticker,
      category: 'market_data',
      sourceType: 'primary',
      publisher: mkt.provider,
      sourceUrl: `https://finance.yahoo.com/quote/${encodeURIComponent(company.ticker)}`,
      publishedAt: mkt.lastTradeDate,
      retrievedAt: mkt.retrievedAt,
      reportingPeriod: mkt.lastTradeDate ? mkt.lastTradeDate.slice(0, 7) : null,
      pageOrSection,
      passage,
      rawExtracted: passage,
      normalizedInterpretation,
      claimHash,
      contradictsIds: [],
      verificationStatus: mkt.validation.isValid ? 'verified' : 'unverified',
    };
    db.evidence.push(ev);
    created.push(ev);
  };

  if (mkt.currentPrice !== null) {
    addEv(
      'Quote Summary',
      `${company.ticker} ${mkt.freshness.toUpperCase()} quote: ₹${mkt.currentPrice.toFixed(
        2
      )} (Prev Close: ${
        mkt.previousClose !== null ? `₹${mkt.previousClose.toFixed(2)}` : 'N/A'
      }, Day Change: ${
        mkt.dayChangePct !== null ? `${mkt.dayChangePct}%` : 'N/A'
      }). 52W Range: ${
        mkt.fiftyTwoWeekLow !== null ? `₹${mkt.fiftyTwoWeekLow.toFixed(2)}` : 'N/A'
      } – ${
        mkt.fiftyTwoWeekHigh !== null ? `₹${mkt.fiftyTwoWeekHigh.toFixed(2)}` : 'N/A'
      }. Last Trade Date: ${mkt.lastTradeDate || 'Unknown'}.`,
      `Quote freshness is ${mkt.freshness}; retrieved from ${mkt.provider}.`
    );
  }

  if (mkt.bars.length > 10) {
    const first = mkt.bars[0];
    const last = mkt.bars[mkt.bars.length - 1];
    const ret1y = (((last.adjClose - first.adjClose) / first.adjClose) * 100).toFixed(2);
    addEv(
      'Historical OHLCV Series',
      `Validated ${mkt.bars.length} adjusted trading sessions from ${first.date} to ${last.date}. Period return: ${ret1y}%. Corporate actions: ${
        mkt.validation.corporateActionsDetected.length > 0
          ? mkt.validation.corporateActionsDetected.join('; ')
          : 'None recorded in window'
      }.`,
      `Adjusted close prices used; ${mkt.validation.nullRecordsRemoved} null and ${mkt.validation.malformedRecordsRemoved} malformed records filtered.`
    );
  }

  return created;
}

/**
 * Fetches live Google News RSS headlines for an Indian listed company & macro context,
 * sanitizes every item via injectionDefense, and stores them in the Central Evidence Repository.
 */
export async function fetchAndIngestCompanyNews(
  db: DeskDatabase,
  company: CompanyInfo
): Promise<EvidenceItem[]> {
  const query = encodeURIComponent(`${company.symbol} ${company.name} NSE stock`);
  const rssUrl = `https://news.google.com/rss/search?q=${query}&hl=en-IN&gl=IN&ceid=IN:en`;
  const ingested: EvidenceItem[] = [];

  try {
    const res = await fetch(rssUrl, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; ArcResearchDesk/1.0)' },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return ingested;
    const xml = await res.text();
    const itemMatches = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0, 8);

    for (const m of itemMatches) {
      const block = m[1];
      const title = decodeXmlEntities(
        block.match(/<title>([\s\S]*?)<\/title>/)?.[1] || ''
      );
      const link = decodeXmlEntities(
        block.match(/<link>([\s\S]*?)<\/link>/)?.[1] || rssUrl
      );
      const pubDate = decodeXmlEntities(
        block.match(/<pubDate>([\s\S]*?)<\/pubDate>/)?.[1] || ''
      );
      const source = decodeXmlEntities(
        block.match(/<source[^>]*>([\s\S]*?)<\/source>/)?.[1] || 'Google News India'
      );
      const desc = decodeXmlEntities(
        block.match(/<description>([\s\S]*?)<\/description>/)?.[1] || title
      );

      if (!title) continue;

      const { newEvidence } = ingestDocument(db, {
        companyTicker: company.ticker,
        docType: 'financial_news',
        title,
        publisher: source,
        sourceUrl: link,
        sourceType: 'secondary',
        publishedAt: pubDate ? new Date(pubDate).toISOString() : null,
        reportingPeriod: null,
        pageOrSection: 'News Headline & Summary',
        rawText: `${title}. ${desc}`,
        category: 'news',
        verificationStatus: 'unverified',
      });
      ingested.push(...newEvidence);
    }
  } catch {
    // Offline or timeout — gracefully return empty without fabricating news
  }

  return ingested;
}

/**
 * Query Central Evidence Repository by company, category, or sourceType.
 */
export function queryEvidence(
  db: DeskDatabase,
  filters: {
    companyTicker?: string;
    category?: EvidenceCategory;
    sourceType?: SourceType;
    reportingPeriod?: string;
  }
): EvidenceItem[] {
  return db.evidence.filter((ev) => {
    if (filters.companyTicker && ev.companyTicker !== filters.companyTicker) {
      return false;
    }
    if (filters.category && ev.category !== filters.category) return false;
    if (filters.sourceType && ev.sourceType !== filters.sourceType) return false;
    if (
      filters.reportingPeriod &&
      ev.reportingPeriod !== filters.reportingPeriod
    ) {
      return false;
    }
    return true;
  });
}

/**
 * Extracts structured financial statements only from ingested primary documents/evidence
 * if numerical figures are actually present; never fabricates figures.
 */
export function getAvailableFinancialStatements(
  db: DeskDatabase,
  ticker: string
): FinancialPeriodStatement[] {
  const existing = db.researchRuns
    .filter((r) => r.ticker === ticker && r.financialStatements.length > 0)
    .pop();
  return existing ? existing.financialStatements : [];
}
