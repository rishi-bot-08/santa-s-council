# NEXUS AI — Autonomous Financial Research Desk

## 1. Project Name
**NEXUS AI** — Autonomous Financial Research Desk

## 2. Problem Statement
> *"Build an autonomous AI research desk that is right, sourced and hard to fool."*

First-time Indian retail investors face fragmented financial filings, unverified social-media tips, hidden conflicts of interest, and AI hallucinations. NEXUS AI solves this by combining live/delayed NSE & BSE market feeds, independent multi-agent adversarial AI reasoning, claim-level source verification, defensive prompt-injection isolation, and risk-managed paper portfolios inside a single financial intelligence terminal.

## 3. Project Overview
NEXUS AI is a full-stack equity research platform focused on Indian NSE/BSE-listed companies (such as `RELIANCE.NS`, `TCS.NS`, `INFY.NS`, `HDFCBANK.NS`, `ITC.NS`, `SBIN.NS`). Every research run fetches live/delayed market quotes, dynamic historical OHLCV bars, financial ratios, and recent news articles, enforces strict untrusted-data boundaries, runs four independent Gemini AI agents, and persists sessions, citations, and simulated portfolios in SQLite.

## 4. Features (8 Core Modules + Settings)
1. **Market Overview**: Live/delayed Indian benchmarks (`^NSEI` NIFTY 50, `^BSESN` SENSEX, `^NSEBANK`, `^INDIAVIX`), interactive OHLCV price charts (`1M`–`1Y`), Indian stock search, and recently researched companies.
2. **Company Research**: Organized company profile, valuation & profitability indicators (with missing fields explicitly marked `Unavailable`), positive/negative factors, recent developments, and retrieved source links.
3. **Multi-Agent AI Debate**: Four independent Gemini calls — **Bullish Analyst**, **Bearish Analyst**, **Neutral Analyst**, and **Judge Agent (Evidence Arbiter)** — explicitly separating observed facts from interpretations, surfacing contradictions, and rejecting unsupported claims.
4. **Forecast Centre**: Multi-horizon (`1 Week`, `4 Weeks`, `3 Months`) model-estimated directional probabilities relative to NIFTY 50, grounded in historical volatility, drawdown, momentum, and Judge reasoning, with explicit non-calibration disclosures.
5. **Source Verification**: Claim-level citation table mapping claims to retrieved URLs, categories, supporting passages, publication dates, and retrieval timestamps, labeling unverified assertions `UNSOURCED`.
6. **Manipulation Detector**: Forensic scanner combining deterministic prompt-injection signature detection and AI verification to flag rumours, coordinated promotional language, contradictions, and hidden instruction attacks.
7. **Paper Portfolio**: Virtual-INR simulated portfolio valued at live/delayed market quotes with concentration, sector exposure, and drawdown guardrails plus 4 portfolio stress-test scenarios.
8. **Market Shock Simulator**: Live event injection workspace supporting **Real Shock**, **Fake Shock**, and **Poisoned Document** tests with side-by-side thesis diffs and explanation of changes.
9. **Settings & Diagnostics**: Live provider/database health checks, configurable auto-refresh intervals, data-freshness policy, and regulatory risk disclosures.

## 5. Technology Stack
- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Recharts, Lucide React
- **Backend**: Node.js, Express, TypeScript (`tsx`), Zod request validation
- **AI Engine**: `@google/genai` SDK (`gemini-4-hydrogen` server-side calls with structured JSON `responseSchema` and `ThinkingLevel`)
- **Market Data & News**: `yahoo-finance2` (NSE/BSE quotes, historical OHLCV, `quoteSummary` fundamentals, search) + Google News India RSS (`fast-xml-parser`)
- **Database**: SQLite via `better-sqlite3` (`data/nexus_ai.db`)

## 6. System Architecture
```text
Browser (React + Vite + Recharts)
   │  REST JSON (/api/*)
   ▼
Express Server (server.ts -> server/routes/api.ts)
   ├── server/marketData/marketService.ts   ──▶ Yahoo Finance NSE/BSE + Google News RSS
   ├── server/security/sanitizer.ts         ──▶ Injection scanner & <UNTRUSTED_EXTERNAL_DATA> wrapper
   ├── server/agents/researchEngine.ts      ──▶ 4 independent Gemini agent calls
   ├── server/forecasting/forecastEngine.ts ──▶ Evidence + historical stats forecaster
   ├── server/verification/manipulationService.ts
   ├── server/portfolio/portfolioService.ts
   ├── server/shockSimulator/shockService.ts
   └── server/database.ts                   ──▶ SQLite (research_sessions, citations, scans, portfolio, shocks)
```

## 7. Multi-Agent Architecture
1. **Evidence Compiler**: Aggregates live/delayed quote, historical statistics (return, annualized volatility, max drawdown, SMA20/SMA50), fundamentals, and sanitized news URLs into an indexed `EvidencePacket`.
2. **Agent 1 (Bullish Analyst)**, **Agent 2 (Bearish Analyst)**, and **Agent 3 (Neutral Analyst)** execute in parallel as independent Gemini API calls over the exact same `EvidencePacket`.
3. **Agent 4 (Judge Agent)** receives all three agent outputs alongside the raw `EvidencePacket`, audits contradictions, rejects unsupported claims, and produces the final thesis.

## 8. Market Data Sources & Freshness Policy
- **Equities & Indices**: `yahoo-finance2` (`*.NS` for NSE, `*.BO` for BSE, `^NSEI`, `^BSESN`).
- **News & Filings**: Yahoo Finance news feed + Google News India RSS (`hl=en-IN&gl=IN`).
- **Freshness Labels**:
  - `LIVE`: Shown only when provider reports 0-minute delay during an active market session.
  - `DELAYED`: Shown when exchange feed carries a delay (typically 15 minutes on NSE via Yahoo Finance).
  - `HISTORICAL`: Shown for closed-market snapshots and OHLCV bar series.
  - `UNAVAILABLE`: Shown when upstream retrieval fails (never replaced with synthetic prices).

## 9. AI Provider Information
- Powered by Google Gemini (`@google/genai` SDK, model `gemini-4-hydrogen`) invoked exclusively on the backend (`server/config.ts`).
- `GEMINI_API_KEY` is never exposed to browser code.

## 10. Installation Instructions
```bash
npm install
cp .env.example .env
# Add your GEMINI_API_KEY in .env
```

## 11. Environment Variables
See `.env.example`:
- `GEMINI_API_KEY`: Server-side Gemini API key (required for AI agents, detector, and shock simulator).
- `PORT`: Listening port (defaults to `3000`).
- `SQLITE_DB_PATH`: SQLite database file path (defaults to `./data/nexus_ai.db`).
- `APP_URL`: Hosted application URL.

## 12. Running the Application (Frontend & Backend Together)
The Express server mounts Vite middleware in development and serves `dist/` in production on port `3000`:
```bash
# Development (full-stack Express + Vite on port 3000)
npm run dev

# Production build & start
npm run build
npm start
```

## 13. Deployment Instructions
1. Set `GEMINI_API_KEY` and `NODE_ENV=production` in your hosting environment (Render / Cloud Run / VPS).
2. Run build command: `npm install && npm run build`.
3. Run start command: `npm start` (`tsx server.ts`).
4. Note: Because SQLite persists to local disk (`./data/nexus_ai.db`), attach a persistent disk if deploying to ephemeral container platforms.

## 14. AI Coding Assistants Used
As required by hackathon transparency rules:
- Built with assistance from Google AI Studio Build coding agent (`Gemini 4 Hydrogen` / coding assistant) for full-stack architecture, TypeScript implementation, and UI engineering.

## 15. Limitations
- Market quotes via Yahoo Finance NSE/BSE are typically delayed by ~15 minutes during trading hours and do not constitute tick-by-tick real-time exchange streaming.
- Fundamental ratios depend on upstream Yahoo `quoteSummary` coverage; missing fields are marked `Unavailable`.
- Forecast probabilities are `MODEL_ESTIMATED` directional weights rather than statistically backtested calibration odds.

## 16. Risk Disclaimer
NEXUS AI is built strictly for educational research and hackathon demonstration purposes. It is **not** a SEBI-registered investment adviser, research analyst, or broker. All portfolio holdings and trades are virtual paper simulations. Nothing on this platform constitutes personalized investment advice. Consult a qualified, SEBI-registered financial adviser before investing real capital.
