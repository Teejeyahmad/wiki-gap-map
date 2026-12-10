import { createServer } from 'node:http';
import express from 'express';
import { LANGS, type Lang } from '@gapmap/shared';
import { ACTIVE_LANGS } from './config/wikis.js';
import { replayController, seedStarterItemsIfEmpty } from './demo/replay.js';
import { runBatchDiscovery } from './jobs/batchFetch.js';
import {
  confirmSweepScheduler,
  runConfirmationSweep,
} from './jobs/confirmSweep.js';
import { liveStreamWorker } from './jobs/liveStream.js';
import { gapStore } from './store/gapStore.js';
import { attachBroadcaster } from './ws/broadcaster.js';

const PORT = Number(process.env.PORT ?? 3001);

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

  // 2. Initialize HTTP server + WebSocket broadcaster
  const app = express();
  app.use(express.json());

  const httpServer = createServer(app);
  const broadcaster = attachBroadcaster(httpServer);


  if (process.env.ENABLE_TEST_WIKI === 'true') {
  app.post('/api/demo/seed-qid', (req, res) => {
    const { qid, label = 'Test Gap Item', lat = 9.0765, lng = 7.3986 } = req.body ?? {};
    if (typeof qid !== 'string' || !/^Q\d+$/i.test(qid)) {
      res.status(400).json({ error: 'Provide a valid QID like Q12345' });
      return;
    }

    const normalizedQid = qid.toUpperCase();
    gapStore.upsertBatch([
      {
        qid: normalizedQid,
        label: String(label),
        category: 'hospital',
        lat: Number(lat),
        lng: Number(lng),
        region: 'FCT',
        sitelinks: 1,
        state: { ha: 'open', yo: 'open', ig: 'open', pcm: 'open' },
      },
    ]);

    res.json({ seeded: normalizedQid, storeSize: gapStore.size });
  });
}

  // 3. Core API endpoints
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
    if (typeof body.qid !== 'string' || !/^Q\d+$/.test(body.qid)) {
      res.status(400).json({ error: 'Expected { qid: "Q123...", label?: string }' });
      return;
    }

    const label =
      typeof body.label === 'string' && body.label.trim()
        ? body.label.trim()
        : `Test Entity (${body.qid})`;

    const result = gapStore.upsertBatch([
      {
        qid: body.qid,
        label,
        category: 'landmark',
        lat: 9.0765,
        lng: 7.3986,
        region: 'FCT',
        sitelinks: 2,
        state: { ha: 'open', yo: 'open', ig: 'open', pcm: 'open' },
      },
    ]);

    res.json({ ok: true, ...result });
  });

  // 5. Start listening and launch background jobs
  httpServer.listen(PORT, () => {
    console.log(`@gapmap/server listening on http://localhost:${PORT}`);
    console.log(`WebSocket endpoint ready at ws://localhost:${PORT}/ws`);

    // Populate real Nigerian Wikidata entities if only starter items exist
    if (gapStore.size <= 12) {
      void runBatchDiscovery();
    }

    liveStreamWorker.start();
    confirmSweepScheduler.start();
  });

  // 6. Graceful shutdown: stop workers, close sockets, and flush store to disk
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