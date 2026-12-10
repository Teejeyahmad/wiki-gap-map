import type { Server as HttpServer } from 'node:http';
import { WebSocket, WebSocketServer } from 'ws';
import { gapStore, type GapChangeEvent } from '../store/gapStore.js';

interface AliveWebSocket extends WebSocket {
  isAlive: boolean;
}

export interface BroadcasterHandle {
  getClientCount: () => number;
  close: () => Promise<void>;
}

export function attachBroadcaster(httpServer: HttpServer): BroadcasterHandle {
  const wss = new WebSocketServer({
    server: httpServer,
    path: '/ws',
  });

  wss.on('connection', (rawSocket) => {
    const socket = rawSocket as AliveWebSocket;
    socket.isAlive = true;

    socket.on('pong', () => {
      socket.isAlive = true;
    });

    socket.on('error', (err) => {
      console.error('[ws] client socket error:', err.message);
    });
  });

  // Subscribe to GapStore state transitions (Decoupled Pub/Sub)
  const onStoreChange = (event: GapChangeEvent) => {
    if (wss.clients.size === 0) return;

    const frame = JSON.stringify(event);
    for (const client of wss.clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(frame);
      }
    }
  };

  gapStore.on('change', onStoreChange);

  // Terminate half-open mobile connections every 30 seconds
  const heartbeat = setInterval(() => {
    for (const rawSocket of wss.clients) {
      const socket = rawSocket as AliveWebSocket;
      if (!socket.isAlive) {
        socket.terminate();
        continue;
      }
      socket.isAlive = false;
      socket.ping();
    }
  }, 30_000);
  heartbeat.unref();

  return {
    getClientCount: () => wss.clients.size,
    close: () =>
      new Promise<void>((resolve) => {
        clearInterval(heartbeat);
        gapStore.off('change', onStoreChange);
        for (const client of wss.clients) {
          client.close(1001, 'Server shutting down');
        }
        wss.close(() => resolve());
      }),
  };
}