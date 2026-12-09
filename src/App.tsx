import { useCallback, useEffect, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { NAV_ITEMS, TerminalSidebar, type NavSectionId } from './components/TerminalSidebar';
import { TopWorkspaceBar } from './components/TopWorkspaceBar';
import { AgentDebateView } from './pages/AgentDebateView';
import { CompanyResearchView } from './pages/CompanyResearchView';
import { ForecastCentreView } from './pages/ForecastCentreView';
import { ManipulationDetectorView } from './pages/ManipulationDetectorView';
import { OverviewView } from './pages/OverviewView';
import { PaperPortfolioView } from './pages/PaperPortfolioView';
import { SettingsView } from './pages/SettingsView';
import { ShockSimulatorView } from './pages/ShockSimulatorView';
import { SourceVerificationView } from './pages/SourceVerificationView';
import { nexusApi, type HealthStatus } from './services/api';
import type {
  CompanyFundamentals,
  HistoricalSeries,
  ManipulationScanResult,
  MarketQuote,
  PaperPortfolioState,
  ResearchSession,
  ResearchSessionSummary,
  ShockSimulationResult,
  SourceDocument,
} from './types/nexus';

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSectionId>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [activeSymbol, setActiveSymbol] = useState('RELIANCE.NS');
  const [chartRange, setChartRange] = useState<'1mo' | '3mo' | '6mo' | '1y'>('3mo');
  const [autoRefreshSec, setAutoRefreshSec] = useState<number>(60);

  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [indices, setIndices] = useState<MarketQuote[]>([]);
  const [indicesLoading, setIndicesLoading] = useState(true);

  const [quote, setQuote] = useState<MarketQuote | null>(null);
  const [history, setHistory] = useState<HistoricalSeries | null>(null);
  const [fundamentals, setFundamentals] = useState<CompanyFundamentals | null>(null);
  const [news, setNews] = useState<SourceDocument[]>([]);
  const [marketLoading, setMarketLoading] = useState(true);

  const [session, setSession] = useState<ResearchSession | null>(null);
  const [recentSessions, setRecentSessions] = useState<ResearchSessionSummary[]>([]);
  const [researchRunning, setResearchRunning] = useState(false);

  const [detectorHistory, setDetectorHistory] = useState<ManipulationScanResult[]>([]);
  const [portfolio, setPortfolio] = useState<PaperPortfolioState | null>(null);
  const [shockHistory, setShockHistory] = useState<ShockSimulationResult[]>([]);

  const [bannerError, setBannerError] = useState<string | null>(null);

  const loadMarketData = useCallback(
    async (symbol: string, range: '1mo' | '3mo' | '6mo' | '1y', force = false) => {
      setMarketLoading(true);
      try {
        const [idxRes, compRes, portRes] = await Promise.all([
          nexusApi.getIndices(force),
          nexusApi.getCompanySnapshot(symbol, range, force),
          nexusApi.getPortfolio(force),
        ]);
        setIndices(idxRes.indices);
        setQuote(compRes.quote);
        setHistory(compRes.history);
        setFundamentals(compRes.fundamentals);
        setNews(compRes.news);
        setPortfolio(portRes.portfolio);
      } catch (err) {
        setBannerError(
          err instanceof Error ? err.message : 'Unable to reach market data backend.'
        );
      } finally {
        setIndicesLoading(false);
        setMarketLoading(false);
      }
    },
    []
  );

  const loadPersistedRecords = useCallback(async (symbol: string) => {
    try {
      const [sessionsRes, detRes, shockRes] = await Promise.all([
        nexusApi.listResearchSessions(),
        nexusApi.getDetectorHistory(),
        nexusApi.getShockHistory(symbol),
      ]);
      setRecentSessions(sessionsRes.sessions);
      setDetectorHistory(detRes.scans);
      setShockHistory(shockRes.simulations);

      // Load latest saved research session for activeSymbol if one exists in SQLite
      try {
        const latestRes = await nexusApi.getLatestResearchForSymbol(symbol);
        setSession(latestRes.session);
      } catch {
        setSession(null);
      }
    } catch {
      // Non-fatal if DB history empty
    }
  }, []);

  useEffect(() => {
    nexusApi.getHealth().then(setHealth).catch(() => null);
  }, []);

  useEffect(() => {
    loadMarketData(activeSymbol, chartRange, false);
    loadPersistedRecords(activeSymbol);
  }, [activeSymbol, chartRange, loadMarketData, loadPersistedRecords]);

  // Automatic periodic refresh respecting selected interval
  useEffect(() => {
    if (!autoRefreshSec) return;
    const id = setInterval(() => {
      loadMarketData(activeSymbol, chartRange, false);
    }, autoRefreshSec * 1000);
    return () => clearInterval(id);
  }, [autoRefreshSec, activeSymbol, chartRange, loadMarketData]);

  const handleSelectSymbol = (sym: string) => {
    setBannerError(null);
    setActiveSymbol(sym);
  };

  const handleRunResearch = async () => {
    setResearchRunning(true);
    setBannerError(null);
    try {
      const res = await nexusApi.runResearch(activeSymbol, chartRange, true);
      setSession(res.session);
      setQuote(res.session.quote);
      setHistory(res.session.history);
      setFundamentals(res.session.fundamentals);
      setNews(res.session.sources);

      const listRes = await nexusApi.listResearchSessions();
      setRecentSessions(listRes.sessions);

      if (activeSection === 'overview') {
        setActiveSection('research');
      }
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Research pipeline failed');
    } finally {
      setResearchRunning(false);
    }
  };

  const handleLoadSession = async (id: string) => {
    setBannerError(null);
    try {
      const res = await nexusApi.getResearchSession(id);
      setActiveSymbol(res.session.symbol);
      setSession(res.session);
      setActiveSection('research');
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'Failed to load stored session');
    }
  };

  const activeNavTitle =
    NAV_ITEMS.find((item) => item.id === activeSection)?.label || 'Overview';

  return (
    <div className="min-h-screen flex bg-[#070D1A] text-slate-100">
      <TerminalSidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        activeSymbol={activeSymbol}
        sessionReady={Boolean(session && session.symbol === activeSymbol)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <TopWorkspaceBar
          activeSectionTitle={activeNavTitle}
          activeSymbol={activeSymbol}
          onSelectSymbol={handleSelectSymbol}
          onRefreshMarket={() => loadMarketData(activeSymbol, chartRange, true)}
          onRunResearch={handleRunResearch}
          marketRefreshing={marketLoading}
          researchRunning={researchRunning}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <main className="flex-1 p-4 lg:p-6 max-w-[1440px] w-full mx-auto space-y-6">
          {bannerError && (
            <div
              role="alert"
              className="bg-rose-950/50 border border-rose-500/40 rounded-xl px-4 py-3 flex items-center justify-between gap-3 text-xs text-rose-200"
            >
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>{bannerError}</span>
              </div>
              <button
                type="button"
                onClick={() => setBannerError(null)}
                className="text-rose-300 hover:text-white underline shrink-0"
              >
                Dismiss
              </button>
            </div>
          )}

          {activeSection === 'overview' && (
            <OverviewView
              indices={indices}
              indicesLoading={indicesLoading}
              activeSymbol={activeSymbol}
              quote={quote}
              history={history}
              fundamentals={fundamentals}
              news={news}
              marketLoading={marketLoading}
              chartRange={chartRange}
              onChangeRange={setChartRange}
              onSelectSymbol={handleSelectSymbol}
              session={session}
              recentSessions={recentSessions}
              onLoadSession={handleLoadSession}
              onRunResearch={handleRunResearch}
              researchRunning={researchRunning}
              portfolio={portfolio}
              onNavigate={setActiveSection}
            />
          )}

          {activeSection === 'research' && (
            <CompanyResearchView
              activeSymbol={activeSymbol}
              quote={quote}
              history={history}
              fundamentals={fundamentals}
              news={news}
              session={session}
              researchRunning={researchRunning}
              onRunResearch={handleRunResearch}
            />
          )}

          {activeSection === 'debate' && (
            <AgentDebateView
              activeSymbol={activeSymbol}
              session={session}
              researchRunning={researchRunning}
              onRunResearch={handleRunResearch}
            />
          )}

          {activeSection === 'forecast' && (
            <ForecastCentreView
              activeSymbol={activeSymbol}
              session={session}
              researchRunning={researchRunning}
              onRunResearch={handleRunResearch}
            />
          )}

          {activeSection === 'sources' && (
            <SourceVerificationView
              activeSymbol={activeSymbol}
              session={session}
              researchRunning={researchRunning}
              onRunResearch={handleRunResearch}
            />
          )}

          {activeSection === 'detector' && (
            <ManipulationDetectorView
              activeSymbol={activeSymbol}
              history={detectorHistory}
              onScanComplete={(scan) =>
                setDetectorHistory((prev) => [scan, ...prev.slice(0, 14)])
              }
            />
          )}

          {activeSection === 'portfolio' && (
            <PaperPortfolioView
              activeSymbol={activeSymbol}
              portfolio={portfolio}
              onPortfolioChange={setPortfolio}
            />
          )}

          {activeSection === 'shock' && (
            <ShockSimulatorView
              activeSymbol={activeSymbol}
              session={session}
              researchRunning={researchRunning}
              onRunResearch={handleRunResearch}
              history={shockHistory}
              onSimulationComplete={(sim) =>
                setShockHistory((prev) => [sim, ...prev.slice(0, 14)])
              }
            />
          )}

          {activeSection === 'settings' && (
            <SettingsView
              health={health}
              autoRefreshSec={autoRefreshSec}
              onChangeAutoRefreshSec={setAutoRefreshSec}
            />
          )}
        </main>

        <footer className="border-t border-slate-800/80 px-4 lg:px-6 py-3 text-[11px] text-slate-500 flex flex-wrap items-center justify-between gap-2">
          <span>
            NEXUS AI · Autonomous Financial Research Desk for Indian Retail Investors
          </span>
          <span>
            Market data via Yahoo Finance (NSE/BSE) &amp; Google News RSS · Simulated paper portfolio only · Not investment advice
          </span>
        </footer>
      </div>
    </div>
  );
}
