export type FreshnessStatus = 'LIVE' | 'DELAYED' | 'HISTORICAL' | 'UNAVAILABLE';

export type SourceCategory =
  | 'Official Company Document'
  | 'Financial Report'
  | 'Exchange Announcement'
  | 'Reliable News'
  | 'Market Data';

export interface MarketQuote {
  symbol: string;
  companyName: string;
  exchange: string;
  currency: string;
  lastTradedPrice: number | null;
  previousClose: number | null;
  change: number | null;
  changePercent: number | null;
  volume: number | null;
  dayHigh: number | null;
  dayLow: number | null;
  fiftyTwoWeekHigh: number | null;
  fiftyTwoWeekLow: number | null;
  marketCap: number | null;
  peRatio: number | null;
  marketState: string | null;
  dataProvider: string;
  providerUrl: string;
  marketTimestamp: string | null;
  retrievalTimestamp: string;
  freshnessStatus: FreshnessStatus;
  delayMinutes: number | null;
  delayNote: string;
  error: string | null;
}

export interface HistoricalBar {
  date: string;
  open: number | null;
  high: number | null;
  low: number | null;
  close: number | null;
  volume: number | null;
}

export interface HistoricalStats {
  periodReturnPct: number | null;
  annualizedVolatilityPct: number | null;
  maxDrawdownPct: number | null;
  rangeHigh: number | null;
  rangeLow: number | null;
  sma20: number | null;
  sma50: number | null;
  avgVolume: number | null;
}

export interface HistoricalSeries {
  symbol: string;
  range: string;
  bars: HistoricalBar[];
  stats: HistoricalStats;
  freshnessStatus: 'HISTORICAL' | 'UNAVAILABLE';
  dataProvider: string;
  retrievalTimestamp: string;
  error: string | null;
}

export interface CompanyFundamentals {
  symbol: string;
  sector: string | null;
  industry: string | null;
  website: string | null;
  businessSummary: string | null;
  fullTimeEmployees: number | null;
  trailingPE: number | null;
  forwardPE: number | null;
  priceToBook: number | null;
  returnOnEquity: number | null;
  returnOnAssets: number | null;
  profitMargins: number | null;
  operatingMargins: number | null;
  revenueGrowth: number | null;
  earningsGrowth: number | null;
  debtToEquity: number | null;
  currentRatio: number | null;
  dividendYield: number | null;
  beta: number | null;
  totalRevenue: number | null;
  totalDebt: number | null;
  totalCash: number | null;
  freeCashflow: number | null;
  dataProvider: string;
  sourceUrl: string;
  retrievalTimestamp: string;
  unavailableFields: string[];
  error: string | null;
}

export interface SourceDocument {
  id: string;
  title: string;
  url: string;
  publisher: string;
  category: SourceCategory;
  publishedAt: string | null;
  retrievedAt: string;
  snippet: string;
}

export interface SearchSuggestion {
  symbol: string;
  name: string;
  exchange: string;
  sector: string | null;
  industry: string | null;
}

export interface ResearchReport {
  companyOverview: string;
  marketPositionSummary: string;
  financialHealthSummary: string;
  recentDevelopments: string[];
  positiveFactors: { point: string; sourceId: string | null }[];
  negativeFactors: { point: string; sourceId: string | null }[];
  unavailableDataNotes: string[];
  executiveSummary: string;
}

export interface AgentEvidenceRef {
  fact: string;
  sourceId: string;
  sourceUrl: string | null;
}

export interface AgentStatementClassification {
  statement: string;
  type: 'FACT' | 'INTERPRETATION';
  sourceId: string | null;
}

export interface AgentOutput {
  role: 'BULLISH' | 'BEARISH' | 'NEUTRAL';
  agentName: string;
  stanceSummary: string;
  analysis: string;
  evidenceUsed: AgentEvidenceRef[];
  supportingArguments: string[];
  factsVsInterpretations: AgentStatementClassification[];
  missingInformation: string[];
  limitationsDisclosed: string;
}

export interface JudgeOutput {
  agentName: string;
  finalThesis: string;
  stance: 'CONSTRUCTIVE' | 'CAUTIOUS' | 'BALANCED' | 'INSUFFICIENT_DATA';
  bullVsBearComparison: string;
  verifiedClaims: string[];
  contradictionsIdentified: string[];
  rejectedUnsupportedClaims: string[];
  finalConclusion: string;
  keyRisksToWatch: string[];
  dataLimitationStatement: string;
}

export interface ForecastHorizonItem {
  horizon: string;
  direction: 'OUTPERFORM_INDEX' | 'NEUTRAL_RANGE' | 'UNDERPERFORM_INDEX' | 'INSUFFICIENT_DATA';
  estimatedProbabilityPct: number;
  reasoning: string;
}

export interface ForecastOutput {
  primaryHorizon: string;
  direction: 'OUTPERFORM_INDEX' | 'NEUTRAL_RANGE' | 'UNDERPERFORM_INDEX' | 'INSUFFICIENT_DATA';
  estimatedProbabilityPct: number;
  probabilityClassification: 'MODEL_ESTIMATED';
  benchmark: string;
  methodology: string;
  reasoning: string;
  horizonBreakdown: ForecastHorizonItem[];
  supportingEvidence: { point: string; sourceId: string | null }[];
  riskFactors: string[];
  confidenceLimitations: string[];
  quantitativeInputs: {
    periodReturnPct: number | null;
    annualizedVolatilityPct: number | null;
    maxDrawdownPct: number | null;
  };
  dataTimestamp: string;
}

export interface CitationRecord {
  id: string;
  claimText: string;
  sourceTitle: string;
  sourceUrl: string | null;
  sourceCategory: SourceCategory;
  supportingPassage: string;
  publishedAt: string | null;
  retrievedAt: string;
  verificationStatus: 'VERIFIED' | 'PARTIAL' | 'UNSOURCED';
}

export interface ResearchSession {
  id: string;
  symbol: string;
  companyName: string;
  exchange: string;
  quote: MarketQuote;
  history: HistoricalSeries;
  fundamentals: CompanyFundamentals;
  sources: SourceDocument[];
  report: ResearchReport;
  agents: {
    bullish: AgentOutput;
    bearish: AgentOutput;
    neutral: AgentOutput;
    judge: JudgeOutput;
  };
  forecast: ForecastOutput;
  citations: CitationRecord[];
  securityNotice: string;
  createdAt: string;
}

export interface ResearchSessionSummary {
  id: string;
  symbol: string;
  companyName: string;
  exchange: string;
  lastPrice: number | null;
  freshnessStatus: FreshnessStatus;
  stance: JudgeOutput['stance'];
  forecastProbabilityPct: number;
  forecastDirection: ForecastOutput['direction'];
  verifiedCitationsCount: number;
  unsourcedCitationsCount: number;
  createdAt: string;
}

export interface ManipulationScanResult {
  id: string;
  symbol: string | null;
  inputPreview: string;
  isSuspicious: boolean;
  injectionDetected: boolean;
  injectionPatternsFound: string[];
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  verificationStatus:
    | 'VERIFIED'
    | 'UNVERIFIED'
    | 'CONTRADICTED'
    | 'SUSPICIOUS'
    | 'PROMPT_INJECTION_DETECTED';
  suspiciousClaims: {
    claim: string;
    reason: string;
    supportingOrContradictingEvidence: string;
    status: string;
  }[];
  explanation: string;
  defensiveActionTaken: string;
  retrievedAt: string;
}

export interface PaperPortfolioConfig {
  startingCapital: number;
  cashBalance: number;
  maxPositionPct: number;
  maxSectorPct: number;
  maxDrawdownPct: number;
}

export interface PaperPositionView {
  id: number;
  symbol: string;
  companyName: string;
  sector: string;
  quantity: number;
  avgPrice: number;
  currentPrice: number | null;
  freshnessStatus: FreshnessStatus;
  marketValue: number | null;
  unrealisedPnl: number | null;
  unrealisedPnlPct: number | null;
  weightPct: number | null;
  marketTimestamp: string | null;
  error: string | null;
}

export interface PortfolioRiskAlert {
  id: string;
  severity: 'WARNING' | 'CRITICAL';
  category: 'CONCENTRATION' | 'SECTOR' | 'DRAWDOWN' | 'DATA_UNAVAILABLE';
  message: string;
}

export interface StressTestResult {
  scenario: string;
  description: string;
  estimatedImpactInr: number;
  estimatedImpactPct: number;
  postShockEquity: number;
}

export interface PaperTransaction {
  id: number;
  symbol: string;
  side: 'BUY' | 'SELL';
  quantity: number;
  price: number;
  totalValue: number;
  notes: string;
  createdAt: string;
}

export interface PaperPortfolioState {
  config: PaperPortfolioConfig;
  positions: PaperPositionView[];
  summary: {
    totalEquity: number;
    totalInvestedValue: number;
    cashBalance: number;
    totalUnrealisedPnl: number;
    totalUnrealisedPnlPct: number;
    drawdownFromStartPct: number;
    pricedPositionsCount: number;
    unpricedPositionsCount: number;
  };
  sectorExposure: { sector: string; value: number; weightPct: number }[];
  riskAlerts: PortfolioRiskAlert[];
  stressTests: StressTestResult[];
  transactions: PaperTransaction[];
  retrievedAt: string;
}

export interface ShockSimulationResult {
  id: string;
  symbol: string;
  scenarioType: 'REAL_SHOCK' | 'FAKE_SHOCK' | 'POISONED_DOCUMENT' | 'CUSTOM';
  eventTitle: string;
  eventDescription: string;
  eventCategory: string;
  eventSourceUrl: string | null;
  isHypothetical: boolean;
  securityCheck: {
    injectionDetected: boolean;
    patternsFound: string[];
    sourceVerificationStatus: string;
    reasoning: string;
  };
  previousAnalysis: {
    stance: string;
    thesis: string;
    forecastDirection: string;
    forecastProbabilityPct: number;
    riskSummary: string;
  };
  updatedAnalysis: {
    stance: string;
    thesis: string;
    forecastDirection: string;
    forecastProbabilityPct: number;
    riskSummary: string;
    bullishReaction: string;
    bearishReaction: string;
    neutralReaction: string;
  };
  whatChangedExplanation: string;
  thesisChanged: boolean;
  createdAt: string;
}
