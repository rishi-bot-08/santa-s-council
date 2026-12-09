import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Info, Loader2, Play } from 'lucide-react';
import type { ResearchSession } from '../types/nexus';
import { formatIstTimestamp, formatPct } from '../utils/formatters';

interface ForecastCentreViewProps {
  activeSymbol: string;
  session: ResearchSession | null;
  researchRunning: boolean;
  onRunResearch: () => void;
}

export function ForecastCentreView({
  activeSymbol,
  session,
  researchRunning,
  onRunResearch,
}: ForecastCentreViewProps) {
  const activeSession = session && session.symbol === activeSymbol ? session : null;

  if (!activeSession) {
    return (
      <div className="bg-[#0D1628] border border-slate-800/80 rounded-xl p-8 text-center space-y-3">
        <h2 className="text-base font-semibold text-slate-100">
          Probabilistic Forecast Not Generated for {activeSymbol}
        </h2>
        <p className="text-xs text-slate-400 max-w-xl mx-auto leading-relaxed">
          Run AI Research to compute historical volatility, drawdown, and trend metrics alongside the Judge Agent thesis to generate an evidence-grounded directional probability estimate.
        </p>
        <button
          type="button"
          onClick={onRunResearch}
          disabled={researchRunning}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-lg disabled:opacity-60"
        >
          {researchRunning ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
          <span>{researchRunning ? 'Generating Forecast...' : `Generate Forecast for ${activeSymbol}`}</span>
        </button>
      </div>
    );
  }

  const { forecast } = activeSession;
  const chartData = forecast.horizonBreakdown.map((h) => ({
    horizon: h.horizon,
    probability: h.estimatedProbabilityPct,
    direction: h.direction,
  }));

  return (
    <div className="space-y-6">
      {/* Calibration & Transparency Notice */}
      <div className="bg-[#0D1628] border border-amber-500/30 rounded-xl p-4 flex items-start gap-3">
        <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
        <div className="text-xs text-slate-300 leading-relaxed">
          <span className="font-semibold text-amber-300">
            Model-Estimated Probability Disclosure ({forecast.probabilityClassification}):
          </span>{' '}
          These figures represent AI model-estimated directional weights derived from retrieved market data and research evidence. They are <span className="underline">not</span> statistically calibrated backtest probabilities and do not guarantee future stock returns.
        </div>
      </div>

      {/* Primary Forecast & Multi-Horizon Bar Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="bg-[#0D1628] border border-slate-800/80 rounded-xl p-5 space-y-4">
          <div>
            <span className="text-xs text-slate-400">
              Primary Horizon · {forecast.primaryHorizon} vs {forecast.benchmark}
            </span>
            <h2 className="text-2xl font-semibold text-cyan-300 font-mono-tabular mt-1">
              {forecast.estimatedProbabilityPct}% {forecast.direction}
            </h2>
            <p className="text-[11px] text-slate-400 font-mono-tabular mt-1">
              Data timestamp: {formatIstTimestamp(forecast.dataTimestamp)}
            </p>
          </div>

          <div className="pt-3 border-t border-slate-800/80 space-y-2 text-xs">
            <h3 className="font-semibold text-slate-200">Forecast Reasoning</h3>
            <p className="text-slate-300 leading-relaxed">{forecast.reasoning}</p>
          </div>

          <div className="pt-3 border-t border-slate-800/80 grid grid-cols-3 gap-2 text-xs">
            <div>
              <span className="text-slate-400 block">Period Return</span>
              <span className="font-mono-tabular text-slate-100 font-medium">
                {formatPct(forecast.quantitativeInputs.periodReturnPct)}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block">Volatility</span>
              <span className="font-mono-tabular text-slate-100 font-medium">
                {formatPct(forecast.quantitativeInputs.annualizedVolatilityPct, false)}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block">Max Drawdown</span>
              <span className="font-mono-tabular text-slate-100 font-medium">
                {formatPct(forecast.quantitativeInputs.maxDrawdownPct, false)}
              </span>
            </div>
          </div>
        </section>

        <section className="lg:col-span-2 bg-[#0D1628] border border-slate-800/80 rounded-xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h3 className="text-sm font-semibold text-slate-100">
              Multi-Horizon Model-Estimated Probabilities
            </h3>
            <span className="font-mono-tabular text-xs text-slate-400">
              Benchmark: {forecast.benchmark}
            </span>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                <XAxis
                  dataKey="horizon"
                  stroke="#64748B"
                  tick={{ fill: '#CBD5E1', fontSize: 12 }}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  stroke="#64748B"
                  tick={{ fill: '#94A3B8', fontSize: 11 }}
                  tickLine={false}
                  tickFormatter={(v: number) => `${v}%`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0A1120',
                    borderColor: '#334155',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                  formatter={(v: unknown) => [`${v}% (Model-Estimated)`, 'Probability']}
                />
                <Bar dataKey="probability" fill="#06B6D4" radius={[6, 6, 0, 0]} maxBarSize={64} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 mt-4 border-t border-slate-800/80">
            {forecast.horizonBreakdown.map((h) => (
              <div key={h.horizon} className="text-xs space-y-1">
                <div className="flex items-center justify-between font-mono-tabular">
                  <span className="text-slate-200 font-semibold">{h.horizon}</span>
                  <span className="text-cyan-400">{h.estimatedProbabilityPct}%</span>
                </div>
                <p className="text-[11px] text-slate-400 font-mono-tabular">{h.direction}</p>
                <p className="text-slate-300 leading-relaxed">{h.reasoning}</p>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Methodology, Supporting Evidence, Risk Factors, Limitations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-[#0D1628] border border-slate-800/80 rounded-xl p-5 space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-100 mb-1.5">Methodology</h3>
            <p className="text-xs text-slate-300 leading-relaxed">{forecast.methodology}</p>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-100 mb-2">Supporting Evidence</h3>
            <ul className="space-y-2 text-xs text-slate-300 list-disc pl-4">
              {forecast.supportingEvidence.map((ev, i) => (
                <li key={i}>
                  {ev.point}{' '}
                  <span className="font-mono-tabular text-slate-400">
                    [{ev.sourceId || 'UNSOURCED'}]
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="bg-[#0D1628] border border-slate-800/80 rounded-xl p-5 space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-rose-400 mb-2">Downside & Invalidation Risks</h3>
            <ul className="space-y-1.5 text-xs text-slate-300 list-disc pl-4">
              {forecast.riskFactors.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-amber-400 mb-2">Confidence Limitations</h3>
            <ul className="space-y-1.5 text-xs text-slate-300 list-disc pl-4">
              {forecast.confidenceLimitations.map((lim, i) => (
                <li key={i}>{lim}</li>
              ))}
            </ul>
          </div>
        </section>
      </div>
    </div>
  );
}
