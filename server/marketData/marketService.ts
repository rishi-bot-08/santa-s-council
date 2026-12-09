import YahooFinance from 'yahoo-finance2';
import { XMLParser } from 'fast-xml-parser';
import { CONFIG } from '../config.ts';
import { db } from '../database.ts';
import type {
  CompanyFundamentals,
  FreshnessStatus,
  HistoricalBar,
  HistoricalSeries,
  HistoricalStats,
  MarketQuote,
  SearchSuggestion,
  SourceCategory,
  SourceDocument,
} from '../../src/types/nexus.ts';
import { isSafePublicHttpUrl, scanAndSanitizeUntrustedText } from '../security/sanitizer.ts';

const yf = new YahooFinance({
  suppressNotices: ['yahooSurvey'],
});

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  trimValues: true,
});

const USER_AGENTS = [
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
];

const YAHOO_HOSTS = ['query2.finance.yahoo.com', 'query1.finance.yahoo.com'];

interface MemoryCacheEntry<T> {
  value: T;
  fetchedAt: number;
  expiresAt: number;
}

const memoryCache = new Map<string, MemoryCacheEntry<unknown>>();
const inFlightRequests = new Map<string, Promise<unknown>>();

// Crumb circuit breaker: if Yahoo crumb endpoint returns 429 on Render, pause crumb-dependent calls for 5 minutes
let crumbBlockedUntil = 0;

// Gentle request pacer so simultaneous dashboard requests do not burst Yahoo Finance
let pacerChain: Promise<void> = Promise.resolve();
let lastYahooCallAt = 0;

function paceYahooRequest(minGapMs = 180): Promise<void> {
  pacerChain = pacerChain.then(async () => {
    const elapsed = Date.now() - lastYahooCallAt;
    if (elapsed < minGapMs) {
      await new Promise((r) => setTimeout(r, minGapMs - elapsed));
    }
    lastYahooCallAt = Date.now();
  });
  return pacerChain;
}

function humanizeMarketError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err || 'Unknown provider error');
  const lower = msg.toLowerCase();
  if (lower.includes('crumb') || lower.includes('429') || lower.includes('too many requests')) {
    return 'Market data provider is temporarily rate-limiting requests (HTTP 429). Please retry in a moment.';
  }
  if (lower.includes('timeout') || lower.includes('aborted')) {
    return 'Market data provider timed out. Please retry shortly.';
  }
  return msg;
}

function readCache<T>(key: string): { value: T; isFresh: boolean; fetchedAt: number } | null {
  const now = Date.now();
  const mem = memoryCache.get(key) as MemoryCacheEntry<T> | undefined;
  if (mem) {
    return {
      value: mem.value,
      isFresh: mem.expiresAt > now,
      fetchedAt: mem.fetchedAt,
    };
  }

  try {
    const row = db
      .prepare('SELECT payload_json, fetched_at, expires_at FROM market_cache WHERE cache_key = ?')
      .get(key) as { payload_json: string; fetched_at: number; expires_at: number } | undefined;

    if (!row) return null;
    const parsed = JSON.parse(row.payload_json) as T;
    memoryCache.set(key, {
      value: parsed,
      fetchedAt: row.fetched_at,
      expiresAt: row.expires_at,
    });
    return {
      value: parsed,
      isFresh: row.expires_at > now,
      fetchedAt: row.fetched_at,
    };
  } catch {
    return null;
  }
}

function writeCache<T>(key: string, value: T, ttlMs: number): void {
  const now = Date.now();
  const expiresAt = now + ttlMs;
  memoryCache.set(key, { value, fetchedAt: now, expiresAt });
  try {
    db.prepare(
      `INSERT INTO market_cache (cache_key, payload_json, fetched_at, expires_at)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(cache_key) DO UPDATE SET
         payload_json = excluded.payload_json,
         fetched_at = excluded.fetched_at,
         expires_at = excluded.expires_at`
    ).run(key, JSON.stringify(value), now, expiresAt);
  } catch (err) {
    console.warn('SQLite cache write warning:', err instanceof Error ? err.message : err);
  }
}

function coalesce<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const existing = inFlightRequests.get(key) as Promise<T> | undefined;
  if (existing) return existing;
  const p = fn().finally(() => {
    inFlightRequests.delete(key);
  });
  inFlightRequests.set(key, p);
  return p;
}

export function normalizeIndianSymbol(rawSymbol: string): string {
  const cleaned = rawSymbol.trim().toUpperCase();
  if (!cleaned) return '';
  if (
    cleaned.startsWith('^') ||
    cleaned.endsWith('.NS') ||
    cleaned.endsWith('.BO') ||
    cleaned.includes('.')
  ) {
    return cleaned;
  }
  return `${cleaned}.NS`;
}

function classifyExchange(symbol: string, fullExchangeName?: string): string {
  if (symbol === '^NSEI' || symbol === '^NSEBANK' || symbol === '^INDIAVIX') return 'NSE Index';
  if (symbol === '^BSESN') return 'BSE Index';
  if (symbol.endsWith('.BO')) return 'BSE';
  if (symbol.endsWith('.NS')) return 'NSE';
  return fullExchangeName || 'NSE';
}

function determineFreshness(
  delayBy: number | undefined,
  marketState: string | undefined,
  hasPrice: boolean,
  providerLabel = 'Yahoo Finance (NSE/BSE)'
): { status: FreshnessStatus; delayMinutes: number | null; note: string } {
  if (!hasPrice) {
    return {
      status: 'UNAVAILABLE',
      delayMinutes: null,
      note: 'Market price unavailable from provider.',
    };
  }

  const delayMins = typeof delayBy === 'number' ? delayBy : null;

  if (marketState === 'REGULAR') {
    if (delayMins === 0) {
      return {
        status: 'LIVE',
        delayMinutes: 0,
        note: `Real-time market session quote reported by ${providerLabel}.`,
      };
    }
    return {
      status: 'DELAYED',
      delayMinutes: delayMins ?? 15,
      note: `Exchange quote delayed by ${delayMins ?? 15} minutes (${providerLabel}).`,
    };
  }

  if (delayMins !== null && delayMins > 0) {
    return {
      status: 'DELAYED',
      delayMinutes: delayMins,
      note: `Market ${marketState ? marketState.toLowerCase() : 'session'} · ${delayMins}m exchange feed delay (${providerLabel}).`,
    };
  }

  return {
    status: 'HISTORICAL',
    delayMinutes: delayMins,
    note: `Latest closing session data (market state: ${marketState || 'CLOSED'} · ${providerLabel}).`,
  };
}

interface YahooChartApiResponse {
  chart?: {
    result?: Array<{
      meta?: {
        currency?: string;
        symbol?: string;
        exchangeName?: string;
        fullExchangeName?: string;
        longName?: string;
        shortName?: string;
        regularMarketPrice?: number;
        chartPreviousClose?: number;
        previousClose?: number;
        regularMarketPreviousClose?: number;
        regularMarketDayHigh?: number;
        regularMarketDayLow?: number;
        regularMarketVolume?: number;
        fiftyTwoWeekHigh?: number;
        fiftyTwoWeekLow?: number;
        regularMarketTime?: number;
        exchangeDataDelayedBy?: number;
        marketState?: string;
      };
      timestamp?: number[];
      indicators?: {
        quote?: Array<{
          open?: Array<number | null>;
          high?: Array<number | null>;
          low?: Array<number | null>;
          close?: Array<number | null>;
          volume?: Array<number | null>;
        }>;
      };
    }>;
    error?: { code?: string; description?: string } | null;
  };
}

/**
 * Direct crumbless Yahoo Finance JSON fetcher with host rotation, backoff, and request pacing.
 * Bypasses the /v1/test/getcrumb endpoint that frequently triggers HTTP 429 on cloud hosts like Render.
 */
async function fetchYahooJsonWithRetry<T>(pathAndQuery: string, attempts = 3): Promise<T> {
  let lastError: unknown;

  for (let i = 0; i < attempts; i++) {
    const host = YAHOO_HOSTS[i % YAHOO_HOSTS.length];
    const ua = USER_AGENTS[i % USER_AGENTS.length];
    const url = `https://${host}${pathAndQuery}`;

    try {
      await paceYahooRequest(180);
      const res = await fetch(url, {
        headers: {
          'User-Agent': ua,
          Accept: 'application/json,text/plain,*/*',
          'Accept-Language': 'en-IN,en-US;q=0.9,en;q=0.8',
          Referer: 'https://finance.yahoo.com/',
        },
        signal: AbortSignal.timeout(9000),
      });

      if (res.status === 404 || res.status === 400) {
        const err = new Error('Ticker symbol not found on exchange.') as Error & { noRetry?: boolean };
        err.noRetry = true;
        throw err;
      }
      if (res.status === 429 || res.status >= 500) {
        throw new Error(`Yahoo Finance HTTP ${res.status}`);
      }
      if (!res.ok) {
        throw new Error(`Yahoo Finance HTTP ${res.status} (${res.statusText})`);
      }

      return (await res.json()) as T;
    } catch (err) {
      lastError = err;
      if ((err as { noRetry?: boolean })?.noRetry) {
        throw err;
      }
      if (i < attempts - 1) {
        const jitter = Math.floor(Math.random() * 350);
        await new Promise((r) => setTimeout(r, 900 * 2 ** i + jitter));
      }
    }
  }

  throw lastError instanceof Error ? lastError : new Error('Yahoo Finance request failed');
}

function toTwelveDataSymbol(symbol: string): string | null {
  if (symbol.startsWith('^')) return null;
  if (symbol.endsWith('.NS')) return `${symbol.slice(0, -3)}:NSE`;
  if (symbol.endsWith('.BO')) return `${symbol.slice(0, -3)}:BSE`;
  return symbol;
}

function toAlphaVantageSymbol(symbol: string): string | null {
  if (symbol.startsWith('^')) return null;
  if (symbol.endsWith('.NS') || symbol.endsWith('.BO')) {
    return `${symbol.slice(0, -3)}.BSE`;
  }
  return symbol;
}

async function fetchQuoteFromTwelveData(symbol: string): Promise<MarketQuote | null> {
  if (!CONFIG.twelveDataApiKey) return null;
  const tdSymbol = toTwelveDataSymbol(symbol);
  if (!tdSymbol) return null;

  const retrievalTimestamp = new Date().toISOString();
  const url = `https://api.twelvedata.com/quote?symbol=${encodeURIComponent(tdSymbol)}&apikey=${encodeURIComponent(CONFIG.twelveDataApiKey)}`;

  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) return null;
    const data = (await res.json()) as Record<string, unknown>;
    if (data.status === 'error' || !data.close) return null;

    const price = Number(data.close);
    const prevClose = data.previous_close ? Number(data.previous_close) : null;
    if (!Number.isFinite(price)) return null;

    const change =
      data.change !== undefined && Number.isFinite(Number(data.change))
        ? Number(data.change)
        : prevClose !== null
          ? Number((price - prevClose).toFixed(2))
          : null;
    const changePct =
      data.percent_change !== undefined && Number.isFinite(Number(data.percent_change))
        ? Number(data.percent_change)
        : change !== null && prevClose
          ? Number(((change / prevClose) * 100).toFixed(2))
          : null;

    const isMarketOpen = Boolean(data.is_market_open);
    const freshness = determineFreshness(
      isMarketOpen ? 15 : undefined,
      isMarketOpen ? 'REGULAR' : 'CLOSED',
      true,
      'Twelve Data'
    );

    const tsStr = typeof data.datetime === 'string' ? data.datetime : null;
    const marketTs = tsStr && !Number.isNaN(Date.parse(tsStr)) ? new Date(tsStr).toISOString() : null;

    return {
      symbol,
      companyName: (typeof data.name === 'string' && data.name) || symbol,
      exchange: classifyExchange(symbol, typeof data.exchange === 'string' ? data.exchange : undefined),
      currency: (typeof data.currency === 'string' && data.currency) || 'INR',
      lastTradedPrice: price,
      previousClose: prevClose,
      change,
      changePercent: changePct,
      volume: data.volume && Number.isFinite(Number(data.volume)) ? Number(data.volume) : null,
      dayHigh: data.high && Number.isFinite(Number(data.high)) ? Number(data.high) : null,
      dayLow: data.low && Number.isFinite(Number(data.low)) ? Number(data.low) : null,
      fiftyTwoWeekHigh:
        typeof (data.fifty_two_week as Record<string, unknown> | undefined)?.high === 'string'
          ? Number((data.fifty_two_week as Record<string, string>).high)
          : null,
      fiftyTwoWeekLow:
        typeof (data.fifty_two_week as Record<string, unknown> | undefined)?.low === 'string'
          ? Number((data.fifty_two_week as Record<string, string>).low)
          : null,
      marketCap: null,
      peRatio: null,
      marketState: isMarketOpen ? 'REGULAR' : 'CLOSED',
      dataProvider: 'Twelve Data',
      providerUrl: `https://twelvedata.com/`,
      marketTimestamp: marketTs,
      retrievalTimestamp,
      freshnessStatus: freshness.status,
      delayMinutes: freshness.delayMinutes,
      delayNote: freshness.note,
      error: null,
    };
  } catch {
    return null;
  }
}

async function fetchQuoteFromAlphaVantage(symbol: string): Promise<MarketQuote | null> {
  if (!CONFIG.alphaVantageApiKey) return null;
  const avSymbol = toAlphaVantageSymbol(symbol);
  if (!avSymbol) return null;

  const retrievalTimestamp = new Date().toISOString();
  const url = `https://www.alphavantage.co/query?function=GLOBAL_QUOTE&symbol=${encodeURIComponent(avSymbol)}&apikey=${encodeURIComponent(CONFIG.alphaVantageApiKey)}`;

  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) return null;
    const data = (await res.json()) as { 'Global Quote'?: Record<string, string> };
    const gq = data['Global Quote'];
    if (!gq || !gq['05. price']) return null;

    const price = Number(gq['05. price']);
    const prevClose = gq['08. previous close'] ? Number(gq['08. previous close']) : null;
    if (!Number.isFinite(price)) return null;

    const change = gq['09. change'] ? Number(gq['09. change']) : null;
    const changePctRaw = gq['10. change percent']?.replace('%', '');
    const changePct = changePctRaw ? Number(changePctRaw) : null;
    const tradingDay = gq['07. latest trading day'] || null;

    return {
      symbol,
      companyName: symbol,
      exchange: classifyExchange(symbol),
      currency: 'INR',
      lastTradedPrice: price,
      previousClose: prevClose,
      change: Number.isFinite(change) ? change : null,
      changePercent: Number.isFinite(changePct) ? changePct : null,
      volume: gq['06. volume'] ? Number(gq['06. volume']) : null,
      dayHigh: gq['03. high'] ? Number(gq['03. high']) : null,
      dayLow: gq['04. low'] ? Number(gq['04. low']) : null,
      fiftyTwoWeekHigh: null,
      fiftyTwoWeekLow: null,
      marketCap: null,
      peRatio: null,
      marketState: 'CLOSED',
      dataProvider: 'Alpha Vantage',
      providerUrl: 'https://www.alphavantage.co/',
      marketTimestamp: tradingDay ? new Date(tradingDay).toISOString() : null,
      retrievalTimestamp,
      freshnessStatus: 'HISTORICAL',
      delayMinutes: null,
      delayNote: 'Latest daily session quote via Alpha Vantage fallback.',
      error: null,
    };
  } catch {
    return null;
  }
}

function buildQuoteFromYahooChartMeta(
  symbol: string,
  meta: NonNullable<NonNullable<YahooChartApiResponse['chart']>['result']>[number]['meta'],
  barsFallback: HistoricalBar[],
  retrievalTimestamp: string
): MarketQuote {
  const lastPrice =
    typeof meta?.regularMarketPrice === 'number'
      ? meta.regularMarketPrice
      : barsFallback.at(-1)?.close ?? null;
  const prevClose =
    typeof meta?.regularMarketPreviousClose === 'number'
      ? meta.regularMarketPreviousClose
      : typeof meta?.previousClose === 'number'
        ? meta.previousClose
        : typeof meta?.chartPreviousClose === 'number'
          ? meta.chartPreviousClose
          : barsFallback.length >= 2
            ? barsFallback[barsFallback.length - 2].close
            : null;

  const change =
    lastPrice !== null && prevClose !== null
      ? Number((lastPrice - prevClose).toFixed(2))
      : null;
  const changePercent =
    change !== null && prevClose
      ? Number(((change / prevClose) * 100).toFixed(2))
      : null;

  const freshness = determineFreshness(
    meta?.exchangeDataDelayedBy,
    meta?.marketState,
    lastPrice !== null
  );

  const marketTs =
    typeof meta?.regularMarketTime === 'number'
      ? new Date(meta.regularMarketTime * 1000).toISOString()
      : barsFallback.at(-1)?.date
        ? new Date(barsFallback.at(-1)!.date).toISOString()
        : null;

  return {
    symbol: meta?.symbol || symbol,
    companyName: meta?.longName || meta?.shortName || symbol,
    exchange: classifyExchange(meta?.symbol || symbol, meta?.fullExchangeName || meta?.exchangeName),
    currency: meta?.currency || 'INR',
    lastTradedPrice: lastPrice,
    previousClose: prevClose,
    change,
    changePercent,
    volume:
      typeof meta?.regularMarketVolume === 'number'
        ? meta.regularMarketVolume
        : barsFallback.at(-1)?.volume ?? null,
    dayHigh:
      typeof meta?.regularMarketDayHigh === 'number'
        ? meta.regularMarketDayHigh
        : barsFallback.at(-1)?.high ?? null,
    dayLow:
      typeof meta?.regularMarketDayLow === 'number'
        ? meta.regularMarketDayLow
        : barsFallback.at(-1)?.low ?? null,
    fiftyTwoWeekHigh: typeof meta?.fiftyTwoWeekHigh === 'number' ? meta.fiftyTwoWeekHigh : null,
    fiftyTwoWeekLow: typeof meta?.fiftyTwoWeekLow === 'number' ? meta.fiftyTwoWeekLow : null,
    marketCap: null,
    peRatio: null,
    marketState: meta?.marketState ?? null,
    dataProvider: 'Yahoo Finance (NSE/BSE)',
    providerUrl: `https://finance.yahoo.com/quote/${encodeURIComponent(meta?.symbol || symbol)}`,
    marketTimestamp: marketTs,
    retrievalTimestamp,
    freshnessStatus: freshness.status,
    delayMinutes: freshness.delayMinutes,
    delayNote: freshness.note,
    error: null,
  };
}

function parseYahooChartBars(
  result: NonNullable<NonNullable<YahooChartApiResponse['chart']>['result']>[number]
): HistoricalBar[] {
  const timestamps = result.timestamp || [];
  const q = result.indicators?.quote?.[0];
  if (!q || timestamps.length === 0) return [];

  const bars: HistoricalBar[] = [];
  for (let i = 0; i < timestamps.length; i++) {
    const c = q.close?.[i];
    if (typeof c !== 'number' || !Number.isFinite(c)) continue;
    bars.push({
      date: new Date(timestamps[i] * 1000).toISOString().slice(0, 10),
      open: typeof q.open?.[i] === 'number' ? Number(q.open[i]!.toFixed(2)) : null,
      high: typeof q.high?.[i] === 'number' ? Number(q.high[i]!.toFixed(2)) : null,
      low: typeof q.low?.[i] === 'number' ? Number(q.low[i]!.toFixed(2)) : null,
      close: Number(c.toFixed(2)),
      volume: typeof q.volume?.[i] === 'number' ? q.volume[i]! : null,
    });
  }
  return bars;
}

export async function getStockQuote(
  rawSymbol: string,
  options?: { forceRefresh?: boolean }
): Promise<MarketQuote> {
  const symbol = normalizeIndianSymbol(rawSymbol);
  const retrievalTimestamp = new Date().toISOString();

  if (!symbol) {
    return {
      symbol: '',
      companyName: 'Unknown',
      exchange: 'NSE',
      currency: 'INR',
      lastTradedPrice: null,
      previousClose: null,
      change: null,
      changePercent: null,
      volume: null,
      dayHigh: null,
      dayLow: null,
      fiftyTwoWeekHigh: null,
      fiftyTwoWeekLow: null,
      marketCap: null,
      peRatio: null,
      marketState: null,
      dataProvider: 'Yahoo Finance (NSE/BSE)',
      providerUrl: 'https://finance.yahoo.com/',
      marketTimestamp: null,
      retrievalTimestamp,
      freshnessStatus: 'UNAVAILABLE',
      delayMinutes: null,
      delayNote: 'No ticker symbol provided.',
      error: 'Invalid or empty ticker symbol.',
    };
  }

  const cacheKey = `quote:${symbol}`;
  const cached = readCache<MarketQuote>(cacheKey);
  if (!options?.forceRefresh && cached?.isFresh) {
    return cached.value;
  }

  return coalesce(cacheKey, async () => {
    try {
      // Primary: Crumbless Yahoo v8 chart endpoint (zero getcrumb calls!)
      const json = await fetchYahooJsonWithRetry<YahooChartApiResponse>(
        `/v8/finance/chart/${encodeURIComponent(symbol)}?range=5d&interval=1d`
      );
      const firstResult = json.chart?.result?.[0];
      if (!firstResult || !firstResult.meta) {
        throw new Error(json.chart?.error?.description || `No active quote returned for ${symbol}`);
      }

      const barsFallback = parseYahooChartBars(firstResult);
      const quote = buildQuoteFromYahooChartMeta(
        symbol,
        firstResult.meta,
        barsFallback,
        retrievalTimestamp
      );

      if (quote.lastTradedPrice === null) {
        throw new Error(`No price returned for ${symbol}`);
      }

      writeCache(cacheKey, quote, CONFIG.quoteCacheTtlMs);
      return quote;
    } catch (yahooErr) {
      // Fallback 1: Twelve Data (if TWELVE_DATA_API_KEY configured)
      const tdQuote = await fetchQuoteFromTwelveData(symbol);
      if (tdQuote) {
        writeCache(cacheKey, tdQuote, CONFIG.quoteCacheTtlMs);
        return tdQuote;
      }

      // Fallback 2: Alpha Vantage (if ALPHA_VANTAGE_API_KEY configured)
      const avQuote = await fetchQuoteFromAlphaVantage(symbol);
      if (avQuote) {
        writeCache(cacheKey, avQuote, CONFIG.quoteCacheTtlMs);
        return avQuote;
      }

      // Fallback 3: Serve recent verified real snapshot from cache ONLY if within max stale age (< 30m)
      if (cached && Date.now() - cached.fetchedAt <= CONFIG.staleFallbackMaxAgeMs) {
        return {
          ...cached.value,
          delayNote: `${cached.value.delayNote} · Cached real snapshot (upstream temporarily busy).`,
        };
      }

      const friendlyErr = humanizeMarketError(yahooErr);
      return {
        symbol,
        companyName: symbol,
        exchange: classifyExchange(symbol),
        currency: 'INR',
        lastTradedPrice: null,
        previousClose: null,
        change: null,
        changePercent: null,
        volume: null,
        dayHigh: null,
        dayLow: null,
        fiftyTwoWeekHigh: null,
        fiftyTwoWeekLow: null,
        marketCap: null,
        peRatio: null,
        marketState: null,
        dataProvider: 'Yahoo Finance (NSE/BSE)',
        providerUrl: `https://finance.yahoo.com/quote/${encodeURIComponent(symbol)}`,
        marketTimestamp: null,
        retrievalTimestamp,
        freshnessStatus: 'UNAVAILABLE',
        delayMinutes: null,
        delayNote: 'Live market data retrieval unavailable.',
        error: friendlyErr,
      };
    }
  });
}

export async function getIndicesOverview(options?: { forceRefresh?: boolean }): Promise<MarketQuote[]> {
  const indices = ['^NSEI', '^BSESN', '^NSEBANK', '^INDIAVIX'];
  const results: MarketQuote[] = [];
  for (const idx of indices) {
    results.push(await getStockQuote(idx, options));
  }
  return results;
}

interface YahooSearchApiResponse {
  quotes?: Array<{
    symbol?: string;
    longname?: string;
    shortname?: string;
    sector?: string;
    industry?: string;
  }>;
  news?: Array<{
    title?: string;
    link?: string;
    publisher?: string;
    providerPublishTime?: number;
  }>;
}

export async function searchIndianStocks(query: string): Promise<SearchSuggestion[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const cacheKey = `search:${trimmed.toLowerCase()}`;
  const cached = readCache<SearchSuggestion[]>(cacheKey);
  if (cached?.isFresh) return cached.value;

  return coalesce(cacheKey, async () => {
    try {
      const res = await fetchYahooJsonWithRetry<YahooSearchApiResponse>(
        `/v1/finance/search?q=${encodeURIComponent(trimmed)}&quotesCount=15&newsCount=0`
      );
      const rawQuotes = res.quotes || [];

      const indianQuotes = rawQuotes
        .filter((item): item is typeof item & { symbol: string } => {
          const sym = typeof item.symbol === 'string' ? item.symbol : '';
          return sym.endsWith('.NS') || sym.endsWith('.BO');
        })
        .map((item) => ({
          symbol: item.symbol,
          name: item.longname || item.shortname || item.symbol,
          exchange: item.symbol.endsWith('.BO') ? 'BSE' : 'NSE',
          sector: item.sector || null,
          industry: item.industry || null,
        }));

      const seen = new Set<string>();
      const unique: SearchSuggestion[] = [];
      for (const q of indianQuotes) {
        if (!seen.has(q.symbol)) {
          seen.add(q.symbol);
          unique.push(q);
        }
      }
      const sliced = unique.slice(0, 10);
      if (sliced.length > 0) {
        writeCache(cacheKey, sliced, CONFIG.searchCacheTtlMs);
      }
      return sliced;
    } catch (err) {
      if (cached) return cached.value;
      console.warn('Stock search failed:', humanizeMarketError(err));
      return [];
    }
  });
}

function computeHistoricalStats(bars: HistoricalBar[]): HistoricalStats {
  const closes = bars
    .map((b) => b.close)
    .filter((v): v is number => typeof v === 'number' && Number.isFinite(v));

  if (closes.length < 2) {
    return {
      periodReturnPct: null,
      annualizedVolatilityPct: null,
      maxDrawdownPct: null,
      rangeHigh: closes[0] ?? null,
      rangeLow: closes[0] ?? null,
      sma20: null,
      sma50: null,
      avgVolume: null,
    };
  }

  const first = closes[0];
  const last = closes[closes.length - 1];
  const periodReturnPct = Number((((last - first) / first) * 100).toFixed(2));

  const dailyReturns: number[] = [];
  for (let i = 1; i < closes.length; i++) {
    if (closes[i - 1] > 0) {
      dailyReturns.push(Math.log(closes[i] / closes[i - 1]));
    }
  }

  let annualizedVolatilityPct: number | null = null;
  if (dailyReturns.length > 2) {
    const mean = dailyReturns.reduce((a, b) => a + b, 0) / dailyReturns.length;
    const variance =
      dailyReturns.reduce((sum, r) => sum + (r - mean) ** 2, 0) / (dailyReturns.length - 1);
    annualizedVolatilityPct = Number((Math.sqrt(variance) * Math.sqrt(252) * 100).toFixed(2));
  }

  let peak = closes[0];
  let maxDd = 0;
  for (const c of closes) {
    if (c > peak) peak = c;
    const dd = ((peak - c) / peak) * 100;
    if (dd > maxDd) maxDd = dd;
  }

  const highs = bars.map((b) => b.high).filter((v): v is number => typeof v === 'number');
  const lows = bars.map((b) => b.low).filter((v): v is number => typeof v === 'number');
  const vols = bars.map((b) => b.volume).filter((v): v is number => typeof v === 'number');

  const sma = (n: number): number | null => {
    if (closes.length < n) return null;
    const slice = closes.slice(-n);
    return Number((slice.reduce((a, b) => a + b, 0) / n).toFixed(2));
  };

  return {
    periodReturnPct,
    annualizedVolatilityPct,
    maxDrawdownPct: Number(maxDd.toFixed(2)),
    rangeHigh: highs.length ? Number(Math.max(...highs).toFixed(2)) : null,
    rangeLow: lows.length ? Number(Math.min(...lows).toFixed(2)) : null,
    sma20: sma(20),
    sma50: sma(50),
    avgVolume: vols.length ? Math.round(vols.reduce((a, b) => a + b, 0) / vols.length) : null,
  };
}

async function fetchHistoryFromTwelveData(
  symbol: string,
  range: '1mo' | '3mo' | '6mo' | '1y',
  retrievalTimestamp: string
): Promise<HistoricalSeries | null> {
  if (!CONFIG.twelveDataApiKey) return null;
  const tdSymbol = toTwelveDataSymbol(symbol);
  if (!tdSymbol) return null;

  const sizeMap: Record<typeof range, number> = {
    '1mo': 24,
    '3mo': 68,
    '6mo': 132,
    '1y': 260,
  };

  try {
    const url = `https://api.twelvedata.com/time_series?symbol=${encodeURIComponent(tdSymbol)}&interval=1day&outputsize=${sizeMap[range]}&apikey=${encodeURIComponent(CONFIG.twelveDataApiKey)}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(9000) });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      status?: string;
      values?: Array<{
        datetime: string;
        open: string;
        high: string;
        low: string;
        close: string;
        volume?: string;
      }>;
    };

    if (data.status === 'error' || !Array.isArray(data.values) || data.values.length === 0) {
      return null;
    }

    const bars: HistoricalBar[] = data.values
      .slice()
      .reverse()
      .map((v) => ({
        date: v.datetime.slice(0, 10),
        open: Number(Number(v.open).toFixed(2)),
        high: Number(Number(v.high).toFixed(2)),
        low: Number(Number(v.low).toFixed(2)),
        close: Number(Number(v.close).toFixed(2)),
        volume: v.volume ? Number(v.volume) : null,
      }))
      .filter((b) => Number.isFinite(b.close));

    if (bars.length === 0) return null;

    return {
      symbol,
      range,
      bars,
      stats: computeHistoricalStats(bars),
      freshnessStatus: 'HISTORICAL',
      dataProvider: 'Twelve Data Historical OHLCV',
      retrievalTimestamp,
      error: null,
    };
  } catch {
    return null;
  }
}

async function fetchHistoryFromAlphaVantage(
  symbol: string,
  range: '1mo' | '3mo' | '6mo' | '1y',
  retrievalTimestamp: string
): Promise<HistoricalSeries | null> {
  if (!CONFIG.alphaVantageApiKey) return null;
  const avSymbol = toAlphaVantageSymbol(symbol);
  if (!avSymbol) return null;

  const daysMap: Record<typeof range, number> = {
    '1mo': 32,
    '3mo': 95,
    '6mo': 185,
    '1y': 370,
  };
  const cutoff = new Date(Date.now() - daysMap[range] * 86_400_000).toISOString().slice(0, 10);

  try {
    const outputsize = range === '6mo' || range === '1y' ? 'full' : 'compact';
    const url = `https://www.alphavantage.co/query?function=TIME_SERIES_DAILY&symbol=${encodeURIComponent(avSymbol)}&outputsize=${outputsize}&apikey=${encodeURIComponent(CONFIG.alphaVantageApiKey)}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(9000) });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      'Time Series (Daily)'?: Record<string, Record<string, string>>;
    };
    const series = data['Time Series (Daily)'];
    if (!series) return null;

    const bars: HistoricalBar[] = Object.entries(series)
      .filter(([date]) => date >= cutoff)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, v]) => ({
        date,
        open: Number(Number(v['1. open']).toFixed(2)),
        high: Number(Number(v['2. high']).toFixed(2)),
        low: Number(Number(v['3. low']).toFixed(2)),
        close: Number(Number(v['4. close']).toFixed(2)),
        volume: v['5. volume'] ? Number(v['5. volume']) : null,
      }))
      .filter((b) => Number.isFinite(b.close));

    if (bars.length === 0) return null;

    return {
      symbol,
      range,
      bars,
      stats: computeHistoricalStats(bars),
      freshnessStatus: 'HISTORICAL',
      dataProvider: 'Alpha Vantage Historical OHLCV',
      retrievalTimestamp,
      error: null,
    };
  } catch {
    return null;
  }
}

export async function getHistoricalPrices(
  rawSymbol: string,
  range: '1mo' | '3mo' | '6mo' | '1y' = '3mo',
  options?: { forceRefresh?: boolean }
): Promise<HistoricalSeries> {
  const symbol = normalizeIndianSymbol(rawSymbol);
  const retrievalTimestamp = new Date().toISOString();
  const cacheKey = `history:${symbol}:${range}`;

  const cached = readCache<HistoricalSeries>(cacheKey);
  if (!options?.forceRefresh && cached?.isFresh) {
    return cached.value;
  }

  return coalesce(cacheKey, async () => {
    try {
      const json = await fetchYahooJsonWithRetry<YahooChartApiResponse>(
        `/v8/finance/chart/${encodeURIComponent(symbol)}?range=${range}&interval=1d`
      );
      const firstResult = json.chart?.result?.[0];
      if (!firstResult) {
        throw new Error(json.chart?.error?.description || `No historical data returned for ${symbol}`);
      }

      const bars = parseYahooChartBars(firstResult);
      if (bars.length === 0) {
        throw new Error(`No historical bars returned for ${symbol}`);
      }

      const result: HistoricalSeries = {
        symbol,
        range,
        bars,
        stats: computeHistoricalStats(bars),
        freshnessStatus: 'HISTORICAL',
        dataProvider: 'Yahoo Finance Historical OHLCV',
        retrievalTimestamp,
        error: null,
      };

      writeCache(cacheKey, result, CONFIG.historyCacheTtlMs);
      return result;
    } catch (yahooErr) {
      const tdHist = await fetchHistoryFromTwelveData(symbol, range, retrievalTimestamp);
      if (tdHist) {
        writeCache(cacheKey, tdHist, CONFIG.historyCacheTtlMs);
        return tdHist;
      }

      const avHist = await fetchHistoryFromAlphaVantage(symbol, range, retrievalTimestamp);
      if (avHist) {
        writeCache(cacheKey, avHist, CONFIG.historyCacheTtlMs);
        return avHist;
      }

      if (cached && Date.now() - cached.fetchedAt <= CONFIG.staleFallbackMaxAgeMs) {
        return cached.value;
      }

      return {
        symbol,
        range,
        bars: [],
        stats: {
          periodReturnPct: null,
          annualizedVolatilityPct: null,
          maxDrawdownPct: null,
          rangeHigh: null,
          rangeLow: null,
          sma20: null,
          sma50: null,
          avgVolume: null,
        },
        freshnessStatus: 'UNAVAILABLE',
        dataProvider: 'Yahoo Finance Historical OHLCV',
        retrievalTimestamp,
        error: humanizeMarketError(yahooErr),
      };
    }
  });
}

export async function getCompanyFundamentals(
  rawSymbol: string,
  options?: { forceRefresh?: boolean }
): Promise<CompanyFundamentals> {
  const symbol = normalizeIndianSymbol(rawSymbol);
  const retrievalTimestamp = new Date().toISOString();
  const cacheKey = `fundamentals:${symbol}`;

  const cached = readCache<CompanyFundamentals>(cacheKey);
  if (!options?.forceRefresh && cached?.isFresh) {
    return cached.value;
  }

  return coalesce(cacheKey, async () => {
    const sourceUrl = `https://finance.yahoo.com/quote/${encodeURIComponent(symbol)}/key-statistics`;

    // Only attempt yahoo-finance2 quoteSummary when crumb circuit breaker is closed
    if (Date.now() > crumbBlockedUntil) {
      try {
        await paceYahooRequest(200);
        const qs = await yf.quoteSummary(symbol, {
          modules: ['assetProfile', 'financialData', 'defaultKeyStatistics', 'summaryDetail'],
        });

        const ap = qs.assetProfile;
        const fd = qs.financialData;
        const ks = qs.defaultKeyStatistics;
        const sd = qs.summaryDetail;

        const unavailableFields: string[] = [];
        const pickNum = (val: unknown, label: string): number | null => {
          if (typeof val === 'number' && Number.isFinite(val)) return val;
          unavailableFields.push(label);
          return null;
        };

        const result: CompanyFundamentals = {
          symbol,
          sector: ap?.sector || null,
          industry: ap?.industry || null,
          website: ap?.website || null,
          businessSummary: ap?.longBusinessSummary || null,
          fullTimeEmployees: typeof ap?.fullTimeEmployees === 'number' ? ap.fullTimeEmployees : null,
          trailingPE: pickNum(sd?.trailingPE, 'Trailing P/E'),
          forwardPE: pickNum(sd?.forwardPE ?? ks?.forwardPE, 'Forward P/E'),
          priceToBook: pickNum(ks?.priceToBook, 'Price to Book'),
          returnOnEquity: pickNum(fd?.returnOnEquity, 'Return on Equity'),
          returnOnAssets: pickNum(fd?.returnOnAssets, 'Return on Assets'),
          profitMargins: pickNum(fd?.profitMargins ?? ks?.profitMargins, 'Profit Margins'),
          operatingMargins: pickNum(fd?.operatingMargins, 'Operating Margins'),
          revenueGrowth: pickNum(fd?.revenueGrowth, 'Revenue Growth'),
          earningsGrowth: pickNum(fd?.earningsGrowth, 'Earnings Growth'),
          debtToEquity: pickNum(fd?.debtToEquity, 'Debt to Equity'),
          currentRatio: pickNum(fd?.currentRatio, 'Current Ratio'),
          dividendYield: pickNum(sd?.dividendYield, 'Dividend Yield'),
          beta: pickNum(ks?.beta ?? sd?.beta, 'Beta'),
          totalRevenue: pickNum(fd?.totalRevenue, 'Total Revenue'),
          totalDebt: pickNum(fd?.totalDebt, 'Total Debt'),
          totalCash: pickNum(fd?.totalCash, 'Total Cash'),
          freeCashflow: pickNum(fd?.freeCashflow, 'Free Cash Flow'),
          dataProvider: 'Yahoo Finance QuoteSummary',
          sourceUrl,
          retrievalTimestamp,
          unavailableFields,
          error: null,
        };

        writeCache(cacheKey, result, CONFIG.fundamentalsCacheTtlMs);
        return result;
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.toLowerCase().includes('crumb') || msg.includes('429')) {
          crumbBlockedUntil = Date.now() + 5 * 60_000;
          console.warn('Yahoo crumb endpoint rate-limited; switching fundamentals to crumbless metadata mode for 5m.');
        }
      }
    }

    // Crumbless fallback: retrieve real Sector & Industry from Yahoo v1/finance/search
    let sector: string | null = null;
    let industry: string | null = null;
    try {
      const searchRes = await fetchYahooJsonWithRetry<YahooSearchApiResponse>(
        `/v1/finance/search?q=${encodeURIComponent(symbol)}&quotesCount=5&newsCount=0`,
        2
      );
      const exact = searchRes.quotes?.find(
        (q) => q.symbol?.toUpperCase() === symbol.toUpperCase()
      );
      if (exact) {
        sector = exact.sector || null;
        industry = exact.industry || null;
      }
    } catch {
      // Ignore if search is also throttled
    }

    if (cached) {
      return cached.value;
    }

    return {
      symbol,
      sector,
      industry,
      website: null,
      businessSummary: null,
      fullTimeEmployees: null,
      trailingPE: null,
      forwardPE: null,
      priceToBook: null,
      returnOnEquity: null,
      returnOnAssets: null,
      profitMargins: null,
      operatingMargins: null,
      revenueGrowth: null,
      earningsGrowth: null,
      debtToEquity: null,
      currentRatio: null,
      dividendYield: null,
      beta: null,
      totalRevenue: null,
      totalDebt: null,
      totalCash: null,
      freeCashflow: null,
      dataProvider: sector ? 'Yahoo Finance Search Metadata' : 'Yahoo Finance QuoteSummary',
      sourceUrl,
      retrievalTimestamp,
      unavailableFields: ['Extended fundamental ratios temporarily unavailable from upstream provider'],
      error: sector ? null : 'Detailed fundamental ratios are temporarily unavailable due to upstream provider rate limits.',
    };
  });
}

function classifyNewsCategory(publisher: string, title: string): SourceCategory {
  const lower = `${publisher} ${title}`.toLowerCase();
  if (lower.includes('nse') || lower.includes('bse') || lower.includes('sebi') || lower.includes('exchange filing')) {
    return 'Exchange Announcement';
  }
  if (lower.includes('annual report') || lower.includes('q1') || lower.includes('q2') || lower.includes('q3') || lower.includes('q4') || lower.includes('results') || lower.includes('earnings')) {
    return 'Financial Report';
  }
  if (lower.includes('investor relations') || lower.includes('press release') || lower.includes('company')) {
    return 'Official Company Document';
  }
  return 'Reliable News';
}

export async function getCompanyNewsAndSources(
  rawSymbol: string,
  companyName?: string,
  options?: { forceRefresh?: boolean }
): Promise<SourceDocument[]> {
  const symbol = normalizeIndianSymbol(rawSymbol);
  const retrievedAt = new Date().toISOString();
  const cacheKey = `news:${symbol}`;

  const cached = readCache<SourceDocument[]>(cacheKey);
  if (!options?.forceRefresh && cached?.isFresh) {
    return cached.value;
  }

  return coalesce(cacheKey, async () => {
    const docs: SourceDocument[] = [];
    const seenUrls = new Set<string>();

    const cleanCompany = (companyName || symbol.replace(/\.(NS|BO)$/i, ''))
      .replace(/\b(Limited|Ltd\.?)\b/gi, '')
      .replace(/\s+/g, ' ')
      .trim();

    // 1. Crumbless Yahoo Finance news search
    try {
      const yfQuery = cleanCompany ? `${cleanCompany} India` : symbol;
      const yfSearch = await fetchYahooJsonWithRetry<YahooSearchApiResponse>(
        `/v1/finance/search?q=${encodeURIComponent(yfQuery)}&quotesCount=0&newsCount=8`,
        2
      );
      for (const item of yfSearch.news || []) {
        if (!item.link) continue;
        const urlCheck = isSafePublicHttpUrl(item.link);
        if (!urlCheck.valid || !urlCheck.normalized || seenUrls.has(urlCheck.normalized)) continue;
        seenUrls.add(urlCheck.normalized);

        const safeTitle = scanAndSanitizeUntrustedText(item.title || 'Market News').sanitizedText;
        const pubTime = item.providerPublishTime
          ? new Date(item.providerPublishTime * 1000).toISOString()
          : null;

        docs.push({
          id: `SRC-${docs.length + 1}`,
          title: safeTitle,
          url: urlCheck.normalized,
          publisher: item.publisher || 'Yahoo Finance News',
          category: classifyNewsCategory(item.publisher || '', safeTitle),
          publishedAt: pubTime,
          retrievedAt,
          snippet: safeTitle,
        });
      }
    } catch (err) {
      console.warn('Yahoo news fetch warning:', humanizeMarketError(err));
    }

    // 2. Google News India RSS feed (zero rate-limit issues)
    try {
      const queryTerm = `${cleanCompany} stock NSE India`;
      const rssUrl = `https://news.google.com/rss/search?q=${encodeURIComponent(queryTerm)}&hl=en-IN&gl=IN&ceid=IN:en`;
      const res = await fetch(rssUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; NexusResearchBot/1.0)',
        },
        signal: AbortSignal.timeout(7000),
      });

      if (res.ok) {
        const xmlText = await res.text();
        const parsed = xmlParser.parse(xmlText) as {
          rss?: {
            channel?: {
              item?: Array<{
                title?: string;
                link?: string;
                pubDate?: string;
                source?: string | { '#text'?: string };
                description?: string;
              }>;
            };
          };
        };

        const items = parsed?.rss?.channel?.item;
        const itemList = Array.isArray(items) ? items : items ? [items] : [];

        for (const item of itemList.slice(0, 8)) {
          const rawUrl = item.link || '';
          const urlCheck = isSafePublicHttpUrl(rawUrl);
          if (!urlCheck.valid || !urlCheck.normalized || seenUrls.has(urlCheck.normalized)) continue;
          seenUrls.add(urlCheck.normalized);

          const publisher =
            typeof item.source === 'string'
              ? item.source
              : item.source?.['#text'] || 'Google News India';
          const rawTitle = (item.title || '').replace(/\s*-\s*[^-]+$/, '').trim() || item.title || 'News Article';
          const safeTitle = scanAndSanitizeUntrustedText(rawTitle).sanitizedText;
          const strippedDesc = (item.description || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
          const safeSnippet = scanAndSanitizeUntrustedText(strippedDesc || safeTitle).sanitizedText.slice(0, 320);

          let pubIso: string | null = null;
          if (item.pubDate) {
            const d = new Date(item.pubDate);
            if (!Number.isNaN(d.getTime())) pubIso = d.toISOString();
          }

          docs.push({
            id: `SRC-${docs.length + 1}`,
            title: safeTitle,
            url: urlCheck.normalized,
            publisher,
            category: classifyNewsCategory(publisher, safeTitle),
            publishedAt: pubIso,
            retrievedAt,
            snippet: safeSnippet,
          });
        }
      }
    } catch (err) {
      console.warn('Google News RSS fetch warning:', err instanceof Error ? err.message : err);
    }

    if (docs.length > 0) {
      writeCache(cacheKey, docs, CONFIG.newsCacheTtlMs);
      return docs;
    }

    return cached ? cached.value : [];
  });
}
