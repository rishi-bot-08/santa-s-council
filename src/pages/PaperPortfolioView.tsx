import { useState } from 'react';
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { AlertTriangle, Loader2, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { FreshnessTag } from '../components/FreshnessTag';
import { nexusApi } from '../services/api';
import type { PaperPortfolioState } from '../types/nexus';
import { formatInr, formatIstTimestamp, formatPct } from '../utils/formatters';

interface PaperPortfolioViewProps {
  activeSymbol: string;
  portfolio: PaperPortfolioState | null;
  onPortfolioChange: (next: PaperPortfolioState) => void;
}

const CHART_COLORS = ['#06B6D4', '#3B82F6', '#10B981', '#F59E0B', '#6366F1', '#EC4899'];

export function PaperPortfolioView({
  activeSymbol,
  portfolio,
  onPortfolioChange,
}: PaperPortfolioViewProps) {
  const [symbolInput, setSymbolInput] = useState(activeSymbol);
  const [allocationInr, setAllocationInr] = useState('150000');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [maxPos, setMaxPos] = useState(String(portfolio?.config.maxPositionPct ?? 25));
  const [maxSec, setMaxSec] = useState(String(portfolio?.config.maxSectorPct ?? 40));
  const [maxDd, setMaxDd] = useState(String(portfolio?.config.maxDrawdownPct ?? 15));
  const [startCap, setStartCap] = useState(String(portfolio?.config.startingCapital ?? 1000000));

  const handleAddPosition = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Number(allocationInr);
    if (!symbolInput.trim() || !Number.isFinite(amount) || amount <= 0) {
      setError('Provide a valid stock ticker and positive INR allocation.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const res = await nexusApi.addPortfolioPosition(symbolInput.trim(), amount);
      onPortfolioChange(res.portfolio);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add simulated position');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = async (symbol: string) => {
    setSubmitting(true);
    setError(null);
    try {
      const res = await nexusApi.closePortfolioPosition(symbol);
      onPortfolioChange(res.portfolio);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to close position');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveLimits = async (resetPortfolio = false) => {
    setSubmitting(true);
    setError(null);
    try {
      const res = await nexusApi.updatePortfolioSettings({
        startingCapital: Number(startCap),
        maxPositionPct: Number(maxPos),
        maxSectorPct: Number(maxSec),
        maxDrawdownPct: Number(maxDd),
        resetPortfolio,
      });
      onPortfolioChange(res.portfolio);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update portfolio settings');
    } finally {
      setSubmitting(false);
    }
  };

  if (!portfolio) {
    return (
      <div className="bg-[#0D1628] border border-slate-800/80 rounded-xl p-8 text-center text-xs text-slate-400">
        Loading simulated paper portfolio...
      </div>
    );
  }

  const pieData = [
    ...portfolio.sectorExposure.map((s) => ({ name: s.sector, value: s.value })),
    ...(portfolio.summary.cashBalance > 0
      ? [{ name: 'Virtual Cash', value: portfolio.summary.cashBalance }]
      : []),
  ];

  return (
    <div className="space-y-6">
      {/* Simulation Notice */}
      <div className="bg-[#0D1628] border border-cyan-500/25 rounded-xl px-4 py-3 text-xs text-slate-300 flex flex-wrap items-center justify-between gap-2">
        <span>
          <strong className="text-cyan-300">Paper Trading Simulation Only:</strong> Virtual INR capital only. No brokerage connection or real trade execution. Valued using live/delayed Yahoo Finance NSE quotes.
        </span>
        <span className="font-mono-tabular text-slate-400">
          Updated {formatIstTimestamp(portfolio.retrievedAt)}
        </span>
      </div>

      {/* Top Equity Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#0D1628] border border-slate-800/80 rounded-xl p-4">
          <span className="text-xs text-slate-400">Total Simulated Equity</span>
          <p className="font-mono-tabular text-xl font-semibold text-slate-100 mt-1">
            {formatInr(portfolio.summary.totalEquity)}
          </p>
        </div>
        <div className="bg-[#0D1628] border border-slate-800/80 rounded-xl p-4">
          <span className="text-xs text-slate-400">Available Virtual Cash</span>
          <p className="font-mono-tabular text-xl font-semibold text-slate-100 mt-1">
            {formatInr(portfolio.summary.cashBalance)}
          </p>
        </div>
        <div className="bg-[#0D1628] border border-slate-800/80 rounded-xl p-4">
          <span className="text-xs text-slate-400">Unrealised P&L</span>
          <p
            className={`font-mono-tabular text-xl font-semibold mt-1 ${
              portfolio.summary.totalUnrealisedPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {formatInr(portfolio.summary.totalUnrealisedPnl)} (
            {formatPct(portfolio.summary.totalUnrealisedPnlPct)})
          </p>
        </div>
        <div className="bg-[#0D1628] border border-slate-800/80 rounded-xl p-4">
          <span className="text-xs text-slate-400">Drawdown From Start</span>
          <p
            className={`font-mono-tabular text-xl font-semibold mt-1 ${
              portfolio.summary.drawdownFromStartPct > portfolio.config.maxDrawdownPct
                ? 'text-rose-400'
                : 'text-slate-100'
            }`}
          >
            {formatPct(portfolio.summary.drawdownFromStartPct, false)}
          </p>
        </div>
      </div>

      {/* Risk Alerts */}
      {portfolio.riskAlerts.length > 0 && (
        <section className="bg-[#0D1628] border border-rose-500/35 rounded-xl p-4 space-y-2">
          <h3 className="text-xs font-semibold text-rose-400">Active Risk Guardrail Alerts</h3>
          <ul className="space-y-1.5">
            {portfolio.riskAlerts.map((a) => (
              <li key={a.id} className="flex items-start gap-2 text-xs text-slate-200">
                <AlertTriangle
                  className={`w-4 h-4 shrink-0 mt-0.5 ${
                    a.severity === 'CRITICAL' ? 'text-rose-400' : 'text-amber-400'
                  }`}
                />
                <span>
                  <strong className="font-mono-tabular">[{a.category}]</strong> {a.message}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Add Position + Allocation Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="bg-[#0D1628] border border-slate-800/80 rounded-xl p-5 space-y-4">
          <h3 className="text-sm font-semibold text-slate-100">Add Simulated Position</h3>
          <form onSubmit={handleAddPosition} className="space-y-3 text-xs">
            <div>
              <label className="block text-slate-400 mb-1">NSE/BSE Symbol</label>
              <input
                type="text"
                value={symbolInput}
                onChange={(e) => setSymbolInput(e.target.value.toUpperCase())}
                placeholder="RELIANCE.NS"
                className="w-full px-3 py-2 bg-[#070D1A] border border-slate-700/80 rounded-lg text-slate-100 font-mono-tabular"
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Simulated Allocation (INR)</label>
              <input
                type="number"
                min={1000}
                step={1000}
                value={allocationInr}
                onChange={(e) => setAllocationInr(e.target.value)}
                className="w-full px-3 py-2 bg-[#070D1A] border border-slate-700/80 rounded-lg text-slate-100 font-mono-tabular"
              />
            </div>

            {error && <p className="text-rose-400">{error}</p>}

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-lg disabled:opacity-60"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              <span>Simulate Buy at Market Price</span>
            </button>
          </form>

          <div className="pt-4 border-t border-slate-800/80 space-y-3 text-xs">
            <h4 className="font-semibold text-slate-200">Risk Guardrails & Capital</h4>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-slate-400 mb-1">Starting Capital</label>
                <input
                  type="number"
                  value={startCap}
                  onChange={(e) => setStartCap(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-[#070D1A] border border-slate-700/80 rounded text-slate-100 font-mono-tabular"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Max Position %</label>
                <input
                  type="number"
                  value={maxPos}
                  onChange={(e) => setMaxPos(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-[#070D1A] border border-slate-700/80 rounded text-slate-100 font-mono-tabular"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Max Sector %</label>
                <input
                  type="number"
                  value={maxSec}
                  onChange={(e) => setMaxSec(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-[#070D1A] border border-slate-700/80 rounded text-slate-100 font-mono-tabular"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Max Drawdown %</label>
                <input
                  type="number"
                  value={maxDd}
                  onChange={(e) => setMaxDd(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-[#070D1A] border border-slate-700/80 rounded text-slate-100 font-mono-tabular"
                />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleSaveLimits(false)}
                disabled={submitting}
                className="flex-1 py-1.5 px-3 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg font-medium"
              >
                Save Limits
              </button>
              <button
                type="button"
                onClick={() => handleSaveLimits(true)}
                disabled={submitting}
                className="inline-flex items-center gap-1 py-1.5 px-3 bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 rounded-lg font-medium"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
            </div>
          </div>
        </section>

        {/* Sector & Cash Allocation Chart */}
        <section className="lg:col-span-2 bg-[#0D1628] border border-slate-800/80 rounded-xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-slate-100">
              Portfolio & Sector Exposure Breakdown
            </h3>
            <span className="text-xs text-slate-400 font-mono-tabular">
              Limit: {portfolio.config.maxSectorPct}% / sector
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={88}
                    paddingAngle={2}
                  >
                    {pieData.map((_, index) => (
                      <Cell key={index} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0A1120',
                      borderColor: '#334155',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                    formatter={(v: unknown) => [formatInr(Number(v)), 'Value']}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="space-y-2.5 text-xs">
              {pieData.map((entry, idx) => {
                const pct =
                  portfolio.summary.totalEquity > 0
                    ? ((entry.value / portfolio.summary.totalEquity) * 100).toFixed(1)
                    : '0.0';
                return (
                  <div
                    key={entry.name}
                    className="flex items-center justify-between border-b border-slate-800/70 pb-1.5"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                      />
                      <span className="text-slate-200">{entry.name}</span>
                    </div>
                    <span className="font-mono-tabular text-slate-300">
                      {formatInr(entry.value, 0)} ({pct}%)
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {/* Simulated Positions Table */}
      <section className="bg-[#0D1628] border border-slate-800/80 rounded-xl p-5">
        <h3 className="text-sm font-semibold text-slate-100 mb-3">Simulated Holdings</h3>
        {portfolio.positions.length === 0 ? (
          <p className="text-xs text-slate-400">
            No simulated positions yet. Add an NSE/BSE ticker above to start tracking live paper valuations and risk limits.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-2 pr-3 font-medium">Ticker</th>
                  <th className="py-2 px-3 font-medium">Sector</th>
                  <th className="py-2 px-3 font-medium text-right">Qty</th>
                  <th className="py-2 px-3 font-medium text-right">Avg Entry</th>
                  <th className="py-2 px-3 font-medium text-right">Market Price</th>
                  <th className="py-2 px-3 font-medium">Feed</th>
                  <th className="py-2 px-3 font-medium text-right">Market Value</th>
                  <th className="py-2 px-3 font-medium text-right">Unrealised P&L</th>
                  <th className="py-2 px-3 font-medium text-right">Weight</th>
                  <th className="py-2 pl-3 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {portfolio.positions.map((pos) => {
                  const pnlUp = (pos.unrealisedPnl ?? 0) >= 0;
                  return (
                    <tr key={pos.id} className="border-b border-slate-800/60">
                      <td className="py-2.5 pr-3">
                        <span className="font-mono-tabular text-cyan-400 font-medium">
                          {pos.symbol}
                        </span>
                        <span className="block text-[11px] text-slate-400 truncate max-w-[160px]">
                          {pos.companyName}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-slate-300">{pos.sector}</td>
                      <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-200">
                        {pos.quantity.toFixed(2)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-200">
                        {formatInr(pos.avgPrice)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-100">
                        {formatInr(pos.currentPrice)}
                      </td>
                      <td className="py-2.5 px-3">
                        <FreshnessTag status={pos.freshnessStatus} />
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-100">
                        {formatInr(pos.marketValue)}
                      </td>
                      <td
                        className={`py-2.5 px-3 text-right font-mono-tabular ${
                          pnlUp ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {formatInr(pos.unrealisedPnl)} ({formatPct(pos.unrealisedPnlPct)})
                      </td>
                      <td
                        className={`py-2.5 px-3 text-right font-mono-tabular ${
                          (pos.weightPct ?? 0) > portfolio.config.maxPositionPct
                            ? 'text-rose-400 font-semibold'
                            : 'text-slate-200'
                        }`}
                      >
                        {pos.weightPct !== null ? `${pos.weightPct}%` : 'Unavailable'}
                      </td>
                      <td className="py-2.5 pl-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleClose(pos.symbol)}
                          disabled={submitting}
                          className="inline-flex items-center gap-1 text-rose-400 hover:text-rose-300"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Close</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Stress-Testing Scenarios */}
      <section className="bg-[#0D1628] border border-slate-800/80 rounded-xl p-5">
        <h3 className="text-sm font-semibold text-slate-100 mb-3">Portfolio Stress-Testing Matrix</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {portfolio.stressTests.map((st) => (
            <div key={st.scenario} className="border border-slate-800 rounded-lg p-4 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-xs font-semibold text-slate-100">{st.scenario}</h4>
                <span className="font-mono-tabular text-xs font-semibold text-rose-400">
                  {formatInr(st.estimatedImpactInr)} ({formatPct(st.estimatedImpactPct)})
                </span>
              </div>
              <p className="text-[11px] text-slate-400">{st.description}</p>
              <p className="text-xs font-mono-tabular text-slate-300">
                Post-Shock Equity: {formatInr(st.postShockEquity)}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
