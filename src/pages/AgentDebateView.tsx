import { ExternalLink, Loader2, Play, ShieldCheck } from 'lucide-react';
import type { AgentOutput, ResearchSession } from '../types/nexus';
import { formatIstTimestamp, safeExternalHref } from '../utils/formatters';

interface AgentDebateViewProps {
  activeSymbol: string;
  session: ResearchSession | null;
  researchRunning: boolean;
  onRunResearch: () => void;
}

function AgentCard({
  agent,
  accentColor,
}: {
  agent: AgentOutput;
  accentColor: 'emerald' | 'rose' | 'cyan';
}) {
  const titleColor =
    accentColor === 'emerald'
      ? 'text-emerald-400'
      : accentColor === 'rose'
        ? 'text-rose-400'
        : 'text-cyan-400';

  return (
    <article className="bg-[#0D1628] border border-slate-800/80 rounded-xl p-5 flex flex-col justify-between space-y-4">
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-800/80">
          <div>
            <h3 className={`text-sm font-semibold ${titleColor}`}>{agent.agentName}</h3>
            <p className="text-xs text-slate-400 mt-1">{agent.stanceSummary}</p>
          </div>
          <span className="font-mono-tabular text-[11px] text-slate-400 shrink-0">
            {agent.role}
          </span>
        </div>

        <div>
          <h4 className="text-xs font-semibold text-slate-200 mb-1.5">Analysis</h4>
          <p className="text-xs text-slate-300 leading-relaxed">{agent.analysis}</p>
        </div>

        <div>
          <h4 className="text-xs font-semibold text-slate-200 mb-1.5">Supporting Arguments</h4>
          <ul className="space-y-1.5 text-xs text-slate-300 list-disc pl-4">
            {agent.supportingArguments.map((arg, i) => (
              <li key={i}>{arg}</li>
            ))}
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-semibold text-slate-200 mb-1.5">Evidence Used</h4>
          <ul className="space-y-2 text-xs text-slate-300">
            {agent.evidenceUsed.map((ev, i) => {
              const href = safeExternalHref(ev.sourceUrl);
              return (
                <li key={i} className="pb-1.5 border-b border-slate-800/60 last:border-b-0">
                  <span>{ev.fact}</span>{' '}
                  {href ? (
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-mono-tabular text-[11px] text-cyan-400 hover:underline inline-flex items-center gap-0.5 ml-1"
                    >
                      [{ev.sourceId}] <ExternalLink className="w-3 h-3" />
                    </a>
                  ) : (
                    <span className="font-mono-tabular text-[11px] text-amber-400 ml-1">
                      [{ev.sourceId}]
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-semibold text-slate-200 mb-1.5">
            Facts vs. Interpretations
          </h4>
          <ul className="space-y-1.5 text-xs">
            {agent.factsVsInterpretations.slice(0, 4).map((item, i) => (
              <li key={i} className="text-slate-300">
                <span
                  className={`font-mono-tabular text-[11px] font-semibold mr-1.5 ${
                    item.type === 'FACT' ? 'text-emerald-400' : 'text-amber-400'
                  }`}
                >
                  {item.type}
                </span>
                {item.statement}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="pt-3 border-t border-slate-800/80 space-y-1.5 text-[11px] text-slate-400">
        <p>
          <span className="text-slate-300 font-medium">Missing Information:</span>{' '}
          {agent.missingInformation.length > 0
            ? agent.missingInformation.join('; ')
            : 'No critical gaps noted.'}
        </p>
        <p>
          <span className="text-slate-300 font-medium">Limitations:</span>{' '}
          {agent.limitationsDisclosed}
        </p>
      </div>
    </article>
  );
}

export function AgentDebateView({
  activeSymbol,
  session,
  researchRunning,
  onRunResearch,
}: AgentDebateViewProps) {
  const activeSession = session && session.symbol === activeSymbol ? session : null;

  if (!activeSession) {
    return (
      <div className="bg-[#0D1628] border border-slate-800/80 rounded-xl p-8 text-center space-y-3">
        <h2 className="text-base font-semibold text-slate-100">
          Multi-Agent Debate Not Run for {activeSymbol}
        </h2>
        <p className="text-xs text-slate-400 max-w-xl mx-auto leading-relaxed">
          NEXUS AI dispatches three independent Gemini analysts (Bullish, Bearish, and Neutral) on the exact same verified evidence packet, followed by a Judge Agent that checks citations, surfaces contradictions, and rejects unsupported claims.
        </p>
        <button
          type="button"
          onClick={onRunResearch}
          disabled={researchRunning}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-lg disabled:opacity-60"
        >
          {researchRunning ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
          <span>{researchRunning ? 'Running 4-Agent Debate...' : `Launch 4-Agent Debate for ${activeSymbol}`}</span>
        </button>
      </div>
    );
  }

  const { bullish, bearish, neutral, judge } = activeSession.agents;

  return (
    <div className="space-y-6">
      <div className="bg-[#0D1628] border border-slate-800/80 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-100">
            Multi-Agent Adversarial Debate — {activeSession.companyName} ({activeSession.symbol})
          </h2>
          <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>{activeSession.securityNotice}</span>
          </p>
        </div>
        <span className="font-mono-tabular text-xs text-slate-400">
          Session {formatIstTimestamp(activeSession.createdAt)}
        </span>
      </div>

      {/* Three Independent Analysts */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <AgentCard agent={bullish} accentColor="emerald" />
        <AgentCard agent={bearish} accentColor="rose" />
        <AgentCard agent={neutral} accentColor="cyan" />
      </div>

      {/* Agent 4: Judge Agent Verdict */}
      <section className="bg-[#0D1628] border border-cyan-500/30 rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800/80">
          <div>
            <h3 className="text-base font-semibold text-cyan-300">{judge.agentName}</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Cross-examined Bullish, Bearish, and Neutral outputs against raw market and news evidence
            </p>
          </div>
          <span className="font-mono-tabular text-sm font-semibold text-slate-100">
            Verdict Stance: {judge.stance}
          </span>
        </div>

        <div className="space-y-4">
          <div>
            <h4 className="text-xs font-semibold text-slate-300 mb-1">Final Balanced Research Thesis</h4>
            <p className="text-sm text-slate-100 leading-relaxed">{judge.finalThesis}</p>
          </div>

          <div>
            <h4 className="text-xs font-semibold text-slate-300 mb-1">Bull vs. Bear Comparison</h4>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              {judge.bullVsBearComparison}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-2">
          <div>
            <h4 className="text-xs font-semibold text-emerald-400 mb-2">Verified Evidence Claims</h4>
            <ul className="space-y-1.5 text-xs text-slate-300 list-disc pl-4">
              {judge.verifiedClaims.map((c, i) => (
                <li key={i}>{c}</li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold text-amber-400 mb-2">Contradictions Identified</h4>
            <ul className="space-y-1.5 text-xs text-slate-300 list-disc pl-4">
              {judge.contradictionsIdentified.length > 0 ? (
                judge.contradictionsIdentified.map((c, i) => <li key={i}>{c}</li>)
              ) : (
                <li>No direct contradictions between verified evidence and analyst claims.</li>
              )}
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold text-rose-400 mb-2">Rejected Unsupported Claims</h4>
            <ul className="space-y-1.5 text-xs text-slate-300 list-disc pl-4">
              {judge.rejectedUnsupportedClaims.length > 0 ? (
                judge.rejectedUnsupportedClaims.map((c, i) => <li key={i}>{c}</li>)
              ) : (
                <li>All major claims mapped cleanly to retrieved sources.</li>
              )}
            </ul>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-800/80 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div>
            <h4 className="font-semibold text-slate-200 mb-1">Final Judge Conclusion</h4>
            <p className="text-slate-300 leading-relaxed">{judge.finalConclusion}</p>
          </div>
          <div>
            <h4 className="font-semibold text-slate-200 mb-1">Data Limitations & Key Risks</h4>
            <p className="text-slate-400 leading-relaxed mb-1.5">{judge.dataLimitationStatement}</p>
            <p className="text-slate-300">Watchlist: {judge.keyRisksToWatch.join(' · ')}</p>
          </div>
        </div>
      </section>
    </div>
  );
}
