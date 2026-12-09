import type {
  PaperPortfolioConfig,
  PaperPortfolioState,
  PaperPositionView,
  PaperTransaction,
  PortfolioRiskAlert,
  StressTestResult,
} from '../../src/types/nexus.ts';
import { db } from '../database.ts';
import {
  getCompanyFundamentals,
  getStockQuote,
  normalizeIndianSymbol,
} from '../marketData/marketService.ts';

interface DbConfigRow {
  starting_capital: number;
  cash_balance: number;
  max_position_pct: number;
  max_sector_pct: number;
  max_drawdown_pct: number;
}

interface DbPositionRow {
  id: number;
  symbol: string;
  company_name: string;
  sector: string;
  quantity: number;
  avg_price: number;
  added_at: string;
}

interface DbTxRow {
  id: number;
  symbol: string;
  side: 'BUY' | 'SELL';
  quantity: number;
  price: number;
  total_value: number;
  notes: string;
  created_at: string;
}

function getDbConfig(): PaperPortfolioConfig {
  const row = db
    .prepare(
      'SELECT starting_capital, cash_balance, max_position_pct, max_sector_pct, max_drawdown_pct FROM paper_portfolio_config WHERE id = 1'
    )
    .get() as DbConfigRow;

  return {
    startingCapital: row.starting_capital,
    cashBalance: row.cash_balance,
    maxPositionPct: row.max_position_pct,
    maxSectorPct: row.max_sector_pct,
    maxDrawdownPct: row.max_drawdown_pct,
  };
}

export async function getPaperPortfolioState(options?: {
  forceRefresh?: boolean;
}): Promise<PaperPortfolioState> {
  const config = getDbConfig();
  const rows = db
    .prepare(
      'SELECT id, symbol, company_name, sector, quantity, avg_price, added_at FROM paper_positions ORDER BY added_at DESC'
    )
    .all() as DbPositionRow[];

  const quotes = await Promise.all(
    rows.map((r) => getStockQuote(r.symbol, { forceRefresh: options?.forceRefresh }))
  );

  let totalInvestedValue = 0;
  let totalCostBasis = 0;
  let pricedPositionsCount = 0;
  let unpricedPositionsCount = 0;

  const intermediate = rows.map((row, idx) => {
    const q = quotes[idx];
    const currentPrice = q.lastTradedPrice;
    const costBasis = row.quantity * row.avg_price;
    totalCostBasis += costBasis;

    let marketValue: number | null = null;
    let unrealisedPnl: number | null = null;
    let unrealisedPnlPct: number | null = null;

    if (currentPrice !== null) {
      marketValue = Number((row.quantity * currentPrice).toFixed(2));
      unrealisedPnl = Number((marketValue - costBasis).toFixed(2));
      unrealisedPnlPct = costBasis > 0 ? Number(((unrealisedPnl / costBasis) * 100).toFixed(2)) : 0;
      totalInvestedValue += marketValue;
      pricedPositionsCount += 1;
    } else {
      // If live quote is unavailable, fall back strictly to cost basis for equity sum ONLY while flagging UNAVAILABLE
      totalInvestedValue += costBasis;
      unpricedPositionsCount += 1;
    }

    return {
      row,
      q,
      currentPrice,
      marketValue,
      unrealisedPnl,
      unrealisedPnlPct,
    };
  });

  const totalEquity = Number((config.cashBalance + totalInvestedValue).toFixed(2));
  const totalUnrealisedPnl = Number(
    intermediate.reduce((sum, p) => sum + (p.unrealisedPnl ?? 0), 0).toFixed(2)
  );
  const totalUnrealisedPnlPct =
    totalCostBasis > 0 ? Number(((totalUnrealisedPnl / totalCostBasis) * 100).toFixed(2)) : 0;

  const drawdownFromStartPct =
    config.startingCapital > 0 && totalEquity < config.startingCapital
      ? Number((((config.startingCapital - totalEquity) / config.startingCapital) * 100).toFixed(2))
      : 0;

  const positions: PaperPositionView[] = intermediate.map((item) => {
    const valForWeight = item.marketValue ?? item.row.quantity * item.row.avg_price;
    const weightPct =
      totalEquity > 0 ? Number(((valForWeight / totalEquity) * 100).toFixed(2)) : 0;

    return {
      id: item.row.id,
      symbol: item.row.symbol,
      companyName: item.q.companyName !== item.row.symbol ? item.q.companyName : item.row.company_name,
      sector: item.row.sector,
      quantity: item.row.quantity,
      avgPrice: item.row.avg_price,
      currentPrice: item.currentPrice,
      freshnessStatus: item.q.freshnessStatus,
      marketValue: item.marketValue,
      unrealisedPnl: item.unrealisedPnl,
      unrealisedPnlPct: item.unrealisedPnlPct,
      weightPct,
      marketTimestamp: item.q.marketTimestamp,
      error: item.q.error,
    };
  });

  const sectorMap = new Map<string, number>();
  for (const p of positions) {
    const val = p.marketValue ?? p.quantity * p.avgPrice;
    sectorMap.set(p.sector, (sectorMap.get(p.sector) ?? 0) + val);
  }
  const sectorExposure = Array.from(sectorMap.entries())
    .map(([sector, value]) => ({
      sector,
      value: Number(value.toFixed(2)),
      weightPct: totalEquity > 0 ? Number(((value / totalEquity) * 100).toFixed(2)) : 0,
    }))
    .sort((a, b) => b.value - a.value);

  const riskAlerts: PortfolioRiskAlert[] = [];

  for (const p of positions) {
    if ((p.weightPct ?? 0) > config.maxPositionPct) {
      riskAlerts.push({
        id: `pos-${p.symbol}`,
        severity: (p.weightPct ?? 0) > config.maxPositionPct * 1.3 ? 'CRITICAL' : 'WARNING',
        category: 'CONCENTRATION',
        message: `${p.symbol} represents ${p.weightPct}% of portfolio equity, exceeding your ${config.maxPositionPct}% single-position limit.`,
      });
    }
    if (p.freshnessStatus === 'UNAVAILABLE') {
      riskAlerts.push({
        id: `unavail-${p.symbol}`,
        severity: 'WARNING',
        category: 'DATA_UNAVAILABLE',
        message: `Live/delayed market price for ${p.symbol} is currently unavailable; valuation uses entry cost basis.`,
      });
    }
  }

  for (const s of sectorExposure) {
    if (s.weightPct > config.maxSectorPct) {
      riskAlerts.push({
        id: `sec-${s.sector}`,
        severity: s.weightPct > config.maxSectorPct * 1.25 ? 'CRITICAL' : 'WARNING',
        category: 'SECTOR',
        message: `${s.sector} sector concentration is ${s.weightPct}%, above your ${config.maxSectorPct}% sector limit.`,
      });
    }
  }

  if (drawdownFromStartPct > config.maxDrawdownPct) {
    riskAlerts.push({
      id: 'drawdown-limit',
      severity: 'CRITICAL',
      category: 'DRAWDOWN',
      message: `Simulated drawdown from starting capital is ${drawdownFromStartPct}%, breaching your ${config.maxDrawdownPct}% max drawdown guardrail.`,
    });
  }

  const investedBase = positions.reduce((s, p) => s + (p.marketValue ?? p.quantity * p.avgPrice), 0);
  const topSector = sectorExposure[0];

  const stressTests: StressTestResult[] = [
    {
      scenario: 'Broad Equity Correction (-10%)',
      description: 'Simulated 10% uniform drop across all equity holdings (cash unaffected).',
      estimatedImpactInr: Number((-0.1 * investedBase).toFixed(2)),
      estimatedImpactPct: totalEquity > 0 ? Number((((-0.1 * investedBase) / totalEquity) * 100).toFixed(2)) : 0,
      postShockEquity: Number((totalEquity - 0.1 * investedBase).toFixed(2)),
    },
    {
      scenario: 'Severe Index Selloff (-20%)',
      description: 'Simulated 20% equity market drawdown reflecting macro liquidity tightening.',
      estimatedImpactInr: Number((-0.2 * investedBase).toFixed(2)),
      estimatedImpactPct: totalEquity > 0 ? Number((((-0.2 * investedBase) / totalEquity) * 100).toFixed(2)) : 0,
      postShockEquity: Number((totalEquity - 0.2 * investedBase).toFixed(2)),
    },
    {
      scenario: topSector
        ? `Top Sector Shock: ${topSector.sector} (-25%)`
        : 'Top Sector Shock (-25%)',
      description: topSector
        ? `Idiosyncratic 25% decline in your largest sector exposure (${topSector.sector}).`
        : 'Add positions to test sector-specific shocks.',
      estimatedImpactInr: topSector ? Number((-0.25 * topSector.value).toFixed(2)) : 0,
      estimatedImpactPct:
        topSector && totalEquity > 0
          ? Number((((-0.25 * topSector.value) / totalEquity) * 100).toFixed(2))
          : 0,
      postShockEquity: topSector
        ? Number((totalEquity - 0.25 * topSector.value).toFixed(2))
        : totalEquity,
    },
    {
      scenario: 'RBI Surprise +150 bps Rate Hike',
      description: 'Estimated -8% valuation compression on equity holdings from higher discount rates.',
      estimatedImpactInr: Number((-0.08 * investedBase).toFixed(2)),
      estimatedImpactPct: totalEquity > 0 ? Number((((-0.08 * investedBase) / totalEquity) * 100).toFixed(2)) : 0,
      postShockEquity: Number((totalEquity - 0.08 * investedBase).toFixed(2)),
    },
  ];

  const txRows = db
    .prepare(
      'SELECT id, symbol, side, quantity, price, total_value, notes, created_at FROM paper_transactions ORDER BY id DESC LIMIT 30'
    )
    .all() as DbTxRow[];

  const transactions: PaperTransaction[] = txRows.map((t) => ({
    id: t.id,
    symbol: t.symbol,
    side: t.side,
    quantity: t.quantity,
    price: t.price,
    totalValue: t.total_value,
    notes: t.notes,
    createdAt: t.created_at,
  }));

  return {
    config,
    positions,
    summary: {
      totalEquity,
      totalInvestedValue: Number(totalInvestedValue.toFixed(2)),
      cashBalance: Number(config.cashBalance.toFixed(2)),
      totalUnrealisedPnl,
      totalUnrealisedPnlPct,
      drawdownFromStartPct,
      pricedPositionsCount,
      unpricedPositionsCount,
    },
    sectorExposure,
    riskAlerts,
    stressTests,
    transactions,
    retrievedAt: new Date().toISOString(),
  };
}

export async function addSimulatedPosition(params: {
  symbol: string;
  allocationInr: number;
}): Promise<PaperPortfolioState> {
  const symbol = normalizeIndianSymbol(params.symbol);
  if (!symbol) throw new Error('Invalid ticker symbol.');
  if (!Number.isFinite(params.allocationInr) || params.allocationInr <= 0) {
    throw new Error('Simulated allocation must be greater than INR 0.');
  }

  const config = getDbConfig();
  if (params.allocationInr > config.cashBalance) {
    throw new Error(
      `Insufficient virtual cash balance (Available: INR ${config.cashBalance.toLocaleString('en-IN')}).`
    );
  }

  const [quote, fundamentals] = await Promise.all([
    getStockQuote(symbol, { forceRefresh: true }),
    getCompanyFundamentals(symbol),
  ]);

  if (quote.lastTradedPrice === null || quote.lastTradedPrice <= 0) {
    throw new Error(
      `Cannot simulate entry for ${symbol}: live/delayed market price is unavailable (${quote.error || 'no price'}).`
    );
  }

  const price = quote.lastTradedPrice;
  const quantity = Number((params.allocationInr / price).toFixed(4));
  const totalCost = Number((quantity * price).toFixed(2));
  const sector = fundamentals.sector || 'Unclassified';
  const now = new Date().toISOString();

  const tx = db.transaction(() => {
    const existing = db
      .prepare('SELECT id, quantity, avg_price FROM paper_positions WHERE symbol = ?')
      .get(symbol) as { id: number; quantity: number; avg_price: number } | undefined;

    if (existing) {
      const newQty = Number((existing.quantity + quantity).toFixed(4));
      const newAvg = Number(
        ((existing.quantity * existing.avg_price + totalCost) / newQty).toFixed(2)
      );
      db.prepare('UPDATE paper_positions SET quantity = ?, avg_price = ? WHERE id = ?').run(
        newQty,
        newAvg,
        existing.id
      );
    } else {
      db.prepare(
        'INSERT INTO paper_positions (symbol, company_name, sector, quantity, avg_price, added_at) VALUES (?, ?, ?, ?, ?, ?)'
      ).run(symbol, quote.companyName, sector, quantity, price, now);
    }

    db.prepare('UPDATE paper_portfolio_config SET cash_balance = ?, updated_at = ? WHERE id = 1').run(
      Number((config.cashBalance - totalCost).toFixed(2)),
      now
    );

    db.prepare(
      'INSERT INTO paper_transactions (symbol, side, quantity, price, total_value, notes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(
      symbol,
      'BUY',
      quantity,
      price,
      totalCost,
      `Simulated allocation (${quote.freshnessStatus} quote)`,
      now
    );
  });

  tx();
  return getPaperPortfolioState();
}

export async function closeSimulatedPosition(symbolInput: string): Promise<PaperPortfolioState> {
  const symbol = normalizeIndianSymbol(symbolInput);
  const existing = db
    .prepare('SELECT id, symbol, quantity, avg_price FROM paper_positions WHERE symbol = ?')
    .get(symbol) as { id: number; symbol: string; quantity: number; avg_price: number } | undefined;

  if (!existing) {
    throw new Error(`No simulated position found for ${symbol}.`);
  }

  const quote = await getStockQuote(symbol, { forceRefresh: true });
  const exitPrice = quote.lastTradedPrice ?? existing.avg_price;
  const proceeds = Number((existing.quantity * exitPrice).toFixed(2));
  const now = new Date().toISOString();
  const config = getDbConfig();

  const tx = db.transaction(() => {
    db.prepare('DELETE FROM paper_positions WHERE id = ?').run(existing.id);
    db.prepare('UPDATE paper_portfolio_config SET cash_balance = ?, updated_at = ? WHERE id = 1').run(
      Number((config.cashBalance + proceeds).toFixed(2)),
      now
    );
    db.prepare(
      'INSERT INTO paper_transactions (symbol, side, quantity, price, total_value, notes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(
      symbol,
      'SELL',
      existing.quantity,
      exitPrice,
      proceeds,
      quote.lastTradedPrice !== null
        ? `Simulated exit (${quote.freshnessStatus} quote)`
        : 'Simulated exit at cost basis (market price unavailable)',
      now
    );
  });

  tx();
  return getPaperPortfolioState();
}

export async function updatePortfolioSettings(params: {
  startingCapital?: number;
  maxPositionPct?: number;
  maxSectorPct?: number;
  maxDrawdownPct?: number;
  resetPortfolio?: boolean;
}): Promise<PaperPortfolioState> {
  const current = getDbConfig();
  const now = new Date().toISOString();

  const nextCapital =
    typeof params.startingCapital === 'number' && params.startingCapital >= 10000
      ? params.startingCapital
      : current.startingCapital;
  const nextMaxPos =
    typeof params.maxPositionPct === 'number' && params.maxPositionPct >= 5 && params.maxPositionPct <= 100
      ? params.maxPositionPct
      : current.maxPositionPct;
  const nextMaxSec =
    typeof params.maxSectorPct === 'number' && params.maxSectorPct >= 10 && params.maxSectorPct <= 100
      ? params.maxSectorPct
      : current.maxSectorPct;
  const nextMaxDd =
    typeof params.maxDrawdownPct === 'number' && params.maxDrawdownPct >= 2 && params.maxDrawdownPct <= 80
      ? params.maxDrawdownPct
      : current.maxDrawdownPct;

  if (params.resetPortfolio) {
    const tx = db.transaction(() => {
      db.prepare('DELETE FROM paper_positions').run();
      db.prepare('DELETE FROM paper_transactions').run();
      db.prepare(
        `UPDATE paper_portfolio_config
         SET starting_capital = ?, cash_balance = ?, max_position_pct = ?, max_sector_pct = ?, max_drawdown_pct = ?, updated_at = ?
         WHERE id = 1`
      ).run(nextCapital, nextCapital, nextMaxPos, nextMaxSec, nextMaxDd, now);
    });
    tx();
  } else {
    // Adjust cash proportionally if starting capital increased/decreased only via delta
    const delta = nextCapital - current.startingCapital;
    const nextCash = Math.max(0, Number((current.cashBalance + delta).toFixed(2)));
    db.prepare(
      `UPDATE paper_portfolio_config
       SET starting_capital = ?, cash_balance = ?, max_position_pct = ?, max_sector_pct = ?, max_drawdown_pct = ?, updated_at = ?
       WHERE id = 1`
    ).run(nextCapital, nextCash, nextMaxPos, nextMaxSec, nextMaxDd, now);
  }

  return getPaperPortfolioState();
}
