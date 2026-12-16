import crypto from 'node:crypto';
import { db } from './db';
import { hashPassword } from './auth';

export function seedInitialData() {
  const existing = db.prepare(`SELECT COUNT(*) as count FROM users`).get() as { count: number };
  if (existing.count > 0) return;

  const now = Date.now();
  const iso = (offsetMins: number) => new Date(now - offsetMins * 60_000).toISOString();
  const futureIso = (hours: number) => new Date(now + hours * 3_600_000).toISOString();

  const users = [
    {
      id: 'usr_alex',
      email: 'alex@purla.app',
      username: 'alex_rivera',
      displayName: 'Alex Rivera',
      avatarUrl: '/src/assets/images/purla_brand_emblem_1797424305989.jpg',
      bio: 'Tactile product builder & quiet web enthusiast.',
      about: 'Exploring soft digital spaces, independent messaging, and thoughtful communities.',
      location: 'Nairobi / Lisbon',
      website: 'https://purla.app',
      occupation: 'Product Architect',
      interests: ['design', 'textiles', 'privacy', 'sound'],
      verified: 1,
    },
    {
      id: 'usr_maya',
      email: 'maya@purla.app',
      username: 'maya_lin',
      displayName: 'Maya Lin',
      avatarUrl: '/src/assets/images/purla_avatar_maya_1797424306586.jpg',
      bio: 'Textile artist & studio director weaving calm interfaces.',
      about: 'Sharing studio dye palettes, warm knitwear experiments, and community prompts.',
      location: 'Kigali',
      website: 'https://purla.app/maya',
      occupation: 'Creative Director',
      interests: ['textiles', 'design', 'craft', 'photography'],
      verified: 1,
    },
    {
      id: 'usr_kofi',
      email: 'kofi@purla.app',
      username: 'kofi_mensah',
      displayName: 'Kofi Mensah',
      avatarUrl: '/src/assets/images/purla_avatar_kofi_1797424307729.jpg',
      bio: 'Interaction designer focused on voice notes, typography, and humane tech.',
      about: 'Building calm communication workflows for web and Android.',
      location: 'Accra',
      website: 'https://purla.app/kofi',
      occupation: 'Interaction Designer',
      interests: ['design', 'typography', 'privacy', 'mobile'],
      verified: 1,
    },
    {
      id: 'usr_zara',
      email: 'zara@purla.app',
      username: 'zara_okafor',
      displayName: 'Zara Okafor',
      avatarUrl: '/src/assets/images/purla_story_fabric_1797424307630.jpg',
      bio: 'Acoustic curator & field recordist. Slow mornings and ambient loops.',
      about: 'Curating Velvet Soundscapes every Sunday.',
      location: 'Lagos',
      website: null,
      occupation: 'Sound Designer',
      interests: ['sound', 'music', 'fieldrecording', 'craft'],
      verified: 0,
    },
  ];

  const demoPasswordHash = hashPassword('PurlaSoft2026!');

  for (const u of users) {
    db.prepare(`
      INSERT INTO users (id, email, password_hash, email_verified, created_at)
      VALUES (?, ?, ?, 1, ?)
    `).run(u.id, u.email, demoPasswordHash, iso(14400));

    db.prepare(`
      INSERT INTO profiles (id, username, display_name, avatar_url, bio, about, location, website, occupation, interests_json, verified, is_online, last_seen_at, joined_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      u.id,
      u.username,
      u.displayName,
      u.avatarUrl,
      u.bio,
      u.about,
      u.location,
      u.website,
      u.occupation,
      JSON.stringify(u.interests),
      u.verified,
      u.id === 'usr_maya' || u.id === 'usr_kofi' ? 1 : 0,
      iso(5),
      iso(14400),
      iso(10)
    );

    db.prepare(`INSERT INTO privacy_settings (user_id) VALUES (?)`).run(u.id);
    db.prepare(`INSERT INTO account_preferences (user_id) VALUES (?)`).run(u.id);
  }

  // Contacts & Follows
  const pairs: [string, string][] = [
    ['usr_alex', 'usr_maya'],
    ['usr_maya', 'usr_alex'],
    ['usr_alex', 'usr_kofi'],
    ['usr_kofi', 'usr_alex'],
    ['usr_alex', 'usr_zara'],
    ['usr_maya', 'usr_kofi'],
  ];
  for (const [a, b] of pairs) {
    db.prepare(`INSERT OR IGNORE INTO contacts (owner_id, contact_id, created_at) VALUES (?, ?, ?)`).run(a, b, iso(2000));
    db.prepare(`INSERT OR IGNORE INTO follows (follower_id, following_id, created_at) VALUES (?, ?, ?)`).run(a, b, iso(2000));
  }

  // Conversations
  db.prepare(`
    INSERT INTO conversations (id, type, title, description, invite_code, created_by, created_at, updated_at)
    VALUES ('conv_alex_maya', 'direct', '', '', NULL, 'usr_alex', ?, ?)
  `).run(iso(600), iso(12));
  db.prepare(`INSERT INTO conversation_members (conversation_id, user_id, role, joined_at) VALUES ('conv_alex_maya', 'usr_alex', 'member', ?)`).run(iso(600));
  db.prepare(`INSERT INTO conversation_members (conversation_id, user_id, role, joined_at) VALUES ('conv_alex_maya', 'usr_maya', 'member', ?)`).run(iso(600));

  db.prepare(`
    INSERT INTO conversations (id, type, title, description, invite_code, created_by, created_at, updated_at)
    VALUES ('conv_studio_circle', 'group', 'Velvet Craft Circle', 'Sharing plush material studies, embroidery notes, and weekend studio sessions.', 'VELVET26', 'usr_maya', ?, ?)
  `).run(iso(1200), iso(28));
  db.prepare(`INSERT INTO conversation_members (conversation_id, user_id, role, joined_at) VALUES ('conv_studio_circle', 'usr_maya', 'owner', ?)`).run(iso(1200));
  db.prepare(`INSERT INTO conversation_members (conversation_id, user_id, role, joined_at) VALUES ('conv_studio_circle', 'usr_alex', 'admin', ?)`).run(iso(1190));
  db.prepare(`INSERT INTO conversation_members (conversation_id, user_id, role, joined_at) VALUES ('conv_studio_circle', 'usr_kofi', 'member', ?)`).run(iso(1180));
  db.prepare(`INSERT INTO conversation_members (conversation_id, user_id, role, joined_at) VALUES ('conv_studio_circle', 'usr_zara', 'member', ?)`).run(iso(1170));

  // Messages
  const seedMessages = [
    {
      id: 'msg_1',
      conv: 'conv_alex_maya',
      sender: 'usr_maya',
      body: 'Morning Alex! Just finished photographing the raspberry velvet and champagne linen swatches for the weekend release.',
      at: iso(45),
      pinned: 0,
    },
    {
      id: 'msg_2',
      conv: 'conv_alex_maya',
      sender: 'usr_alex',
      body: 'They look remarkably tactile. Are we keeping the stitched border subtle on the dark plum surfaces?',
      at: iso(25),
      pinned: 0,
    },
    {
      id: 'msg_3',
      conv: 'conv_alex_maya',
      sender: 'usr_maya',
      body: 'Yes — crisp typography first, soft plush depth only where your hand naturally rests. Want to hop on a quick voice call in 10?',
      at: iso(12),
      pinned: 1,
    },
    {
      id: 'msg_4',
      conv: 'conv_studio_circle',
      sender: 'usr_kofi',
      body: 'Uploaded the updated Swahili & English accessibility copy tokens to our shared guide.',
      at: iso(90),
      pinned: 1,
    },
    {
      id: 'msg_5',
      conv: 'conv_studio_circle',
      sender: 'usr_zara',
      body: 'Dropped an ambient studio loop in the Soundscapes channel if anyone wants calm background focus today.',
      at: iso(28),
      pinned: 0,
    },
  ];

  for (const m of seedMessages) {
    db.prepare(`
      INSERT INTO messages (id, conversation_id, sender_id, body, is_pinned, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(m.id, m.conv, m.sender, m.body, m.pinned, m.at);
    db.prepare(`INSERT INTO message_receipts (message_id, user_id, status, updated_at) VALUES (?, 'usr_alex', 'read', ?)`).run(m.id, m.at);
  }
  db.prepare(`INSERT INTO message_reactions (message_id, user_id, emoji, created_at) VALUES ('msg_3', 'usr_alex', '💜', ?)`).run(iso(10));

  // Stories
  db.prepare(`
    INSERT INTO stories (id, author_id, media_type, media_url, text_content, background_style, caption, stickers_json, audience, expires_at, created_at)
    VALUES ('story_1', 'usr_maya', 'image', '/src/assets/images/purla_story_fabric_1797424307630.jpg', '', 'velvet-raspberry', 'Morning boucle & lavender velvet swatches in sunlight', '["🧵","✨"]', 'everyone', ?, ?)
  `).run(futureIso(22), iso(120));

  db.prepare(`
    INSERT INTO stories (id, author_id, media_type, media_url, text_content, background_style, caption, stickers_json, audience, expires_at, created_at)
    VALUES ('story_2', 'usr_kofi', 'text', NULL, 'Quiet technology feels like a well-stitched coat: warm, durable, and never shouting for attention.', 'deep-plum', 'Design notes from Accra', '["🪡"]', 'everyone', ?, ?)
  `).run(futureIso(20), iso(180));

  // Communities
  db.prepare(`
    INSERT INTO communities (id, slug, name, description, rules, category, avatar_url, owner_id, created_at)
    VALUES ('comm_tactile', 'tactile-design', 'Tactile Interface Guild', 'Exploring warm materials, accessible typography, and calmer digital spaces.', '1. Share constructive feedback.\n2. Respect creator attribution.\n3. No spam or automated promotion.', 'Design', '/src/assets/images/purla_welcome_hero_1797424305225.jpg', 'usr_maya', ?)
  `).run(iso(5000));
  db.prepare(`INSERT INTO community_members (community_id, user_id, role, joined_at) VALUES ('comm_tactile', 'usr_maya', 'owner', ?)`).run(iso(5000));
  db.prepare(`INSERT INTO community_members (community_id, user_id, role, joined_at) VALUES ('comm_tactile', 'usr_alex', 'moderator', ?)`).run(iso(4900));
  db.prepare(`INSERT INTO community_members (community_id, user_id, role, joined_at) VALUES ('comm_tactile', 'usr_kofi', 'member', ?)`).run(iso(4800));

  db.prepare(`
    INSERT INTO communities (id, slug, name, description, rules, category, avatar_url, owner_id, created_at)
    VALUES ('comm_privacy', 'privacy-craft', 'Digital Privacy & Calm Tech', 'Practical guides for owning your personal data, respectful notifications, and open standards.', '1. Stay factual and helpful.\n2. Never share private personal info.', 'Privacy', '/src/assets/images/purla_empty_chats_1797424308026.jpg', 'usr_kofi', ?)
  `).run(iso(4500));
  db.prepare(`INSERT INTO community_members (community_id, user_id, role, joined_at) VALUES ('comm_privacy', 'usr_kofi', 'owner', ?)`).run(iso(4500));

  // Channels
  db.prepare(`
    INSERT INTO channels (id, slug, name, description, is_private, avatar_url, owner_id, created_at)
    VALUES ('chan_purla_notes', 'purla-studio-notes', 'PURLA Studio Dispatch', 'Official product notes, textile material drops, and privacy architecture updates.', 0, '/src/assets/images/purla_brand_emblem_1797424305989.jpg', 'usr_alex', ?)
  `).run(iso(4000));
  db.prepare(`INSERT INTO channel_subscribers (channel_id, user_id, role, subscribed_at) VALUES ('chan_purla_notes', 'usr_alex', 'owner', ?)`).run(iso(4000));
  db.prepare(`INSERT INTO channel_subscribers (channel_id, user_id, role, subscribed_at) VALUES ('chan_purla_notes', 'usr_maya', 'subscriber', ?)`).run(iso(3900));

  db.prepare(`
    INSERT INTO channels (id, slug, name, description, is_private, avatar_url, owner_id, created_at)
    VALUES ('chan_soundscapes', 'velvet-soundscapes', 'Velvet Soundscapes', 'Weekly field recordings, warm analog synth textures, and calm focus sessions.', 0, '/src/assets/images/purla_story_fabric_1797424307630.jpg', 'usr_zara', ?)
  `).run(iso(3500));
  db.prepare(`INSERT INTO channel_subscribers (channel_id, user_id, role, subscribed_at) VALUES ('chan_soundscapes', 'usr_zara', 'owner', ?)`).run(iso(3500));
  db.prepare(`INSERT INTO channel_subscribers (channel_id, user_id, role, subscribed_at) VALUES ('chan_soundscapes', 'usr_alex', 'subscriber', ?)`).run(iso(3400));

  // Posts
  const seedPosts = [
    {
      id: 'post_1',
      authorId: 'usr_maya',
      body: 'Tested four new linen-velvet pairings under morning window light. Keeping interfaces tactile without sacrificing text crispness makes every conversation feel calmer. #design #textiles',
      media: ['/src/assets/images/purla_welcome_hero_1797424305225.jpg'],
      tags: ['design', 'textiles'],
      communityId: 'comm_tactile',
      channelId: null,
      at: iso(110),
    },
    {
      id: 'post_2',
      authorId: 'usr_kofi',
      body: 'Why transparent ranking matters: you should always know why a post appears in your feed, and you should be able to reset or switch off personalization in one tap. #privacy #design',
      media: [],
      tags: ['privacy', 'design'],
      communityId: 'comm_privacy',
      channelId: null,
      at: iso(210),
    },
    {
      id: 'post_3',
      authorId: 'usr_zara',
      body: 'New Sunday morning field recording session from Lagos harbour rain mixed with warm tape Rhodes. Put on headphones and breathe. #sound #craft',
      media: ['/src/assets/images/purla_story_fabric_1797424307630.jpg'],
      tags: ['sound', 'craft'],
      communityId: null,
      channelId: 'chan_soundscapes',
      at: iso(320),
    },
  ];

  for (const p of seedPosts) {
    db.prepare(`
      INSERT INTO posts (id, author_id, body, media_urls_json, hashtags_json, visibility, community_id, channel_id, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, 'public', ?, ?, ?, ?)
    `).run(p.id, p.authorId, p.body, JSON.stringify(p.media), JSON.stringify(p.tags), p.communityId, p.channelId, p.at, p.at);
  }

  db.prepare(`INSERT INTO post_reactions (post_id, user_id, emoji, created_at) VALUES ('post_1', 'usr_alex', '💜', ?)`).run(iso(100));
  db.prepare(`INSERT INTO post_reactions (post_id, user_id, emoji, created_at) VALUES ('post_1', 'usr_kofi', '✨', ?)`).run(iso(95));
  db.prepare(`INSERT INTO comments (id, post_id, author_id, body, created_at) VALUES ('cmt_1', 'post_1', 'usr_kofi', 'The contrast between the deep plum and champagne cream is spot on.', ?)`).run(iso(85));
  db.prepare(`INSERT INTO comments (id, post_id, author_id, body, created_at) VALUES ('cmt_2', 'post_2', 'usr_alex', 'Zero secret pay-to-boost ranking is a core promise.', ?)`).run(iso(150));

  // Calls history
  db.prepare(`
    INSERT INTO calls (id, caller_id, callee_id, call_type, status, started_at, ended_at, duration_seconds)
    VALUES ('call_1', 'usr_maya', 'usr_alex', 'video', 'ended', ?, ?, 342)
  `).run(iso(400), iso(394));

  // Notifications
  db.prepare(`
    INSERT INTO notifications (id, user_id, type, title, body, link_view, is_read, created_at)
    VALUES ('notif_1', 'usr_alex', 'message', 'Maya Lin', 'Sent a message in your direct chat', 'chats', 0, ?)
  `).run(iso(12));
  db.prepare(`
    INSERT INTO notifications (id, user_id, type, title, body, link_view, is_read, created_at)
    VALUES ('notif_2', 'usr_alex', 'community', 'Tactile Interface Guild', 'Maya Lin shared a new textile study', 'communities', 0, ?)
  `).run(iso(110));
}
