import { useMemo, useState } from 'react';
import { ExternalLink, Loader2, Play } from 'lucide-react';
import type { ResearchSession, SourceCategory } from '../types/nexus';
import { formatIstTimestamp, safeExternalHref } from '../utils/formatters';

interface SourceVerificationViewProps {
  activeSymbol: string;
  session: ResearchSession | null;
  researchRunning: boolean;
  onRunResearch: () => void;
}

const CATEGORIES: ('All' | SourceCategory)[] = [
  'All',
  'Market Data',
  'Financial Report',
  'Exchange Announcement',
  'Reliable News',
  'Official Company Document',
];

export function SourceVerificationView({
  activeSymbol,
  session,
  researchRunning,
  onRunResearch,
}: SourceVerificationViewProps) {
  const [categoryFilter, setCategoryFilter] = useState<'All' | SourceCategory>('All');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'VERIFIED' | 'UNSOURCED'>('ALL');

  const activeSession = session && session.symbol === activeSymbol ? session : null;

  const filteredCitations = useMemo(() => {
    if (!activeSession) return [];
    return activeSession.citations.filter((c) => {
      const catOk = categoryFilter === 'All' || c.sourceCategory === categoryFilter;
      const statusOk = statusFilter === 'ALL' || c.verificationStatus === statusFilter;
      return catOk && statusOk;
    });
  }, [activeSession, categoryFilter, statusFilter]);

  if (!activeSession) {
    return (
      <div className="bg-[#0D1628] border border-slate-800/80 rounded-xl p-8 text-center space-y-3">
        <h2 className="text-base font-semibold text-slate-100">
          Claim-Level Source Verification Not Available Yet for {activeSymbol}
        </h2>
        <p className="text-xs text-slate-400 max-w-xl mx-auto leading-relaxed">
          Run AI Research to inspect every factual claim mapped to its supporting passage, source URL, publication date, and retrieval timestamp—or flagged UNSOURCED when evidence is missing.
        </p>
        <button
          type="button"
          onClick={onRunResearch}
          disabled={researchRunning}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-lg disabled:opacity-60"
        >
          {researchRunning ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
          <span>{researchRunning ? 'Verifying Claims...' : `Verify Sources for ${activeSymbol}`}</span>
        </button>
      </div>
    );
  }

  const verifiedCount = activeSession.citations.filter(
    (c) => c.verificationStatus === 'VERIFIED'
  ).length;
  const unsourcedCount = activeSession.citations.filter(
    (c) => c.verificationStatus === 'UNSOURCED'
  ).length;

  return (
    <div className="space-y-6">
      {/* Summary Header & Filters */}
      <section className="bg-[#0D1628] border border-slate-800/80 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-100">
              Claim-Level Source Verification — {activeSession.companyName}
            </h2>
            <p className="text-xs text-slate-400 mt-1 font-mono-tabular">
              {verifiedCount} VERIFIED · {unsourcedCount} UNSOURCED · {activeSession.sources.length}{' '}
              Retrieved Source Documents
            </p>
          </div>

          <div className="flex items-center gap-1 bg-slate-900/80 p-1 rounded-lg border border-slate-800">
            {(['ALL', 'VERIFIED', 'UNSOURCED'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 text-xs rounded-md font-mono-tabular transition-colors ${
                  statusFilter === st
                    ? 'bg-cyan-500/20 text-cyan-300 font-medium'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-800/80">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 text-xs rounded-lg transition-colors whitespace-nowrap ${
                categoryFilter === cat
                  ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/35 font-medium'
                  : 'bg-slate-900/60 text-slate-400 border border-slate-800 hover:text-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </section>

      {/* Claim-Level Citation Records */}
      <section className="space-y-3">
        {filteredCitations.length === 0 ? (
          <div className="bg-[#0D1628] border border-slate-800/80 rounded-xl p-6 text-center text-xs text-slate-400">
            No citations match the selected category and verification filter.
          </div>
        ) : (
          filteredCitations.map((c) => {
            const href = safeExternalHref(c.sourceUrl);
            const statusColor =
              c.verificationStatus === 'VERIFIED'
                ? 'text-emerald-400'
                : c.verificationStatus === 'PARTIAL'
                  ? 'text-amber-400'
                  : 'text-rose-400';

            return (
              <article
                key={c.id}
                className="bg-[#0D1628] border border-slate-800/80 rounded-xl p-5 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1 max-w-4xl">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                      <span className={`font-mono-tabular font-semibold ${statusColor}`}>
                        {c.verificationStatus}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{c.sourceCategory}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">
                        Published: {c.publishedAt ? formatIstTimestamp(c.publishedAt) : 'Not listed'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">
                        Retrieved: {formatIstTimestamp(c.retrievedAt)}
                      </span>
                    </div>
                    <h3 className="text-sm font-semibold text-slate-100">{c.claimText}</h3>
                  </div>

                  {href ? (
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-cyan-300 bg-cyan-500/10 border border-cyan-500/30 rounded-lg hover:bg-cyan-500/20 shrink-0 whitespace-nowrap"
                    >
                      Open Source <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  ) : (
                    <span className="font-mono-tabular text-xs text-rose-400 shrink-0">
                      No Source URL
                    </span>
                  )}
                </div>

                <div className="pt-2 border-t border-slate-800/70 text-xs space-y-1">
                  <p className="text-slate-300 font-medium">{c.sourceTitle}</p>
                  <p className="text-slate-400 leading-relaxed">
                    Supporting Passage: &ldquo;{c.supportingPassage}&rdquo;
                  </p>
                </div>
              </article>
            );
          })
        )}
      </section>
    </div>
  );
}
