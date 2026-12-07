/**
 * TailPulse HTTP Server & REST API
 * Serves the Solana-themed dashboard and autonomous agent endpoints using Node built-in http.
 */

import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { TailPulseAgent } from './src/agent.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, 'public');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
};

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload, null, 2);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(body);
}

async function readJsonBody(req) {
  const chunks = [];
  let totalBytes = 0;
  for await (const chunk of req) {
    totalBytes += chunk.length;
    if (totalBytes > 1024 * 256) {
      throw new Error('Request payload too large');
    }
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    throw new Error('Invalid JSON request body');
  }
}

async function serveStatic(res, reqPath) {
  const safeRelative = reqPath === '/' ? 'index.html' : reqPath.replace(/^\/+/, '');
  const resolved = path.resolve(PUBLIC_DIR, safeRelative);
  if (!resolved.startsWith(PUBLIC_DIR)) {
    sendJson(res, 403, { error: 'Forbidden' });
    return;
  }

  try {
    const data = await fs.readFile(resolved);
    const ext = path.extname(resolved).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
    res.end(data);
  } catch {
    sendJson(res, 404, { error: 'Not found' });
  }
}

export function createAppServer(options = {}) {
  const agent = options.agent || new TailPulseAgent({ offline: Boolean(options.offline) });

  const server = http.createServer(async (req, res) => {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, PUT, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
      });
      res.end();
      return;
    }

    const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    const pathname = url.pathname;

    try {
      // 1. Health check
      if (req.method === 'GET' && pathname === '/api/health') {
        sendJson(res, 200, {
          status: 'ok',
          service: 'tailpulse-solana-agent',
          network: 'solana-mainnet-beta (read-only / paper)',
          walletAddress: agent.getPolicy().walletAddress,
          mode: agent.getPolicy().mode,
          cycleCount: agent.getPortfolioSnapshot().cycleCount,
          timestamp: new Date().toISOString(),
        });
        return;
      }

      // 2. Long-tail discovery feed
      if (req.method === 'GET' && pathname === '/api/long-tail-feed') {
        const offlineParam = url.searchParams.get('offline');
        const limitParam = Number(url.searchParams.get('limit')) || 10;
        const offline = offlineParam === 'true' ? true : offlineParam === 'false' ? false : agent.offline;
        const feed = await agent.fetchFeed({ offline, limit: limitParam });
        sendJson(res, 200, feed);
        return;
      }

      // 3. Get policy
      if (req.method === 'GET' && pathname === '/api/agent/policy') {
        sendJson(res, 200, {
          policy: agent.getPolicy(),
          portfolio: agent.getPortfolioSnapshot(),
        });
        return;
      }

      // 4. Update policy
      if ((req.method === 'POST' || req.method === 'PUT') && pathname === '/api/agent/policy') {
        const body = await readJsonBody(req);
        const updated = agent.updatePolicy(body);
        sendJson(res, 200, {
          ok: true,
          policy: updated,
          portfolio: agent.getPortfolioSnapshot(),
        });
        return;
      }

      // 5. Evaluate single token
      if (req.method === 'POST' && pathname === '/api/agent/evaluate') {
        const body = await readJsonBody(req);
        const target = body.token || body.symbol;
        if (!target) {
          sendJson(res, 400, { error: 'Provide "symbol" or "token" object to evaluate.' });
          return;
        }
        const result = await agent.evaluateSingleToken(target, {
          offline: body.offline !== undefined ? Boolean(body.offline) : agent.offline,
        });
        sendJson(res, 200, result);
        return;
      }

      // 6. Run autonomous evaluation & simulation cycle
      if (req.method === 'POST' && pathname === '/api/agent/simulate-cycle') {
        const body = await readJsonBody(req);
        const cycle = await agent.runCycle({
          offline: body.offline !== undefined ? Boolean(body.offline) : agent.offline,
          maxExecutionsPerCycle: body.maxExecutionsPerCycle || 3,
        });
        sendJson(res, 200, cycle);
        return;
      }

      // 7. Reset paper portfolio (convenience endpoint for demos/tests)
      if (req.method === 'POST' && pathname === '/api/agent/reset') {
        agent.resetPaperPortfolio();
        sendJson(res, 200, {
          ok: true,
          portfolio: agent.getPortfolioSnapshot(),
        });
        return;
      }

      // 8. Auditable ledger + portfolio snapshot
      if (req.method === 'GET' && pathname === '/api/agent/ledger') {
        const limit = Number(url.searchParams.get('limit')) || 50;
        sendJson(res, 200, {
          portfolio: agent.getPortfolioSnapshot(),
          ledger: agent.getLedger(limit),
        });
        return;
      }

      // Static dashboard routes
      if (req.method === 'GET') {
        await serveStatic(res, pathname);
        return;
      }

      sendJson(res, 404, { error: `Route not found: ${req.method} ${pathname}` });
    } catch (err) {
      sendJson(res, 400, {
        error: err?.message || 'Internal server error',
      });
    }
  });

  return { server, agent };
}

export function startServer(port = Number(process.env.PORT) || 3789, options = {}) {
  const { server, agent } = createAppServer(options);
  return new Promise((resolve) => {
    server.listen(port, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, agent, port: addr.port });
    });
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const offline = process.argv.includes('--offline') || process.env.TAILPULSE_OFFLINE === 'true';
  startServer(Number(process.env.PORT) || 3789, { offline }).then(({ port }) => {
    console.log(`TailPulse Autonomous Solana Agent running at http://127.0.0.1:${port} (offline=${offline})`);
  });
}
