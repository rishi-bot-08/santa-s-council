import {
  Activity,
  Briefcase,
  FileCheck2,
  LayoutDashboard,
  Scale,
  SearchCode,
  Settings,
  ShieldAlert,
  TrendingUp,
  X,
} from 'lucide-react';

export type NavSectionId =
  | 'overview'
  | 'research'
  | 'debate'
  | 'forecast'
  | 'sources'
  | 'detector'
  | 'portfolio'
  | 'shock'
  | 'settings';

export const NAV_ITEMS: { id: NavSectionId; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'research', label: 'Company Research', icon: SearchCode },
  { id: 'debate', label: 'AI Agent Debate', icon: Scale },
  { id: 'forecast', label: 'Forecast Centre', icon: TrendingUp },
  { id: 'sources', label: 'Source Verification', icon: FileCheck2 },
  { id: 'detector', label: 'Manipulation Detector', icon: ShieldAlert },
  { id: 'portfolio', label: 'Paper Portfolio', icon: Briefcase },
  { id: 'shock', label: 'Market Shock Simulator', icon: Activity },
  { id: 'settings', label: 'Settings', icon: Settings },
];

interface TerminalSidebarProps {
  activeSection: NavSectionId;
  onSelectSection: (id: NavSectionId) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  activeSymbol: string;
  sessionReady: boolean;
}

export function TerminalSidebar({
  activeSection,
  onSelectSection,
  mobileOpen,
  onCloseMobile,
  activeSymbol,
  sessionReady,
}: TerminalSidebarProps) {
  const navContent = (
    <div className="flex h-full flex-col bg-[#0A1120] border-r border-slate-800/80">
      <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800/80">
        <div>
          <span className="font-semibold text-base tracking-tight text-slate-100 whitespace-nowrap">
            NEXUS AI
          </span>
          <p className="text-[11px] text-slate-400 mt-0.5">Indian Equity Research Desk</p>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden p-1.5 text-slate-400 hover:text-slate-100 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Primary modules">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectSection(item.id);
                onCloseMobile();
              }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm rounded-lg transition-colors text-left whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                active
                  ? 'bg-cyan-500/12 text-cyan-300 font-medium border border-cyan-500/25'
                  : 'text-slate-300 hover:text-slate-100 hover:bg-slate-800/60 border border-transparent'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-cyan-400' : 'text-slate-400'}`} />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="px-5 py-4 border-t border-slate-800/80 text-xs text-slate-400 space-y-1.5">
        <div className="flex items-center justify-between">
          <span>Active Ticker</span>
          <span className="font-mono-tabular text-slate-200 font-medium">{activeSymbol}</span>
        </div>
        <div className="flex items-center justify-between">
          <span>Research Brief</span>
          <span className={sessionReady ? 'text-emerald-400' : 'text-slate-400'}>
            {sessionReady ? 'Loaded' : 'Not run yet'}
          </span>
        </div>
        <p className="text-[11px] text-slate-500 pt-1 leading-relaxed">
          Educational research only. Not SEBI-registered investment advice.
        </p>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 h-screen sticky top-0">{navContent}</aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/65"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[85vw] h-full z-10">{navContent}</aside>
        </div>
      )}
    </>
  );
}
