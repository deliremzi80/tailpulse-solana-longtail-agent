/**
 * CoinGecko / GeckoTerminal Solana Long-Tail Discovery Client
 * Zero external dependencies — uses Node 22/24 native fetch with deterministic offline fallback.
 */

const GECKOTERMINAL_BASE = 'https://api.geckoterminal.com/api/v2';

/**
 * Curated realistic Solana long-tail DEX pool snapshot used when offline
 * or when upstream rate-limits / network is unavailable.
 */
export const CACHED_SOLANA_POOLS = [
  {
    id: 'sol_nos_raydium_clmm',
    symbol: 'NOS',
    name: 'Nosana',
    mint: 'nosXBVoaCTtYdLvKY6Csb4AC8JCdQKKAaWYtx2ZMoo7',
    poolAddress: '7r3D9xP2mQ4vK8nL1zW6yB5tH9cR3fJ2kM4pN8vX1qZa',
    dex: 'raydium-clmm',
    priceUsd: 2.84,
    priceChange1hPct: 4.8,
    priceChange24hPct: 18.4,
    liquidityUsd: 420000,
    volume24hUsd: 980000,
    fdvUsd: 284000000,
    marketCapUsd: 236000000,
    poolAgeHours: 310,
    holdersCount: 31400,
    holderGrowth24hPct: 6.2,
    txCount24h: 4820,
    buyRatio: 0.64,
    estimatedSpreadBps: 22,
  },
  {
    id: 'sol_cloud_orca_whirlpool',
    symbol: 'CLOUD',
    name: 'Sanctum',
    mint: 'CLoUDKc4Ane7HeQcPpE3YHnznRxhMimJ4MyaUqyHFzAu',
    poolAddress: '4vN8qL2xR7mW9kP3tJ6yB1cH5dF8gZ2nM7vQ4rX9sKb',
    dex: 'orca-whirlpool',
    priceUsd: 0.362,
    priceChange1hPct: 3.1,
    priceChange24hPct: 14.7,
    liquidityUsd: 315000,
    volume24hUsd: 690000,
    fdvUsd: 362000000,
    marketCapUsd: 65160000,
    poolAgeHours: 480,
    holdersCount: 44800,
    holderGrowth24hPct: 4.5,
    txCount24h: 3910,
    buyRatio: 0.61,
    estimatedSpreadBps: 26,
  },
  {
    id: 'sol_zeus_meteora_dlmm',
    symbol: 'ZEUS',
    name: 'Zeus Network',
    mint: 'ZEUS1aR7aX8DFFJf5QjWj2ftDDdNTroMNGo8YoQm3Gq',
    poolAddress: '9kP2vL8xM4rQ7nW3tJ5yB6cH1dF9gZ4nM2vQ8rX3sWc',
    dex: 'meteora-dlmm',
    priceUsd: 0.518,
    priceChange1hPct: 6.4,
    priceChange24hPct: 24.9,
    liquidityUsd: 195000,
    volume24hUsd: 540000,
    fdvUsd: 518000000,
    marketCapUsd: 86700000,
    poolAgeHours: 168,
    holdersCount: 28900,
    holderGrowth24hPct: 8.9,
    txCount24h: 5340,
    buyRatio: 0.68,
    estimatedSpreadBps: 34,
  },
  {
    id: 'sol_shdw_raydium',
    symbol: 'SHDW',
    name: 'Shadow Token',
    mint: 'SHDWyBxihqiCj6YekG2GUr7wqKLeLAMK1gHZck9pL6y',
    poolAddress: '2mQ7nW9xL4rP8kV3tJ1yB5cH6dF2gZ8nM4vQ1rX7sYd',
    dex: 'raydium',
    priceUsd: 0.445,
    priceChange1hPct: 2.2,
    priceChange24hPct: 11.3,
    liquidityUsd: 260000,
    volume24hUsd: 410000,
    fdvUsd: 75200000,
    marketCapUsd: 71900000,
    poolAgeHours: 920,
    holdersCount: 52100,
    holderGrowth24hPct: 2.8,
    txCount24h: 2640,
    buyRatio: 0.57,
    estimatedSpreadBps: 29,
  },
  {
    id: 'sol_tnsr_meteora',
    symbol: 'TNSR',
    name: 'Tensor',
    mint: 'TNSRxcUxoT9xBG3de7PiJyTDYu7kskLqcpddxnEJAS6',
    poolAddress: '6xL3mQ9nW2rP7kV8tJ4yB1cH5dF6gZ3nM9vQ2rX5sZe',
    dex: 'meteora-dlmm',
    priceUsd: 0.612,
    priceChange1hPct: 1.9,
    priceChange24hPct: 9.6,
    liquidityUsd: 510000,
    volume24hUsd: 870000,
    fdvUsd: 612000000,
    marketCapUsd: 112000000,
    poolAgeHours: 640,
    holdersCount: 68200,
    holderGrowth24hPct: 3.1,
    txCount24h: 4120,
    buyRatio: 0.56,
    estimatedSpreadBps: 19,
  },
  {
    id: 'sol_pulse_pump_amm',
    symbol: 'TAILX',
    name: 'TailPulse Micro (High Slippage)',
    mint: 'TaiLX9vQ4mK8nR2pW7yB5cH1dF6gZ3jM9xL4rV2sKfA',
    poolAddress: '3nW8rP2kV7mQ4xL9tJ6yB1cH5dF3gZ8nM7vQ4rX2sAf',
    dex: 'pump-amm',
    priceUsd: 0.0084,
    priceChange1hPct: 19.5,
    priceChange24hPct: 68.0,
    liquidityUsd: 18500,
    volume24hUsd: 215000,
    fdvUsd: 8400000,
    marketCapUsd: 8400000,
    poolAgeHours: 9,
    holdersCount: 1420,
    holderGrowth24hPct: 42.0,
    txCount24h: 6180,
    buyRatio: 0.52,
    estimatedSpreadBps: 210,
  },
  {
    id: 'sol_honey_orca',
    symbol: 'HONEY',
    name: 'Hivemapper',
    mint: '4vMsoUT2BWatFweudnQM1xedRLfJgJ7hswhcpz4xgBTy',
    poolAddress: '8vQ4rX2sL9mW3nP7kJ5yB6cH1dF8gZ4nM3vQ9rX1sBg',
    dex: 'orca-whirlpool',
    priceUsd: 0.074,
    priceChange1hPct: 2.7,
    priceChange24hPct: 12.1,
    liquidityUsd: 148000,
    volume24hUsd: 295000,
    fdvUsd: 740000000,
    marketCapUsd: 162000000,
    poolAgeHours: 780,
    holdersCount: 49300,
    holderGrowth24hPct: 3.6,
    txCount24h: 2150,
    buyRatio: 0.59,
    estimatedSpreadBps: 38,
  },
  {
    id: 'sol_drift_knife',
    symbol: 'KNFX',
    name: 'KnifeEdge Perp (Stop-Loss Trigger)',
    mint: 'KnfX4rV2sL8mW9nP3kJ7yB1cH6dF4gZ9nM2vQ8rX5sCh',
    poolAddress: '5tJ1yB8cH4dF9gZ2nM7vQ3rX6sL8mW4nP2kV9tJ5yDi',
    dex: 'raydium',
    priceUsd: 0.192,
    priceChange1hPct: -6.4,
    priceChange24hPct: -21.8,
    liquidityUsd: 112000,
    volume24hUsd: 340000,
    fdvUsd: 19200000,
    marketCapUsd: 11500000,
    poolAgeHours: 95,
    holdersCount: 6400,
    holderGrowth24hPct: -3.2,
    txCount24h: 2890,
    buyRatio: 0.34,
    estimatedSpreadBps: 88,
  },
  {
    id: 'sol_thin_illiquid',
    symbol: 'THIN',
    name: 'ThinPool Protocol',
    mint: 'ThnP7kV3tJ9yB2cH5dF1gZ6nM4vQ8rX3sL7mW2nP9kEj',
    poolAddress: '1cH5dF9gZ3nM7vQ2rX8sL4mW6nP1kV9tJ3yB7cH2dFk',
    dex: 'raydium',
    priceUsd: 0.041,
    priceChange1hPct: 0.4,
    priceChange24hPct: 2.1,
    liquidityUsd: 24000,
    volume24hUsd: 11200,
    fdvUsd: 4100000,
    marketCapUsd: 2900000,
    poolAgeHours: 1400,
    holdersCount: 910,
    holderGrowth24hPct: 0.3,
    txCount24h: 195,
    buyRatio: 0.49,
    estimatedSpreadBps: 145,
  },
  {
    id: 'sol_kmno_meteora',
    symbol: 'KMNO',
    name: 'Kamino',
    mint: 'KMNo3nJsBXfcpJTVhZcXLW7RmTwTt4GVFE7suUBo9sS',
    poolAddress: '9dF3gZ7nM1vQ6rX4sL2mW8nP5kV3tJ9yB2cH7dF1gGl',
    dex: 'meteora-dlmm',
    priceUsd: 0.148,
    priceChange1hPct: 3.9,
    priceChange24hPct: 16.2,
    liquidityUsd: 380000,
    volume24hUsd: 820000,
    fdvUsd: 1480000000,
    marketCapUsd: 198000000,
    poolAgeHours: 510,
    holdersCount: 57400,
    holderGrowth24hPct: 5.4,
    txCount24h: 4470,
    buyRatio: 0.62,
    estimatedSpreadBps: 24,
  },
];

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function round(value, decimals = 2) {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

/**
 * Computes long-tail scoring, spread/slippage anomaly, and risk flags
 * for a normalized Solana DEX pool record.
 */
export function normalizePoolMetric(raw, source = 'cached-fallback') {
  const liquidityUsd = Math.max(0, Number(raw.liquidityUsd) || 0);
  const volume24hUsd = Math.max(0, Number(raw.volume24hUsd) || 0);
  const priceUsd = Math.max(0, Number(raw.priceUsd) || 0);
  const priceChange1hPct = Number(raw.priceChange1hPct) || 0;
  const priceChange24hPct = Number(raw.priceChange24hPct) || 0;
  const poolAgeHours = Math.max(1, Number(raw.poolAgeHours) || 24);
  const holdersCount = Math.max(1, Number(raw.holdersCount) || 500);
  const holderGrowth24hPct = Number(raw.holderGrowth24hPct) || 0;
  const txCount24h = Math.max(0, Number(raw.txCount24h) || 0);
  const buyRatio = clamp(Number(raw.buyRatio) || 0.5, 0, 1);

  const volumeToLiquidityRatio = liquidityUsd > 0 ? volume24hUsd / liquidityUsd : 0;

  // Estimate baseline spread + depth slippage for a $250 reference trade
  const baseSpreadBps = Number(raw.estimatedSpreadBps) || clamp(Math.round(4500000 / Math.max(liquidityUsd, 5000)), 12, 400);
  const referenceImpactBps = liquidityUsd > 0 ? (250 / (liquidityUsd * 0.5)) * 10000 : 500;
  const estimatedSlippageBps = Math.round(baseSpreadBps + referenceImpactBps);

  // Spread / Slippage Anomaly Score (0-100): higher means dangerous spread/depth mismatch
  const volLiqAnomaly = volumeToLiquidityRatio > 6 ? (volumeToLiquidityRatio - 6) * 6 : 0;
  const agePenalty = poolAgeHours < 24 ? (24 - poolAgeHours) * 1.4 : 0;
  const spreadComponent = clamp((estimatedSlippageBps / 250) * 60, 0, 70);
  const spreadSlippageAnomalyScore = round(clamp(spreadComponent + volLiqAnomaly + agePenalty, 0, 100), 1);

  // Holder & Age Momentum Score (0-100)
  const holderGrowthScore = clamp((holderGrowth24hPct + 2) * 4.5, 0, 45);
  const ageSweetSpotScore = poolAgeHours >= 48 && poolAgeHours <= 1000 ? 25 : poolAgeHours >= 24 ? 15 : 6;
  const buyPressureScore = clamp((buyRatio - 0.35) * 85, 0, 30);
  const holderAgeMomentumScore = round(clamp(holderGrowthScore + ageSweetSpotScore + buyPressureScore, 0, 100), 1);

  // Breakout Score (0-100): rewards healthy Vol/TVL (0.8-4.5x), positive momentum, holder momentum; penalizes anomalies & dumps
  const volLiqScore = clamp(volumeToLiquidityRatio * 14, 0, 36);
  const priceMomentumScore = clamp((priceChange24hPct + 5) * 1.1 + priceChange1hPct * 1.4, 0, 28);
  const holderContribution = holderAgeMomentumScore * 0.34;
  const anomalyPenalty = spreadSlippageAnomalyScore * 0.38;
  const dumpPenalty = priceChange24hPct < -10 ? Math.abs(priceChange24hPct) * 1.1 : 0;
  const breakoutScore = round(
    clamp(volLiqScore + priceMomentumScore + holderContribution - anomalyPenalty - dumpPenalty + 12, 0, 100),
    1
  );

  const riskFlags = [];
  if (liquidityUsd < 50000) riskFlags.push('LOW_LIQUIDITY');
  if (estimatedSlippageBps > 150) riskFlags.push('HIGH_SLIPPAGE_RISK');
  if (spreadSlippageAnomalyScore > 65) riskFlags.push('SPREAD_ANOMALY');
  if (poolAgeHours < 24) riskFlags.push('FRESH_POOL');
  if (priceChange24hPct <= -12) riskFlags.push('DRAWDOWN_ALERT');
  if (volumeToLiquidityRatio > 6) riskFlags.push('CHURN_ANOMALY');
  if (riskFlags.length === 0) riskFlags.push('CLEAN');

  return {
    id: raw.id || `sol_${(raw.symbol || 'tkn').toLowerCase()}_${Math.round(liquidityUsd)}`,
    symbol: String(raw.symbol || 'UNKNOWN').toUpperCase(),
    name: String(raw.name || raw.symbol || 'Unknown Solana Token'),
    mint: String(raw.mint || ''),
    poolAddress: String(raw.poolAddress || ''),
    dex: String(raw.dex || 'solana-dex'),
    priceUsd: round(priceUsd, 6),
    priceChange1hPct: round(priceChange1hPct, 2),
    priceChange24hPct: round(priceChange24hPct, 2),
    liquidityUsd: round(liquidityUsd, 2),
    volume24hUsd: round(volume24hUsd, 2),
    volumeToLiquidityRatio: round(volumeToLiquidityRatio, 2),
    fdvUsd: round(Number(raw.fdvUsd) || 0, 2),
    marketCapUsd: round(Number(raw.marketCapUsd) || 0, 2),
    poolAgeHours: round(poolAgeHours, 1),
    holdersCount,
    holderGrowth24hPct: round(holderGrowth24hPct, 2),
    txCount24h,
    buyRatio: round(buyRatio, 2),
    estimatedSpreadBps: Math.round(baseSpreadBps),
    estimatedSlippageBps,
    spreadSlippageAnomalyScore,
    holderAgeMomentumScore,
    breakoutScore,
    riskFlags,
    source,
    fetchedAt: new Date().toISOString(),
  };
}

function parseGeckoTerminalResponse(payload) {
  const data = Array.isArray(payload?.data) ? payload.data : [];
  const included = Array.isArray(payload?.included) ? payload.included : [];
  const tokenMap = new Map();

  for (const item of included) {
    if (item?.type === 'token' && item?.id) {
      tokenMap.set(item.id, item.attributes || {});
    }
  }

  const normalized = [];
  for (const pool of data) {
    const attr = pool?.attributes || {};
    const rel = pool?.relationships || {};
    const baseTokenId = rel?.base_token?.data?.id || '';
    const baseTokenAttr = tokenMap.get(baseTokenId) || {};
    const dexId = rel?.dex?.data?.id || 'solana-dex';

    const poolName = String(attr.name || '');
    const inferredSymbol = baseTokenAttr.symbol || poolName.split('/')[0]?.trim() || 'SOLTKN';
    const baseMint = baseTokenId.replace(/^solana_/, '') || attr.address || '';

    const liquidityUsd = Number(attr.reserve_in_usd) || 0;
    const volume24hUsd = Number(attr.volume_usd?.h24) || 0;
    const priceUsd = Number(attr.base_token_price_usd) || 0;
    const priceChange1hPct = Number(attr.price_change_percentage?.h1) || 0;
    const priceChange24hPct = Number(attr.price_change_percentage?.h24) || 0;

    const createdAtMs = attr.pool_created_at ? Date.parse(attr.pool_created_at) : NaN;
    const poolAgeHours = Number.isFinite(createdAtMs)
      ? Math.max(1, (Date.now() - createdAtMs) / 3600000)
      : 120;

    const buys24h = Number(attr.transactions?.h24?.buys) || 0;
    const sells24h = Number(attr.transactions?.h24?.sells) || 0;
    const txCount24h = buys24h + sells24h;
    const buyRatio = txCount24h > 0 ? buys24h / txCount24h : 0.5;

    if (!priceUsd || liquidityUsd <= 0) continue;

    // Exclude ultra-major SOL/USDC/USDT stable pairs so long-tail tokens shine
    if (['SOL', 'WSOL', 'USDC', 'USDT', 'PYUSD'].includes(inferredSymbol.toUpperCase())) continue;

    normalized.push(
      normalizePoolMetric(
        {
          id: pool.id,
          symbol: inferredSymbol,
          name: baseTokenAttr.name || poolName || inferredSymbol,
          mint: baseMint,
          poolAddress: attr.address || '',
          dex: dexId,
          priceUsd,
          priceChange1hPct,
          priceChange24hPct,
          liquidityUsd,
          volume24hUsd,
          fdvUsd: Number(attr.fdv_usd) || 0,
          marketCapUsd: Number(attr.market_cap_usd) || Number(attr.fdv_usd) || 0,
          poolAgeHours,
          holdersCount: Math.max(400, Math.round(txCount24h * 3.5)),
          holderGrowth24hPct: round((buyRatio - 0.45) * 28, 2),
          txCount24h,
          buyRatio,
        },
        'live-geckoterminal'
      )
    );
  }
  return normalized;
}

/**
 * Fetches Solana long-tail DEX pools from GeckoTerminal (CoinGecko DEX API)
 * with clean fallback to deterministic cached data when offline or rate-limited.
 */
export async function fetchSolanaLongTailFeed(options = {}) {
  const { offline = false, limit = 10, timeoutMs = 4500 } = options;

  if (!offline) {
    try {
      const headers = { Accept: 'application/json' };
      if (process.env.COINGECKO_API_KEY) {
        headers['x-cg-demo-api-key'] = process.env.COINGECKO_API_KEY;
      }

      const url = `${GECKOTERMINAL_BASE}/networks/solana/trending_pools?include=base_token,dex&page=1`;
      const res = await fetch(url, {
        headers,
        signal: AbortSignal.timeout(timeoutMs),
      });

      if (res.ok) {
        const json = await res.json();
        const livePools = parseGeckoTerminalResponse(json);
        if (livePools.length >= 3) {
          const sorted = livePools.sort((a, b) => b.breakoutScore - a.breakoutScore).slice(0, limit);
          return {
            source: 'live-geckoterminal',
            fallbackReason: null,
            tokens: sorted,
            fetchedAt: new Date().toISOString(),
          };
        }
      }
    } catch (err) {
      // Fall through cleanly to cached deterministic snapshot
      const cached = CACHED_SOLANA_POOLS.map((p) => normalizePoolMetric(p, 'cached-fallback'))
        .sort((a, b) => b.breakoutScore - a.breakoutScore)
        .slice(0, limit);
      return {
        source: 'cached-fallback',
        fallbackReason: err?.message || 'Upstream CoinGecko/GeckoTerminal unavailable',
        tokens: cached,
        fetchedAt: new Date().toISOString(),
      };
    }
  }

  const cached = CACHED_SOLANA_POOLS.map((p) => normalizePoolMetric(p, 'cached-fallback'))
    .sort((a, b) => b.breakoutScore - a.breakoutScore)
    .slice(0, limit);

  return {
    source: 'cached-fallback',
    fallbackReason: offline ? 'Offline deterministic mode' : 'Insufficient live pools returned',
    tokens: cached,
    fetchedAt: new Date().toISOString(),
  };
}
