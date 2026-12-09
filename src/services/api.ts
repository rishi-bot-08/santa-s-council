import type {
  CompanyFundamentals,
  HistoricalSeries,
  ManipulationScanResult,
  MarketQuote,
  PaperPortfolioState,
  ResearchSession,
  ResearchSessionSummary,
  SearchSuggestion,
  ShockSimulationResult,
  SourceDocument,
} from '../types/nexus';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/$/, '');

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const fullUrl = url.startsWith('http') ? url : `${API_BASE}${url}`;
  const res = await fetch(fullUrl, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const errMsg = typeof data?.error === 'string' ? data.error : `Request failed (${res.status})`;
    throw new Error(errMsg);
  }
  return data as T;
}

export interface HealthStatus {
  ok: boolean;
  geminiConfigured: boolean;
  geminiModel: string;
  database: string;
  marketProvider: string;
  timestamp: string;
}

export const nexusApi = {
  getHealth: () => requestJson<HealthStatus>('/api/health'),

  getIndices: (force = false) =>
    requestJson<{ indices: MarketQuote[]; retrievedAt: string }>(
      `/api/market/indices${force ? '?force=true' : ''}`
    ),

  searchStocks: (query: string) =>
    requestJson<{ results: SearchSuggestion[] }>(
      `/api/market/search?q=${encodeURIComponent(query)}`
    ),

  getCompanySnapshot: (symbol: string, range: '1mo' | '3mo' | '6mo' | '1y' = '3mo', force = false) =>
    requestJson<{
      quote: MarketQuote;
      history: HistoricalSeries;
      fundamentals: CompanyFundamentals;
      news: SourceDocument[];
    }>(
      `/api/market/company/${encodeURIComponent(symbol)}?range=${range}${force ? '&force=true' : ''}`
    ),

  runResearch: (symbol: string, range: '1mo' | '3mo' | '6mo' | '1y' = '3mo', forceRefresh = false) =>
    requestJson<{ session: ResearchSession }>('/api/research/run', {
      method: 'POST',
      body: JSON.stringify({ symbol, range, forceRefresh }),
    }),

  listResearchSessions: () =>
    requestJson<{ sessions: ResearchSessionSummary[] }>('/api/research/sessions'),

  getResearchSession: (id: string) =>
    requestJson<{ session: ResearchSession }>(`/api/research/sessions/${encodeURIComponent(id)}`),

  getLatestResearchForSymbol: (symbol: string) =>
    requestJson<{ session: ResearchSession }>(
      `/api/research/sessions/latest/${encodeURIComponent(symbol)}`
    ),

  scanClaimOrDocument: (text: string, symbol?: string) =>
    requestJson<{ result: ManipulationScanResult }>('/api/detector/scan', {
      method: 'POST',
      body: JSON.stringify({ text, symbol }),
    }),

  getDetectorHistory: () =>
    requestJson<{ scans: ManipulationScanResult[] }>('/api/detector/history'),

  getPortfolio: (force = false) =>
    requestJson<{ portfolio: PaperPortfolioState }>(
      `/api/portfolio${force ? '?force=true' : ''}`
    ),

  addPortfolioPosition: (symbol: string, allocationInr: number) =>
    requestJson<{ portfolio: PaperPortfolioState }>('/api/portfolio/positions', {
      method: 'POST',
      body: JSON.stringify({ symbol, allocationInr }),
    }),

  closePortfolioPosition: (symbol: string) =>
    requestJson<{ portfolio: PaperPortfolioState }>(
      `/api/portfolio/positions/${encodeURIComponent(symbol)}`,
      { method: 'DELETE' }
    ),

  updatePortfolioSettings: (payload: {
    startingCapital?: number;
    maxPositionPct?: number;
    maxSectorPct?: number;
    maxDrawdownPct?: number;
    resetPortfolio?: boolean;
  }) =>
    requestJson<{ portfolio: PaperPortfolioState }>('/api/portfolio/settings', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  runShockSimulation: (payload: {
    symbol: string;
    scenarioType: ShockSimulationResult['scenarioType'];
    eventTitle: string;
    eventDescription: string;
    eventCategory: string;
    eventSourceUrl?: string;
    isHypothetical: boolean;
  }) =>
    requestJson<{ simulation: ShockSimulationResult }>('/api/shock/simulate', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getShockHistory: (symbol?: string) =>
    requestJson<{ simulations: ShockSimulationResult[] }>(
      `/api/shock/history${symbol ? `?symbol=${encodeURIComponent(symbol)}` : ''}`
    ),
};
