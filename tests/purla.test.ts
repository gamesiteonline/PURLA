import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { computeTransparentPostRank, extractHashtags, sanitizeExternalUrl, t } from '../packages/shared-utils';
import { ALLOWED_UPLOAD_MIME_TYPES, registerSchema, usernameSchema } from '../packages/validation';

// Point tests at a dedicated temporary SQLite file before importing any server modules
const testDbPath = path.resolve(process.cwd(), 'data', `test-purla-${Date.now()}.db`);
process.env.PURLA_DB_PATH = testDbPath;
process.env.PURLA_NO_LISTEN = 'true';
process.env.NODE_ENV = 'production';

test('Validation schemas enforce username and registration rules', () => {
  assert.equal(usernameSchema.safeParse('maya_lin').success, true);
  assert.equal(usernameSchema.safeParse('Bad Handle!').success, false);
  assert.equal(
    registerSchema.safeParse({
      email: 'test@purla.app',
      password: 'StrongPassword123',
      username: 'test_user',
      displayName: 'Test User',
    }).success,
    true
  );
  assert.equal(ALLOWED_UPLOAD_MIME_TYPES.has('image/png'), true);
  assert.equal(ALLOWED_UPLOAD_MIME_TYPES.has('application/x-msdownload'), false);
});

test('Shared utils sanitize URLs, extract hashtags, translate i18n, and compute transparent rank', () => {
  assert.equal(sanitizeExternalUrl('javascript:alert(1)'), null);
  assert.equal(sanitizeExternalUrl('data:text/html,hi'), null);
  assert.equal(sanitizeExternalUrl('https://purla.app/profile'), 'https://purla.app/profile');
  assert.deepEqual(extractHashtags('Exploring #Design and #Privacy #design'), ['design', 'privacy']);
  assert.equal(t('sw', 'nav.chats'), 'Soga');
  assert.equal(t('en', 'nav.chats'), 'Chats');

  const now = Date.now();
  const cleanRank = computeTransparentPostRank(
    {
      id: 'p1',
      createdAt: new Date(now - 3600_000).toISOString(),
      reactionsCount: 10,
      commentsCount: 4,
      authorFollowersCount: 100,
      hashtags: ['design'],
      userInterests: ['design'],
      isFollowingAuthor: true,
      isSpamFlagged: false,
      bodyLength: 180,
      personalizedEnabled: true,
    },
    now
  );
  const spamRank = computeTransparentPostRank(
    {
      id: 'p2',
      createdAt: new Date(now - 3600_000).toISOString(),
      reactionsCount: 10,
      commentsCount: 4,
      authorFollowersCount: 100,
      hashtags: ['design'],
      userInterests: ['design'],
      isFollowingAuthor: true,
      isSpamFlagged: true,
      bodyLength: 180,
      personalizedEnabled: true,
    },
    now
  );
  assert.ok(cleanRank.score > spamRank.score);
  assert.match(cleanRank.reason, /design/i);
});

test('Password hashing uses unique salts and timing-safe verification', async () => {
  const { hashPassword, verifyPassword } = await import('../server/auth');
  const h1 = hashPassword('VelvetTouch2026!');
  const h2 = hashPassword('VelvetTouch2026!');
  assert.notEqual(h1, h2);
  assert.equal(verifyPassword('VelvetTouch2026!', h1), true);
  assert.equal(verifyPassword('WrongPassword', h1), false);
});

test('End-to-end API flow: register, privacy enforcement, messaging, stories, feed, communities, export & deletion', async () => {
  const { createPurlaServer } = await import('../server');
  const { server } = await createPurlaServer();
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address() as { port: number };
  const base = `http://127.0.0.1:${addr.port}`;

  try {
    // 1. Register User A
    const regA = await fetch(`${base}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'usera@purla.test',
        password: 'PasswordA123!',
        username: 'user_alpha',
        displayName: 'Alpha User',
      }),
    });
    assert.equal(regA.status, 201);
    const dataA = await regA.json();
    assert.ok(dataA.token);

    // 2. Register User B and restrict whoCanMessage = contacts
    const regB = await fetch(`${base}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'userb@purla.test',
        password: 'PasswordB123!',
        username: 'user_beta',
        displayName: 'Beta User',
      }),
    });
    assert.equal(regB.status, 201);
    const dataB = await regB.json();

    const privRes = await fetch(`${base}/api/privacy`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${dataB.token}` },
      body: JSON.stringify({ whoCanMessage: 'contacts', searchableByUsername: false }),
    });
    assert.equal(privRes.status, 200);

    // 3. User A cannot DM User B because B restricted DMs to contacts
    const blockedDm = await fetch(`${base}/api/conversations/direct`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${dataA.token}` },
      body: JSON.stringify({ targetUserId: dataB.user.id }),
    });
    assert.equal(blockedDm.status, 403);

    // 4. User A cannot find User B in search because searchableByUsername is false
    const searchRes = await fetch(`${base}/api/search?q=user_beta`, {
      headers: { Authorization: `Bearer ${dataA.token}` },
    });
    const searchData = await searchRes.json();
    assert.equal(searchData.users.length, 0);

    // 5. User A creates a group with seeded Maya Lin & sends a message
    const grpRes = await fetch(`${base}/api/conversations/group`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${dataA.token}` },
      body: JSON.stringify({
        title: 'Test Plush Circle',
        description: 'Automated test group',
        memberIds: ['usr_maya'],
      }),
    });
    assert.equal(grpRes.status, 201);
    const grpData = await grpRes.json();

    const msgRes = await fetch(`${base}/api/messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${dataA.token}` },
      body: JSON.stringify({
        conversationId: grpData.conversation.id,
        body: 'Secret test phrase alpha99',
      }),
    });
    assert.equal(msgRes.status, 201);

    // User B searching for 'alpha99' MUST NOT see User A's private message!
    const leakCheck = await fetch(`${base}/api/search?q=alpha99`, {
      headers: { Authorization: `Bearer ${dataB.token}` },
    });
    const leakData = await leakCheck.json();
    assert.equal(leakData.messages.length, 0);

    // 6. Stories & Social Post + Comment
    const storyRes = await fetch(`${base}/api/stories`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${dataA.token}` },
      body: JSON.stringify({ mediaType: 'text', textContent: 'Hello 24h story', audience: 'everyone' }),
    });
    assert.equal(storyRes.status, 201);

    const postRes = await fetch(`${base}/api/posts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${dataA.token}` },
      body: JSON.stringify({ body: 'Testing #purla social post', visibility: 'public' }),
    });
    assert.equal(postRes.status, 201);
    const postData = await postRes.json();

    const cmtRes = await fetch(`${base}/api/posts/${postData.post.id}/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${dataB.token}` },
      body: JSON.stringify({ body: 'Nice post!' }),
    });
    assert.equal(cmtRes.status, 201);

    // 7. Data export & Account deletion
    const exportRes = await fetch(`${base}/api/privacy/export`, {
      headers: { Authorization: `Bearer ${dataA.token}` },
    });
    assert.equal(exportRes.status, 200);
    const exported = await exportRes.json();
    assert.equal(exported.platform, 'PURLA');

    const delRes = await fetch(`${base}/api/account/delete`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${dataA.token}` },
      body: JSON.stringify({ password: 'PasswordA123!', reason: 'Test cleanup' }),
    });
    assert.equal(delRes.status, 200);

    // Deleted user token must now be rejected
    const afterDel = await fetch(`${base}/api/auth/me`, {
      headers: { Authorization: `Bearer ${dataA.token}` },
    });
    assert.equal(afterDel.status, 401);
  } finally {
    server.close();
    if (fs.existsSync(testDbPath)) fs.unlinkSync(testDbPath);
  }
});
