/**
 * TailPulse Risk-Guarded Autonomous Policy Engine
 * Strictly enforces capital limits, liquidity floors, slippage bounds,
 * anomaly ceilings, and stop-loss drawdown protection.
 */

export const DEFAULT_WALLET_ADDRESS = '5KvoZtKg1zbJBELEFEDS4ZdcSdbUTkf6oq7jL8wrkDUj';
export const USDC_MINT = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';

export const DEFAULT_POLICY = {
  walletAddress: DEFAULT_WALLET_ADDRESS,
  mode: 'paper', // 'paper' | 'unsigned-intent'
  maxPositionUsd: 250,
  maxDailySpendUsd: 1000,
  minLiquidityUsd: 50000,
  maxSlippageBps: 150,
  stopLossPct: 12,
  minBreakoutScore: 58,
  maxAnomalyScore: 65,
  baseInputMint: USDC_MINT,
  baseInputSymbol: 'USDC',
};

function clampNumber(val, min, max, fallback) {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, num));
}

/**
 * Validates and normalizes an agent risk policy.
 */
export function validatePolicy(patch = {}, current = DEFAULT_POLICY) {
  const merged = { ...DEFAULT_POLICY, ...current, ...patch };
  const wallet = String(merged.walletAddress || DEFAULT_WALLET_ADDRESS).trim();
  if (wallet.length < 32 || wallet.length > 48) {
    throw new Error(`Invalid Solana wallet address length: ${wallet.length}`);
  }

  const mode = merged.mode === 'unsigned-intent' ? 'unsigned-intent' : 'paper';

  const maxPositionUsd = clampNumber(merged.maxPositionUsd, 10, 10000, DEFAULT_POLICY.maxPositionUsd);
  const maxDailySpendUsd = clampNumber(
    merged.maxDailySpendUsd,
    maxPositionUsd,
    50000,
    Math.max(DEFAULT_POLICY.maxDailySpendUsd, maxPositionUsd)
  );

  return {
    walletAddress: wallet,
    mode,
    maxPositionUsd,
    maxDailySpendUsd,
    minLiquidityUsd: clampNumber(merged.minLiquidityUsd, 5000, 5000000, DEFAULT_POLICY.minLiquidityUsd),
    maxSlippageBps: Math.round(clampNumber(merged.maxSlippageBps, 10, 1000, DEFAULT_POLICY.maxSlippageBps)),
    stopLossPct: clampNumber(merged.stopLossPct, 2, 60, DEFAULT_POLICY.stopLossPct),
    minBreakoutScore: clampNumber(merged.minBreakoutScore, 10, 95, DEFAULT_POLICY.minBreakoutScore),
    maxAnomalyScore: clampNumber(merged.maxAnomalyScore, 10, 100, DEFAULT_POLICY.maxAnomalyScore),
    baseInputMint: String(merged.baseInputMint || USDC_MINT),
    baseInputSymbol: String(merged.baseInputSymbol || 'USDC'),
  };
}

/**
 * Estimates actual swap slippage in bps for a given USD trade size against pool liquidity.
 */
export function estimateTradeSlippageBps(token, tradeUsd) {
  const liquidityUsd = Math.max(1, Number(token.liquidityUsd) || 1);
  const baseSpread = Number(token.estimatedSpreadBps) || 25;
  // Constant-product style impact approximation (2 * dx / reserve)
  const priceImpactBps = (tradeUsd / (liquidityUsd * 0.5)) * 10000;
  return Math.round(baseSpread + priceImpactBps);
}

/**
 * Evaluates a single long-tail token against all autonomous risk guardrails.
 */
export function evaluateRiskGuardrails(token, rawPolicy = DEFAULT_POLICY, context = {}) {
  const policy = validatePolicy(rawPolicy);
  const dailySpentUsd = Math.max(0, Number(context.dailySpentUsd) || 0);
  const dailyRemainingUsd = Math.max(0, policy.maxDailySpendUsd - dailySpentUsd);

  // Scale position size dynamically by breakout quality & liquidity depth
  const scoreWeight = Math.max(0.35, Math.min(1, (token.breakoutScore || 50) / 85));
  const rawProposedUsd = Math.round(policy.maxPositionUsd * scoreWeight * 100) / 100;
  const proposedSizeUsd = Math.min(rawProposedUsd, policy.maxPositionUsd, dailyRemainingUsd);
  const effectiveCheckSizeUsd = proposedSizeUsd > 0 ? proposedSizeUsd : policy.maxPositionUsd;

  const estimatedSlippageBps = estimateTradeSlippageBps(token, effectiveCheckSizeUsd);

  const triggeredGuardrails = [];
  const passedChecks = [];

  // 1. Minimum Liquidity Floor
  if (token.liquidityUsd < policy.minLiquidityUsd) {
    triggeredGuardrails.push({
      code: 'MIN_LIQUIDITY_BREACH',
      message: `Liquidity $${Math.round(token.liquidityUsd).toLocaleString()} < minimum $${Math.round(policy.minLiquidityUsd).toLocaleString()}`,
    });
  } else {
    passedChecks.push('MIN_LIQUIDITY_OK');
  }

  // 2. Maximum Slippage Ceiling
  if (estimatedSlippageBps > policy.maxSlippageBps) {
    triggeredGuardrails.push({
      code: 'MAX_SLIPPAGE_BREACH',
      message: `Estimated slippage ${estimatedSlippageBps} bps > limit ${policy.maxSlippageBps} bps`,
    });
  } else {
    passedChecks.push('SLIPPAGE_OK');
  }

  // 3. Spread / Slippage Anomaly Ceiling
  if (token.spreadSlippageAnomalyScore > policy.maxAnomalyScore) {
    triggeredGuardrails.push({
      code: 'ANOMALY_SCORE_BREACH',
      message: `Anomaly score ${token.spreadSlippageAnomalyScore} > ceiling ${policy.maxAnomalyScore}`,
    });
  } else {
    passedChecks.push('ANOMALY_OK');
  }

  // 4. Stop-Loss / Falling Knife Drawdown Protection
  if (token.priceChange24hPct <= -policy.stopLossPct) {
    triggeredGuardrails.push({
      code: 'STOP_LOSS_DRAWDOWN_GUARD',
      message: `24h move ${token.priceChange24hPct}% breaches -${policy.stopLossPct}% stop-loss threshold`,
    });
  } else {
    passedChecks.push('MOMENTUM_SAFETY_OK');
  }

  // 5. Breakout Signal Quality Threshold
  if (token.breakoutScore < policy.minBreakoutScore) {
    triggeredGuardrails.push({
      code: 'LOW_BREAKOUT_SCORE',
      message: `Breakout score ${token.breakoutScore} < threshold ${policy.minBreakoutScore}`,
    });
  } else {
    passedChecks.push('BREAKOUT_SIGNAL_OK');
  }

  // 6. Daily Capital Spend Limit
  if (dailyRemainingUsd < 10) {
    triggeredGuardrails.push({
      code: 'DAILY_SPEND_CAP_REACHED',
      message: `Daily spend $${dailySpentUsd.toFixed(2)} reached cap $${policy.maxDailySpendUsd.toFixed(2)}`,
    });
  } else {
    passedChecks.push('DAILY_CAP_OK');
  }

  const approved = triggeredGuardrails.length === 0 && proposedSizeUsd >= 10;
  const decision = approved ? 'EXECUTE_INTENT' : 'BLOCKED';

  const rationale = approved
    ? `Approved $${proposedSizeUsd.toFixed(2)} USDC -> ${token.symbol} (Breakout ${token.breakoutScore}/100, Vol/Liq ${token.volumeToLiquidityRatio}x, est. slippage ${estimatedSlippageBps} bps <= ${policy.maxSlippageBps} bps).`
    : `Blocked ${token.symbol} due to ${triggeredGuardrails.map((g) => g.code).join(', ')}.`;

  return {
    symbol: token.symbol,
    mint: token.mint,
    approved,
    decision,
    proposedSizeUsd: approved ? proposedSizeUsd : 0,
    estimatedSlippageBps,
    stopLossPriceUsd: Math.round(token.priceUsd * (1 - policy.stopLossPct / 100) * 1e6) / 1e6,
    triggeredGuardrails,
    passedChecks,
    rationale,
  };
}
