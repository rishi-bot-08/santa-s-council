import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import { CONFIG } from './config.ts';

const rawDbPath = CONFIG.sqliteDbPath;
const resolvedDbPath = path.resolve(process.cwd(), rawDbPath);
const dbDir = path.dirname(resolvedDbPath);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}
fs.accessSync(dbDir, fs.constants.R_OK | fs.constants.W_OK);

export const db = new Database(resolvedDbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS research_sessions (
    id TEXT PRIMARY KEY,
    symbol TEXT NOT NULL,
    company_name TEXT NOT NULL,
    exchange TEXT NOT NULL,
    quote_json TEXT NOT NULL,
    history_json TEXT NOT NULL,
    fundamentals_json TEXT NOT NULL,
    sources_json TEXT NOT NULL,
    report_json TEXT NOT NULL,
    agents_json TEXT NOT NULL,
    forecast_json TEXT NOT NULL,
    citations_json TEXT NOT NULL,
    security_notice TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_research_symbol_created
    ON research_sessions (symbol, created_at DESC);

  CREATE TABLE IF NOT EXISTS citations (
    id TEXT PRIMARY KEY,
    session_id TEXT NOT NULL,
    symbol TEXT NOT NULL,
    claim_text TEXT NOT NULL,
    source_title TEXT NOT NULL,
    source_url TEXT,
    source_category TEXT NOT NULL,
    supporting_passage TEXT NOT NULL,
    published_at TEXT,
    retrieved_at TEXT NOT NULL,
    verification_status TEXT NOT NULL,
    FOREIGN KEY (session_id) REFERENCES research_sessions(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS manipulation_scans (
    id TEXT PRIMARY KEY,
    symbol TEXT,
    input_preview TEXT NOT NULL,
    is_suspicious INTEGER NOT NULL,
    injection_detected INTEGER NOT NULL,
    risk_level TEXT NOT NULL,
    verification_status TEXT NOT NULL,
    result_json TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS paper_portfolio_config (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    starting_capital REAL NOT NULL,
    cash_balance REAL NOT NULL,
    max_position_pct REAL NOT NULL,
    max_sector_pct REAL NOT NULL,
    max_drawdown_pct REAL NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS paper_positions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    symbol TEXT NOT NULL UNIQUE,
    company_name TEXT NOT NULL,
    sector TEXT NOT NULL,
    quantity REAL NOT NULL,
    avg_price REAL NOT NULL,
    added_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS paper_transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    symbol TEXT NOT NULL,
    side TEXT NOT NULL,
    quantity REAL NOT NULL,
    price REAL NOT NULL,
    total_value REAL NOT NULL,
    notes TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS shock_simulations (
    id TEXT PRIMARY KEY,
    symbol TEXT NOT NULL,
    scenario_type TEXT NOT NULL,
    event_title TEXT NOT NULL,
    event_description TEXT NOT NULL,
    event_category TEXT NOT NULL,
    event_source_url TEXT,
    is_hypothetical INTEGER NOT NULL,
    result_json TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS market_cache (
    cache_key TEXT PRIMARY KEY,
    payload_json TEXT NOT NULL,
    fetched_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL
  );
`);

// Seed initial paper portfolio configuration row if absent (virtual INR 10,00,000 starting capital, 0 positions)
const existingConfig = db.prepare('SELECT id FROM paper_portfolio_config WHERE id = 1').get();
if (!existingConfig) {
  db.prepare(
    `INSERT INTO paper_portfolio_config (
      id, starting_capital, cash_balance, max_position_pct, max_sector_pct, max_drawdown_pct, updated_at
    ) VALUES (1, 1000000, 1000000, 25, 40, 15, ?)`
  ).run(new Date().toISOString());
}
