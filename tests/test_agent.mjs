import test from 'node:test';
import assert from 'node:assert/strict';

import { CACHED_SOLANA_POOLS, fetchSolanaLongTailFeed, normalizePoolMetric } from '../src/coingecko.mjs';
import {
  DEFAULT_POLICY,
  DEFAULT_WALLET_ADDRESS,
  evaluateRiskGuardrails,
  validatePolicy,
} from '../src/risk_guard.mjs';
import { TailPulseAgent, buildJupiterRouteIntent } from '../src/agent.mjs';
import { startServer } from '../server.mjs';

test('normalizePoolMetric computes breakout, vol/liq ratio, anomaly score, and risk flags', () => {
  const cleanRaw = CACHED_SOLANA_POOLS.find((p) => p.symbol === 'NOS');
  const clean = normalizePoolMetric(cleanRaw, 'cached-fallback');

  assert.equal(clean.symbol, 'NOS');
  assert.ok(clean.volumeToLiquidityRatio > 2);
  assert.ok(clean.breakoutScore >= 60 && clean.breakoutScore <= 100);
  assert.ok(clean.holderAgeMomentumScore > 50);
  assert.ok(clean.spreadSlippageAnomalyScore < 50);
  assert.deepEqual(clean.riskFlags, ['CLEAN']);

  const microRaw = CACHED_SOLANA_POOLS.find((p) => p.symbol === 'TAILX');
  const micro = normalizePoolMetric(microRaw, 'cached-fallback');
  assert.ok(micro.riskFlags.includes('LOW_LIQUIDITY'));
  assert.ok(micro.riskFlags.includes('HIGH_SLIPPAGE_RISK'));
  assert.ok(micro.spreadSlippageAnomalyScore > 65);
});

test('fetchSolanaLongTailFeed offline mode returns sorted deterministic tokens', async () => {
  const feed = await fetchSolanaLongTailFeed({ offline: true, limit: 8 });
  assert.equal(feed.source, 'cached-fallback');
  assert.equal(feed.tokens.length, 8);
  for (let i = 1; i < feed.tokens.length; i += 1) {
    assert.ok(feed.tokens[i - 1].breakoutScore >= feed.tokens[i].breakoutScore);
  }
});

test('validatePolicy enforces bounds and rejects malformed Solana addresses', () => {
  const valid = validatePolicy({ maxPositionUsd: 300, maxSlippageBps: 120 });
  assert.equal(valid.walletAddress, DEFAULT_WALLET_ADDRESS);
  assert.equal(valid.maxPositionUsd, 300);
  assert.equal(valid.maxSlippageBps, 120);

  assert.throws(() => validatePolicy({ walletAddress: 'too-short' }), /Invalid Solana wallet address/);
});

test('evaluateRiskGuardrails approves clean breakout and blocks low liquidity, slippage anomaly, drawdown, and daily cap', () => {
  const nos = normalizePoolMetric(CACHED_SOLANA_POOLS.find((p) => p.symbol === 'NOS'));
  const thin = normalizePoolMetric(CACHED_SOLANA_POOLS.find((p) => p.symbol === 'THIN'));
  const tailx = normalizePoolMetric(CACHED_SOLANA_POOLS.find((p) => p.symbol === 'TAILX'));
  const knfx = normalizePoolMetric(CACHED_SOLANA_POOLS.find((p) => p.symbol === 'KNFX'));

  const okRes = evaluateRiskGuardrails(nos, DEFAULT_POLICY, { dailySpentUsd: 0 });
  assert.equal(okRes.approved, true);
  assert.equal(okRes.decision, 'EXECUTE_INTENT');
  assert.ok(okRes.proposedSizeUsd > 0 && okRes.proposedSizeUsd <= DEFAULT_POLICY.maxPositionUsd);

  const thinRes = evaluateRiskGuardrails(thin, DEFAULT_POLICY, { dailySpentUsd: 0 });
  assert.equal(thinRes.approved, false);
  assert.ok(thinRes.triggeredGuardrails.some((g) => g.code === 'MIN_LIQUIDITY_BREACH'));

  const tailxRes = evaluateRiskGuardrails(tailx, DEFAULT_POLICY, { dailySpentUsd: 0 });
  assert.equal(tailxRes.approved, false);
  assert.ok(tailxRes.triggeredGuardrails.some((g) => g.code === 'MAX_SLIPPAGE_BREACH'));
  assert.ok(tailxRes.triggeredGuardrails.some((g) => g.code === 'ANOMALY_SCORE_BREACH'));

  const knfxRes = evaluateRiskGuardrails(knfx, DEFAULT_POLICY, { dailySpentUsd: 0 });
  assert.equal(knfxRes.approved, false);
  assert.ok(knfxRes.triggeredGuardrails.some((g) => g.code === 'STOP_LOSS_DRAWDOWN_GUARD'));

  const capRes = evaluateRiskGuardrails(nos, DEFAULT_POLICY, { dailySpentUsd: DEFAULT_POLICY.maxDailySpendUsd });
  assert.equal(capRes.approved, false);
  assert.ok(capRes.triggeredGuardrails.some((g) => g.code === 'DAILY_SPEND_CAP_REACHED'));
});

test('buildJupiterRouteIntent produces unsigned read-only wallet payload with quote and routePlan', async () => {
  const nos = normalizePoolMetric(CACHED_SOLANA_POOLS.find((p) => p.symbol === 'NOS'));
  const intent = await buildJupiterRouteIntent(nos, 200, DEFAULT_POLICY, { offline: true });

  assert.equal(intent.symbol, 'NOS');
  assert.equal(intent.amountUsd, 200);
  assert.equal(intent.quote.inAmount, '200000000');
  assert.ok(Number(intent.quote.outAmount) > 0);
  assert.ok(Array.isArray(intent.routePlan) && intent.routePlan.length >= 1);
  assert.ok(intent.expectedOut.amountTokens > 0);
  assert.equal(intent.unsignedTransactionPayload.signed, false);
  assert.equal(intent.unsignedTransactionPayload.requiresWalletSignature, true);
  assert.equal(intent.unsignedTransactionPayload.userPublicKey, DEFAULT_WALLET_ADDRESS);
});

test('TailPulseAgent runs autonomous paper cycle, updates ledger, and triggers stop-loss on crash', async () => {
  const agent = new TailPulseAgent({ offline: true, initialCapitalUsd: 2000 });
  const cycle = await agent.runCycle({ offline: true, maxExecutionsPerCycle: 2 });

  assert.equal(cycle.source, 'cached-fallback');
  assert.equal(cycle.executedCount, 2);
  assert.ok(cycle.skippedCount >= 3);
  assert.equal(cycle.routeIntents.length, 2);
  assert.ok(cycle.portfolioSnapshot.dailySpentUsd > 0);
  assert.equal(cycle.portfolioSnapshot.positions.length, 2);
  assert.ok(agent.getLedger().length >= cycle.totalScanned);

  // Simulate severe price drop to verify autonomous stop-loss exit
  const firstPos = agent.paperPortfolio.positions[0];
  agent.lastFeed.tokens = agent.lastFeed.tokens.map((t) =>
    t.mint === firstPos.mint ? { ...t, priceUsd: firstPos.entryPriceUsd * 0.5 } : t
  );
  // Bypass fetchFeed overwriting our mutated test prices by calling runCycle with custom feed mock
  const origFetch = agent.fetchFeed.bind(agent);
  agent.fetchFeed = async () => agent.lastFeed;
  await agent.runCycle({ offline: true, maxExecutionsPerCycle: 0 });
  agent.fetchFeed = origFetch;

  const stopLogs = agent.getLedger().filter((l) => l.type === 'STOP_LOSS_EXIT');
  assert.ok(stopLogs.length >= 1, 'Expected autonomous stop-loss exit to be logged');
});

test('HTTP REST API serves health, feed, policy updates, single evaluation, simulate-cycle, and ledger', async () => {
  const { server, port } = await startServer(0, { offline: true });
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    // Health
    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const health = await healthRes.json();
    assert.equal(health.status, 'ok');
    assert.equal(health.walletAddress, DEFAULT_WALLET_ADDRESS);

    // Dashboard HTML
    const htmlRes = await fetch(`${baseUrl}/`);
    assert.equal(htmlRes.status, 200);
    const html = await htmlRes.text();
    assert.ok(html.includes('TailPulse'));

    // Feed
    const feedRes = await fetch(`${baseUrl}/api/long-tail-feed?offline=true`);
    assert.equal(feedRes.status, 200);
    const feed = await feedRes.json();
    assert.equal(feed.source, 'cached-fallback');
    assert.ok(feed.tokens.length >= 8);

    // Policy update
    const polRes = await fetch(`${baseUrl}/api/agent/policy`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ maxPositionUsd: 180, minLiquidityUsd: 60000, maxSlippageBps: 140 }),
    });
    assert.equal(polRes.status, 200);
    const polData = await polRes.json();
    assert.equal(polData.policy.maxPositionUsd, 180);
    assert.equal(polData.policy.minLiquidityUsd, 60000);

    // Evaluate blocked token
    const evalBlockedRes = await fetch(`${baseUrl}/api/agent/evaluate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ symbol: 'TAILX', offline: true }),
    });
    assert.equal(evalBlockedRes.status, 200);
    const evalBlocked = await evalBlockedRes.json();
    assert.equal(evalBlocked.evaluation.approved, false);
    assert.equal(evalBlocked.routeIntent, null);

    // Evaluate approved token
    const evalOkRes = await fetch(`${baseUrl}/api/agent/evaluate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ symbol: 'NOS', offline: true }),
    });
    assert.equal(evalOkRes.status, 200);
    const evalOk = await evalOkRes.json();
    assert.equal(evalOk.evaluation.approved, true);
    assert.ok(evalOk.routeIntent.quote.outAmount);

    // Simulate cycle
    const cycleRes = await fetch(`${baseUrl}/api/agent/simulate-cycle`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ offline: true, maxExecutionsPerCycle: 2 }),
    });
    assert.equal(cycleRes.status, 200);
    const cycle = await cycleRes.json();
    assert.equal(cycle.executedCount, 2);
    assert.ok(cycle.routeIntents.length === 2);

    // Ledger
    const ledgerRes = await fetch(`${baseUrl}/api/agent/ledger`);
    assert.equal(ledgerRes.status, 200);
    const ledgerData = await ledgerRes.json();
    assert.ok(ledgerData.ledger.length >= 5);
    assert.equal(ledgerData.portfolio.cycleCount, 1);

    // Reset
    const resetRes = await fetch(`${baseUrl}/api/agent/reset`, { method: 'POST', body: '{}' });
    assert.equal(resetRes.status, 200);
    const resetData = await resetRes.json();
    assert.equal(resetData.portfolio.cycleCount, 0);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
