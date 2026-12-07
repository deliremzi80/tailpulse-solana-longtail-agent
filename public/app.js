const els = {
  feedSourcePill: document.getElementById('feedSourcePill'),
  walletPill: document.getElementById('walletPill'),
  kpiEquity: document.getElementById('kpiEquity'),
  kpiPnl: document.getElementById('kpiPnl'),
  kpiDailySpend: document.getElementById('kpiDailySpend'),
  kpiRemaining: document.getElementById('kpiRemaining'),
  kpiDecisions: document.getElementById('kpiDecisions'),
  kpiCycles: document.getElementById('kpiCycles'),
  kpiPositions: document.getElementById('kpiPositions'),
  kpiGuardrails: document.getElementById('kpiGuardrails'),
  modeSelect: document.getElementById('modeSelect'),
  maxPositionSlider: document.getElementById('maxPositionSlider'),
  maxPositionVal: document.getElementById('maxPositionVal'),
  maxDailySlider: document.getElementById('maxDailySlider'),
  maxDailyVal: document.getElementById('maxDailyVal'),
  minLiquiditySlider: document.getElementById('minLiquiditySlider'),
  minLiquidityVal: document.getElementById('minLiquidityVal'),
  maxSlippageSlider: document.getElementById('maxSlippageSlider'),
  maxSlippageVal: document.getElementById('maxSlippageVal'),
  stopLossSlider: document.getElementById('stopLossSlider'),
  stopLossVal: document.getElementById('stopLossVal'),
  minBreakoutSlider: document.getElementById('minBreakoutSlider'),
  minBreakoutVal: document.getElementById('minBreakoutVal'),
  runCycleBtn: document.getElementById('runCycleBtn'),
  savePolicyBtn: document.getElementById('savePolicyBtn'),
  refreshFeedBtn: document.getElementById('refreshFeedBtn'),
  resetBtn: document.getElementById('resetBtn'),
  statusBanner: document.getElementById('statusBanner'),
  guardrailsSummary: document.getElementById('guardrailsSummary'),
  routeIntentsContainer: document.getElementById('routeIntentsContainer'),
  scannerBody: document.getElementById('scannerBody'),
  positionsContainer: document.getElementById('positionsContainer'),
  ledgerContainer: document.getElementById('ledgerContainer'),
};

let currentPolicy = null;
let currentFeed = [];

function fmtUsd(n, digits = 2) {
  return '$' + Number(n || 0).toLocaleString(undefined, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

function showBanner(text) {
  els.statusBanner.textContent = text;
  els.statusBanner.classList.remove('hidden');
  setTimeout(() => els.statusBanner.classList.add('hidden'), 4500);
}

function syncSlidersFromPolicy(policy) {
  currentPolicy = policy;
  els.modeSelect.value = policy.mode;
  els.maxPositionSlider.value = policy.maxPositionUsd;
  els.maxDailySlider.value = policy.maxDailySpendUsd;
  els.minLiquiditySlider.value = policy.minLiquidityUsd;
  els.maxSlippageSlider.value = policy.maxSlippageBps;
  els.stopLossSlider.value = policy.stopLossPct;
  els.minBreakoutSlider.value = policy.minBreakoutScore;
  updateSliderLabels();
  const w = policy.walletAddress || '';
  els.walletPill.textContent = `Wallet: ${w.slice(0, 6)}...${w.slice(-5)}`;
}

function updateSliderLabels() {
  els.maxPositionVal.textContent = fmtUsd(els.maxPositionSlider.value, 0);
  els.maxDailyVal.textContent = fmtUsd(els.maxDailySlider.value, 0);
  els.minLiquidityVal.textContent = fmtUsd(els.minLiquiditySlider.value, 0);
  els.maxSlippageVal.textContent = `${els.maxSlippageSlider.value} bps`;
  els.stopLossVal.textContent = `${els.stopLossSlider.value}%`;
  els.minBreakoutVal.textContent = `${els.minBreakoutSlider.value} / 100`;
}

function readPolicyFromInputs() {
  return {
    mode: els.modeSelect.value,
    maxPositionUsd: Number(els.maxPositionSlider.value),
    maxDailySpendUsd: Number(els.maxDailySlider.value),
    minLiquidityUsd: Number(els.minLiquiditySlider.value),
    maxSlippageBps: Number(els.maxSlippageSlider.value),
    stopLossPct: Number(els.stopLossSlider.value),
    minBreakoutScore: Number(els.minBreakoutSlider.value),
  };
}

async function apiJson(url, options = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || `Request failed: ${res.status}`);
  }
  return data;
}

function renderScanner(tokens) {
  currentFeed = tokens;
  if (!tokens.length) {
    els.scannerBody.innerHTML = '<tr><td colspan="9" class="muted center">No pools found.</td></tr>';
    return;
  }

  els.scannerBody.innerHTML = tokens
    .map((t) => {
      const chgClass = t.priceChange24hPct >= 0 ? 'pos-green' : 'pos-red';
      const chgSign = t.priceChange24hPct >= 0 ? '+' : '';
      const flagsHtml = t.riskFlags
        .map((f) => {
          const cls = f === 'CLEAN' ? 'tag-clean' : f.includes('FRESH') ? 'tag-warn' : 'tag-risk';
          return `<span class="tag ${cls}">${f}</span>`;
        })
        .join('');

      return `
        <tr>
          <td>
            <strong>${t.symbol}</strong> <span class="muted">${t.dex}</span><br/>
            <span class="muted">${t.name} (${Math.round(t.poolAgeHours)}h old)</span>
          </td>
          <td>
            <span class="mono-val">${fmtUsd(t.priceUsd, t.priceUsd < 0.05 ? 4 : 3)}</span><br/>
            <span class="${chgClass}">${chgSign}${t.priceChange24hPct}% (24h)</span>
          </td>
          <td>${fmtUsd(t.liquidityUsd, 0)}</td>
          <td><strong>${t.volumeToLiquidityRatio}x</strong><br/><span class="muted">${fmtUsd(t.volume24hUsd, 0)} vol</span></td>
          <td>${t.holderAgeMomentumScore}/100<br/><span class="muted">${t.holderGrowth24hPct >= 0 ? '+' : ''}${t.holderGrowth24hPct}% holders</span></td>
          <td><span class="${t.spreadSlippageAnomalyScore > 65 ? 'pos-red' : 'pos-green'}">${t.spreadSlippageAnomalyScore}/100</span><br/><span class="muted">~${t.estimatedSlippageBps} bps</span></td>
          <td>
            <div class="score-bar">
              <span>${t.breakoutScore}</span>
              <div class="score-track"><div class="score-fill" style="width:${t.breakoutScore}%"></div></div>
            </div>
          </td>
          <td>${flagsHtml}</td>
          <td>
            <button class="btn btn-secondary btn-sm eval-btn" data-symbol="${t.symbol}">Evaluate</button>
          </td>
        </tr>
      `;
    })
    .join('');

  document.querySelectorAll('.eval-btn').forEach((btn) => {
    btn.addEventListener('click', () => evaluateToken(btn.dataset.symbol));
  });
}

function renderPortfolio(portfolio, policy) {
  const positionsValue = (portfolio.positions || []).reduce((acc, p) => acc + (p.currentValueUsd || 0), 0);
  const totalEquity = (portfolio.cashUsd || 0) + positionsValue;
  els.kpiEquity.textContent = fmtUsd(totalEquity);
  const pnl = portfolio.totalPnlUsd || 0;
  els.kpiPnl.textContent = `Total PnL: ${pnl >= 0 ? '+' : ''}${fmtUsd(pnl)}`;
  els.kpiPnl.className = `kpi-sub ${pnl >= 0 ? 'pos-green' : 'pos-red'}`;

  els.kpiDailySpend.textContent = `${fmtUsd(portfolio.dailySpentUsd, 0)} / ${fmtUsd(policy.maxDailySpendUsd, 0)}`;
  els.kpiRemaining.textContent = `Remaining: ${fmtUsd(portfolio.dailyRemainingUsd)}`;
  els.kpiCycles.textContent = `Cycles Run: ${portfolio.cycleCount}`;
  els.kpiPositions.textContent = `${(portfolio.positions || []).length} Active`;

  if (!portfolio.positions || portfolio.positions.length === 0) {
    els.positionsContainer.innerHTML = '<p class="muted">No active paper positions yet. Run a cycle to simulate allocation.</p>';
  } else {
    els.positionsContainer.innerHTML = portfolio.positions
      .map((p) => {
        const pnlCls = p.unrealizedPnlUsd >= 0 ? 'pos-green' : 'pos-red';
        return `
          <div class="pos-card">
            <div class="route-header">
              <strong>${p.symbol} (${p.tokensHeld.toLocaleString()} tokens)</strong>
              <span class="${pnlCls}">${p.unrealizedPnlUsd >= 0 ? '+' : ''}${fmtUsd(p.unrealizedPnlUsd)} (${p.unrealizedPnlPct}%)</span>
            </div>
            <div class="muted">
              Cost: ${fmtUsd(p.costBasisUsd)} | Value: ${fmtUsd(p.currentValueUsd)} | Stop-Loss Trigger: ${fmtUsd(p.stopLossPriceUsd, 4)}
            </div>
          </div>
        `;
      })
      .join('');
  }
}

function renderLedger(ledger) {
  if (!ledger || !ledger.length) {
    els.ledgerContainer.innerHTML = '<p class="muted">Waiting for agent evaluations...</p>';
    return;
  }

  els.ledgerContainer.innerHTML = ledger
    .slice(0, 20)
    .map((item) => {
      const approved = item.decision === 'PAPER_FILLED' || item.decision === 'EXECUTE_INTENT' || item.decision === 'UNSIGNED_INTENT_READY';
      const badgeCls = approved ? 'tag-clean' : item.type === 'POLICY_UPDATE' ? 'tag-warn' : 'tag-risk';
      return `
        <div class="ledger-item">
          <div class="route-header">
            <span><strong>${item.symbol}</strong> <span class="tag ${badgeCls}">${item.decision}</span></span>
            <span class="muted">${new Date(item.timestamp).toLocaleTimeString()}</span>
          </div>
          <div class="muted">${item.rationale}</div>
        </div>
      `;
    })
    .join('');
}

function renderRouteIntents(routeIntents, guardrailsSummary, cycleMeta = null) {
  if (guardrailsSummary) {
    const entries = Object.entries(guardrailsSummary);
    const pills = entries.length
      ? entries.map(([code, count]) => `<span class="tag tag-risk">${code}: ${count}x</span>`).join(' ')
      : '<span class="tag tag-clean">ALL CANDIDATES CLEAN</span>';

    els.guardrailsSummary.innerHTML = `
      <div><strong>${cycleMeta ? `Cycle ${cycleMeta.cycleId}` : 'Evaluation Summary'}</strong></div>
      <div style="margin-top:6px;">Guardrails Triggered: ${pills}</div>
    `;
    els.kpiGuardrails.textContent = `Triggered: ${entries.reduce((a, [, c]) => a + c, 0)} checks`;
  }

  if (!routeIntents || !routeIntents.length) {
    els.routeIntentsContainer.innerHTML = '<p class="muted">No swap intents approved under current risk policy.</p>';
    return;
  }

  els.routeIntentsContainer.innerHTML = routeIntents
    .map((intent) => {
      const hops = intent.routePlan.map((h) => h.swapInfo?.label || 'Hop').join(' -> ');
      return `
        <div class="route-card">
          <div class="route-header">
            <strong>${intent.amountUsd} USDC -> ${intent.expectedOut.amountTokens} ${intent.symbol}</strong>
            <span class="tag tag-clean">${intent.quote.quoteSource} | ${intent.quote.slippageBps} bps</span>
          </div>
          <div class="muted">Route: ${hops} | Min Out: ${intent.expectedOut.minAmountTokens} ${intent.symbol}</div>
          <div class="code-block">Unsigned Tx (${intent.unsignedTransactionPayload.cluster}, signed=${intent.unsignedTransactionPayload.signed}): ${intent.unsignedTransactionPayload.serializedTransactionBase64.slice(0, 96)}...</div>
        </div>
      `;
    })
    .join('');
}

async function applyPolicy() {
  const patch = readPolicyFromInputs();
  const data = await apiJson('/api/agent/policy', {
    method: 'POST',
    body: JSON.stringify(patch),
  });
  syncSlidersFromPolicy(data.policy);
  renderPortfolio(data.portfolio, data.policy);
  showBanner('Risk policy updated and logged to auditable ledger.');
  await refreshLedger();
}

async function evaluateToken(symbol) {
  await applyPolicy();
  const data = await apiJson('/api/agent/evaluate', {
    method: 'POST',
    body: JSON.stringify({ symbol }),
  });

  const guardMap = {};
  for (const g of data.evaluation.triggeredGuardrails) {
    guardMap[g.code] = 1;
  }
  renderRouteIntents(data.routeIntent ? [data.routeIntent] : [], guardMap, { cycleId: `Single(${symbol})` });
  showBanner(data.evaluation.rationale);
  await refreshLedger();
}

async function runCycle() {
  els.runCycleBtn.disabled = true;
  try {
    await applyPolicy();
    const cycle = await apiJson('/api/agent/simulate-cycle', {
      method: 'POST',
      body: JSON.stringify({ maxExecutionsPerCycle: 3 }),
    });
    els.kpiDecisions.textContent = `${cycle.executedCount} Executed / ${cycle.skippedCount} Blocked`;
    renderPortfolio(cycle.portfolioSnapshot, cycle.policy);
    renderRouteIntents(cycle.routeIntents, cycle.guardrailsTriggeredSummary, { cycleId: cycle.cycleId });
    await refreshLedger();
    showBanner(`Cycle complete: ${cycle.executedCount} trades simulated, ${cycle.skippedCount} skipped/blocked by guardrails.`);
  } finally {
    els.runCycleBtn.disabled = false;
  }
}

async function refreshFeed() {
  const feed = await apiJson('/api/long-tail-feed');
  els.feedSourcePill.textContent = `Feed: ${feed.source}`;
  renderScanner(feed.tokens);
}

async function refreshLedger() {
  const data = await apiJson('/api/agent/ledger');
  renderPortfolio(data.portfolio, currentPolicy);
  renderLedger(data.ledger);
}

async function resetPaper() {
  const data = await apiJson('/api/agent/reset', { method: 'POST', body: '{}' });
  renderPortfolio(data.portfolio, currentPolicy);
  els.kpiDecisions.textContent = '0 Executed / 0 Blocked';
  els.routeIntentsContainer.innerHTML = '';
  showBanner('Paper trading portfolio reset to $2,500.00 starting capital.');
}

async function init() {
  [
    els.maxPositionSlider,
    els.maxDailySlider,
    els.minLiquiditySlider,
    els.maxSlippageSlider,
    els.stopLossSlider,
    els.minBreakoutSlider,
  ].forEach((slider) => slider.addEventListener('input', updateSliderLabels));

  els.savePolicyBtn.addEventListener('click', applyPolicy);
  els.runCycleBtn.addEventListener('click', runCycle);
  els.refreshFeedBtn.addEventListener('click', refreshFeed);
  els.resetBtn.addEventListener('click', resetPaper);

  const policyRes = await apiJson('/api/agent/policy');
  syncSlidersFromPolicy(policyRes.policy);
  renderPortfolio(policyRes.portfolio, policyRes.policy);
  await refreshFeed();
  await refreshLedger();
}

init().catch((err) => {
  showBanner(`Init error: ${err.message}`);
});
