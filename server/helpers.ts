import type {
  AccountPreferences,
  AttachmentRecord,
  ChannelInfo,
  ChatMessage,
  CommunityInfo,
  ConversationSummary,
  PrivacySettings,
  SocialPost,
  StoryItem,
  UserProfile,
} from '../packages/shared-types';
import { computeTransparentPostRank } from '../packages/shared-utils';
import { db } from './db';

export function getPrivacySettings(userId: string): PrivacySettings {
  const row = db.prepare(`SELECT * FROM privacy_settings WHERE user_id = ?`).get(userId) as Record<string, unknown> | undefined;
  if (!row) {
    return {
      userId,
      profileVisibility: 'everyone',
      avatarVisibility: 'everyone',
      aboutVisibility: 'everyone',
      onlineStatusVisibility: 'everyone',
      lastSeenVisibility: 'contacts',
      readReceipts: true,
      typingIndicators: true,
      whoCanMessage: 'everyone',
      whoCanAddToGroups: 'everyone',
      whoCanCall: 'everyone',
      postDefaultVisibility: 'public',
      searchableByUsername: true,
      whoCanMention: 'everyone',
      allowProfileSharing: true,
      personalizedRecommendations: true,
      privateNotificationPreviews: false,
    };
  }
  return {
    userId: String(row.user_id),
    profileVisibility: row.profile_visibility as PrivacySettings['profileVisibility'],
    avatarVisibility: row.avatar_visibility as PrivacySettings['avatarVisibility'],
    aboutVisibility: row.about_visibility as PrivacySettings['aboutVisibility'],
    onlineStatusVisibility: row.online_status_visibility as PrivacySettings['onlineStatusVisibility'],
    lastSeenVisibility: row.last_seen_visibility as PrivacySettings['lastSeenVisibility'],
    readReceipts: Boolean(row.read_receipts),
    typingIndicators: Boolean(row.typing_indicators),
    whoCanMessage: row.who_can_message as PrivacySettings['whoCanMessage'],
    whoCanAddToGroups: row.who_can_add_to_groups as PrivacySettings['whoCanAddToGroups'],
    whoCanCall: row.who_can_call as PrivacySettings['whoCanCall'],
    postDefaultVisibility: row.post_default_visibility as PrivacySettings['postDefaultVisibility'],
    searchableByUsername: Boolean(row.searchable_by_username),
    whoCanMention: row.who_can_mention as PrivacySettings['whoCanMention'],
    allowProfileSharing: Boolean(row.allow_profile_sharing),
    personalizedRecommendations: Boolean(row.personalized_recommendations),
    privateNotificationPreviews: Boolean(row.private_notification_previews),
  };
}

export function getAccountPreferences(userId: string): AccountPreferences {
  const row = db.prepare(`SELECT * FROM account_preferences WHERE user_id = ?`).get(userId) as Record<string, unknown>;
  return {
    userId: String(row.user_id),
    theme: row.theme as AccountPreferences['theme'],
    plushTexture: row.plush_texture === undefined ? true : Boolean(row.plush_texture),
    language: row.language as AccountPreferences['language'],
    textScale: row.text_scale as AccountPreferences['textScale'],
    reducedMotion: Boolean(row.reduced_motion),
    highContrast: Boolean(row.high_contrast),
    enterToSend: Boolean(row.enter_to_send),
    autoDownloadWifi: Boolean(row.auto_download_wifi),
    autoDownloadCellular: Boolean(row.auto_download_cellular),
    biometricUnlock: Boolean(row.biometric_unlock),
    twoFactorEnabled: Boolean(row.two_factor_enabled),
    loginAlerts: Boolean(row.login_alerts),
    quietHoursEnabled: Boolean(row.quiet_hours_enabled),
    quietHoursStart: String(row.quiet_hours_start),
    quietHoursEnd: String(row.quiet_hours_end),
    notificationSound: Boolean(row.notification_sound),
    notificationTone: row.notification_tone ? String(row.notification_tone) : 'purla_velvet_chime',
    notificationVibration: Boolean(row.notification_vibration),
    notifyMessages: Boolean(row.notify_messages),
    notifyCalls: Boolean(row.notify_calls),
    notifySocial: Boolean(row.notify_social),
    notifySecurity: Boolean(row.notify_security),
  };
}

export function isBlockedBetween(a: string, b: string): boolean {
  const row = db
    .prepare(`SELECT 1 FROM blocks WHERE (blocker_id = ? AND blocked_id = ?) OR (blocker_id = ? AND blocked_id = ?)`)
    .get(a, b, b, a);
  return Boolean(row);
}

export function canSeeAudience(audience: string, targetId: string, viewerId: string): boolean {
  if (targetId === viewerId) return true;
  if (audience === 'everyone') return true;
  if (audience === 'nobody') return false;
  if (audience === 'contacts') {
    return Boolean(db.prepare(`SELECT 1 FROM contacts WHERE owner_id = ? AND contact_id = ?`).get(targetId, viewerId));
  }
  if (audience === 'followers') {
    return Boolean(db.prepare(`SELECT 1 FROM follows WHERE follower_id = ? AND following_id = ?`).get(viewerId, targetId));
  }
  return false;
}

export function mapUserProfile(targetId: string, viewerId: string): UserProfile | null {
  const row = db
    .prepare(`
      SELECT p.*, u.account_status
      FROM profiles p
      JOIN users u ON u.id = p.id
      WHERE p.id = ? AND u.account_status = 'active'
    `)
    .get(targetId) as Record<string, unknown> | undefined;

  if (!row) return null;

  const priv = getPrivacySettings(targetId);
  const showAvatar = canSeeAudience(priv.avatarVisibility, targetId, viewerId);
  const showAbout = canSeeAudience(priv.aboutVisibility, targetId, viewerId);
  const showOnline = canSeeAudience(priv.onlineStatusVisibility, targetId, viewerId);
  const showLastSeen = canSeeAudience(priv.lastSeenVisibility, targetId, viewerId);

  const followersCount = (db.prepare(`SELECT COUNT(*) as c FROM follows WHERE following_id = ?`).get(targetId) as { c: number }).c;
  const followingCount = (db.prepare(`SELECT COUNT(*) as c FROM follows WHERE follower_id = ?`).get(targetId) as { c: number }).c;
  const isFollowing = Boolean(db.prepare(`SELECT 1 FROM follows WHERE follower_id = ? AND following_id = ?`).get(viewerId, targetId));
  const isContact = Boolean(db.prepare(`SELECT 1 FROM contacts WHERE owner_id = ? AND contact_id = ?`).get(viewerId, targetId));
  const isBlocked = Boolean(db.prepare(`SELECT 1 FROM blocks WHERE blocker_id = ? AND blocked_id = ?`).get(viewerId, targetId));

  return {
    id: String(row.id),
    username: String(row.username),
    displayName: String(row.display_name),
    avatarUrl: showAvatar ? (row.avatar_url ? String(row.avatar_url) : null) : null,
    bio: String(row.bio || ''),
    about: showAbout ? String(row.about || '') : '',
    location: row.location ? String(row.location) : null,
    website: row.website ? String(row.website) : null,
    occupation: row.occupation ? String(row.occupation) : null,
    interests: JSON.parse(String(row.interests_json || '[]')),
    socialLinks: JSON.parse(String(row.social_links_json || '[]')),
    verified: Boolean(row.verified),
    isOnline: showOnline ? Boolean(row.is_online) : false,
    lastSeenAt: showLastSeen ? (row.last_seen_at ? String(row.last_seen_at) : null) : null,
    joinedAt: String(row.joined_at),
    followersCount,
    followingCount,
    isFollowing,
    isContact,
    isBlocked,
  };
}

export function mapMessage(row: Record<string, unknown>, viewerId: string): ChatMessage {
  const id = String(row.id);
  const senderId = String(row.sender_id);
  const sender = db.prepare(`SELECT username, display_name, avatar_url FROM profiles WHERE id = ?`).get(senderId) as
    | { username: string; display_name: string; avatar_url: string | null }
    | undefined;

  let replyToPreview: ChatMessage['replyToPreview'] = null;
  if (row.reply_to_id) {
    const parent = db
      .prepare(`SELECT m.id, m.body, m.deleted_at, p.display_name FROM messages m JOIN profiles p ON p.id = m.sender_id WHERE m.id = ?`)
      .get(String(row.reply_to_id)) as { id: string; body: string; deleted_at: string | null; display_name: string } | undefined;
    if (parent) {
      replyToPreview = {
        id: parent.id,
        senderName: parent.display_name,
        body: parent.deleted_at ? 'Deleted message' : parent.body,
      };
    }
  }

  const attRows = db.prepare(`SELECT * FROM attachments WHERE message_id = ?`).all(id) as Record<string, unknown>[];
  const attachments: AttachmentRecord[] = attRows.map((a) => ({
    id: String(a.id),
    ownerId: String(a.owner_id),
    kind: a.kind as AttachmentRecord['kind'],
    fileName: String(a.file_name),
    mimeType: String(a.mime_type),
    sizeBytes: Number(a.size_bytes),
    url: `/api/media/${String(a.id)}`,
    thumbnailUrl: String(a.mime_type).startsWith('image/') ? `/api/media/${String(a.id)}` : null,
    durationSeconds: a.duration_seconds ? Number(a.duration_seconds) : null,
    createdAt: String(a.created_at),
  }));

  const reactionRows = db.prepare(`SELECT emoji, user_id FROM message_reactions WHERE message_id = ?`).all(id) as {
    emoji: string;
    user_id: string;
  }[];
  const reactionMap = new Map<string, string[]>();
  for (const r of reactionRows) {
    const arr = reactionMap.get(r.emoji) || [];
    arr.push(r.user_id);
    reactionMap.set(r.emoji, arr);
  }
  const reactions = Array.from(reactionMap.entries()).map(([emoji, userIds]) => ({
    emoji,
    count: userIds.length,
    userReacted: userIds.includes(viewerId),
    userIds,
  }));

  const isStarred = Boolean(
    db.prepare(`SELECT 1 FROM starred_messages WHERE user_id = ? AND message_id = ?`).get(viewerId, id)
  );

  // Determine real receipt status for sender's own messages
  let status: ChatMessage['status'] = 'sent';
  const receipts = db
    .prepare(`SELECT status FROM message_receipts WHERE message_id = ? AND user_id <> ?`)
    .all(id, senderId) as { status: string }[];
  if (receipts.some((r) => r.status === 'read')) {
    status = 'read';
  } else if (receipts.some((r) => r.status === 'delivered')) {
    status = 'delivered';
  }

  return {
    id,
    conversationId: String(row.conversation_id),
    senderId,
    senderName: sender?.display_name || 'Deleted User',
    senderUsername: sender?.username || 'deleted',
    senderAvatar: sender?.avatar_url || null,
    body: row.deleted_at ? 'This message was deleted' : String(row.body || ''),
    replyToId: row.reply_to_id ? String(row.reply_to_id) : null,
    replyToPreview,
    forwardedFrom: row.forwarded_from ? String(row.forwarded_from) : null,
    attachments: row.deleted_at ? [] : attachments,
    locationShare: row.location_json ? JSON.parse(String(row.location_json)) : null,
    contactShare: row.contact_json ? JSON.parse(String(row.contact_json)) : null,
    status,
    editedAt: row.edited_at ? String(row.edited_at) : null,
    deletedAt: row.deleted_at ? String(row.deleted_at) : null,
    isPinned: Boolean(row.is_pinned),
    isStarred,
    reactions,
    createdAt: String(row.created_at),
  };
}

export function buildConversationSummary(conversationId: string, viewerId: string): ConversationSummary | null {
  const conv = db.prepare(`SELECT * FROM conversations WHERE id = ?`).get(conversationId) as Record<string, unknown> | undefined;
  const membership = db
    .prepare(`SELECT * FROM conversation_members WHERE conversation_id = ? AND user_id = ?`)
    .get(conversationId, viewerId) as Record<string, unknown> | undefined;

  if (!conv || !membership) return null;

  const memberRows = db
    .prepare(`
      SELECT cm.role, cm.joined_at, p.id as user_id, p.username, p.display_name, p.avatar_url, p.is_online
      FROM conversation_members cm
      JOIN profiles p ON p.id = cm.user_id
      WHERE cm.conversation_id = ?
    `)
    .all(conversationId) as Record<string, unknown>[];

  const members = memberRows.map((m) => {
    const uid = String(m.user_id);
    const priv = getPrivacySettings(uid);
    const showOnline = canSeeAudience(priv.onlineStatusVisibility, uid, viewerId);
    const showAvatar = canSeeAudience(priv.avatarVisibility, uid, viewerId);
    return {
      userId: uid,
      username: String(m.username),
      displayName: String(m.display_name),
      avatarUrl: showAvatar && m.avatar_url ? String(m.avatar_url) : null,
      role: m.role as 'owner' | 'admin' | 'member',
      isOnline: showOnline ? Boolean(m.is_online) : false,
      joinedAt: String(m.joined_at),
    };
  });

  const other = conv.type === 'direct' ? members.find((m) => m.userId !== viewerId) || members[0] : null;
  const lastMsgRow = db
    .prepare(`SELECT * FROM messages WHERE conversation_id = ? ORDER BY created_at DESC LIMIT 1`)
    .get(conversationId) as Record<string, unknown> | undefined;

  const unreadCount = (
    db
      .prepare(`
        SELECT COUNT(*) as c FROM messages m
        WHERE m.conversation_id = ? AND m.sender_id <> ?
        AND NOT EXISTS (SELECT 1 FROM message_receipts mr WHERE mr.message_id = m.id AND mr.user_id = ? AND mr.status = 'read')
      `)
      .get(conversationId, viewerId, viewerId) as { c: number }
  ).c;

  return {
    id: conversationId,
    type: conv.type as 'direct' | 'group',
    title: conv.type === 'direct' ? other?.displayName || 'Direct Message' : String(conv.title || 'Group'),
    description: String(conv.description || ''),
    avatarUrl: conv.type === 'direct' ? other?.avatarUrl || null : conv.avatar_url ? String(conv.avatar_url) : null,
    inviteCode: conv.invite_code ? String(conv.invite_code) : null,
    isMuted: Boolean(membership.is_muted),
    isArchived: Boolean(membership.is_archived),
    unreadCount,
    lastMessage: lastMsgRow ? mapMessage(lastMsgRow, viewerId) : null,
    members,
    updatedAt: String(conv.updated_at),
  };
}

export function listVisibleStories(viewerId: string): StoryItem[] {
  const now = new Date().toISOString();
  const rows = db
    .prepare(`
      SELECT s.*, p.username, p.display_name, p.avatar_url
      FROM stories s
      JOIN profiles p ON p.id = s.author_id
      JOIN users u ON u.id = s.author_id
      WHERE s.expires_at > ? AND u.account_status = 'active'
      ORDER BY s.created_at DESC
    `)
    .all(now) as Record<string, unknown>[];

  const out: StoryItem[] = [];
  for (const r of rows) {
    const authorId = String(r.author_id);
    if (isBlockedBetween(viewerId, authorId)) continue;
    const audience = String(r.audience);
    if (authorId !== viewerId && audience === 'contacts') {
      const isContact = db.prepare(`SELECT 1 FROM contacts WHERE owner_id = ? AND contact_id = ?`).get(authorId, viewerId);
      if (!isContact) continue;
    }

    const storyId = String(r.id);
    const viewsCount = (db.prepare(`SELECT COUNT(*) as c FROM story_views WHERE story_id = ?`).get(storyId) as { c: number }).c;
    const viewedByMe = Boolean(db.prepare(`SELECT 1 FROM story_views WHERE story_id = ? AND viewer_id = ?`).get(storyId, viewerId));

    const rxRows = db.prepare(`SELECT emoji, user_id FROM story_reactions WHERE story_id = ?`).all(storyId) as {
      emoji: string;
      user_id: string;
    }[];
    const rxMap = new Map<string, string[]>();
    for (const x of rxRows) {
      const list = rxMap.get(x.emoji) || [];
      list.push(x.user_id);
      rxMap.set(x.emoji, list);
    }

    out.push({
      id: storyId,
      authorId,
      authorName: String(r.display_name),
      authorUsername: String(r.username),
      authorAvatar: r.avatar_url ? String(r.avatar_url) : null,
      mediaType: r.media_type as StoryItem['mediaType'],
      mediaUrl: r.media_url ? String(r.media_url) : null,
      textContent: String(r.text_content || ''),
      backgroundStyle: String(r.background_style || 'velvet-raspberry'),
      caption: String(r.caption || ''),
      stickers: JSON.parse(String(r.stickers_json || '[]')),
      audience: audience as StoryItem['audience'],
      viewsCount,
      viewedByMe,
      reactions: Array.from(rxMap.entries()).map(([emoji, uids]) => ({
        emoji,
        count: uids.length,
        userReacted: uids.includes(viewerId),
      })),
      expiresAt: String(r.expires_at),
      createdAt: String(r.created_at),
    });
  }
  return out;
}

export function mapSocialPost(row: Record<string, unknown>, viewerId: string, viewerProfile: UserProfile | null, personalized: boolean): SocialPost | null {
  const authorId = String(row.author_id);
  if (isBlockedBetween(viewerId, authorId)) return null;
  const vis = String(row.visibility);
  if (authorId !== viewerId) {
    if (vis === 'followers') {
      const f = db.prepare(`SELECT 1 FROM follows WHERE follower_id = ? AND following_id = ?`).get(viewerId, authorId);
      if (!f) return null;
    } else if (vis === 'contacts') {
      const c = db.prepare(`SELECT 1 FROM contacts WHERE owner_id = ? AND contact_id = ?`).get(authorId, viewerId);
      if (!c) return null;
    }
  }

  const postId = String(row.id);
  const author = db.prepare(`SELECT username, display_name, avatar_url, verified FROM profiles WHERE id = ?`).get(authorId) as
    | { username: string; display_name: string; avatar_url: string | null; verified: number }
    | undefined;
  const reactionsCount = (db.prepare(`SELECT COUNT(*) as c FROM post_reactions WHERE post_id = ?`).get(postId) as { c: number }).c;
  const userRx = db.prepare(`SELECT emoji FROM post_reactions WHERE post_id = ? AND user_id = ?`).get(postId, viewerId) as
    | { emoji: string }
    | undefined;
  const commentsCount = (db.prepare(`SELECT COUNT(*) as c FROM comments WHERE post_id = ?`).get(postId) as { c: number }).c;
  const isBookmarked = Boolean(db.prepare(`SELECT 1 FROM bookmarks WHERE user_id = ? AND post_id = ?`).get(viewerId, postId));
  const hashtags: string[] = JSON.parse(String(row.hashtags_json || '[]'));

  const community = row.community_id
    ? (db.prepare(`SELECT name FROM communities WHERE id = ?`).get(String(row.community_id)) as { name: string } | undefined)
    : undefined;
  const channel = row.channel_id
    ? (db.prepare(`SELECT name FROM channels WHERE id = ?`).get(String(row.channel_id)) as { name: string } | undefined)
    : undefined;

  const isFollowingAuthor = Boolean(db.prepare(`SELECT 1 FROM follows WHERE follower_id = ? AND following_id = ?`).get(viewerId, authorId));
  const authorFollowers = (db.prepare(`SELECT COUNT(*) as c FROM follows WHERE following_id = ?`).get(authorId) as { c: number }).c;
  const isSpamFlagged = Boolean(db.prepare(`SELECT 1 FROM reports WHERE target_type = 'post' AND target_id = ? AND status = 'open'`).get(postId));

  const ranked = computeTransparentPostRank({
    id: postId,
    createdAt: String(row.created_at),
    reactionsCount,
    commentsCount,
    authorFollowersCount: authorFollowers,
    hashtags,
    userInterests: viewerProfile?.interests || [],
    isFollowingAuthor,
    isSpamFlagged,
    bodyLength: String(row.body || '').length,
    personalizedEnabled: personalized,
  });

  return {
    id: postId,
    authorId,
    authorName: author?.display_name || 'Member',
    authorUsername: author?.username || 'member',
    authorAvatar: author?.avatar_url || null,
    authorVerified: Boolean(author?.verified),
    body: String(row.body),
    mediaUrls: JSON.parse(String(row.media_urls_json || '[]')),
    hashtags,
    visibility: vis as SocialPost['visibility'],
    communityId: row.community_id ? String(row.community_id) : null,
    communityName: community?.name || null,
    channelId: row.channel_id ? String(row.channel_id) : null,
    channelName: channel?.name || null,
    repostOfId: row.repost_of_id ? String(row.repost_of_id) : null,
    reactionsCount,
    userReaction: userRx?.emoji || null,
    commentsCount,
    isBookmarked,
    rankingReason: ranked.reason,
    rankingScore: ranked.score,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function mapCommunity(row: Record<string, unknown>, viewerId: string): CommunityInfo {
  const id = String(row.id);
  const membersCount = (db.prepare(`SELECT COUNT(*) as c FROM community_members WHERE community_id = ?`).get(id) as { c: number }).c;
  const mem = db.prepare(`SELECT role FROM community_members WHERE community_id = ? AND user_id = ?`).get(id, viewerId) as
    | { role: 'owner' | 'moderator' | 'member' }
    | undefined;
  return {
    id,
    slug: String(row.slug),
    name: String(row.name),
    description: String(row.description),
    rules: String(row.rules || ''),
    category: String(row.category),
    avatarUrl: row.avatar_url ? String(row.avatar_url) : null,
    ownerId: String(row.owner_id),
    membersCount,
    isMember: Boolean(mem),
    myRole: mem?.role || null,
    createdAt: String(row.created_at),
  };
}

export function mapChannel(row: Record<string, unknown>, viewerId: string): ChannelInfo {
  const id = String(row.id);
  const subscribersCount = (db.prepare(`SELECT COUNT(*) as c FROM channel_subscribers WHERE channel_id = ?`).get(id) as { c: number }).c;
  const sub = db.prepare(`SELECT role FROM channel_subscribers WHERE channel_id = ? AND user_id = ?`).get(id, viewerId) as
    | { role: 'owner' | 'admin' | 'subscriber' }
    | undefined;
  return {
    id,
    slug: String(row.slug),
    name: String(row.name),
    description: String(row.description),
    isPrivate: Boolean(row.is_private),
    avatarUrl: row.avatar_url ? String(row.avatar_url) : null,
    ownerId: String(row.owner_id),
    subscribersCount,
    isSubscribed: Boolean(sub),
    myRole: sub?.role || null,
    createdAt: String(row.created_at),
  };
}
