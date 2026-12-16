import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs';
import express from 'express';
import dotenv from 'dotenv';
import { WebSocketServer, type WebSocket } from 'ws';
import { verifyBearerToken } from './server/auth';
import { db } from './server/db';
import { getPrivacySettings } from './server/helpers';
import { createApiRouter } from './server/routes';
import { seedInitialData } from './server/seed';

dotenv.config();
seedInitialData();

export async function createPurlaServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '4mb' }));

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  const userSockets = new Map<string, Set<WebSocket>>();

  function broadcastToUsers(userIds: string[], event: string, payload: unknown) {
    const frame = JSON.stringify({ event, payload });
    for (const uid of userIds) {
      const sockets = userSockets.get(uid);
      if (!sockets) continue;
      for (const sock of sockets) {
        if (sock.readyState === 1) {
          sock.send(frame);
        }
      }
    }
  }

  function isUserOnline(userId: string): boolean {
    const sockets = userSockets.get(userId);
    return Boolean(sockets && sockets.size > 0);
  }

  wss.on('connection', (ws, req) => {
    const url = new URL(req.url || '/ws', 'http://localhost');
    const token = url.searchParams.get('token');
    const verified = verifyBearerToken(token);
    if (!verified) {
      ws.close(4001, 'Unauthorized');
      return;
    }

    const userId = verified.userId;
    if (!userSockets.has(userId)) {
      userSockets.set(userId, new Set());
    }
    userSockets.get(userId)!.add(ws);
    db.prepare(`UPDATE profiles SET is_online = 1, last_seen_at = ? WHERE id = ?`).run(new Date().toISOString(), userId);

    // Notify contacts of online presence if allowed
    const priv = getPrivacySettings(userId);
    if (priv.onlineStatusVisibility !== 'nobody') {
      const contactRows = db
        .prepare(`SELECT DISTINCT user_id FROM conversation_members WHERE conversation_id IN (SELECT conversation_id FROM conversation_members WHERE user_id = ?)`)
        .all(userId) as { user_id: string }[];
      broadcastToUsers(
        contactRows.map((c) => c.user_id).filter((id) => id !== userId),
        'presence:update',
        { userId, isOnline: true }
      );
    }

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(String(raw)) as { event: string; payload?: Record<string, unknown> };
        const p = msg.payload || {};

        if (msg.event === 'typing:start' || msg.event === 'typing:stop') {
          const conversationId = String(p.conversationId || '');
          const myPriv = getPrivacySettings(userId);
          if (!myPriv.typingIndicators || !conversationId) return;
          const isMember = db
            .prepare(`SELECT 1 FROM conversation_members WHERE conversation_id = ? AND user_id = ?`)
            .get(conversationId, userId);
          if (!isMember) return;
          const members = (
            db.prepare(`SELECT user_id FROM conversation_members WHERE conversation_id = ?`).all(conversationId) as {
              user_id: string;
            }[]
          )
            .map((m) => m.user_id)
            .filter((id) => id !== userId);
          broadcastToUsers(members, msg.event, { conversationId, userId });
        } else if (
          msg.event === 'call:offer' ||
          msg.event === 'call:answer' ||
          msg.event === 'call:ice' ||
          msg.event === 'call:hangup' ||
          msg.event === 'call:reject' ||
          msg.event === 'call:ringing'
        ) {
          const targetUserId = String(p.targetUserId || '');
          if (!targetUserId) return;
          broadcastToUsers([targetUserId], msg.event, { ...p, fromUserId: userId });
        }
      } catch {
        // Ignore malformed frames
      }
    });

    ws.on('close', () => {
      const set = userSockets.get(userId);
      if (set) {
        set.delete(ws);
        if (set.size === 0) {
          userSockets.delete(userId);
          const now = new Date().toISOString();
          db.prepare(`UPDATE profiles SET is_online = 0, last_seen_at = ? WHERE id = ?`).run(now, userId);
          const contactRows = db
            .prepare(`SELECT DISTINCT user_id FROM conversation_members WHERE conversation_id IN (SELECT conversation_id FROM conversation_members WHERE user_id = ?)`)
            .all(userId) as { user_id: string }[];
          broadcastToUsers(
            contactRows.map((c) => c.user_id).filter((id) => id !== userId),
            'presence:update',
            { userId, isOnline: false, lastSeenAt: now }
          );
        }
      }
    });
  });

  app.use('/api', createApiRouter({ broadcastToUsers, isUserOnline }));

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  return { app, server };
}

if (process.env.PURLA_NO_LISTEN !== 'true') {
  const port = Number(process.env.PORT || 3000);
  createPurlaServer().then(({ server }) => {
    server.listen(port, '0.0.0.0', () => {
      console.log(`PURLA server listening on http://0.0.0.0:${port}`);
    });
  });
}
