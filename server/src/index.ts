import fs from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { LANGS, type Lang } from '@gapmap/shared';
import { ACTIVE_LANGS } from './config/wikis.js';
import { replayController, seedStarterItemsIfEmpty } from './demo/replay.js';
import { runBatchDiscovery } from './jobs/batchFetch.js';
import { confirmSweepScheduler, runConfirmationSweep } from './jobs/confirmSweep.js';
import { liveStreamWorker } from './jobs/liveStream.js';
import { gapStore } from './store/gapStore.js';
import { attachBroadcaster } from './ws/broadcaster.js';
import { registerCopilotRoute } from './routes/copilot.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT ?? 3001);
const CLIENT_DIST = path.resolve(__dirname, '../../client/dist');
const INDEX_HTML = path.join(CLIENT_DIST, 'index.html');

function isValidLang(value: unknown): value is Lang {
  return typeof value === 'string' && LANGS.includes(value as Lang);
}

async function main() {
  // 1. Hydrate store from disk (or seed starter landmarks on first boot)
  const loadedCount = await gapStore.load();
  if (loadedCount > 0) {
    console.log(`[store] loaded ${loadedCount} items from disk`);
  }
  // else {
  //   const seeded = seedStarterItemsIfEmpty();
  //   console.log(`[store] initialized with ${seeded} starter items`);
  // }

  // 2. Initialize Express app, HTTP server + WebSocket broadcaster
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json());

  const httpServer = createServer(app);
  const broadcaster = attachBroadcaster(httpServer);

  // 3. Health & Core API endpoints
  app.get('/healthz', (_req, res) => {
    res.status(200).json({
      ok: true,
      items: gapStore.size,
      uptime: Math.round(process.uptime()),
    });
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      items: gapStore.size,
      wsClients: broadcaster.getClientCount(),
      activeLangs: ACTIVE_LANGS,
      replaying: replayController.isRunning,
      // liveStreamConnected: liveStreamWorker.isConnected,
      // pendingQidRetries: liveStreamWorker.pendingRetryCount,
    });
  });

  app.get('/api/items', (_req, res) => {
    res.json(gapStore.getSnapshot());
  });
  registerCopilotRoute(app);
  // Manual triggers for batch SPARQL discovery and 7-day confirmation sweep
  app.post('/api/sync', async (_req, res) => {
    const result = await runBatchDiscovery();
    res.json(result);
  });

  app.post('/api/sweep', async (_req, res) => {
    const result = await runConfirmationSweep();
    res.json(result);
  });

  // 4. Stage demo & testwiki verification endpoints
  app.post('/api/demo/replay', (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const result = replayController.start({
      lang: isValidLang(body.lang) ? body.lang : 'ha',
      intervalMs: typeof body.intervalMs === 'number' ? body.intervalMs : undefined,
      limit: typeof body.limit === 'number' ? body.limit : undefined,
    });
    res.json(result);
  });

  app.post('/api/demo/stop', (_req, res) => {
    replayController.stop();
    res.json({ ok: true });
  });

  app.post('/api/demo/reset', (_req, res) => {
    const restored = replayController.reset();
    res.json({ ok: true, restored });
  });

  app.post('/api/demo/close', (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    if (typeof body.qid !== 'string' || !isValidLang(body.lang)) {
      res.status(400).json({ error: 'Expected { qid: string, lang: Lang }' });
      return;
    }

    const event = gapStore.transition(body.qid, body.lang, 'closed');
    if (!event) {
      res.status(409).json({
        error: 'Item not found or transition from current state is not allowed',
      });
      return;
    }

    res.json({ ok: true, event });
  });

  app.post('/api/demo/seed-qid', (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    if (typeof body.qid !== 'string' || !/^Q\d+$/i.test(body.qid)) {
      res.status(400).json({ error: 'Expected { qid: "Q123...", label?: string }' });
      return;
    }

    const normalizedQid = body.qid.toUpperCase();
    const label =
      typeof body.label === 'string' && body.label.trim()
        ? body.label.trim()
        : `Test Entity (${normalizedQid})`;

    const lat = typeof body.lat === 'number' && Number.isFinite(body.lat) ? body.lat : 9.0765;
    const lng = typeof body.lng === 'number' && Number.isFinite(body.lng) ? body.lng : 7.3986;

    const result = gapStore.upsertBatch([
      {
        qid: normalizedQid,
        label,
        category: 'landmark',
        lat,
        lng,
        region: 'FCT',
        sitelinks: 2,
        state: { ha: 'open', yo: 'open', ig: 'open', pcm: 'open' },
      },
    ]);

    res.json({ ok: true, seeded: normalizedQid, storeSize: gapStore.size, ...result });
  });

  // 5. Serve compiled Vite frontend in production & SPA fallback
  if (fs.existsSync(CLIENT_DIST)) {
    app.use(
      express.static(CLIENT_DIST, {
        maxAge: '1h',
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('index.html')) {
            res.setHeader('Cache-Control', 'no-cache');
          }
        },
      }),
    );

    app.use((req, res, next) => {
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        next();
        return;
      }
      if (req.path.startsWith('/api/') || req.path === '/api' || req.path === '/ws') {
        next();
        return;
      }
      res.sendFile(INDEX_HTML);
    });
  } else {
    console.warn(`[server] client build not found at ${CLIENT_DIST}; serving API/WS only`);
  }

  // 6. Start listening on 0.0.0.0 and launch background jobs
  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`@gapmap/server listening on http://0.0.0.0:${PORT}`);
    console.log(`WebSocket endpoint ready at ws://0.0.0.0:${PORT}/ws`);

    // Populate real Nigerian Wikidata entities if only starter items exist
    if (gapStore.size <= 12) {
      void runBatchDiscovery();
    }

    liveStreamWorker.start();
    confirmSweepScheduler.start();
  });

  // 7. Graceful shutdown: stop workers, close sockets, and flush store to disk
  let shuttingDown = false;
  const shutdown = async (signal: string) => {
    if (shuttingDown) return;
    shuttingDown = true;

    console.log(`\n[server] received ${signal}, shutting down...`);
    replayController.stop();
    liveStreamWorker.stop();
    confirmSweepScheduler.stop();
    await broadcaster.close();
    await gapStore.flushToDisk();
    httpServer.close(() => process.exit(0));
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

main().catch((err) => {
  console.error('[server] fatal startup error:', err);
  process.exit(1);
});
