import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, ArrowDownRight, ArrowUpRight, ExternalLink, FileCheck2, Play } from 'lucide-react';
import { FreshnessTag } from '../components/FreshnessTag';
import type { NavSectionId } from '../components/TerminalSidebar';
import type {
  CompanyFundamentals,
  HistoricalSeries,
  MarketQuote,
  PaperPortfolioState,
  ResearchSession,
  ResearchSessionSummary,
  SourceDocument,
} from '../types/nexus';
import {
  formatCr,
  formatInr,
  formatIstTimestamp,
  formatNum,
  formatPct,
  safeExternalHref,
} from '../utils/formatters';

const POPULAR_NSE_TICKERS = [
  { symbol: 'RELIANCE.NS', label: 'Reliance' },
  { symbol: 'TCS.NS', label: 'TCS' },
  { symbol: 'INFY.NS', label: 'Infosys' },
  { symbol: 'HDFCBANK.NS', label: 'HDFC Bank' },
  { symbol: 'ITC.NS', label: 'ITC' },
  { symbol: 'SBIN.NS', label: 'SBI' },
];

interface OverviewViewProps {
  indices: MarketQuote[];
  indicesLoading: boolean;
  activeSymbol: string;
  quote: MarketQuote | null;
  history: HistoricalSeries | null;
  fundamentals: CompanyFundamentals | null;
  news: SourceDocument[];
  marketLoading: boolean;
  chartRange: '1mo' | '3mo' | '6mo' | '1y';
  onChangeRange: (r: '1mo' | '3mo' | '6mo' | '1y') => void;
  onSelectSymbol: (symbol: string) => void;
  session: ResearchSession | null;
  recentSessions: ResearchSessionSummary[];
  onLoadSession: (id: string) => void;
  onRunResearch: () => void;
  researchRunning: boolean;
  portfolio: PaperPortfolioState | null;
  onNavigate: (id: NavSectionId) => void;
}

export function OverviewView({
  indices,
  indicesLoading,
  activeSymbol,
  quote,
  history,
  fundamentals,
  marketLoading,
  chartRange,
  onChangeRange,
  onSelectSymbol,
  session,
  recentSessions,
  onLoadSession,
  onRunResearch,
  researchRunning,
  portfolio,
  onNavigate,
}: OverviewViewProps) {
  const chartData =
    history?.bars.map((b) => ({
      date: b.date.slice(5),
      fullDate: b.date,
      close: b.close,
      volume: b.volume,
    })) || [];

  const priceUp = (quote?.changePercent ?? 0) >= 0;
  const providerHref = safeExternalHref(quote?.providerUrl);

  return (
    <div className="space-y-6">
      {/* Indian Market Indices Strip */}
      <section aria-label="Indian market benchmarks">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h2 className="text-sm font-semibold text-slate-200">
            Indian Market Benchmarks
          </h2>
          <span className="text-xs text-slate-400">
            Source: Yahoo Finance (NSE/BSE) · Delayed/Historical feeds labeled explicitly
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {indicesLoading && indices.length === 0
            ? Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="bg-[#0D1628] border border-slate-800/80 rounded-xl p-4 h-28 animate-pulse"
                />
              ))
            : indices.map((idx) => {
                const up = (idx.changePercent ?? 0) >= 0;
                return (
                  <div
                    key={idx.symbol}
                    className="bg-[#0D1628] border border-slate-800/80 rounded-xl p-4 flex flex-col justify-between"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-slate-300 truncate">
                        {idx.companyName}
                      </span>
                      <FreshnessTag status={idx.freshnessStatus} delayNote={idx.delayNote} />
                    </div>

                    {idx.error || idx.lastTradedPrice === null ? (
                      <p className="text-xs text-rose-400 mt-2">
                        Unavailable: {idx.error || 'No price returned'}
                      </p>
                    ) : (
                      <div className="mt-2 flex items-baseline justify-between gap-2">
                        <span className="font-mono-tabular text-lg font-semibold text-slate-100">
                          {formatNum(idx.lastTradedPrice)}
                        </span>
                        <span
                          className={`font-mono-tabular text-xs font-medium inline-flex items-center gap-0.5 ${
                            up ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {up ? (
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          ) : (
                            <ArrowDownRight className="w-3.5 h-3.5" />
                          )}
                          {formatPct(idx.changePercent)}
                        </span>
                      </div>
                    )}

                    <p className="text-[11px] text-slate-500 mt-2 truncate font-mono-tabular">
                      {idx.exchange} · {formatIstTimestamp(idx.marketTimestamp)}
                    </p>
                  </div>
                );
              })}
        </div>
      </section>

      {/* Quick Ticker Selector Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#0D1628] border border-slate-800/80 rounded-xl px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-400 mr-1">NSE Focus Tickers:</span>
          {POPULAR_NSE_TICKERS.map((t) => {
            const selected = activeSymbol === t.symbol;
            return (
              <button
                key={t.symbol}
                type="button"
                onClick={() => onSelectSymbol(t.symbol)}
                className={`px-3 py-1.5 text-xs rounded-lg transition-colors whitespace-nowrap ${
                  selected
                    ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/35 font-medium'
                    : 'bg-slate-900/70 text-slate-300 border border-slate-800 hover:border-slate-700 hover:text-white'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onRunResearch}
          disabled={researchRunning}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-cyan-400 hover:text-cyan-300 whitespace-nowrap"
        >
          <Play className="w-3.5 h-3.5" />
          <span>{researchRunning ? 'Running 4-Agent Research...' : `Analyze ${activeSymbol}`}</span>
        </button>
      </div>

      {/* Main Focal Anchor: Selected Company Quote + Historical Price Movement Chart */}
      <section className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 bg-[#0D1628] border border-slate-800/80 rounded-xl p-5">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-800/80">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 mb-1">
                <span className="font-mono-tabular text-cyan-400">{activeSymbol}</span>
                <span aria-hidden="true">·</span>
                <span>{quote?.exchange || 'NSE'}</span>
                <span aria-hidden="true">·</span>
                {quote && <FreshnessTag status={quote.freshnessStatus} delayNote={quote.delayNote} />}
                {fundamentals?.sector && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{fundamentals.sector}</span>
                  </>
                )}
              </div>
              <h2 className="text-xl font-semibold text-slate-100">
                {quote?.companyName || activeSymbol}
              </h2>
              {quote && (
                <p className="text-xs text-slate-400 mt-1">
                  {quote.delayNote} · Market time: {formatIstTimestamp(quote.marketTimestamp)}
                  {providerHref && (
                    <>
                      {' · '}
                      <a
                        href={providerHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-cyan-400 hover:underline inline-flex items-center gap-1"
                      >
                        Yahoo Finance <ExternalLink className="w-3 h-3" />
                      </a>
                    </>
                  )}
                </p>
              )}
            </div>

            <div className="text-right">
              {marketLoading && !quote ? (
                <div className="h-8 w-32 bg-slate-800 rounded animate-pulse" />
              ) : quote?.lastTradedPrice !== null && quote ? (
                <>
                  <div className="font-mono-tabular text-2xl font-semibold text-slate-100">
                    {formatInr(quote.lastTradedPrice)}
                  </div>
                  <div
                    className={`font-mono-tabular text-xs font-medium mt-0.5 ${
                      priceUp ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {quote.change !== null ? `${quote.change >= 0 ? '+' : ''}${quote.change.toFixed(2)}` : ''}{' '}
                    ({formatPct(quote.changePercent)}) vs Prev Close {formatInr(quote.previousClose)}
                  </div>
                </>
              ) : (
                <div className="text-xs text-rose-400">
                  Price Unavailable ({quote?.error || 'Provider failure'})
                </div>
              )}
            </div>
          </div>

          {/* Chart Range Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span>Historical OHLCV Close</span>
              <span aria-hidden="true">·</span>
              <FreshnessTag status={history?.freshnessStatus || 'UNAVAILABLE'} />
            </div>
            <div className="flex items-center gap-1 bg-slate-900/80 p-1 rounded-lg border border-slate-800">
              {(['1mo', '3mo', '6mo', '1y'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => onChangeRange(r)}
                  className={`px-2.5 py-1 text-xs rounded-md font-mono-tabular transition-colors ${
                    chartRange === r
                      ? 'bg-cyan-500/20 text-cyan-300 font-medium'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {r.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          {/* Interactive Recharts Price Chart */}
          <div className="h-72 w-full">
            {marketLoading && chartData.length === 0 ? (
              <div className="h-full w-full bg-slate-900/40 rounded-lg animate-pulse flex items-center justify-center text-xs text-slate-400">
                Retrieving live historical prices...
              </div>
            ) : history?.error || chartData.length === 0 ? (
              <div className="h-full w-full bg-slate-900/40 rounded-lg border border-slate-800 flex flex-col items-center justify-center p-4 text-center">
                <p className="text-sm text-rose-400 font-medium">Historical Price Data Unavailable</p>
                <p className="text-xs text-slate-400 mt-1">
                  {history?.error || 'No historical bars returned by market provider.'}
                </p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 8, right: 12, left: 4, bottom: 0 }}>
                  <defs>
                    <linearGradient id="priceFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#06B6D4" stopOpacity={0.32} />
                      <stop offset="95%" stopColor="#06B6D4" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                  <XAxis
                    dataKey="date"
                    stroke="#64748B"
                    tick={{ fill: '#94A3B8', fontSize: 11 }}
                    tickLine={false}
                    minTickGap={24}
                  />
                  <YAxis
                    domain={['auto', 'auto']}
                    stroke="#64748B"
                    tick={{ fill: '#94A3B8', fontSize: 11 }}
                    tickLine={false}
                    width={64}
                    tickFormatter={(v: number) => `₹${v.toLocaleString('en-IN')}`}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0A1120',
                      borderColor: '#334155',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                    labelStyle={{ color: '#94A3B8' }}
                    formatter={(value: unknown) => [formatInr(Number(value)), 'Close']}
                    labelFormatter={(_, payload) =>
                      payload?.[0]?.payload?.fullDate
                        ? `Date: ${payload[0].payload.fullDate} (HISTORICAL)`
                        : ''
                    }
                  />
                  <Area
                    type="monotone"
                    dataKey="close"
                    stroke="#22D3EE"
                    strokeWidth={2}
                    fill="url(#priceFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Key Quantitative Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 mt-4 border-t border-slate-800/80 text-xs">
            <div>
              <span className="text-slate-400">Market Cap</span>
              <p className="font-mono-tabular text-sm font-semibold text-slate-100 mt-0.5">
                {formatCr(quote?.marketCap)}
              </p>
            </div>
            <div>
              <span className="text-slate-400">Period Return ({chartRange.toUpperCase()})</span>
              <p
                className={`font-mono-tabular text-sm font-semibold mt-0.5 ${
                  (history?.stats.periodReturnPct ?? 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {formatPct(history?.stats.periodReturnPct)}
              </p>
            </div>
            <div>
              <span className="text-slate-400">Annualized Volatility</span>
              <p className="font-mono-tabular text-sm font-semibold text-slate-100 mt-0.5">
                {formatPct(history?.stats.annualizedVolatilityPct, false)}
              </p>
            </div>
            <div>
              <span className="text-slate-400">52W Range</span>
              <p className="font-mono-tabular text-sm font-semibold text-slate-100 mt-0.5">
                {quote?.fiftyTwoWeekLow !== null && quote?.fiftyTwoWeekHigh !== null
                  ? `${formatInr(quote?.fiftyTwoWeekLow, 0)} – ${formatInr(quote?.fiftyTwoWeekHigh, 0)}`
                  : 'Unavailable'}
              </p>
            </div>
          </div>
        </div>

        {/* Right Column: Latest Judge Verdict + Forecast & Portfolio Alerts */}
        <div className="space-y-6">
          <div className="bg-[#0D1628] border border-slate-800/80 rounded-xl p-5">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h3 className="text-sm font-semibold text-slate-100">Latest AI Desk Conclusion</h3>
              {session && (
                <button
                  type="button"
                  onClick={() => onNavigate('debate')}
                  className="text-xs text-cyan-400 hover:underline whitespace-nowrap"
                >
                  Full Debate
                </button>
              )}
            </div>

            {session && session.symbol === activeSymbol ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400">Judge Stance</span>
                  <span className="font-mono-tabular font-semibold text-cyan-300">
                    {session.agents.judge.stance}
                  </span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed line-clamp-5">
                  {session.agents.judge.finalThesis}
                </p>
                <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs">
                  <span className="text-slate-400">
                    Model Forecast ({session.forecast.primaryHorizon})
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigate('forecast')}
                    className="font-mono-tabular text-cyan-400 hover:underline font-medium"
                  >
                    {session.forecast.estimatedProbabilityPct}% · {session.forecast.direction}
                  </button>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400">Citations</span>
                  <button
                    type="button"
                    onClick={() => onNavigate('sources')}
                    className="inline-flex items-center gap-1 text-emerald-400 hover:underline font-mono-tabular"
                  >
                    <FileCheck2 className="w-3.5 h-3.5" />
                    {session.citations.filter((c) => c.verificationStatus === 'VERIFIED').length}/
                    {session.citations.length} Verified
                  </button>
                </div>
              </div>
            ) : (
              <div className="py-4 space-y-3">
                <p className="text-xs text-slate-400 leading-relaxed">
                  No AI research session has been run for <span className="text-slate-200 font-medium">{activeSymbol}</span> yet.
                  Launch the 4-agent desk to retrieve filings/news, cross-examine bull vs bear arguments, and build cited forecasts.
                </p>
                <button
                  type="button"
                  onClick={onRunResearch}
                  disabled={researchRunning}
                  className="w-full py-2 px-4 text-xs font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-lg transition-colors disabled:opacity-60"
                >
                  {researchRunning ? 'Running Multi-Agent Analysis...' : `Analyze ${activeSymbol}`}
                </button>
              </div>
            )}
          </div>

          <div className="bg-[#0D1628] border border-slate-800/80 rounded-xl p-5">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h3 className="text-sm font-semibold text-slate-100">Paper Portfolio Risk Alerts</h3>
              <button
                type="button"
                onClick={() => onNavigate('portfolio')}
                className="text-xs text-cyan-400 hover:underline whitespace-nowrap"
              >
                Open Portfolio
              </button>
            </div>

            {!portfolio ? (
              <p className="text-xs text-slate-400">Loading simulated portfolio...</p>
            ) : portfolio.riskAlerts.length === 0 ? (
              <div className="space-y-2 text-xs text-slate-400">
                <p>No active concentration or drawdown breaches.</p>
                <p className="font-mono-tabular text-slate-300">
                  Simulated Equity: {formatInr(portfolio.summary.totalEquity)} ·{' '}
                  {portfolio.positions.length} active position(s)
                </p>
              </div>
            ) : (
              <ul className="space-y-2.5">
                {portfolio.riskAlerts.slice(0, 3).map((alert) => (
                  <li key={alert.id} className="flex items-start gap-2 text-xs">
                    <AlertTriangle
                      className={`w-4 h-4 shrink-0 mt-0.5 ${
                        alert.severity === 'CRITICAL' ? 'text-rose-400' : 'text-amber-400'
                      }`}
                    />
                    <span className="text-slate-300 leading-relaxed">{alert.message}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      {/* Recently Researched Companies (SQLite Persisted) */}
      <section className="bg-[#0D1628] border border-slate-800/80 rounded-xl p-5">
        <div className="flex items-center justify-between gap-3 mb-4">
          <h3 className="text-sm font-semibold text-slate-100">Recently Researched Companies</h3>
          <span className="text-xs text-slate-400">Persisted in SQLite</span>
        </div>

        {recentSessions.length === 0 ? (
          <p className="text-xs text-slate-400">
            No completed research sessions recorded yet. Run AI Research on any NSE/BSE ticker to store its sourced report, debate, and forecast.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-2.5 pr-4 font-medium">Company</th>
                  <th className="py-2.5 px-3 font-medium text-right">Snapshot Price</th>
                  <th className="py-2.5 px-3 font-medium">Judge Stance</th>
                  <th className="py-2.5 px-3 font-medium">Model Forecast</th>
                  <th className="py-2.5 px-3 font-medium text-right">Verified Claims</th>
                  <th className="py-2.5 pl-3 font-medium text-right">Timestamp</th>
                </tr>
              </thead>
              <tbody>
                {recentSessions.map((s) => (
                  <tr
                    key={s.id}
                    onClick={() => onLoadSession(s.id)}
                    className="border-b border-slate-800/60 hover:bg-slate-800/40 cursor-pointer transition-colors"
                  >
                    <td className="py-2.5 pr-4">
                      <span className="font-medium text-slate-100">{s.companyName}</span>{' '}
                      <span className="font-mono-tabular text-cyan-400">{s.symbol}</span>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-200">
                      {formatInr(s.lastPrice)}
                    </td>
                    <td className="py-2.5 px-3 font-mono-tabular text-slate-200">{s.stance}</td>
                    <td className="py-2.5 px-3 font-mono-tabular text-slate-300">
                      {s.forecastProbabilityPct}% · {s.forecastDirection}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-tabular text-emerald-400">
                      {s.verifiedCitationsCount}/{s.verifiedCitationsCount + s.unsourcedCitationsCount}
                    </td>
                    <td className="py-2.5 pl-3 text-right font-mono-tabular text-slate-400">
                      {formatIstTimestamp(s.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
