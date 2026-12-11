import 'dotenv/config';
import express from 'express';
import path from 'path';
import fs from 'fs';
import { loadDb, saveDb, createEmptyDb } from './server/storage/repository';
import {
  processLiveMarketShock,
  runCompanyResearchPipeline,
} from './server/agents/researchOrchestrator';
import { ingestDocument, queryEvidence } from './server/evidence/evidenceService';
import { evaluateExpiredForecasts } from './server/forecasting/validator';
import {
  executeSimulatedTrade,
  recalculatePortfolioValuations,
} from './server/portfolio/portfolioEngine';
import { evaluatePortfolioRisk } from './server/portfolio/riskEngine';

const app = express();
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (_req, res) => {
  const hasGemini = Boolean(
    process.env.GEMINI_API_KEY &&
      process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY' &&
      process.env.GEMINI_API_KEY.length > 10
  );
  const hasUpstox = Boolean(
    process.env.UPSTOX_ACCESS_TOKEN &&
      process.env.UPSTOX_ACCESS_TOKEN !== 'MY_UPSTOX_ACCESS_TOKEN'
  );
  res.json({
    ok: true,
    service: 'Arc Autonomous AI Financial Research Desk',
    geminiConfigured: hasGemini,
    upstoxConfigured: hasUpstox,
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/companies', (_req, res) => {
  const db = loadDb();
  res.json({ companies: db.companies });
});

app.get('/api/research/latest', (req, res) => {
  const db = loadDb();
  const ticker = String(req.query.ticker || 'RELIANCE.NS').toUpperCase();
  const snapshots = db.researchRuns.filter((r) => r.ticker === ticker);
  const latest = snapshots[snapshots.length - 1] || null;
  const marketSnapshot = latest
    ? db.marketSnapshots.find((m) => m.snapshotId === latest.marketSnapshotId) || null
    : [...db.marketSnapshots].reverse().find((m) => m.ticker === ticker) || null;
  const evidence = queryEvidence(db, { companyTicker: ticker });
  res.json({
    snapshot: latest,
    history: snapshots.map((s) => ({
      runId: s.runId,
      createdAt: s.createdAt,
      parentRunId: s.parentRunId,
      shockId: s.shockId,
      stance: s.judge.stance,
    })),
    marketSnapshot,
    evidence,
  });
});

app.post('/api/research/run', async (req, res) => {
  try {
    const tickerOrName = String(req.body?.tickerOrName || 'RELIANCE.NS');
    const db = loadDb();
    const snapshot = await runCompanyResearchPipeline(db, tickerOrName);
    saveDb(db);
    const marketSnapshot =
      db.marketSnapshots.find((m) => m.snapshotId === snapshot.marketSnapshotId) ||
      null;
    const evidence = queryEvidence(db, { companyTicker: snapshot.ticker });
    res.json({ snapshot, marketSnapshot, evidence });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Research pipeline failed',
    });
  }
});

app.post('/api/documents/ingest', (req, res) => {
  const body = req.body || {};
  if (!body.companyTicker || !body.rawText) {
    res.status(400).json({ error: 'companyTicker and rawText are required.' });
    return;
  }
  const db = loadDb();
  const result = ingestDocument(db, {
    companyTicker: String(body.companyTicker).toUpperCase(),
    docType: body.docType || 'corporate_announcement',
    title: String(body.title || 'Uploaded Document'),
    publisher: String(body.publisher || 'User Submission'),
    sourceUrl: String(body.sourceUrl || 'user://upload'),
    sourceType: body.sourceType === 'primary' ? 'primary' : 'secondary',
    publishedAt: body.publishedAt || null,
    reportingPeriod: body.reportingPeriod || null,
    pageOrSection: String(body.pageOrSection || 'Full Text'),
    rawText: String(body.rawText),
    category: body.category || 'announcement',
  });
  saveDb(db);
  res.json(result);
});

app.post('/api/shocks/inject', async (req, res) => {
  try {
    const body = req.body || {};
    if (!body.ticker || !body.headline || !body.content) {
      res
        .status(400)
        .json({ error: 'ticker, headline, and content are required.' });
      return;
    }
    const db = loadDb();
    const result = await processLiveMarketShock(db, {
      ticker: String(body.ticker).toUpperCase(),
      headline: String(body.headline),
      content: String(body.content),
      publisher: String(body.publisher || 'External Feed'),
      sourceUrl: String(body.sourceUrl || 'shock://live-feed'),
      isPrimaryOfficialSource: Boolean(body.isPrimaryOfficialSource),
    });
    saveDb(db);
    res.json({
      ...result,
      securityLogs: db.securityLogs.slice(-15).reverse(),
    });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Shock evaluation failed',
    });
  }
});

app.get('/api/shocks', (_req, res) => {
  const db = loadDb();
  res.json({
    shocks: [...db.shockEvents].reverse(),
    securityLogs: [...db.securityLogs].reverse(),
  });
});

app.get('/api/forecasts', (req, res) => {
  const db = loadDb();
  const ticker = req.query.ticker
    ? String(req.query.ticker).toUpperCase()
    : undefined;
  const validation = evaluateExpiredForecasts(db);
  saveDb(db);
  const forecasts = ticker
    ? db.forecasts.filter((f) => f.ticker === ticker)
    : db.forecasts;
  res.json({
    forecasts: [...forecasts].reverse(),
    evaluations: [...db.forecastEvaluations].reverse(),
    validationSummary: validation.summary,
  });
});

app.get('/api/portfolio', (_req, res) => {
  const db = loadDb();
  const portfolio = recalculatePortfolioValuations(db);
  const risk = evaluatePortfolioRisk(db);
  saveDb(db);
  res.json({ portfolio, risk });
});

app.post('/api/portfolio/trade', (req, res) => {
  const body = req.body || {};
  if (!body.ticker || !body.side || !body.quantity) {
    res.status(400).json({ error: 'ticker, side, and quantity are required.' });
    return;
  }
  const db = loadDb();
  const result = executeSimulatedTrade(db, {
    ticker: String(body.ticker).toUpperCase(),
    side: body.side === 'SELL' ? 'SELL' : 'BUY',
    quantity: Number(body.quantity),
    price: body.price ? Number(body.price) : undefined,
    thesis: String(body.thesis || 'Research-backed simulated trade'),
    linkedRunId: body.linkedRunId,
    linkedForecastId: body.linkedForecastId,
  });
  saveDb(db);
  const risk = evaluatePortfolioRisk(db);
  res.status(result.ok ? 200 : 400).json({ ...result, risk });
});

app.post('/api/portfolio/reset', (req, res) => {
  const db = loadDb();
  const fresh = createEmptyDb().portfolio;
  const cap = Number(req.body?.initialCapital);
  if (Number.isFinite(cap) && cap >= 10000) {
    fresh.initialCapital = cap;
    fresh.cash = cap;
    fresh.peakValue = cap;
    fresh.snapshots[0].totalValue = cap;
    fresh.snapshots[0].cash = cap;
  }
  db.portfolio = fresh;
  saveDb(db);
  const risk = evaluatePortfolioRisk(db);
  res.json({ portfolio: db.portfolio, risk });
});

// Serve built frontend in production if dist/ exists
const distDir = path.resolve(process.cwd(), 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

const PORT = Number(process.env.API_PORT || 3001);
if (!process.env.VERCEL) {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Arc Research Desk API] listening on http://localhost:${PORT}`);
  });
}

export default app;
