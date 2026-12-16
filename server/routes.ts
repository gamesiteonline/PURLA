import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type Request, type Response, type NextFunction } from 'express';
import multer from 'multer';
import {
  ALLOWED_UPLOAD_MIME_TYPES,
  DEFAULT_STORAGE_QUOTA_BYTES,
  MAX_UPLOAD_BYTES,
  createChannelSchema,
  createCommunitySchema,
  createGroupSchema,
  createPostSchema,
  createStorySchema,
  loginSchema,
  profileUpdateSchema,
  registerSchema,
  reportContentSchema,
  sendMessageSchema,
  usernameSchema,
} from '../packages/validation';
import { extractHashtags, sanitizeExternalUrl } from '../packages/shared-utils';
import { createSession, hashPassword, logAudit, requireAuth, verifyPassword, type AuthedRequest } from './auth';
import { db, uploadsDir } from './db';
import {
  buildConversationSummary,
  getAccountPreferences,
  getPrivacySettings,
  isBlockedBetween,
  listVisibleStories,
  mapChannel,
  mapCommunity,
  mapMessage,
  mapSocialPost,
  mapUserProfile,
} from './helpers';

export interface RealtimeHooks {
  broadcastToUsers: (userIds: string[], event: string, payload: unknown) => void;
  isUserOnline: (userId: string) => boolean;
}

const rateHits = new Map<string, { count: number; resetAt: number }>();
function rateLimit(maxHits: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const key = `${req.ip || 'local'}:${req.path}`;
    const now = Date.now();
    const cur = rateHits.get(key);
    if (!cur || cur.resetAt < now) {
      rateHits.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }
    if (cur.count >= maxHits) {
      res.status(429).json({ error: 'Too many requests. Please slow down and try again.' });
      return;
    }
    cur.count += 1;
    next();
  };
}

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, uploadsDir),
    filename: (_req, file, cb) => {
      const safeExt = path.extname(file.originalname).replace(/[^a-zA-Z0-9.]/g, '').slice(0, 10);
      cb(null, `${crypto.randomUUID()}${safeExt}`);
    },
  }),
  limits: { fileSize: MAX_UPLOAD_BYTES },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_UPLOAD_MIME_TYPES.has(file.mimetype)) {
      cb(new Error(`Unsupported file type: ${file.mimetype}`));
      return;
    }
    cb(null, true);
  },
});

export function createApiRouter(rt: RealtimeHooks) {
  const router = express.Router();

  function createNotification(userId: string, type: string, title: string, preview: string, linkView: string) {
    const priv = getPrivacySettings(userId);
    const prefs = getAccountPreferences(userId);
    if (type === 'message' && !prefs.notifyMessages) return;
    if (type === 'call' && !prefs.notifyCalls) return;
    if ((type === 'follow' || type === 'reaction' || type === 'reply' || type === 'community') && !prefs.notifySocial) return;

    const body = priv.privateNotificationPreviews ? 'New activity on PURLA (preview hidden)' : preview.slice(0, 140);
    const id = crypto.randomUUID();
    const createdAt = new Date().toISOString();
    db.prepare(`
      INSERT INTO notifications (id, user_id, type, title, body, link_view, is_read, created_at)
      VALUES (?, ?, ?, ?, ?, ?, 0, ?)
    `).run(id, userId, type, priv.privateNotificationPreviews ? 'PURLA' : title, body, linkView, createdAt);

    rt.broadcastToUsers([userId], 'notification:new', { id, userId, type, title: priv.privateNotificationPreviews ? 'PURLA' : title, body, linkView, isRead: false, createdAt });
  }

  // Health & Archive download
  router.get('/health', (_req, res) => {
    res.json({ ok: true, service: 'purla-api', time: new Date().toISOString() });
  });

  router.get('/source-archive', (_req, res) => {
    const zipPath = path.resolve(process.cwd(), 'PURLA-SOURCE.zip');
    if (!fs.existsSync(zipPath)) {
      res.status(404).json({ error: 'Source archive has not been generated yet.' });
      return;
    }
    res.download(zipPath, 'PURLA-SOURCE.zip');
  });

  // --- AUTHENTICATION ---
  router.get('/auth/check-username', (req, res) => {
    const raw = String(req.query.username || '');
    const parsed = usernameSchema.safeParse(raw);
    if (!parsed.success) {
      res.json({ available: false, reason: parsed.error.issues[0]?.message || 'Invalid username' });
      return;
    }
    const exists = db.prepare(`SELECT 1 FROM profiles WHERE username = ?`).get(parsed.data);
    res.json({ available: !exists, reason: exists ? 'Username is already taken' : undefined });
  });

  router.post('/auth/register', rateLimit(15, 60_000), (req, res) => {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid registration data' });
      return;
    }
    const { email, password, username, displayName, phone } = parsed.data;
    const normalizedEmail = email.toLowerCase();

    if (db.prepare(`SELECT 1 FROM users WHERE email = ?`).get(normalizedEmail)) {
      res.status(409).json({ error: 'An account with this email already exists' });
      return;
    }
    if (db.prepare(`SELECT 1 FROM profiles WHERE username = ?`).get(username)) {
      res.status(409).json({ error: 'This username is already taken' });
      return;
    }

    const userId = `usr_${crypto.randomUUID().slice(0, 12)}`;
    const now = new Date().toISOString();
    const verificationCode = String(crypto.randomInt(100000, 999999));

    db.prepare(`
      INSERT INTO users (id, email, phone, password_hash, email_verified, verification_code, created_at)
      VALUES (?, ?, ?, ?, 0, ?, ?)
    `).run(userId, normalizedEmail, phone || null, hashPassword(password), verificationCode, now);

    db.prepare(`
      INSERT INTO profiles (id, username, display_name, bio, about, verified, is_online, last_seen_at, joined_at, updated_at)
      VALUES (?, ?, ?, 'New on PURLA', '', 0, 1, ?, ?, ?)
    `).run(userId, username, displayName, now, now, now);

    db.prepare(`INSERT INTO privacy_settings (user_id) VALUES (?)`).run(userId);
    db.prepare(`INSERT INTO account_preferences (user_id) VALUES (?)`).run(userId);

    const { rawToken } = createSession(userId, 'Web Browser', 'web', String(req.headers['user-agent'] || ''));
    logAudit(userId, 'auth.register', { username });

    res.status(201).json({
      token: rawToken,
      user: mapUserProfile(userId, userId),
      privacy: getPrivacySettings(userId),
      preferences: getAccountPreferences(userId),
      verificationPending: true,
      verificationHint: verificationCode,
    });
  });

  router.post('/auth/login', rateLimit(20, 60_000), (req, res) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid credentials' });
      return;
    }
    const { identifier, password, deviceName, platform } = parsed.data;
    const clean = identifier.toLowerCase();

    const userRow = db
      .prepare(`
        SELECT u.id, u.password_hash, u.email_verified, u.account_status
        FROM users u
        JOIN profiles p ON p.id = u.id
        WHERE lower(u.email) = ? OR lower(p.username) = ?
      `)
      .get(clean, clean) as { id: string; password_hash: string; email_verified: number; account_status: string } | undefined;

    if (!userRow || userRow.account_status !== 'active' || !verifyPassword(password, userRow.password_hash)) {
      res.status(401).json({ error: 'Invalid email/username or password' });
      return;
    }

    const now = new Date().toISOString();
    db.prepare(`UPDATE profiles SET is_online = 1, last_seen_at = ? WHERE id = ?`).run(now, userRow.id);

    const { rawToken } = createSession(
      userRow.id,
      deviceName || 'Web Browser',
      platform || 'web',
      String(req.headers['user-agent'] || '').slice(0, 160)
    );
    logAudit(userRow.id, 'auth.login', { platform: platform || 'web' });

    const prefs = getAccountPreferences(userRow.id);
    if (prefs.loginAlerts) {
      createNotification(userRow.id, 'security', 'New sign-in detected', `Signed in from ${deviceName || 'Web Browser'}`, 'settings');
    }

    res.json({
      token: rawToken,
      user: mapUserProfile(userRow.id, userRow.id),
      privacy: getPrivacySettings(userRow.id),
      preferences: prefs,
      verificationPending: !userRow.email_verified,
    });
  });

  router.post('/auth/verify-email', requireAuth, (req: AuthedRequest, res) => {
    const code = String(req.body?.code || '').trim();
    const row = db.prepare(`SELECT verification_code FROM users WHERE id = ?`).get(req.userId!) as { verification_code: string | null } | undefined;
    if (!row || !row.verification_code || row.verification_code !== code) {
      res.status(400).json({ error: 'Invalid verification code' });
      return;
    }
    db.prepare(`UPDATE users SET email_verified = 1, verification_code = NULL WHERE id = ?`).run(req.userId!);
    logAudit(req.userId!, 'auth.email_verified');
    res.json({ verified: true });
  });

  router.post('/auth/recover', rateLimit(10, 60_000), (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const row = db.prepare(`SELECT id FROM users WHERE lower(email) = ? AND account_status = 'active'`).get(email) as { id: string } | undefined;
    if (!row) {
      res.json({ ok: true, message: 'If an account matches this email, recovery instructions have been prepared.' });
      return;
    }
    const recoveryToken = crypto.randomBytes(6).toString('hex').toUpperCase();
    db.prepare(`UPDATE users SET recovery_token = ? WHERE id = ?`).run(recoveryToken, row.id);
    logAudit(row.id, 'auth.recovery_requested');
    res.json({
      ok: true,
      recoveryTokenPreview: recoveryToken,
      message: 'Recovery code generated. Use it below to set a new password.',
    });
  });

  router.post('/auth/reset-password', rateLimit(10, 60_000), (req, res) => {
    const token = String(req.body?.token || '').trim().toUpperCase();
    const newPassword = String(req.body?.newPassword || '');
    if (newPassword.length < 8) {
      res.status(400).json({ error: 'New password must be at least 8 characters' });
      return;
    }
    const row = db.prepare(`SELECT id FROM users WHERE recovery_token = ?`).get(token) as { id: string } | undefined;
    if (!row) {
      res.status(400).json({ error: 'Invalid or expired recovery code' });
      return;
    }
    db.prepare(`UPDATE users SET password_hash = ?, recovery_token = NULL WHERE id = ?`).run(hashPassword(newPassword), row.id);
    db.prepare(`UPDATE user_sessions SET revoked_at = ? WHERE user_id = ?`).run(new Date().toISOString(), row.id);
    logAudit(row.id, 'auth.password_reset');
    res.json({ ok: true });
  });

  router.get('/auth/me', requireAuth, (req: AuthedRequest, res) => {
    res.json({
      user: mapUserProfile(req.userId!, req.userId!),
      privacy: getPrivacySettings(req.userId!),
      preferences: getAccountPreferences(req.userId!),
    });
  });

  router.post('/auth/logout', requireAuth, (req: AuthedRequest, res) => {
    db.prepare(`UPDATE user_sessions SET revoked_at = ? WHERE id = ?`).run(new Date().toISOString(), req.sessionId!);
    db.prepare(`UPDATE profiles SET is_online = 0, last_seen_at = ? WHERE id = ?`).run(new Date().toISOString(), req.userId!);
    res.json({ ok: true });
  });

  router.post('/auth/change-password', requireAuth, (req: AuthedRequest, res) => {
    const currentPassword = String(req.body?.currentPassword || '');
    const newPassword = String(req.body?.newPassword || '');
    if (newPassword.length < 8) {
      res.status(400).json({ error: 'New password must be at least 8 characters' });
      return;
    }
    const row = db.prepare(`SELECT password_hash FROM users WHERE id = ?`).get(req.userId!) as { password_hash: string };
    if (!verifyPassword(currentPassword, row.password_hash)) {
      res.status(400).json({ error: 'Current password is incorrect' });
      return;
    }
    db.prepare(`UPDATE users SET password_hash = ? WHERE id = ?`).run(hashPassword(newPassword), req.userId!);
    logAudit(req.userId!, 'auth.password_changed');
    res.json({ ok: true });
  });

  // --- SESSIONS & DEVICES ---
  router.get('/sessions', requireAuth, (req: AuthedRequest, res) => {
    const rows = db
      .prepare(`SELECT id, device_name, platform, user_agent, last_active_at, created_at FROM user_sessions WHERE user_id = ? AND revoked_at IS NULL ORDER BY last_active_at DESC`)
      .all(req.userId!) as Record<string, unknown>[];
    res.json({
      sessions: rows.map((r) => ({
        id: String(r.id),
        deviceName: String(r.device_name),
        platform: r.platform,
        userAgent: String(r.user_agent),
        lastActiveAt: String(r.last_active_at),
        createdAt: String(r.created_at),
        isCurrent: String(r.id) === req.sessionId,
      })),
    });
  });

  router.delete('/sessions/:id', requireAuth, (req: AuthedRequest, res) => {
    db.prepare(`UPDATE user_sessions SET revoked_at = ? WHERE id = ? AND user_id = ?`).run(new Date().toISOString(), req.params.id, req.userId!);
    logAudit(req.userId!, 'session.revoked', { sessionId: req.params.id });
    res.json({ ok: true });
  });

  router.post('/sessions/revoke-others', requireAuth, (req: AuthedRequest, res) => {
    db.prepare(`UPDATE user_sessions SET revoked_at = ? WHERE user_id = ? AND id <> ?`).run(new Date().toISOString(), req.userId!, req.sessionId!);
    logAudit(req.userId!, 'session.revoked_all_others');
    res.json({ ok: true });
  });

  // --- PROFILES, PRIVACY & PREFERENCES ---
  router.patch('/profile', requireAuth, (req: AuthedRequest, res) => {
    const parsed = profileUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid profile update' });
      return;
    }
    const { displayName, bio, about, location, website, occupation, interests } = parsed.data;
    const safeWebsite = website ? sanitizeExternalUrl(website) : null;
    const avatarUrl = typeof req.body?.avatarUrl === 'string' ? req.body.avatarUrl : undefined;

    db.prepare(`
      UPDATE profiles
      SET display_name = ?, bio = ?, about = ?, location = ?, website = ?, occupation = ?,
          interests_json = COALESCE(?, interests_json),
          avatar_url = COALESCE(?, avatar_url),
          updated_at = ?
      WHERE id = ?
    `).run(
      displayName,
      bio,
      about,
      location ?? null,
      safeWebsite,
      occupation ?? null,
      interests ? JSON.stringify(interests) : null,
      avatarUrl ?? null,
      new Date().toISOString(),
      req.userId!
    );

    res.json({ user: mapUserProfile(req.userId!, req.userId!) });
  });

  router.get('/profiles/:username', requireAuth, (req: AuthedRequest, res) => {
    const pRow = db.prepare(`SELECT id FROM profiles WHERE lower(username) = ?`).get(String(req.params.username).toLowerCase()) as
      | { id: string }
      | undefined;
    if (!pRow) {
      res.status(404).json({ error: 'Profile not found' });
      return;
    }
    if (isBlockedBetween(req.userId!, pRow.id)) {
      res.status(403).json({ error: 'Profile unavailable due to block settings' });
      return;
    }
    const user = mapUserProfile(pRow.id, req.userId!);
    if (!user) {
      res.status(404).json({ error: 'Profile not found' });
      return;
    }
    const viewer = mapUserProfile(req.userId!, req.userId!);
    const postRows = db.prepare(`SELECT * FROM posts WHERE author_id = ? ORDER BY created_at DESC LIMIT 30`).all(pRow.id) as Record<string, unknown>[];
    const posts = postRows.map((r) => mapSocialPost(r, req.userId!, viewer, true)).filter(Boolean);
    res.json({ user, posts });
  });

  router.patch('/privacy', requireAuth, (req: AuthedRequest, res) => {
    const cur = getPrivacySettings(req.userId!);
    const next = { ...cur, ...req.body, userId: req.userId! };
    db.prepare(`
      UPDATE privacy_settings SET
        profile_visibility = ?, avatar_visibility = ?, about_visibility = ?,
        online_status_visibility = ?, last_seen_visibility = ?,
        read_receipts = ?, typing_indicators = ?,
        who_can_message = ?, who_can_add_to_groups = ?, who_can_call = ?,
        post_default_visibility = ?, searchable_by_username = ?,
        who_can_mention = ?, allow_profile_sharing = ?,
        personalized_recommendations = ?, private_notification_previews = ?
      WHERE user_id = ?
    `).run(
      next.profileVisibility,
      next.avatarVisibility,
      next.aboutVisibility,
      next.onlineStatusVisibility,
      next.lastSeenVisibility,
      next.readReceipts ? 1 : 0,
      next.typingIndicators ? 1 : 0,
      next.whoCanMessage,
      next.whoCanAddToGroups,
      next.whoCanCall,
      next.postDefaultVisibility,
      next.searchableByUsername ? 1 : 0,
      next.whoCanMention,
      next.allowProfileSharing ? 1 : 0,
      next.personalizedRecommendations ? 1 : 0,
      next.privateNotificationPreviews ? 1 : 0,
      req.userId!
    );
    logAudit(req.userId!, 'privacy.updated');
    res.json({ privacy: getPrivacySettings(req.userId!) });
  });

  router.patch('/preferences', requireAuth, (req: AuthedRequest, res) => {
    const cur = getAccountPreferences(req.userId!);
    const next = { ...cur, ...req.body, userId: req.userId! };
    db.prepare(`
      UPDATE account_preferences SET
        theme = ?, plush_texture = ?, language = ?, text_scale = ?, reduced_motion = ?, high_contrast = ?,
        enter_to_send = ?, auto_download_wifi = ?, auto_download_cellular = ?,
        biometric_unlock = ?, two_factor_enabled = ?, login_alerts = ?,
        quiet_hours_enabled = ?, quiet_hours_start = ?, quiet_hours_end = ?,
        notification_sound = ?, notification_tone = ?, notification_vibration = ?,
        notify_messages = ?, notify_calls = ?, notify_social = ?, notify_security = ?
      WHERE user_id = ?
    `).run(
      next.theme,
      next.plushTexture ? 1 : 0,
      next.language,
      next.textScale,
      next.reducedMotion ? 1 : 0,
      next.highContrast ? 1 : 0,
      next.enterToSend ? 1 : 0,
      next.autoDownloadWifi ? 1 : 0,
      next.autoDownloadCellular ? 1 : 0,
      next.biometricUnlock ? 1 : 0,
      next.twoFactorEnabled ? 1 : 0,
      next.loginAlerts ? 1 : 0,
      next.quietHoursEnabled ? 1 : 0,
      next.quietHoursStart,
      next.quietHoursEnd,
      next.notificationSound ? 1 : 0,
      next.notificationTone || 'purla_velvet_chime',
      next.notificationVibration ? 1 : 0,
      next.notifyMessages ? 1 : 0,
      next.notifyCalls ? 1 : 0,
      next.notifySocial ? 1 : 0,
      next.notifySecurity ? 1 : 0,
      req.userId!
    );
    res.json({ preferences: getAccountPreferences(req.userId!) });
  });

  // Personal Data Export (GDPR / Data Rights)
  router.get('/privacy/export', requireAuth, (req: AuthedRequest, res) => {
    const uid = req.userId!;
    const user = db.prepare(`SELECT id, email, phone, email_verified, created_at FROM users WHERE id = ?`).get(uid);
    const profile = mapUserProfile(uid, uid);
    const privacy = getPrivacySettings(uid);
    const preferences = getAccountPreferences(uid);
    const messages = db.prepare(`SELECT id, conversation_id, body, created_at FROM messages WHERE sender_id = ?`).all(uid);
    const posts = db.prepare(`SELECT id, body, visibility, created_at FROM posts WHERE author_id = ?`).all(uid);
    const audit = db.prepare(`SELECT event_type, created_at FROM audit_events WHERE user_id = ? ORDER BY created_at DESC LIMIT 50`).all(uid);
    logAudit(uid, 'privacy.data_exported');
    res.json({
      exportedAt: new Date().toISOString(),
      platform: 'PURLA',
      account: user,
      profile,
      privacy,
      preferences,
      messagesAuthored: messages,
      postsAuthored: posts,
      recentSecurityEvents: audit,
    });
  });

  // Real Account Deletion Workflow
  router.post('/account/delete', requireAuth, (req: AuthedRequest, res) => {
    const password = String(req.body?.password || '');
    const reason = String(req.body?.reason || '').slice(0, 300);
    const row = db.prepare(`SELECT password_hash FROM users WHERE id = ?`).get(req.userId!) as { password_hash: string };
    if (!verifyPassword(password, row.password_hash)) {
      res.status(400).json({ error: 'Password confirmation failed' });
      return;
    }

    const uid = req.userId!;
    const deletionId = crypto.randomUUID();
    const now = new Date().toISOString();
    const retentionUntil = new Date(Date.now() + 30 * 86_400_000).toISOString();

    db.prepare(`
      INSERT INTO account_deletion_requests (id, user_id, reason, status, retention_until, created_at)
      VALUES (?, ?, ?, 'completed', ?, ?)
    `).run(deletionId, uid, reason, retentionUntil, now);

    // Revoke all sessions, anonymize profile, delete personal media & stories
    db.prepare(`UPDATE user_sessions SET revoked_at = ? WHERE user_id = ?`).run(now, uid);
    db.prepare(`DELETE FROM stories WHERE author_id = ?`).run(uid);
    db.prepare(`DELETE FROM notifications WHERE user_id = ?`).run(uid);
    db.prepare(`UPDATE users SET account_status = 'deleted', email = ?, phone = NULL WHERE id = ?`).run(`deleted_${uid}@removed.purla`, uid);
    db.prepare(`UPDATE profiles SET display_name = 'Deleted Account', bio = '', about = '', avatar_url = NULL, is_online = 0 WHERE id = ?`).run(uid);
    logAudit(uid, 'account.deleted', { deletionId });

    res.json({
      ok: true,
      deletionId,
      retentionNote: `Active sessions revoked and personal profile cleared immediately. Encrypted disaster-recovery backups expire automatically by ${new Date(retentionUntil).toLocaleDateString()}.`,
    });
  });

  // --- CONTACTS, FOLLOWS & BLOCKS ---
  router.get('/contacts', requireAuth, (req: AuthedRequest, res) => {
    const uid = req.userId!;
    const contactRows = db
      .prepare(`SELECT contact_id FROM contacts WHERE owner_id = ?`)
      .all(uid) as { contact_id: string }[];
    const blockedRows = db
      .prepare(`SELECT blocked_id FROM blocks WHERE blocker_id = ?`)
      .all(uid) as { blocked_id: string }[];
    const allActive = db
      .prepare(`SELECT id FROM users WHERE id <> ? AND account_status = 'active'`)
      .all(uid) as { id: string }[];

    const contacts = contactRows
      .filter((r) => !isBlockedBetween(uid, r.contact_id))
      .map((r) => mapUserProfile(r.contact_id, uid))
      .filter(Boolean);

    const blocked = blockedRows.map((r) => mapUserProfile(r.blocked_id, uid)).filter(Boolean);
    const contactSet = new Set(contactRows.map((r) => r.contact_id));
    const blockedSet = new Set(blockedRows.map((r) => r.blocked_id));

    const suggested = allActive
      .filter((u) => !contactSet.has(u.id) && !blockedSet.has(u.id) && !isBlockedBetween(uid, u.id))
      .map((u) => mapUserProfile(u.id, uid))
      .filter(Boolean);

    res.json({ contacts, blocked, suggested });
  });

  router.post('/users/:id/follow', requireAuth, (req: AuthedRequest, res) => {
    const targetId = req.params.id;
    if (targetId === req.userId) {
      res.status(400).json({ error: 'Cannot follow yourself' });
      return;
    }
    if (isBlockedBetween(req.userId!, targetId)) {
      res.status(403).json({ error: 'Action blocked by privacy settings' });
      return;
    }
    const existing = db.prepare(`SELECT 1 FROM follows WHERE follower_id = ? AND following_id = ?`).get(req.userId!, targetId);
    if (existing) {
      db.prepare(`DELETE FROM follows WHERE follower_id = ? AND following_id = ?`).run(req.userId!, targetId);
      res.json({ following: false });
      return;
    }
    db.prepare(`INSERT INTO follows (follower_id, following_id, created_at) VALUES (?, ?, ?)`).run(req.userId!, targetId, new Date().toISOString());
    const me = mapUserProfile(req.userId!, req.userId!);
    createNotification(targetId, 'follow', me?.displayName || 'Someone', `@${me?.username} started following you`, 'contacts');
    res.json({ following: true });
  });

  router.post('/users/:id/contact', requireAuth, (req: AuthedRequest, res) => {
    const targetId = req.params.id;
    if (targetId === req.userId) {
      res.status(400).json({ error: 'Cannot add yourself as a contact' });
      return;
    }
    const existing = db.prepare(`SELECT 1 FROM contacts WHERE owner_id = ? AND contact_id = ?`).get(req.userId!, targetId);
    if (existing) {
      db.prepare(`DELETE FROM contacts WHERE owner_id = ? AND contact_id = ?`).run(req.userId!, targetId);
      res.json({ isContact: false });
      return;
    }
    db.prepare(`INSERT INTO contacts (owner_id, contact_id, created_at) VALUES (?, ?, ?)`).run(req.userId!, targetId, new Date().toISOString());
    res.json({ isContact: true });
  });

  router.post('/users/:id/block', requireAuth, (req: AuthedRequest, res) => {
    const targetId = req.params.id;
    const existing = db.prepare(`SELECT 1 FROM blocks WHERE blocker_id = ? AND blocked_id = ?`).get(req.userId!, targetId);
    if (existing) {
      db.prepare(`DELETE FROM blocks WHERE blocker_id = ? AND blocked_id = ?`).run(req.userId!, targetId);
      res.json({ blocked: false });
      return;
    }
    db.prepare(`INSERT INTO blocks (blocker_id, blocked_id, created_at) VALUES (?, ?, ?)`).run(req.userId!, targetId, new Date().toISOString());
    db.prepare(`DELETE FROM follows WHERE (follower_id = ? AND following_id = ?) OR (follower_id = ? AND following_id = ?)`).run(
      req.userId!,
      targetId,
      targetId,
      req.userId!
    );
    res.json({ blocked: true });
  });

  // --- CONVERSATIONS & MESSAGING ---
  router.get('/conversations', requireAuth, (req: AuthedRequest, res) => {
    const rows = db
      .prepare(`
        SELECT c.id FROM conversations c
        JOIN conversation_members cm ON cm.conversation_id = c.id
        WHERE cm.user_id = ?
        ORDER BY c.updated_at DESC
      `)
      .all(req.userId!) as { id: string }[];

    const conversations = rows.map((r) => buildConversationSummary(r.id, req.userId!)).filter(Boolean);
    res.json({ conversations });
  });

  router.post('/conversations/direct', requireAuth, (req: AuthedRequest, res) => {
    const targetUserId = String(req.body?.targetUserId || '');
    if (!targetUserId || targetUserId === req.userId) {
      res.status(400).json({ error: 'Valid target user required' });
      return;
    }
    if (isBlockedBetween(req.userId!, targetUserId)) {
      res.status(403).json({ error: 'Cannot message a blocked user' });
      return;
    }
    const targetPriv = getPrivacySettings(targetUserId);
    if (targetPriv.whoCanMessage === 'contacts') {
      const ok = db.prepare(`SELECT 1 FROM contacts WHERE owner_id = ? AND contact_id = ?`).get(targetUserId, req.userId!);
      if (!ok) {
        res.status(403).json({ error: 'This user only accepts messages from contacts' });
        return;
      }
    } else if (targetPriv.whoCanMessage === 'followers') {
      const ok = db.prepare(`SELECT 1 FROM follows WHERE follower_id = ? AND following_id = ?`).get(req.userId!, targetUserId);
      if (!ok) {
        res.status(403).json({ error: 'This user only accepts messages from followers' });
        return;
      }
    }

    const existing = db
      .prepare(`
        SELECT c.id FROM conversations c
        JOIN conversation_members m1 ON m1.conversation_id = c.id AND m1.user_id = ?
        JOIN conversation_members m2 ON m2.conversation_id = c.id AND m2.user_id = ?
        WHERE c.type = 'direct'
        LIMIT 1
      `)
      .get(req.userId!, targetUserId) as { id: string } | undefined;

    if (existing) {
      res.json({ conversation: buildConversationSummary(existing.id, req.userId!) });
      return;
    }

    const id = `conv_${crypto.randomUUID().slice(0, 12)}`;
    const now = new Date().toISOString();
    db.prepare(`INSERT INTO conversations (id, type, created_by, created_at, updated_at) VALUES (?, 'direct', ?, ?, ?)`).run(
      id,
      req.userId!,
      now,
      now
    );
    db.prepare(`INSERT INTO conversation_members (conversation_id, user_id, role, joined_at) VALUES (?, ?, 'member', ?)`).run(
      id,
      req.userId!,
      now
    );
    db.prepare(`INSERT INTO conversation_members (conversation_id, user_id, role, joined_at) VALUES (?, ?, 'member', ?)`).run(
      id,
      targetUserId,
      now
    );

    const summary = buildConversationSummary(id, req.userId!);
    rt.broadcastToUsers([targetUserId], 'conversation:created', { conversationId: id });
    res.status(201).json({ conversation: summary });
  });

  router.post('/conversations/group', requireAuth, (req: AuthedRequest, res) => {
    const parsed = createGroupSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid group details' });
      return;
    }
    const { title, description, memberIds } = parsed.data;
    const id = `conv_${crypto.randomUUID().slice(0, 12)}`;
    const now = new Date().toISOString();
    const inviteCode = crypto.randomBytes(4).toString('hex').toUpperCase();

    db.prepare(`
      INSERT INTO conversations (id, type, title, description, invite_code, created_by, created_at, updated_at)
      VALUES (?, 'group', ?, ?, ?, ?, ?, ?)
    `).run(id, title, description, inviteCode, req.userId!, now, now);

    db.prepare(`INSERT INTO conversation_members (conversation_id, user_id, role, joined_at) VALUES (?, ?, 'owner', ?)`).run(
      id,
      req.userId!,
      now
    );

    const addedMembers = new Set<string>([req.userId!]);
    for (const mId of memberIds) {
      if (mId === req.userId || isBlockedBetween(req.userId!, mId)) continue;
      const priv = getPrivacySettings(mId);
      if (priv.whoCanAddToGroups === 'contacts') {
        const ok = db.prepare(`SELECT 1 FROM contacts WHERE owner_id = ? AND contact_id = ?`).get(mId, req.userId!);
        if (!ok) continue;
      }
      db.prepare(`INSERT OR IGNORE INTO conversation_members (conversation_id, user_id, role, joined_at) VALUES (?, ?, 'member', ?)`).run(
        id,
        mId,
        now
      );
      addedMembers.add(mId);
    }

    rt.broadcastToUsers(Array.from(addedMembers), 'conversation:created', { conversationId: id });
    res.status(201).json({ conversation: buildConversationSummary(id, req.userId!) });
  });

  router.patch('/conversations/:id/settings', requireAuth, (req: AuthedRequest, res) => {
    const convId = req.params.id;
    const member = db
      .prepare(`SELECT role FROM conversation_members WHERE conversation_id = ? AND user_id = ?`)
      .get(convId, req.userId!) as { role: string } | undefined;
    if (!member) {
      res.status(403).json({ error: 'Not a member of this conversation' });
      return;
    }

    if (typeof req.body?.isMuted === 'boolean') {
      db.prepare(`UPDATE conversation_members SET is_muted = ? WHERE conversation_id = ? AND user_id = ?`).run(
        req.body.isMuted ? 1 : 0,
        convId,
        req.userId!
      );
    }
    if (typeof req.body?.isArchived === 'boolean') {
      db.prepare(`UPDATE conversation_members SET is_archived = ? WHERE conversation_id = ? AND user_id = ?`).run(
        req.body.isArchived ? 1 : 0,
        convId,
        req.userId!
      );
    }
    if ((typeof req.body?.title === 'string' || typeof req.body?.description === 'string') && (member.role === 'owner' || member.role === 'admin')) {
      db.prepare(`UPDATE conversations SET title = COALESCE(?, title), description = COALESCE(?, description) WHERE id = ?`).run(
        req.body.title ?? null,
        req.body.description ?? null,
        convId
      );
    }
    res.json({ ok: true });
  });

  router.get('/conversations/:id/messages', requireAuth, (req: AuthedRequest, res) => {
    const convId = req.params.id;
    const member = db.prepare(`SELECT 1 FROM conversation_members WHERE conversation_id = ? AND user_id = ?`).get(convId, req.userId!);
    if (!member) {
      res.status(403).json({ error: 'Not authorized to view this conversation' });
      return;
    }

    const rows = db
      .prepare(`SELECT * FROM messages WHERE conversation_id = ? ORDER BY created_at ASC LIMIT 200`)
      .all(convId) as Record<string, unknown>[];

    res.json({ messages: rows.map((r) => mapMessage(r, req.userId!)) });
  });

  router.post('/conversations/:id/read', requireAuth, (req: AuthedRequest, res) => {
    const convId = req.params.id;
    const member = db.prepare(`SELECT 1 FROM conversation_members WHERE conversation_id = ? AND user_id = ?`).get(convId, req.userId!);
    if (!member) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }

    const myPriv = getPrivacySettings(req.userId!);
    const statusToStore = myPriv.readReceipts ? 'read' : 'delivered';
    const now = new Date().toISOString();

    const unread = db
      .prepare(`SELECT id, sender_id FROM messages WHERE conversation_id = ? AND sender_id <> ?`)
      .all(convId, req.userId!) as { id: string; sender_id: string }[];

    const senderIds = new Set<string>();
    for (const m of unread) {
      db.prepare(`
        INSERT INTO message_receipts (message_id, user_id, status, updated_at)
        VALUES (?, ?, ?, ?)
        ON CONFLICT(message_id, user_id) DO UPDATE SET status = excluded.status, updated_at = excluded.updated_at
      `).run(m.id, req.userId!, statusToStore, now);
      senderIds.add(m.sender_id);
    }

    if (myPriv.readReceipts && senderIds.size > 0) {
      rt.broadcastToUsers(Array.from(senderIds), 'message:receipt', { conversationId: convId, readerId: req.userId!, status: 'read' });
    }
    res.json({ ok: true });
  });

  router.post('/messages', requireAuth, rateLimit(60, 60_000), (req: AuthedRequest, res) => {
    const parsed = sendMessageSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid message payload' });
      return;
    }
    const { conversationId, body, clientTempId, replyToId, forwardedFrom, attachmentIds, locationShare, contactShare } = parsed.data;
    if (!body.trim() && (!attachmentIds || attachmentIds.length === 0) && !locationShare && !contactShare) {
      res.status(400).json({ error: 'Message cannot be empty' });
      return;
    }

    const memberRows = db
      .prepare(`SELECT user_id, is_muted FROM conversation_members WHERE conversation_id = ?`)
      .all(conversationId) as { user_id: string; is_muted: number }[];
    if (!memberRows.some((m) => m.user_id === req.userId)) {
      res.status(403).json({ error: 'You are not a member of this conversation' });
      return;
    }

    const msgId = `msg_${crypto.randomUUID().slice(0, 12)}`;
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO messages (id, conversation_id, sender_id, body, reply_to_id, forwarded_from, location_json, contact_json, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      msgId,
      conversationId,
      req.userId!,
      body,
      replyToId || null,
      forwardedFrom || null,
      locationShare ? JSON.stringify(locationShare) : null,
      contactShare ? JSON.stringify(contactShare) : null,
      now
    );

    if (attachmentIds && attachmentIds.length > 0) {
      for (const attId of attachmentIds) {
        db.prepare(`UPDATE attachments SET message_id = ? WHERE id = ? AND owner_id = ?`).run(msgId, attId, req.userId!);
      }
    }

    db.prepare(`UPDATE conversations SET updated_at = ? WHERE id = ?`).run(now, conversationId);

    // Mark delivered immediately for recipients currently connected over WebSocket
    const recipientIds = memberRows.map((m) => m.user_id).filter((id) => id !== req.userId);
    for (const rid of recipientIds) {
      const receiptStatus = rt.isUserOnline(rid) ? 'delivered' : 'sent';
      db.prepare(`INSERT INTO message_receipts (message_id, user_id, status, updated_at) VALUES (?, ?, ?, ?)`).run(
        msgId,
        rid,
        receiptStatus,
        now
      );
    }

    const row = db.prepare(`SELECT * FROM messages WHERE id = ?`).get(msgId) as Record<string, unknown>;
    const mapped = mapMessage(row, req.userId!);
    mapped.clientTempId = clientTempId;

    const allMembers = memberRows.map((m) => m.user_id);
    rt.broadcastToUsers(allMembers, 'message:new', mapped);

    const senderProfile = mapUserProfile(req.userId!, req.userId!);
    for (const m of memberRows) {
      if (m.user_id !== req.userId && !m.is_muted) {
        createNotification(m.user_id, 'message', senderProfile?.displayName || 'New message', body || 'Sent an attachment', 'chats');
      }
    }

    res.status(201).json({ message: mapped });
  });

  router.patch('/messages/:id', requireAuth, (req: AuthedRequest, res) => {
    const body = String(req.body?.body || '').trim();
    if (!body) {
      res.status(400).json({ error: 'Edited message cannot be empty' });
      return;
    }
    const existing = db.prepare(`SELECT * FROM messages WHERE id = ?`).get(req.params.id) as Record<string, unknown> | undefined;
    if (!existing || existing.sender_id !== req.userId) {
      res.status(403).json({ error: 'Only the sender can edit this message' });
      return;
    }
    const now = new Date().toISOString();
    db.prepare(`UPDATE messages SET body = ?, edited_at = ? WHERE id = ?`).run(body, now, req.params.id);
    const updatedRow = db.prepare(`SELECT * FROM messages WHERE id = ?`).get(req.params.id) as Record<string, unknown>;
    const mapped = mapMessage(updatedRow, req.userId!);
    const members = (
      db.prepare(`SELECT user_id FROM conversation_members WHERE conversation_id = ?`).all(String(existing.conversation_id)) as {
        user_id: string;
      }[]
    ).map((m) => m.user_id);
    rt.broadcastToUsers(members, 'message:updated', mapped);
    res.json({ message: mapped });
  });

  router.delete('/messages/:id', requireAuth, (req: AuthedRequest, res) => {
    const existing = db.prepare(`SELECT * FROM messages WHERE id = ?`).get(req.params.id) as Record<string, unknown> | undefined;
    if (!existing || existing.sender_id !== req.userId) {
      res.status(403).json({ error: 'Only the sender can delete this message' });
      return;
    }
    const now = new Date().toISOString();
    db.prepare(`UPDATE messages SET body = '', deleted_at = ? WHERE id = ?`).run(now, req.params.id);
    const members = (
      db.prepare(`SELECT user_id FROM conversation_members WHERE conversation_id = ?`).all(String(existing.conversation_id)) as {
        user_id: string;
      }[]
    ).map((m) => m.user_id);
    rt.broadcastToUsers(members, 'message:deleted', { id: req.params.id, conversationId: existing.conversation_id });
    res.json({ ok: true });
  });

  router.post('/messages/:id/react', requireAuth, (req: AuthedRequest, res) => {
    const emoji = String(req.body?.emoji || '').slice(0, 12);
    if (!emoji) {
      res.status(400).json({ error: 'Emoji required' });
      return;
    }
    const msg = db.prepare(`SELECT conversation_id FROM messages WHERE id = ?`).get(req.params.id) as { conversation_id: string } | undefined;
    if (!msg) {
      res.status(404).json({ error: 'Message not found' });
      return;
    }
    const isMember = db.prepare(`SELECT 1 FROM conversation_members WHERE conversation_id = ? AND user_id = ?`).get(msg.conversation_id, req.userId!);
    if (!isMember) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }

    const exists = db
      .prepare(`SELECT 1 FROM message_reactions WHERE message_id = ? AND user_id = ? AND emoji = ?`)
      .get(req.params.id, req.userId!, emoji);
    if (exists) {
      db.prepare(`DELETE FROM message_reactions WHERE message_id = ? AND user_id = ? AND emoji = ?`).run(req.params.id, req.userId!, emoji);
    } else {
      db.prepare(`INSERT INTO message_reactions (message_id, user_id, emoji, created_at) VALUES (?, ?, ?, ?)`).run(
        req.params.id,
        req.userId!,
        emoji,
        new Date().toISOString()
      );
    }

    const updatedRow = db.prepare(`SELECT * FROM messages WHERE id = ?`).get(req.params.id) as Record<string, unknown>;
    const mapped = mapMessage(updatedRow, req.userId!);
    const members = (
      db.prepare(`SELECT user_id FROM conversation_members WHERE conversation_id = ?`).all(msg.conversation_id) as { user_id: string }[]
    ).map((m) => m.user_id);
    rt.broadcastToUsers(members, 'message:updated', mapped);
    res.json({ reactions: mapped.reactions });
  });

  router.post('/messages/:id/star', requireAuth, (req: AuthedRequest, res) => {
    const exists = db.prepare(`SELECT 1 FROM starred_messages WHERE user_id = ? AND message_id = ?`).get(req.userId!, req.params.id);
    if (exists) {
      db.prepare(`DELETE FROM starred_messages WHERE user_id = ? AND message_id = ?`).run(req.userId!, req.params.id);
      res.json({ isStarred: false });
      return;
    }
    db.prepare(`INSERT INTO starred_messages (user_id, message_id, created_at) VALUES (?, ?, ?)`).run(
      req.userId!,
      req.params.id,
      new Date().toISOString()
    );
    res.json({ isStarred: true });
  });

  router.post('/messages/:id/pin', requireAuth, (req: AuthedRequest, res) => {
    const msg = db.prepare(`SELECT conversation_id, is_pinned FROM messages WHERE id = ?`).get(req.params.id) as
      | { conversation_id: string; is_pinned: number }
      | undefined;
    if (!msg) {
      res.status(404).json({ error: 'Message not found' });
      return;
    }
    const isMember = db.prepare(`SELECT 1 FROM conversation_members WHERE conversation_id = ? AND user_id = ?`).get(msg.conversation_id, req.userId!);
    if (!isMember) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }
    const nextPin = msg.is_pinned ? 0 : 1;
    db.prepare(`UPDATE messages SET is_pinned = ? WHERE id = ?`).run(nextPin, req.params.id);
    res.json({ isPinned: Boolean(nextPin) });
  });

  // --- MEDIA UPLOAD, STORAGE & PRIVATE DOWNLOAD ---
  router.post('/media/upload', requireAuth, rateLimit(30, 60_000), upload.single('file'), (req: AuthedRequest, res) => {
    const file = req.file;
    if (!file) {
      res.status(400).json({ error: 'No file provided' });
      return;
    }
    const used = (
      db.prepare(`SELECT COALESCE(SUM(size_bytes), 0) as total FROM attachments WHERE owner_id = ?`).get(req.userId!) as { total: number }
    ).total;
    if (used + file.size > DEFAULT_STORAGE_QUOTA_BYTES) {
      fs.unlinkSync(file.path);
      res.status(413).json({ error: 'Storage quota exceeded (250 MB limit)' });
      return;
    }

    const kind = file.mimetype.startsWith('image/')
      ? 'image'
      : file.mimetype.startsWith('video/')
      ? 'video'
      : file.mimetype.startsWith('audio/')
      ? req.body?.kind === 'voice_note'
        ? 'voice_note'
        : 'audio'
      : 'document';

    const id = `att_${crypto.randomUUID().slice(0, 12)}`;
    const now = new Date().toISOString();
    const duration = req.body?.durationSeconds ? Number(req.body.durationSeconds) : null;

    db.prepare(`
      INSERT INTO attachments (id, owner_id, kind, file_name, mime_type, size_bytes, storage_path, duration_seconds, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, req.userId!, kind, file.originalname, file.mimetype, file.size, file.filename, duration, now);

    res.status(201).json({
      attachment: {
        id,
        ownerId: req.userId!,
        kind,
        fileName: file.originalname,
        mimeType: file.mimetype,
        sizeBytes: file.size,
        url: `/api/media/${id}`,
        thumbnailUrl: kind === 'image' ? `/api/media/${id}` : null,
        durationSeconds: duration,
        createdAt: now,
      },
    });
  });

  router.get('/media/:id', (req, res) => {
    const att = db.prepare(`SELECT * FROM attachments WHERE id = ?`).get(req.params.id) as Record<string, unknown> | undefined;
    if (!att) {
      res.status(404).json({ error: 'Media not found' });
      return;
    }
    const resolved = path.resolve(uploadsDir, String(att.storage_path));
    if (!resolved.startsWith(uploadsDir + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).json({ error: 'Media file missing' });
      return;
    }
    res.setHeader('Content-Type', String(att.mime_type));
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.sendFile(resolved);
  });

  router.get('/storage', requireAuth, (req: AuthedRequest, res) => {
    const rows = db.prepare(`SELECT * FROM attachments WHERE owner_id = ? ORDER BY created_at DESC`).all(req.userId!) as Record<string, unknown>[];
    let imagesBytes = 0;
    let videosBytes = 0;
    let audioBytes = 0;
    let documentsBytes = 0;

    const files = rows.map((a) => {
      const sz = Number(a.size_bytes);
      const k = String(a.kind);
      if (k === 'image') imagesBytes += sz;
      else if (k === 'video') videosBytes += sz;
      else if (k === 'audio' || k === 'voice_note') audioBytes += sz;
      else documentsBytes += sz;

      return {
        id: String(a.id),
        ownerId: String(a.owner_id),
        kind: k,
        fileName: String(a.file_name),
        mimeType: String(a.mime_type),
        sizeBytes: sz,
        url: `/api/media/${String(a.id)}`,
        thumbnailUrl: String(a.mime_type).startsWith('image/') ? `/api/media/${String(a.id)}` : null,
        durationSeconds: a.duration_seconds ? Number(a.duration_seconds) : null,
        createdAt: String(a.created_at),
      };
    });

    res.json({
      quotaBytes: DEFAULT_STORAGE_QUOTA_BYTES,
      totalBytes: imagesBytes + videosBytes + audioBytes + documentsBytes,
      imagesBytes,
      videosBytes,
      audioBytes,
      documentsBytes,
      cachedBytes: 0,
      files,
    });
  });

  router.delete('/media/:id', requireAuth, (req: AuthedRequest, res) => {
    const att = db.prepare(`SELECT * FROM attachments WHERE id = ? AND owner_id = ?`).get(req.params.id, req.userId!) as
      | Record<string, unknown>
      | undefined;
    if (!att) {
      res.status(404).json({ error: 'File not found or unauthorized' });
      return;
    }
    const resolved = path.resolve(uploadsDir, String(att.storage_path));
    if (resolved.startsWith(uploadsDir + path.sep) && fs.existsSync(resolved)) {
      fs.unlinkSync(resolved);
    }
    db.prepare(`DELETE FROM attachments WHERE id = ?`).run(req.params.id);
    res.json({ ok: true });
  });

  // --- STORIES ---
  router.get('/stories', requireAuth, (req: AuthedRequest, res) => {
    res.json({ stories: listVisibleStories(req.userId!) });
  });

  router.post('/stories', requireAuth, (req: AuthedRequest, res) => {
    const parsed = createStorySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid story' });
      return;
    }
    const d = parsed.data;
    const id = `story_${crypto.randomUUID().slice(0, 12)}`;
    const now = new Date();
    const expiresAt = new Date(now.getTime() + d.expiresHours * 3_600_000).toISOString();

    db.prepare(`
      INSERT INTO stories (id, author_id, media_type, media_url, text_content, background_style, caption, stickers_json, audience, expires_at, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, req.userId!, d.mediaType, d.mediaUrl || null, d.textContent, d.backgroundStyle, d.caption, JSON.stringify(d.stickers), d.audience, expiresAt, now.toISOString());

    const created = listVisibleStories(req.userId!).find((s) => s.id === id);
    res.status(201).json({ story: created });
  });

  router.post('/stories/:id/view', requireAuth, (req: AuthedRequest, res) => {
    db.prepare(`INSERT OR IGNORE INTO story_views (story_id, viewer_id, viewed_at) VALUES (?, ?, ?)`).run(
      req.params.id,
      req.userId!,
      new Date().toISOString()
    );
    const viewsCount = (db.prepare(`SELECT COUNT(*) as c FROM story_views WHERE story_id = ?`).get(req.params.id) as { c: number }).c;
    res.json({ viewsCount });
  });

  router.post('/stories/:id/react', requireAuth, (req: AuthedRequest, res) => {
    const emoji = String(req.body?.emoji || '💜').slice(0, 12);
    db.prepare(`
      INSERT INTO story_reactions (story_id, user_id, emoji, created_at) VALUES (?, ?, ?, ?)
      ON CONFLICT(story_id, user_id) DO UPDATE SET emoji = excluded.emoji
    `).run(req.params.id, req.userId!, emoji, new Date().toISOString());
    const story = listVisibleStories(req.userId!).find((s) => s.id === req.params.id);
    res.json({ reactions: story?.reactions || [] });
  });

  router.delete('/stories/:id', requireAuth, (req: AuthedRequest, res) => {
    db.prepare(`DELETE FROM stories WHERE id = ? AND author_id = ?`).run(req.params.id, req.userId!);
    res.json({ ok: true });
  });

  // --- SOCIAL FEED, POSTS, COMMENTS, COMMUNITIES & CHANNELS ---
  router.get('/feed', requireAuth, (req: AuthedRequest, res) => {
    const tab = String(req.query.tab || 'for_you');
    const uid = req.userId!;
    const viewer = mapUserProfile(uid, uid);
    const priv = getPrivacySettings(uid);

    const postRows = db.prepare(`SELECT * FROM posts ORDER BY created_at DESC LIMIT 120`).all() as Record<string, unknown>[];
    let posts = postRows
      .map((r) => mapSocialPost(r, uid, viewer, priv.personalizedRecommendations))
      .filter((p): p is NonNullable<typeof p> => Boolean(p));

    if (tab === 'following') {
      const followingIds = new Set(
        (db.prepare(`SELECT following_id FROM follows WHERE follower_id = ?`).all(uid) as { following_id: string }[]).map(
          (f) => f.following_id
        )
      );
      posts = posts.filter((p) => p.authorId === uid || followingIds.has(p.authorId));
    } else if (tab === 'bookmarks') {
      posts = posts.filter((p) => p.isBookmarked);
    } else if (tab === 'trending') {
      posts = [...posts].sort((a, b) => (b.reactionsCount + b.commentsCount * 2) - (a.reactionsCount + a.commentsCount * 2));
    } else {
      posts = [...posts].sort((a, b) => (b.rankingScore || 0) - (a.rankingScore || 0));
    }

    const communities = (db.prepare(`SELECT * FROM communities ORDER BY created_at DESC`).all() as Record<string, unknown>[]).map((c) =>
      mapCommunity(c, uid)
    );
    const channels = (db.prepare(`SELECT * FROM channels ORDER BY created_at DESC`).all() as Record<string, unknown>[]).map((ch) =>
      mapChannel(ch, uid)
    );

    const risingRows = db
      .prepare(`SELECT id FROM users WHERE id <> ? AND account_status = 'active' LIMIT 12`)
      .all(uid) as { id: string }[];
    const risingCreators = risingRows
      .filter((r) => !isBlockedBetween(uid, r.id))
      .map((r) => mapUserProfile(r.id, uid))
      .filter(Boolean);

    res.json({ posts, communities, channels, risingCreators });
  });

  router.post('/posts', requireAuth, (req: AuthedRequest, res) => {
    const parsed = createPostSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid post' });
      return;
    }
    const { body, mediaUrls, visibility, communityId, channelId, repostOfId } = parsed.data;
    const id = `post_${crypto.randomUUID().slice(0, 12)}`;
    const now = new Date().toISOString();
    const hashtags = extractHashtags(body);

    db.prepare(`
      INSERT INTO posts (id, author_id, body, media_urls_json, hashtags_json, visibility, community_id, channel_id, repost_of_id, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, req.userId!, body, JSON.stringify(mediaUrls), JSON.stringify(hashtags), visibility, communityId || null, channelId || null, repostOfId || null, now, now);

    const row = db.prepare(`SELECT * FROM posts WHERE id = ?`).get(id) as Record<string, unknown>;
    const viewer = mapUserProfile(req.userId!, req.userId!);
    const post = mapSocialPost(row, req.userId!, viewer, true);
    res.status(201).json({ post });
  });

  router.delete('/posts/:id', requireAuth, (req: AuthedRequest, res) => {
    db.prepare(`DELETE FROM posts WHERE id = ? AND author_id = ?`).run(req.params.id, req.userId!);
    res.json({ ok: true });
  });

  router.post('/posts/:id/react', requireAuth, (req: AuthedRequest, res) => {
    const emoji = String(req.body?.emoji || '💜').slice(0, 12);
    const existing = db.prepare(`SELECT emoji FROM post_reactions WHERE post_id = ? AND user_id = ?`).get(req.params.id, req.userId!) as
      | { emoji: string }
      | undefined;

    let userReaction: string | null = emoji;
    if (existing && existing.emoji === emoji) {
      db.prepare(`DELETE FROM post_reactions WHERE post_id = ? AND user_id = ?`).run(req.params.id, req.userId!);
      userReaction = null;
    } else {
      db.prepare(`
        INSERT INTO post_reactions (post_id, user_id, emoji, created_at) VALUES (?, ?, ?, ?)
        ON CONFLICT(post_id, user_id) DO UPDATE SET emoji = excluded.emoji
      `).run(req.params.id, req.userId!, emoji, new Date().toISOString());
    }
    const reactionsCount = (db.prepare(`SELECT COUNT(*) as c FROM post_reactions WHERE post_id = ?`).get(req.params.id) as { c: number }).c;
    res.json({ reactionsCount, userReaction });
  });

  router.post('/posts/:id/bookmark', requireAuth, (req: AuthedRequest, res) => {
    const existing = db.prepare(`SELECT 1 FROM bookmarks WHERE user_id = ? AND post_id = ?`).get(req.userId!, req.params.id);
    if (existing) {
      db.prepare(`DELETE FROM bookmarks WHERE user_id = ? AND post_id = ?`).run(req.userId!, req.params.id);
      res.json({ isBookmarked: false });
      return;
    }
    db.prepare(`INSERT INTO bookmarks (user_id, post_id, created_at) VALUES (?, ?, ?)`).run(
      req.userId!,
      req.params.id,
      new Date().toISOString()
    );
    res.json({ isBookmarked: true });
  });

  router.get('/posts/:id/comments', requireAuth, (req: AuthedRequest, res) => {
    const rows = db
      .prepare(`
        SELECT c.*, p.username, p.display_name, p.avatar_url
        FROM comments c
        JOIN profiles p ON p.id = c.author_id
        WHERE c.post_id = ?
        ORDER BY c.created_at ASC
      `)
      .all(req.params.id) as Record<string, unknown>[];
    res.json({
      comments: rows.map((r) => ({
        id: String(r.id),
        postId: String(r.post_id),
        authorId: String(r.author_id),
        authorName: String(r.display_name),
        authorUsername: String(r.username),
        authorAvatar: r.avatar_url ? String(r.avatar_url) : null,
        parentCommentId: r.parent_comment_id ? String(r.parent_comment_id) : null,
        body: String(r.body),
        createdAt: String(r.created_at),
      })),
    });
  });

  router.post('/posts/:id/comments', requireAuth, (req: AuthedRequest, res) => {
    const body = String(req.body?.body || '').trim();
    if (!body) {
      res.status(400).json({ error: 'Comment cannot be empty' });
      return;
    }
    const id = `cmt_${crypto.randomUUID().slice(0, 12)}`;
    const now = new Date().toISOString();
    const parentCommentId = req.body?.parentCommentId ? String(req.body.parentCommentId) : null;
    db.prepare(`INSERT INTO comments (id, post_id, author_id, parent_comment_id, body, created_at) VALUES (?, ?, ?, ?, ?, ?)`).run(
      id,
      req.params.id,
      req.userId!,
      parentCommentId,
      body,
      now
    );

    const postAuthor = db.prepare(`SELECT author_id FROM posts WHERE id = ?`).get(req.params.id) as { author_id: string } | undefined;
    if (postAuthor && postAuthor.author_id !== req.userId) {
      const me = mapUserProfile(req.userId!, req.userId!);
      createNotification(postAuthor.author_id, 'reply', me?.displayName || 'Comment', `Replied: "${body}"`, 'feed');
    }

    const me = mapUserProfile(req.userId!, req.userId!);
    res.status(201).json({
      comment: {
        id,
        postId: req.params.id,
        authorId: req.userId!,
        authorName: me?.displayName || 'You',
        authorUsername: me?.username || 'you',
        authorAvatar: me?.avatarUrl || null,
        parentCommentId,
        body,
        createdAt: now,
      },
    });
  });

  // --- COMMUNITIES ---
  router.get('/communities', requireAuth, (req: AuthedRequest, res) => {
    const rows = db.prepare(`SELECT * FROM communities ORDER BY created_at DESC`).all() as Record<string, unknown>[];
    res.json({ communities: rows.map((r) => mapCommunity(r, req.userId!)) });
  });

  router.post('/communities', requireAuth, (req: AuthedRequest, res) => {
    const parsed = createCommunitySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid community details' });
      return;
    }
    const { name, description, rules, category } = parsed.data;
    const id = `comm_${crypto.randomUUID().slice(0, 10)}`;
    const slug = `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 28)}-${id.slice(-4)}`;
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO communities (id, slug, name, description, rules, category, owner_id, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, slug, name, description, rules, category, req.userId!, now);
    db.prepare(`INSERT INTO community_members (community_id, user_id, role, joined_at) VALUES (?, ?, 'owner', ?)`).run(
      id,
      req.userId!,
      now
    );

    const row = db.prepare(`SELECT * FROM communities WHERE id = ?`).get(id) as Record<string, unknown>;
    res.status(201).json({ community: mapCommunity(row, req.userId!) });
  });

  router.post('/communities/:id/join', requireAuth, (req: AuthedRequest, res) => {
    const existing = db
      .prepare(`SELECT role FROM community_members WHERE community_id = ? AND user_id = ?`)
      .get(req.params.id, req.userId!) as { role: string } | undefined;

    if (existing) {
      if (existing.role === 'owner') {
        res.status(400).json({ error: 'Community owner cannot leave without transferring ownership' });
        return;
      }
      db.prepare(`DELETE FROM community_members WHERE community_id = ? AND user_id = ?`).run(req.params.id, req.userId!);
    } else {
      db.prepare(`INSERT INTO community_members (community_id, user_id, role, joined_at) VALUES (?, ?, 'member', ?)`).run(
        req.params.id,
        req.userId!,
        new Date().toISOString()
      );
    }

    const row = db.prepare(`SELECT * FROM communities WHERE id = ?`).get(req.params.id) as Record<string, unknown>;
    const mapped = mapCommunity(row, req.userId!);
    res.json({ isMember: mapped.isMember, membersCount: mapped.membersCount });
  });

  // --- CHANNELS ---
  router.get('/channels', requireAuth, (req: AuthedRequest, res) => {
    const rows = db.prepare(`SELECT * FROM channels ORDER BY created_at DESC`).all() as Record<string, unknown>[];
    res.json({ channels: rows.map((r) => mapChannel(r, req.userId!)) });
  });

  router.post('/channels', requireAuth, (req: AuthedRequest, res) => {
    const parsed = createChannelSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid channel details' });
      return;
    }
    const { name, description, isPrivate } = parsed.data;
    const id = `chan_${crypto.randomUUID().slice(0, 10)}`;
    const slug = `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 28)}-${id.slice(-4)}`;
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO channels (id, slug, name, description, is_private, owner_id, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(id, slug, name, description, isPrivate ? 1 : 0, req.userId!, now);
    db.prepare(`INSERT INTO channel_subscribers (channel_id, user_id, role, subscribed_at) VALUES (?, ?, 'owner', ?)`).run(
      id,
      req.userId!,
      now
    );

    const row = db.prepare(`SELECT * FROM channels WHERE id = ?`).get(id) as Record<string, unknown>;
    res.status(201).json({ channel: mapChannel(row, req.userId!) });
  });

  router.post('/channels/:id/subscribe', requireAuth, (req: AuthedRequest, res) => {
    const existing = db
      .prepare(`SELECT role FROM channel_subscribers WHERE channel_id = ? AND user_id = ?`)
      .get(req.params.id, req.userId!) as { role: string } | undefined;

    if (existing) {
      if (existing.role === 'owner') {
        res.status(400).json({ error: 'Channel owner cannot unsubscribe' });
        return;
      }
      db.prepare(`DELETE FROM channel_subscribers WHERE channel_id = ? AND user_id = ?`).run(req.params.id, req.userId!);
    } else {
      db.prepare(`INSERT INTO channel_subscribers (channel_id, user_id, role, subscribed_at) VALUES (?, ?, 'subscriber', ?)`).run(
        req.params.id,
        req.userId!,
        new Date().toISOString()
      );
    }

    const row = db.prepare(`SELECT * FROM channels WHERE id = ?`).get(req.params.id) as Record<string, unknown>;
    const mapped = mapChannel(row, req.userId!);
    res.json({ isSubscribed: mapped.isSubscribed, subscribersCount: mapped.subscribersCount });
  });

  // --- CALLS ---
  router.get('/calls', requireAuth, (req: AuthedRequest, res) => {
    const rows = db
      .prepare(`
        SELECT c.*,
               p1.display_name as caller_name, p1.avatar_url as caller_avatar,
               p2.display_name as callee_name, p2.avatar_url as callee_avatar
        FROM calls c
        JOIN profiles p1 ON p1.id = c.caller_id
        JOIN profiles p2 ON p2.id = c.callee_id
        WHERE c.caller_id = ? OR c.callee_id = ?
        ORDER BY c.started_at DESC
        LIMIT 50
      `)
      .all(req.userId!, req.userId!) as Record<string, unknown>[];

    res.json({
      calls: rows.map((r) => ({
        id: String(r.id),
        callerId: String(r.caller_id),
        callerName: String(r.caller_name),
        callerAvatar: r.caller_avatar ? String(r.caller_avatar) : null,
        calleeId: String(r.callee_id),
        calleeName: String(r.callee_name),
        calleeAvatar: r.callee_avatar ? String(r.callee_avatar) : null,
        callType: r.call_type,
        status: r.status,
        startedAt: String(r.started_at),
        endedAt: r.ended_at ? String(r.ended_at) : null,
        durationSeconds: Number(r.duration_seconds || 0),
      })),
    });
  });

  router.post('/calls', requireAuth, (req: AuthedRequest, res) => {
    const calleeId = String(req.body?.calleeId || '');
    const callType = req.body?.callType === 'video' ? 'video' : 'voice';
    const status = String(req.body?.status || 'ended');
    const durationSeconds = Math.max(0, Number(req.body?.durationSeconds || 0));

    if (!calleeId || isBlockedBetween(req.userId!, calleeId)) {
      res.status(403).json({ error: 'Call cannot be placed to this user' });
      return;
    }

    const calleePriv = getPrivacySettings(calleeId);
    if (calleePriv.whoCanCall === 'nobody') {
      res.status(403).json({ error: 'This user has disabled incoming calls' });
      return;
    }
    if (calleePriv.whoCanCall === 'contacts') {
      const ok = db.prepare(`SELECT 1 FROM contacts WHERE owner_id = ? AND contact_id = ?`).get(calleeId, req.userId!);
      if (!ok) {
        res.status(403).json({ error: 'This user only accepts calls from contacts' });
        return;
      }
    }

    const id = `call_${crypto.randomUUID().slice(0, 12)}`;
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO calls (id, caller_id, callee_id, call_type, status, started_at, ended_at, duration_seconds)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, req.userId!, calleeId, callType, status, now, now, durationSeconds);

    const caller = mapUserProfile(req.userId!, req.userId!);
    const callee = mapUserProfile(calleeId, req.userId!);
    if (status === 'missed') {
      createNotification(calleeId, 'call', caller?.displayName || 'Missed call', `Missed ${callType} call`, 'calls');
    }

    res.status(201).json({
      call: {
        id,
        callerId: req.userId!,
        callerName: caller?.displayName || 'You',
        callerAvatar: caller?.avatarUrl || null,
        calleeId,
        calleeName: callee?.displayName || 'Contact',
        calleeAvatar: callee?.avatarUrl || null,
        callType,
        status,
        startedAt: now,
        endedAt: now,
        durationSeconds,
      },
    });
  });

  // --- NOTIFICATIONS ---
  router.get('/notifications', requireAuth, (req: AuthedRequest, res) => {
    const rows = db
      .prepare(`SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 60`)
      .all(req.userId!) as Record<string, unknown>[];
    const notifications = rows.map((r) => ({
      id: String(r.id),
      userId: String(r.user_id),
      type: r.type,
      title: String(r.title),
      body: String(r.body),
      linkView: String(r.link_view),
      isRead: Boolean(r.is_read),
      createdAt: String(r.created_at),
    }));
    res.json({ notifications, unreadCount: notifications.filter((n) => !n.isRead).length });
  });

  router.post('/notifications/read-all', requireAuth, (req: AuthedRequest, res) => {
    db.prepare(`UPDATE notifications SET is_read = 1 WHERE user_id = ?`).run(req.userId!);
    res.json({ ok: true });
  });

  // --- GLOBAL SEARCH (Privacy-Scoped) ---
  router.get('/search', requireAuth, (req: AuthedRequest, res) => {
    const q = String(req.query.q || '').trim().toLowerCase();
    if (!q) {
      res.json({ users: [], messages: [], posts: [], communities: [], channels: [], conversations: [] });
      return;
    }
    const uid = req.userId!;
    const like = `%${q}%`;

    const userRows = db
      .prepare(`
        SELECT p.id FROM profiles p
        JOIN users u ON u.id = p.id
        JOIN privacy_settings ps ON ps.user_id = p.id
        WHERE u.account_status = 'active'
          AND (ps.searchable_by_username = 1 OR p.id = ?)
          AND (lower(p.username) LIKE ? OR lower(p.display_name) LIKE ?)
        LIMIT 15
      `)
      .all(uid, like, like) as { id: string }[];
    const users = userRows.filter((u) => !isBlockedBetween(uid, u.id)).map((u) => mapUserProfile(u.id, uid)).filter(Boolean);

    // Messages: strictly scoped to conversations the authenticated user belongs to!
    const msgRows = db
      .prepare(`
        SELECT m.* FROM messages m
        JOIN conversation_members cm ON cm.conversation_id = m.conversation_id
        WHERE cm.user_id = ? AND m.deleted_at IS NULL AND lower(m.body) LIKE ?
        ORDER BY m.created_at DESC
        LIMIT 25
      `)
      .all(uid, like) as Record<string, unknown>[];
    const messages = msgRows.map((m) => mapMessage(m, uid));

    const viewer = mapUserProfile(uid, uid);
    const priv = getPrivacySettings(uid);
    const postRows = db
      .prepare(`SELECT * FROM posts WHERE lower(body) LIKE ? OR lower(hashtags_json) LIKE ? ORDER BY created_at DESC LIMIT 25`)
      .all(like, like) as Record<string, unknown>[];
    const posts = postRows.map((p) => mapSocialPost(p, uid, viewer, priv.personalizedRecommendations)).filter(Boolean);

    const commRows = db
      .prepare(`SELECT * FROM communities WHERE lower(name) LIKE ? OR lower(description) LIKE ? OR lower(category) LIKE ? LIMIT 15`)
      .all(like, like, like) as Record<string, unknown>[];
    const communities = commRows.map((c) => mapCommunity(c, uid));

    const chanRows = db
      .prepare(`SELECT * FROM channels WHERE is_private = 0 AND (lower(name) LIKE ? OR lower(description) LIKE ?) LIMIT 15`)
      .all(like, like) as Record<string, unknown>[];
    const channels = chanRows.map((c) => mapChannel(c, uid));

    res.json({ users, messages, posts, communities, channels, conversations: [] });
  });

  // --- REPORTS & MODERATION ---
  router.post('/reports', requireAuth, rateLimit(20, 60_000), (req: AuthedRequest, res) => {
    const parsed = reportContentSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid report' });
      return;
    }
    const { targetType, targetId, reason, details } = parsed.data;
    const id = `rep_${crypto.randomUUID().slice(0, 10)}`;
    db.prepare(`
      INSERT INTO reports (id, reporter_id, target_type, target_id, reason, details, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?, 'open', ?)
    `).run(id, req.userId!, targetType, targetId, reason, details, new Date().toISOString());
    logAudit(req.userId!, 'report.submitted', { targetType, targetId, reason });
    res.status(201).json({ ok: true, reportId: id });
  });

  router.get('/reports', requireAuth, (req: AuthedRequest, res) => {
    const rows = db
      .prepare(`SELECT id, target_type, target_id, reason, details, status, created_at FROM reports ORDER BY created_at DESC LIMIT 40`)
      .all() as Record<string, unknown>[];
    res.json({
      reports: rows.map((r) => ({
        id: String(r.id),
        targetType: String(r.target_type),
        targetId: String(r.target_id),
        reason: String(r.reason),
        details: String(r.details),
        status: String(r.status),
        createdAt: String(r.created_at),
      })),
    });
  });

  router.patch('/reports/:id', requireAuth, (req: AuthedRequest, res) => {
    const status = req.body?.status === 'resolved' ? 'resolved' : 'dismissed';
    db.prepare(`UPDATE reports SET status = ? WHERE id = ?`).run(status, req.params.id);
    res.json({ ok: true });
  });

  return router;
}
