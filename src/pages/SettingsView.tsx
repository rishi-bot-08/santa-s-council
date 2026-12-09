import type { HealthStatus } from '../services/api';
import { formatIstTimestamp } from '../utils/formatters';

interface SettingsViewProps {
  health: HealthStatus | null;
  autoRefreshSec: number;
  onChangeAutoRefreshSec: (sec: number) => void;
}

export function SettingsView({
  health,
  autoRefreshSec,
  onChangeAutoRefreshSec,
}: SettingsViewProps) {
  return (
    <div className="space-y-6 max-w-4xl">
      {/* Live System & Provider Diagnostics */}
      <section className="bg-[#0D1628] border border-slate-800/80 rounded-xl p-5 space-y-4">
        <h2 className="text-base font-semibold text-slate-100">
          Market Data & AI Desk Diagnostics
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="border-b border-slate-800/70 pb-2.5">
            <span className="text-slate-400 block">Gemini AI Integration</span>
            <span
              className={`font-mono-tabular font-medium mt-0.5 block ${
                health?.geminiConfigured ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {health?.geminiConfigured
                ? `Configured (${health.geminiModel} · Server-Side)`
                : 'Missing GEMINI_API_KEY (Configure in Settings > Secrets)'}
            </span>
          </div>

          <div className="border-b border-slate-800/70 pb-2.5">
            <span className="text-slate-400 block">Market Data & News Providers</span>
            <span className="font-mono-tabular text-slate-100 mt-0.5 block">
              {health?.marketProvider || 'Yahoo Finance (NSE/BSE) + Google News RSS'}
            </span>
          </div>

          <div className="border-b border-slate-800/70 pb-2.5">
            <span className="text-slate-400 block">Persistence Engine</span>
            <span className="font-mono-tabular text-slate-100 mt-0.5 block">
              {health?.database || 'SQLite'}
            </span>
          </div>

          <div className="border-b border-slate-800/70 pb-2.5">
            <span className="text-slate-400 block">Last Health Check</span>
            <span className="font-mono-tabular text-slate-100 mt-0.5 block">
              {formatIstTimestamp(health?.timestamp)}
            </span>
          </div>
        </div>
      </section>

      {/* Auto-Refresh Configuration */}
      <section className="bg-[#0D1628] border border-slate-800/80 rounded-xl p-5 space-y-3">
        <h3 className="text-sm font-semibold text-slate-100">Automatic Market Data Refresh</h3>
        <p className="text-xs text-slate-400 leading-relaxed">
          Select how frequently NEXUS AI refreshes benchmark indices, active stock quotes, and paper portfolio valuations. Server-side caching (60s quote TTL) prevents excessive upstream requests.
        </p>
        <div className="flex flex-wrap items-center gap-2 pt-1">
          {[
            { label: 'Manual Only', val: 0 },
            { label: 'Every 30s', val: 30 },
            { label: 'Every 60s', val: 60 },
            { label: 'Every 120s', val: 120 },
          ].map((opt) => (
            <button
              key={opt.val}
              type="button"
              onClick={() => onChangeAutoRefreshSec(opt.val)}
              className={`px-3 py-1.5 text-xs rounded-lg transition-colors ${
                autoRefreshSec === opt.val
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/35 font-medium'
                  : 'bg-slate-900/70 text-slate-300 border border-slate-800 hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </section>

      {/* Data Freshness & Security Policy */}
      <section className="bg-[#0D1628] border border-slate-800/80 rounded-xl p-5 space-y-3 text-xs text-slate-300 leading-relaxed">
        <h3 className="text-sm font-semibold text-slate-100">
          Data Freshness & Security Architecture
        </h3>
        <ul className="space-y-2 list-disc pl-4">
          <li>
            <strong>LIVE vs DELAYED vs HISTORICAL:</strong> Quotes are labeled LIVE only when the provider confirms 0-minute delay during an active NSE/BSE trading session. Standard Yahoo Finance NSE quotes carry a 15-minute exchange delay and are strictly labeled DELAYED (or HISTORICAL when markets are closed).
          </li>
          <li>
            <strong>Prompt-Injection Isolation:</strong> All external news titles, snippets, company descriptions, and user-submitted shock events are scanned deterministically and wrapped inside untrusted-data boundaries before AI reasoning. Embedded directives are ignored.
          </li>
          <li>
            <strong>Strict Citation Integrity:</strong> Claim citations are cross-checked against actual retrieved source IDs. Claims without verifiable retrieved evidence are explicitly marked UNSOURCED.
          </li>
        </ul>
      </section>

      {/* Financial & Regulatory Risk Disclosure */}
      <section className="bg-[#0D1628] border border-amber-500/30 rounded-xl p-5 space-y-2 text-xs text-slate-300 leading-relaxed">
        <h3 className="text-sm font-semibold text-amber-300">
          Financial Research & Paper Trading Risk Disclosure
        </h3>
        <p>
          NEXUS AI is an educational financial research platform built for the PromptWaves Hackathon. It is not a SEBI-registered investment adviser or broker-dealer. Nothing generated by the multi-agent research desk, forecast module, or paper portfolio constitutes personalized financial, tax, or investment advice.
        </p>
        <p>
          All paper portfolio holdings and stress-test scenarios operate strictly with virtual INR capital. Probabilistic forecasts are model-estimated directional weights—not statistically calibrated guarantees. Always consult a qualified, SEBI-registered financial adviser before making real capital allocation decisions.
        </p>
      </section>
    </div>
  );
}
