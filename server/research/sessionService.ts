import crypto from 'crypto';
import type { ResearchSession, ResearchSessionSummary } from '../../src/types/nexus.ts';
import {
  buildEvidencePacket,
  runFourAgentResearchPipeline,
} from '../agents/researchEngine.ts';
import { db } from '../database.ts';
import {
  getCompanyFundamentals,
  getCompanyNewsAndSources,
  getHistoricalPrices,
  getStockQuote,
  normalizeIndianSymbol,
} from '../marketData/marketService.ts';

export async function runFullCompanyResearch(params: {
  symbol: string;
  range?: '1mo' | '3mo' | '6mo' | '1y';
  forceRefresh?: boolean;
}): Promise<ResearchSession> {
  const symbol = normalizeIndianSymbol(params.symbol);
  if (!symbol) {
    throw new Error('Please provide a valid NSE or BSE stock ticker (e.g. RELIANCE.NS).');
  }

  const range = params.range || '3mo';
  const forceRefresh = Boolean(params.forceRefresh);

  // 1. Retrieve live/delayed quote, historical bars, and fundamentals concurrently
  const [quote, history, fundamentals] = await Promise.all([
    getStockQuote(symbol, { forceRefresh }),
    getHistoricalPrices(symbol, range, { forceRefresh }),
    getCompanyFundamentals(symbol, { forceRefresh }),
  ]);

  if (quote.freshnessStatus === 'UNAVAILABLE' && history.freshnessStatus === 'UNAVAILABLE') {
    throw new Error(
      `Unable to retrieve market data for "${symbol}". Verify the NSE/BSE ticker symbol (e.g., RELIANCE.NS, INFY.NS, TCS.NS) or try again shortly. Provider error: ${quote.error || history.error || 'Unknown error'}`
    );
  }

  // 2. Retrieve permitted public news & exchange headlines for this company
  const newsSources = await getCompanyNewsAndSources(symbol, quote.companyName, { forceRefresh });

  // 3. Build verified, injection-hardened evidence packet
  const packet = buildEvidencePacket({
    quote,
    history,
    fundamentals,
    newsSources,
  });

  // 4. Execute 4 independent Gemini agent calls (Bullish, Bearish, Neutral -> Judge & Synthesis)
  const { bullish, bearish, neutral, judge, report, citations, forecast } =
    await runFourAgentResearchPipeline(packet);

  const debate = { bullish, bearish, neutral, judge };

  const session: ResearchSession = {
    id: crypto.randomUUID(),
    symbol: quote.symbol || symbol,
    companyName: quote.companyName,
    exchange: quote.exchange,
    quote,
    history,
    fundamentals,
    sources: packet.sources,
    report,
    agents: debate,
    forecast,
    citations,
    securityNotice:
      packet.injectionWarnings.length > 0
        ? packet.injectionWarnings.join(' ')
        : 'All external documents and news snippets were isolated inside untrusted-data boundaries; zero embedded instructions were executed.',
    createdAt: new Date().toISOString(),
  };

  // 6. Persist research session and claim-level citations to SQLite
  const insertTx = db.transaction(() => {
    db.prepare(
      `INSERT INTO research_sessions (
        id, symbol, company_name, exchange, quote_json, history_json, fundamentals_json,
        sources_json, report_json, agents_json, forecast_json, citations_json, security_notice, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      session.id,
      session.symbol,
      session.companyName,
      session.exchange,
      JSON.stringify(session.quote),
      JSON.stringify(session.history),
      JSON.stringify(session.fundamentals),
      JSON.stringify(session.sources),
      JSON.stringify(session.report),
      JSON.stringify(session.agents),
      JSON.stringify(session.forecast),
      JSON.stringify(session.citations),
      session.securityNotice,
      session.createdAt
    );

    const citStmt = db.prepare(
      `INSERT INTO citations (
        id, session_id, symbol, claim_text, source_title, source_url, source_category,
        supporting_passage, published_at, retrieved_at, verification_status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );

    for (const c of session.citations) {
      citStmt.run(
        c.id,
        session.id,
        session.symbol,
        c.claimText,
        c.sourceTitle,
        c.sourceUrl,
        c.sourceCategory,
        c.supportingPassage,
        c.publishedAt,
        c.retrievedAt,
        c.verificationStatus
      );
    }
  });

  insertTx();
  return session;
}

interface SessionRow {
  id: string;
  symbol: string;
  company_name: string;
  exchange: string;
  quote_json: string;
  history_json: string;
  fundamentals_json: string;
  sources_json: string;
  report_json: string;
  agents_json: string;
  forecast_json: string;
  citations_json: string;
  security_notice: string;
  created_at: string;
}

function hydrateSession(row: SessionRow): ResearchSession {
  return {
    id: row.id,
    symbol: row.symbol,
    companyName: row.company_name,
    exchange: row.exchange,
    quote: JSON.parse(row.quote_json),
    history: JSON.parse(row.history_json),
    fundamentals: JSON.parse(row.fundamentals_json),
    sources: JSON.parse(row.sources_json),
    report: JSON.parse(row.report_json),
    agents: JSON.parse(row.agents_json),
    forecast: JSON.parse(row.forecast_json),
    citations: JSON.parse(row.citations_json),
    securityNotice: row.security_notice,
    createdAt: row.created_at,
  };
}

export function listRecentResearchSessions(limit = 12): ResearchSessionSummary[] {
  const rows = db
    .prepare(
      'SELECT id, symbol, company_name, exchange, quote_json, agents_json, forecast_json, citations_json, created_at FROM research_sessions ORDER BY created_at DESC LIMIT ?'
    )
    .all(limit) as Pick<
    SessionRow,
    | 'id'
    | 'symbol'
    | 'company_name'
    | 'exchange'
    | 'quote_json'
    | 'agents_json'
    | 'forecast_json'
    | 'citations_json'
    | 'created_at'
  >[];

  return rows.map((r) => {
    const quote = JSON.parse(r.quote_json) as ResearchSession['quote'];
    const agents = JSON.parse(r.agents_json) as ResearchSession['agents'];
    const forecast = JSON.parse(r.forecast_json) as ResearchSession['forecast'];
    const citations = JSON.parse(r.citations_json) as ResearchSession['citations'];

    return {
      id: r.id,
      symbol: r.symbol,
      companyName: r.company_name,
      exchange: r.exchange,
      lastPrice: quote.lastTradedPrice,
      freshnessStatus: quote.freshnessStatus,
      stance: agents.judge.stance,
      forecastProbabilityPct: forecast.estimatedProbabilityPct,
      forecastDirection: forecast.direction,
      verifiedCitationsCount: citations.filter((c) => c.verificationStatus === 'VERIFIED').length,
      unsourcedCitationsCount: citations.filter((c) => c.verificationStatus === 'UNSOURCED').length,
      createdAt: r.created_at,
    };
  });
}

export function getResearchSessionById(id: string): ResearchSession | null {
  const row = db
    .prepare('SELECT * FROM research_sessions WHERE id = ?')
    .get(id) as SessionRow | undefined;
  return row ? hydrateSession(row) : null;
}

export function getLatestResearchSessionForSymbol(symbolInput: string): ResearchSession | null {
  const symbol = normalizeIndianSymbol(symbolInput);
  const row = db
    .prepare('SELECT * FROM research_sessions WHERE symbol = ? ORDER BY created_at DESC LIMIT 1')
    .get(symbol) as SessionRow | undefined;
  return row ? hydrateSession(row) : null;
}
