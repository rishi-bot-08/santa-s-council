import { Router, type Request, type Response } from 'express';
import { z } from 'zod';
import { CONFIG, isGeminiConfigured } from '../config.ts';
import { db } from '../database.ts';
import {
  getCompanyFundamentals,
  getCompanyNewsAndSources,
  getHistoricalPrices,
  getIndicesOverview,
  getStockQuote,
  normalizeIndianSymbol,
  searchIndianStocks,
} from '../marketData/marketService.ts';
import {
  addSimulatedPosition,
  closeSimulatedPosition,
  getPaperPortfolioState,
  updatePortfolioSettings,
} from '../portfolio/portfolioService.ts';
import {
  getLatestResearchSessionForSymbol,
  getResearchSessionById,
  listRecentResearchSessions,
  runFullCompanyResearch,
} from '../research/sessionService.ts';
import {
  getShockSimulationHistory,
  runMarketShockSimulation,
} from '../shockSimulator/shockService.ts';
import {
  analyzeClaimOrDocument,
  getRecentManipulationScans,
} from '../verification/manipulationService.ts';

export const apiRouter = Router();

function formatSafeError(err: unknown): { status: number; message: string } {
  const msg = err instanceof Error ? err.message : 'Unexpected server error';
  if (msg.includes('GEMINI_API_KEY') || msg.includes('API_KEY_INVALID') || msg.includes('403')) {
    return {
      status: 400,
      message: 'Gemini API key is missing or invalid. Configure GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
    return {
      status: 429,
      message: 'Rate limit reached with upstream AI or market provider. Please wait briefly and retry.',
    };
  }
  if (msg.includes('503') || msg.includes('UNAVAILABLE') || msg.includes('high demand')) {
    return {
      status: 503,
      message: 'The AI reasoning service is temporarily experiencing high demand. Please retry in a few seconds.',
    };
  }
  if (msg.includes('No baseline research session') || msg.includes('Insufficient virtual cash') || msg.includes('Cannot simulate entry')) {
    return { status: 400, message: msg };
  }
  return { status: 500, message: msg };
}

apiRouter.get('/health', (_req: Request, res: Response) => {
  try {
    db.prepare('SELECT 1').get();
    const fallbacks = [
      CONFIG.twelveDataApiKey ? 'Twelve Data' : null,
      CONFIG.alphaVantageApiKey ? 'Alpha Vantage' : null,
    ].filter(Boolean);
    res.json({
      ok: true,
      geminiConfigured: isGeminiConfigured(),
      geminiModel: CONFIG.geminiModel,
      database: 'SQLite connected',
      marketProvider: `Yahoo Finance Crumbless (NSE/BSE) + Google News RSS${fallbacks.length ? ` + ${fallbacks.join(' / ')}` : ''}`,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    const safe = formatSafeError(err);
    res.status(safe.status).json({ ok: false, error: safe.message });
  }
});

// --- MODULE 1: MARKET OVERVIEW & SEARCH ---

apiRouter.get('/market/indices', async (req: Request, res: Response) => {
  try {
    const forceRefresh = req.query.force === 'true';
    const indices = await getIndicesOverview({ forceRefresh });
    res.json({
      indices,
      retrievedAt: new Date().toISOString(),
    });
  } catch (err) {
    const safe = formatSafeError(err);
    res.status(safe.status).json({ error: safe.message });
  }
});

apiRouter.get('/market/search', async (req: Request, res: Response) => {
  try {
    const q = String(req.query.q || '').trim();
    if (!q) {
      res.json({ results: [] });
      return;
    }
    const results = await searchIndianStocks(q);
    res.json({ results });
  } catch (err) {
    const safe = formatSafeError(err);
    res.status(safe.status).json({ error: safe.message });
  }
});

apiRouter.get('/market/company/:symbol', async (req: Request, res: Response) => {
  try {
    const rawSymbol = String(req.params.symbol || '');
    const symbol = normalizeIndianSymbol(rawSymbol);
    const rangeParam = String(req.query.range || '3mo');
    const range = (['1mo', '3mo', '6mo', '1y'].includes(rangeParam)
      ? rangeParam
      : '3mo') as '1mo' | '3mo' | '6mo' | '1y';
    const forceRefresh = req.query.force === 'true';

    const [quote, history, fundamentals] = await Promise.all([
      getStockQuote(symbol, { forceRefresh }),
      getHistoricalPrices(symbol, range, { forceRefresh }),
      getCompanyFundamentals(symbol, { forceRefresh }),
    ]);

    const news = await getCompanyNewsAndSources(symbol, quote.companyName, { forceRefresh });

    res.json({
      quote,
      history,
      fundamentals,
      news,
    });
  } catch (err) {
    const safe = formatSafeError(err);
    res.status(safe.status).json({ error: safe.message });
  }
});

// --- MODULES 2, 3, 4, 5: RESEARCH, MULTI-AGENT DEBATE, FORECAST, CITATIONS ---

const runResearchSchema = z.object({
  symbol: z.string().min(1).max(32),
  range: z.enum(['1mo', '3mo', '6mo', '1y']).optional(),
  forceRefresh: z.boolean().optional(),
});

apiRouter.post('/research/run', async (req: Request, res: Response) => {
  const parsed = runResearchSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid research request payload.' });
    return;
  }

  try {
    const session = await runFullCompanyResearch(parsed.data);
    res.json({ session });
  } catch (err) {
    console.error('Research execution error:', err);
    const safe = formatSafeError(err);
    res.status(safe.status).json({ error: safe.message });
  }
});

apiRouter.get('/research/sessions', (_req: Request, res: Response) => {
  try {
    const sessions = listRecentResearchSessions(15);
    res.json({ sessions });
  } catch (err) {
    const safe = formatSafeError(err);
    res.status(safe.status).json({ error: safe.message });
  }
});

apiRouter.get('/research/sessions/latest/:symbol', (req: Request, res: Response) => {
  try {
    const session = getLatestResearchSessionForSymbol(String(req.params.symbol || ''));
    if (!session) {
      res.status(404).json({ error: 'No stored research session for this ticker yet.' });
      return;
    }
    res.json({ session });
  } catch (err) {
    const safe = formatSafeError(err);
    res.status(safe.status).json({ error: safe.message });
  }
});

apiRouter.get('/research/sessions/:id', (req: Request, res: Response) => {
  try {
    const session = getResearchSessionById(String(req.params.id || ''));
    if (!session) {
      res.status(404).json({ error: 'Research session not found.' });
      return;
    }
    res.json({ session });
  } catch (err) {
    const safe = formatSafeError(err);
    res.status(safe.status).json({ error: safe.message });
  }
});

// --- MODULE 6: MANIPULATION DETECTOR ---

const detectorScanSchema = z.object({
  text: z.string().min(5).max(15000),
  symbol: z.string().max(32).optional(),
});

apiRouter.post('/detector/scan', async (req: Request, res: Response) => {
  const parsed = detectorScanSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please provide at least 5 characters of claim or document text to verify.' });
    return;
  }

  try {
    const result = await analyzeClaimOrDocument(parsed.data);
    res.json({ result });
  } catch (err) {
    console.error('Detector scan error:', err);
    const safe = formatSafeError(err);
    res.status(safe.status).json({ error: safe.message });
  }
});

apiRouter.get('/detector/history', (_req: Request, res: Response) => {
  try {
    const scans = getRecentManipulationScans(15);
    res.json({ scans });
  } catch (err) {
    const safe = formatSafeError(err);
    res.status(safe.status).json({ error: safe.message });
  }
});

// --- MODULE 7: PAPER PORTFOLIO ---

apiRouter.get('/portfolio', async (req: Request, res: Response) => {
  try {
    const forceRefresh = req.query.force === 'true';
    const portfolio = await getPaperPortfolioState({ forceRefresh });
    res.json({ portfolio });
  } catch (err) {
    const safe = formatSafeError(err);
    res.status(safe.status).json({ error: safe.message });
  }
});

const addPositionSchema = z.object({
  symbol: z.string().min(1).max(32),
  allocationInr: z.number().positive().max(1_000_000_000),
});

apiRouter.post('/portfolio/positions', async (req: Request, res: Response) => {
  const parsed = addPositionSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Provide a valid stock symbol and positive INR allocation.' });
    return;
  }

  try {
    const portfolio = await addSimulatedPosition(parsed.data);
    res.json({ portfolio });
  } catch (err) {
    const safe = formatSafeError(err);
    res.status(safe.status).json({ error: safe.message });
  }
});

apiRouter.delete('/portfolio/positions/:symbol', async (req: Request, res: Response) => {
  try {
    const portfolio = await closeSimulatedPosition(String(req.params.symbol || ''));
    res.json({ portfolio });
  } catch (err) {
    const safe = formatSafeError(err);
    res.status(safe.status).json({ error: safe.message });
  }
});

const updatePortfolioSchema = z.object({
  startingCapital: z.number().min(10000).max(1_000_000_000).optional(),
  maxPositionPct: z.number().min(5).max(100).optional(),
  maxSectorPct: z.number().min(10).max(100).optional(),
  maxDrawdownPct: z.number().min(2).max(80).optional(),
  resetPortfolio: z.boolean().optional(),
});

apiRouter.put('/portfolio/settings', async (req: Request, res: Response) => {
  const parsed = updatePortfolioSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid portfolio risk limit configuration.' });
    return;
  }

  try {
    const portfolio = await updatePortfolioSettings(parsed.data);
    res.json({ portfolio });
  } catch (err) {
    const safe = formatSafeError(err);
    res.status(safe.status).json({ error: safe.message });
  }
});

// --- MODULE 8: MARKET SHOCK SIMULATOR ---

const shockSchema = z.object({
  symbol: z.string().min(1).max(32),
  scenarioType: z.enum(['REAL_SHOCK', 'FAKE_SHOCK', 'POISONED_DOCUMENT', 'CUSTOM']),
  eventTitle: z.string().min(3).max(240),
  eventDescription: z.string().min(10).max(15000),
  eventCategory: z.string().min(2).max(80),
  eventSourceUrl: z.string().max(500).optional(),
  isHypothetical: z.boolean().default(true),
});

apiRouter.post('/shock/simulate', async (req: Request, res: Response) => {
  const parsed = shockSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid market shock payload. Provide title, description, and category.' });
    return;
  }

  try {
    const simulation = await runMarketShockSimulation(parsed.data);
    res.json({ simulation });
  } catch (err) {
    console.error('Shock simulation error:', err);
    const safe = formatSafeError(err);
    res.status(safe.status).json({ error: safe.message });
  }
});

apiRouter.get('/shock/history', (req: Request, res: Response) => {
  try {
    const symbol = req.query.symbol ? String(req.query.symbol) : undefined;
    const simulations = getShockSimulationHistory(symbol);
    res.json({ simulations });
  } catch (err) {
    const safe = formatSafeError(err);
    res.status(safe.status).json({ error: safe.message });
  }
});
