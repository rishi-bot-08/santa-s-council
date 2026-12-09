import { ExternalLink, Loader2, Play } from 'lucide-react';
import { FreshnessTag } from '../components/FreshnessTag';
import type {
  CompanyFundamentals,
  HistoricalSeries,
  MarketQuote,
  ResearchSession,
  SourceDocument,
} from '../types/nexus';
import {
  formatCr,
  formatInr,
  formatIstTimestamp,
  formatNum,
  formatPct,
  formatRatioPct,
  safeExternalHref,
} from '../utils/formatters';

interface CompanyResearchViewProps {
  activeSymbol: string;
  quote: MarketQuote | null;
  history: HistoricalSeries | null;
  fundamentals: CompanyFundamentals | null;
  news: SourceDocument[];
  session: ResearchSession | null;
  researchRunning: boolean;
  onRunResearch: () => void;
}

export function CompanyResearchView({
  activeSymbol,
  quote,
  history,
  fundamentals,
  news,
  session,
  researchRunning,
  onRunResearch,
}: CompanyResearchViewProps) {
  const activeSession = session && session.symbol === activeSymbol ? session : null;
  const displayNews = activeSession ? activeSession.sources : news;

  const metricRows: { label: string; value: string }[] = [
    { label: 'Last Traded Price', value: formatInr(quote?.lastTradedPrice) },
    { label: 'Previous Close', value: formatInr(quote?.previousClose) },
    { label: 'Day Range', value: quote?.dayLow && quote?.dayHigh ? `${formatInr(quote.dayLow)} – ${formatInr(quote.dayHigh)}` : 'Unavailable' },
    { label: '52-Week Range', value: quote?.fiftyTwoWeekLow && quote?.fiftyTwoWeekHigh ? `${formatInr(quote.fiftyTwoWeekLow)} – ${formatInr(quote.fiftyTwoWeekHigh)}` : 'Unavailable' },
    { label: 'Market Cap', value: formatCr(quote?.marketCap) },
    { label: 'Trailing P/E', value: formatNum(fundamentals?.trailingPE ?? quote?.peRatio) },
    { label: 'Forward P/E', value: formatNum(fundamentals?.forwardPE) },
    { label: 'Price / Book', value: formatNum(fundamentals?.priceToBook) },
    { label: 'Return on Equity (ROE)', value: formatRatioPct(fundamentals?.returnOnEquity) },
    { label: 'Return on Assets (ROA)', value: formatRatioPct(fundamentals?.returnOnAssets) },
    { label: 'Profit Margin', value: formatRatioPct(fundamentals?.profitMargins) },
    { label: 'Operating Margin', value: formatRatioPct(fundamentals?.operatingMargins) },
    { label: 'Revenue Growth (YoY)', value: formatRatioPct(fundamentals?.revenueGrowth) },
    { label: 'Earnings Growth (YoY)', value: formatRatioPct(fundamentals?.earningsGrowth) },
    { label: 'Debt / Equity', value: formatNum(fundamentals?.debtToEquity) },
    { label: 'Current Ratio', value: formatNum(fundamentals?.currentRatio) },
    { label: 'Free Cash Flow', value: formatCr(fundamentals?.freeCashflow) },
    { label: 'Total Cash', value: formatCr(fundamentals?.totalCash) },
    { label: 'Beta', value: formatNum(fundamentals?.beta) },
    { label: `Period Return (${history?.range || '3mo'})`, value: formatPct(history?.stats.periodReturnPct) },
  ];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-[#0D1628] border border-slate-800/80 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 mb-1">
            <span className="font-mono-tabular text-cyan-400">{activeSymbol}</span>
            <span aria-hidden="true">·</span>
            <span>{quote?.exchange || 'NSE'}</span>
            {quote && (
              <>
                <span aria-hidden="true">·</span>
                <FreshnessTag status={quote.freshnessStatus} delayNote={quote.delayNote} />
              </>
            )}
            {fundamentals?.sector && (
              <>
                <span aria-hidden="true">·</span>
                <span>{fundamentals.sector}</span>
              </>
            )}
            {fundamentals?.industry && (
              <>
                <span aria-hidden="true">·</span>
                <span>{fundamentals.industry}</span>
              </>
            )}
          </div>
          <h2 className="text-xl font-semibold text-slate-100">
            {quote?.companyName || activeSymbol}
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Retrieved {formatIstTimestamp(quote?.retrievalTimestamp)} ·{' '}
            {fundamentals?.website && safeExternalHref(fundamentals.website) && (
              <a
                href={safeExternalHref(fundamentals.website)!}
                target="_blank"
                rel="noopener noreferrer"
                className="text-cyan-400 hover:underline inline-flex items-center gap-1"
              >
                Company Website <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={onRunResearch}
          disabled={researchRunning}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-lg transition-colors disabled:opacity-60 whitespace-nowrap"
        >
          {researchRunning ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
          <span>{researchRunning ? 'Compiling Full Research...' : 'Generate Sourced Report'}</span>
        </button>
      </div>

      {/* Financial & Market Indicators Grid */}
      <section className="bg-[#0D1628] border border-slate-800/80 rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h3 className="text-sm font-semibold text-slate-100">
            Live Market & Fundamental Indicators
          </h3>
          <span className="text-xs text-slate-400">
            Missing provider fields are explicitly marked Unavailable
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {metricRows.map((m) => (
            <div key={m.label} className="border-b border-slate-800/70 pb-2.5">
              <span className="text-[11px] text-slate-400 block">{m.label}</span>
              <span
                className={`font-mono-tabular text-sm font-medium mt-0.5 block ${
                  m.value === 'Unavailable' ? 'text-slate-500' : 'text-slate-100'
                }`}
              >
                {m.value}
              </span>
            </div>
          ))}
        </div>

        {fundamentals?.businessSummary && (
          <div className="mt-5 pt-4 border-t border-slate-800/80">
            <h4 className="text-xs font-semibold text-slate-300 mb-1.5">Business Profile</h4>
            <p className="text-xs text-slate-400 leading-relaxed">{fundamentals.businessSummary}</p>
          </div>
        )}
      </section>

      {/* AI-Synthesized Research Report */}
      {!activeSession ? (
        <div className="bg-[#0D1628] border border-slate-800/80 rounded-xl p-6 text-center space-y-3">
          <h3 className="text-sm font-semibold text-slate-100">
            AI Research Report Not Generated Yet for {activeSymbol}
          </h3>
          <p className="text-xs text-slate-400 max-w-xl mx-auto leading-relaxed">
            Click &ldquo;Generate Sourced Report&rdquo; above to organize live market indicators, historical performance, and retrieved news into a verified research report with positive/negative factors and claim citations.
          </p>
          <button
            type="button"
            onClick={onRunResearch}
            disabled={researchRunning}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-lg"
          >
            {researchRunning ? 'Analyzing...' : `Run Full Research for ${activeSymbol}`}
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          <section className="bg-[#0D1628] border border-slate-800/80 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-100">Executive Research Report</h3>
              <span className="font-mono-tabular text-xs text-slate-400">
                Generated {formatIstTimestamp(activeSession.createdAt)}
              </span>
            </div>

            <div className="space-y-4 text-sm text-slate-300 leading-relaxed">
              <div>
                <h4 className="text-xs font-semibold text-cyan-300 mb-1">Company Overview</h4>
                <p className="text-xs sm:text-sm text-slate-300">{activeSession.report.companyOverview}</p>
              </div>
              <div>
                <h4 className="text-xs font-semibold text-cyan-300 mb-1">Market Position & Price Context</h4>
                <p className="text-xs sm:text-sm text-slate-300">{activeSession.report.marketPositionSummary}</p>
              </div>
              <div>
                <h4 className="text-xs font-semibold text-cyan-300 mb-1">Financial Health Summary</h4>
                <p className="text-xs sm:text-sm text-slate-300">{activeSession.report.financialHealthSummary}</p>
              </div>
              <div>
                <h4 className="text-xs font-semibold text-cyan-300 mb-1">Research Summary</h4>
                <p className="text-xs sm:text-sm text-slate-200 font-medium">{activeSession.report.executiveSummary}</p>
              </div>
            </div>
          </section>

          {/* Positive & Negative Factors */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="bg-[#0D1628] border border-slate-800/80 rounded-xl p-5">
              <h3 className="text-sm font-semibold text-emerald-400 mb-3">Positive Factors</h3>
              <ul className="space-y-2.5 text-xs text-slate-300 leading-relaxed">
                {activeSession.report.positiveFactors.map((item, idx) => (
                  <li key={idx} className="pb-2 border-b border-slate-800/60 last:border-b-0">
                    <span>{item.point}</span>
                    <span className="font-mono-tabular text-[11px] text-slate-400 ml-2">
                      [{item.sourceId || 'UNSOURCED'}]
                    </span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="bg-[#0D1628] border border-slate-800/80 rounded-xl p-5">
              <h3 className="text-sm font-semibold text-rose-400 mb-3">Negative & Risk Factors</h3>
              <ul className="space-y-2.5 text-xs text-slate-300 leading-relaxed">
                {activeSession.report.negativeFactors.map((item, idx) => (
                  <li key={idx} className="pb-2 border-b border-slate-800/60 last:border-b-0">
                    <span>{item.point}</span>
                    <span className="font-mono-tabular text-[11px] text-slate-400 ml-2">
                      [{item.sourceId || 'UNSOURCED'}]
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          {/* Recent Developments & Unavailable Data Disclosures */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="bg-[#0D1628] border border-slate-800/80 rounded-xl p-5">
              <h3 className="text-sm font-semibold text-slate-100 mb-3">Recent Developments</h3>
              <ul className="space-y-2 text-xs text-slate-300 leading-relaxed list-disc pl-4">
                {activeSession.report.recentDevelopments.map((d, idx) => (
                  <li key={idx}>{d}</li>
                ))}
              </ul>
            </section>

            <section className="bg-[#0D1628] border border-slate-800/80 rounded-xl p-5">
              <h3 className="text-sm font-semibold text-amber-400 mb-3">Unavailable Information & Data Gaps</h3>
              <ul className="space-y-2 text-xs text-slate-300 leading-relaxed list-disc pl-4">
                {activeSession.report.unavailableDataNotes.length > 0 ? (
                  activeSession.report.unavailableDataNotes.map((n, idx) => <li key={idx}>{n}</li>)
                ) : (
                  <li>All primary quote and core financial ratios were retrieved from the provider.</li>
                )}
              </ul>
            </section>
          </div>
        </div>
      )}

      {/* Retrieved News & Source Documents */}
      <section className="bg-[#0D1628] border border-slate-800/80 rounded-xl p-5">
        <div className="flex items-center justify-between gap-2 mb-4">
          <h3 className="text-sm font-semibold text-slate-100">Retrieved Company News & Filings</h3>
          <span className="text-xs text-slate-400">{displayNews.length} source(s) logged</span>
        </div>

        {displayNews.length === 0 ? (
          <p className="text-xs text-slate-400">No recent news articles returned for {activeSymbol}.</p>
        ) : (
          <div className="divide-y divide-slate-800/70">
            {displayNews.map((doc) => {
              const href = safeExternalHref(doc.url);
              return (
                <div key={doc.id} className="py-3 flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1 max-w-3xl">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                      <span className="font-mono-tabular text-cyan-400">{doc.id}</span>
                      <span aria-hidden="true">·</span>
                      <span>{doc.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{doc.publisher}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">
                        {doc.publishedAt ? formatIstTimestamp(doc.publishedAt) : 'Date unavailable'}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-100 font-medium">{doc.title}</p>
                  </div>
                  {href && (
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-cyan-400 hover:underline shrink-0"
                    >
                      Open Source <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
