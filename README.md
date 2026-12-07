# TailPulse — Autonomous Solana Long-Tail Discovery & Risk-Guarded Capital Agent

> **Submission Target:** CoinGecko API & Superteam "Long Tail" Hackathon ($31,250 USDC, Dec 1–15) & OOBE Autonomous Capital Agent ($500 USDC, Dec 24)

**TailPulse** is an autonomous Solana long-tail DEX discovery and risk-guarded capital allocation agent built with **zero native dependencies** on Node 22/24. It ingests live Solana DEX pool data via CoinGecko / GeckoTerminal (with deterministic offline fallback), computes multi-factor long-tail momentum & spread/slippage anomaly scores, enforces hard risk-policy guardrails, and generates **unsigned Jupiter-compatible swap route intents** alongside a live paper-trading simulator.

---

## Architecture

```mermaid
flowchart TD
    A["CoinGecko / GeckoTerminal Solana DEX API"] -->|Live Trending & New Pools| B["Long-Tail Analytics Engine (src/coingecko.mjs)"]
    A2["Cached Solana Pool Snapshot (Offline Fallback)"] -->|Deterministic Mode| B
    B -->|Vol/TVL, Holder/Age Momentum, Slippage Anomaly, Breakout Score| C["Risk-Guarded Policy Engine (src/risk_guard.mjs)"]
    P["User Risk Policy Sliders (MaxPos, DailyCap, MinLiq, MaxSlip, StopLoss)"] --> C
    C -->|Blocked: Guardrail Reasons| L["Auditable Decision Ledger (src/agent.mjs)"]
    C -->|Approved| D["Jupiter Route Intent Builder"]
    D -->|quote + routePlan + expectedOut| E["Unsigned Solana Tx Payload (Read-Only Wallet)"]
    D -->|Paper Mode| F["Paper Portfolio & Stop-Loss Simulator"]
    F --> L
    E --> L
    L --> UI["Solana Live Dashboard & REST API (server.mjs + public/)"]
```

---

## Core Capabilities

1. **Long-Tail Discovery & Scoring (`src/coingecko.mjs`)**
   - Queries Solana trending DEX pools on Raydium CLMM, Orca Whirlpool, Meteora DLMM, and PumpSwap via GeckoTerminal / CoinGecko API (`COINGECKO_API_KEY` optional).
   - Automatic deterministic fallback (`CACHED_SOLANA_POOLS`) when offline or rate-limited.
   - Computes:
     - `volumeToLiquidityRatio` (24h Volume / TVL)
     - `holderAgeMomentumScore` (holder growth, pool age sweet-spot, buy/sell pressure)
     - `spreadSlippageAnomalyScore` (depth vs spread & churn mismatch)
     - `breakoutScore` (0–100 composite alpha metric) & explicit `riskFlags`

2. **Risk-Guarded Autonomous Policy Engine (`src/risk_guard.mjs`)**
   - Strictly enforces:
     - `maxPositionUsd` (default `$250`)
     - `maxDailySpendUsd` (default `$1,000`)
     - `minLiquidityUsd` (default `$50,000`)
     - `maxSlippageBps` (default `150 bps`)
     - `stopLossPct` (default `12%` drawdown guard & open position auto-exit)
     - `minBreakoutScore` (default `58`) & `maxAnomalyScore` (default `65`)

3. **Jupiter-Compatible Unsigned Intent & Paper Simulation (`src/agent.mjs`)**
   - Generates `quote`, `routePlan`, `expectedOut`, and `unsignedTransactionPayload` (`signed: false`, `requiresWalletSignature: true`) tied to read-only Solana address `5KvoZtKg1zbJBELEFEDS4ZdcSdbUTkf6oq7jL8wrkDUj` — **never signs or spends real funds**.
   - Paper trading simulator tracks cash, open positions, realized/unrealized PnL, and autonomous stop-loss exits.

4. **REST API & Solana Dashboard (`server.mjs`, `public/`)**
   - `GET /api/health`
   - `GET /api/long-tail-feed`
   - `GET /api/agent/policy` / `POST /api/agent/policy`
   - `POST /api/agent/evaluate`
   - `POST /api/agent/simulate-cycle`
   - `POST /api/agent/reset`
   - `GET /api/agent/ledger`

---

## Quick Start

```bash
# Run automated unit + REST API integration tests
npm test

# Run core agent smoke check (offline deterministic mode)
npm run smoke

# Start live server (uses live GeckoTerminal API with automatic fallback)
npm start

# Start in strict deterministic offline mode
node server.mjs --offline
```

Open `http://127.0.0.1:3789` in your browser.

---

## Superteam "Long Tail" Hackathon Submission Checklist

- [x] **Real Solana DEX & Long-Tail Token Analytics**: Live CoinGecko / GeckoTerminal pool ingestion + Vol/TVL, holder momentum, spread/slippage anomaly, and breakout scoring.
- [x] **Autonomous Capital / Risk Guardrails**: Hard limits on max position, daily spend cap, min liquidity, max slippage bps, anomaly ceiling, and stop-loss protection.
- [x] **Solana DeFi Execution Readiness**: Generates Jupiter-compatible `quote`, `routePlan`, `expectedOut`, and unsigned v0 wallet payloads for read-only address `5KvoZtKg1zbJBELEFEDS4ZdcSdbUTkf6oq7jL8wrkDUj`.
- [x] **Zero-Key Safety**: Never stores private keys, never signs mainnet transactions; safe paper-trading & unsigned-intent simulation modes.
- [x] **Interactive Demo Dashboard & API**: Full-stack dashboard with live risk sliders, one-click cycle execution, and auditable decision ledger.
- [x] **Automated Test Suite**: Unit + API integration tests passing on Node 24 (`node --test`).
- [x] **Demo Walkthrough Script**: Included in [DEMO_SCRIPT.md](./DEMO_SCRIPT.md).
