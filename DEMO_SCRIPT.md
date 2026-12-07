# TailPulse — 2-Minute Demo Script (Superteam "Long Tail" & OOBE Submission)

## 1. Setup (10 seconds)
Start the TailPulse server and open the dashboard:
```bash
npm start
# Open http://127.0.0.1:3789
```

## 2. Highlight Read-Only Safety & Live Discovery (25 seconds)
- Point out the top-right status pills:
  - **Feed Source**: `live-geckoterminal` (or `cached-fallback` offline).
  - **Wallet**: `5KvoZt...rkDUj` with **NO REAL SIGNING** badge.
- Scroll the **Solana Long-Tail DEX Scanner** table:
  - Show healthy high-breakout candidates (`NOS`, `ZEUS`, `KMNO`, `CLOUD`) with strong Vol/Liq ratios and `CLEAN` flags.
  - Contrast them with risk-flagged long-tail traps (`TAILX` flagged for `LOW_LIQUIDITY`, `HIGH_SLIPPAGE_RISK`, `SPREAD_ANOMALY`; `KNFX` flagged for `DRAWDOWN_ALERT`).

## 3. Adjust Risk Policy Guardrails Live (25 seconds)
- Use the **Risk-Guarded Policy Engine** sliders:
  - Set **Max Trade Size** to `$250`, **Min Pool Liquidity** to `$50,000`, **Max Slippage** to `150 bps`, **Stop-Loss Guard** to `12%`.
- Click **Apply Policy** and point out the immediate entry logged in the **Auditable Decision Ledger**.

## 4. Run Autonomous Evaluation Cycle & Inspect Jupiter Route Intent (45 seconds)
- Click **Run Autonomous Evaluation Cycle**.
- Show the results in **Jupiter Route Intent & Cycle Guardrails**:
  - Guardrails automatically block `TAILX` (`MIN_LIQUIDITY_BREACH`, `MAX_SLIPPAGE_BREACH`, `ANOMALY_SCORE_BREACH`), `THIN` (`MIN_LIQUIDITY_BREACH`), and `KNFX` (`STOP_LOSS_DRAWDOWN_GUARD`).
  - Approved tokens receive **unsigned Jupiter-compatible swap intents** displaying `quote`, multi-hop `routePlan` (`Orca Whirlpool -> Raydium CLMM / Meteora DLMM`), `expectedOut`, and the base64 `unsignedTransactionPayload` (`signed=false`).
  - Point to **Paper Portfolio Positions** and **Total PnL** updating in real time.

## 5. Verify Determinism via Automated Tests (15 seconds)
In the terminal, run:
```bash
npm test
```
Show all unit, guardrail, Jupiter intent, stop-loss, and HTTP API tests passing with zero external dependencies.
