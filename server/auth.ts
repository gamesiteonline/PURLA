import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import { db } from './db';

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, key] = storedHash.split(':');
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function createSession(userId: string, deviceName: string, platform: string, userAgent: string) {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(rawToken);
  const sessionId = crypto.randomUUID();
  const now = new Date().toISOString();

  db.prepare(`
    INSERT INTO user_sessions (id, user_id, token_hash, device_name, platform, user_agent, last_active_at, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(sessionId, userId, tokenHash, deviceName, platform, userAgent, now, now);

  return { sessionId, rawToken };
}

export function verifyBearerToken(rawToken: string | null | undefined): { userId: string; sessionId: string } | null {
  if (!rawToken) return null;
  const tokenHash = hashToken(rawToken);
  const row = db.prepare(`
    SELECT s.id as sessionId, s.user_id as userId
    FROM user_sessions s
    JOIN users u ON u.id = s.user_id
    WHERE s.token_hash = ? AND s.revoked_at IS NULL AND u.account_status = 'active'
  `).get(tokenHash) as { sessionId: string; userId: string } | undefined;

  if (!row) return null;
  db.prepare(`UPDATE user_sessions SET last_active_at = ? WHERE id = ?`).run(new Date().toISOString(), row.sessionId);
  return row;
}

export interface AuthedRequest extends Request {
  userId?: string;
  sessionId?: string;
}

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  const bearer = header?.startsWith('Bearer ') ? header.slice(7).trim() : null;
  const verified = verifyBearerToken(bearer);
  if (!verified) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  req.userId = verified.userId;
  req.sessionId = verified.sessionId;
  next();
}

export function logAudit(userId: string | null, eventType: string, metadata: Record<string, unknown> = {}) {
  db.prepare(`
    INSERT INTO audit_events (id, user_id, event_type, metadata_json, created_at)
    VALUES (?, ?, ?, ?, ?)
  `).run(crypto.randomUUID(), userId, eventType, JSON.stringify(metadata), new Date().toISOString());
}
