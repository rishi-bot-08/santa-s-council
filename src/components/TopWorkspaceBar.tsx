import { useEffect, useRef, useState } from 'react';
import { Loader2, Menu, RefreshCw, Search } from 'lucide-react';
import { nexusApi } from '../services/api';
import type { SearchSuggestion } from '../types/nexus';

interface TopWorkspaceBarProps {
  activeSectionTitle: string;
  activeSymbol: string;
  onSelectSymbol: (symbol: string) => void;
  onRefreshMarket: () => void;
  onRunResearch: () => void;
  marketRefreshing: boolean;
  researchRunning: boolean;
  onOpenMobileMenu: () => void;
}

export function TopWorkspaceBar({
  activeSectionTitle,
  activeSymbol,
  onSelectSymbol,
  onRefreshMarket,
  onRunResearch,
  marketRefreshing,
  researchRunning,
  onOpenMobileMenu,
}: TopWorkspaceBarProps) {
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<SearchSuggestion[]>([]);
  const [searching, setSearching] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      return;
    }

    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await nexusApi.searchStocks(trimmed);
        setSuggestions(res.results);
        setDropdownOpen(true);
      } catch {
        setSuggestions([]);
      } finally {
        setSearching(false);
      }
    }, 280);

    return () => clearTimeout(timer);
  }, [query]);

  const handleSubmitDirect = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = query.trim().toUpperCase();
    if (!cleaned) return;
    const normalized =
      cleaned.endsWith('.NS') || cleaned.endsWith('.BO') || cleaned.startsWith('^')
        ? cleaned
        : `${cleaned}.NS`;
    onSelectSymbol(normalized);
    setDropdownOpen(false);
    setQuery('');
  };

  return (
    <header className="sticky top-0 z-30 bg-[#070D1A]/95 backdrop-blur border-b border-slate-800/80 px-4 lg:px-6 py-3">
      <div className="flex flex-wrap items-center justify-between gap-4">
        {/* Zone 1: Breadcrumb / Section Title */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="lg:hidden p-2 text-slate-300 hover:text-white rounded-lg border border-slate-800 hover:bg-slate-800/60"
          >
            <Menu className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-2 text-sm min-w-0">
            <span className="text-slate-400 hidden sm:inline whitespace-nowrap">Desk</span>
            <span className="text-slate-600 hidden sm:inline">/</span>
            <h1 className="font-semibold text-slate-100 truncate">{activeSectionTitle}</h1>
            <span className="text-slate-600">·</span>
            <span className="font-mono-tabular text-xs text-cyan-400 font-medium whitespace-nowrap">
              {activeSymbol}
            </span>
          </div>
        </div>

        {/* Zone 2: Live Indian Equity Search */}
        <div ref={containerRef} className="relative flex-1 max-w-md min-w-[210px]">
          <form onSubmit={handleSubmitDirect} className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onFocus={() => suggestions.length > 0 && setDropdownOpen(true)}
              placeholder="Search NSE/BSE stock (e.g. RELIANCE, TCS, INFY)..."
              aria-label="Search Indian listed companies"
              className="w-full pl-9 pr-9 py-2 text-sm bg-[#0D1628] border border-slate-700/80 rounded-lg text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
            />
            {searching && (
              <Loader2 className="w-4 h-4 text-cyan-400 animate-spin absolute right-3 top-1/2 -translate-y-1/2" />
            )}
          </form>

          {dropdownOpen && suggestions.length > 0 && (
            <div className="absolute left-0 right-0 mt-1.5 bg-[#0D1628] border border-slate-700 rounded-lg shadow-xl overflow-hidden z-50 max-h-72 overflow-y-auto">
              {suggestions.map((item) => (
                <button
                  key={item.symbol}
                  type="button"
                  onClick={() => {
                    onSelectSymbol(item.symbol);
                    setDropdownOpen(false);
                    setQuery('');
                  }}
                  className="w-full px-3.5 py-2.5 text-left hover:bg-slate-800/80 flex items-center justify-between gap-3 border-b border-slate-800/60 last:border-b-0"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-100 truncate">{item.name}</p>
                    <p className="text-xs text-slate-400 truncate">
                      {item.exchange}
                      {item.sector ? ` · ${item.sector}` : ''}
                    </p>
                  </div>
                  <span className="font-mono-tabular text-xs text-cyan-400 shrink-0">
                    {item.symbol}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Zone 3: Refresh + Primary Action */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onRefreshMarket}
            disabled={marketRefreshing}
            title="Fetch latest quote and chart data from market provider"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-200 bg-[#0D1628] border border-slate-700/80 rounded-lg hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${marketRefreshing ? 'animate-spin text-cyan-400' : ''}`} />
            <span className="hidden sm:inline">Refresh Data</span>
          </button>

          <button
            type="button"
            onClick={onRunResearch}
            disabled={researchRunning}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-lg transition-colors disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            {researchRunning && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>{researchRunning ? 'Analyzing...' : 'Run AI Research'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
