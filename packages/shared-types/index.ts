export type VisibilityAudience = 'everyone' | 'contacts' | 'followers' | 'nobody';
export type StoryAudience = 'everyone' | 'contacts' | 'close_friends';
export type ThemePreference = 'light' | 'dark' | 'system';
export type LanguageCode = 'en' | 'sw';
export type MessageDeliveryStatus = 'sending' | 'sent' | 'delivered' | 'read' | 'failed' | 'retrying';
export type AttachmentKind = 'image' | 'video' | 'audio' | 'voice_note' | 'document';

export interface UserProfile {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  bio: string;
  about: string;
  location: string | null;
  website: string | null;
  occupation: string | null;
  interests: string[];
  socialLinks: { label: string; url: string }[];
  verified: boolean;
  isOnline: boolean;
  lastSeenAt: string | null;
  joinedAt: string;
  followersCount: number;
  followingCount: number;
  isFollowing?: boolean;
  isContact?: boolean;
  isBlocked?: boolean;
}

export interface PrivacySettings {
  userId: string;
  profileVisibility: VisibilityAudience;
  avatarVisibility: VisibilityAudience;
  aboutVisibility: VisibilityAudience;
  onlineStatusVisibility: VisibilityAudience;
  lastSeenVisibility: VisibilityAudience;
  readReceipts: boolean;
  typingIndicators: boolean;
  whoCanMessage: 'everyone' | 'contacts' | 'followers';
  whoCanAddToGroups: 'everyone' | 'contacts';
  whoCanCall: 'everyone' | 'contacts' | 'nobody';
  postDefaultVisibility: 'public' | 'followers' | 'contacts';
  searchableByUsername: boolean;
  whoCanMention: 'everyone' | 'contacts' | 'nobody';
  allowProfileSharing: boolean;
  personalizedRecommendations: boolean;
  privateNotificationPreviews: boolean;
}

export interface AccountPreferences {
  userId: string;
  theme: ThemePreference;
  plushTexture: boolean;
  language: LanguageCode;
  textScale: 'normal' | 'large' | 'xlarge';
  reducedMotion: boolean;
  highContrast: boolean;
  enterToSend: boolean;
  autoDownloadWifi: boolean;
  autoDownloadCellular: boolean;
  biometricUnlock: boolean;
  twoFactorEnabled: boolean;
  loginAlerts: boolean;
  quietHoursEnabled: boolean;
  quietHoursStart: string;
  quietHoursEnd: string;
  notificationSound: boolean;
  notificationTone: string;
  notificationVibration: boolean;
  notifyMessages: boolean;
  notifyCalls: boolean;
  notifySocial: boolean;
  notifySecurity: boolean;
}

export interface UserSessionInfo {
  id: string;
  deviceName: string;
  platform: 'web' | 'android' | 'desktop';
  userAgent: string;
  lastActiveAt: string;
  createdAt: string;
  isCurrent: boolean;
}

export interface AttachmentRecord {
  id: string;
  ownerId: string;
  kind: AttachmentKind;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  url: string;
  thumbnailUrl: string | null;
  durationSeconds: number | null;
  createdAt: string;
}

export interface MessageReaction {
  emoji: string;
  count: number;
  userReacted: boolean;
  userIds: string[];
}

export interface ChatMessage {
  id: string;
  clientTempId?: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  senderUsername: string;
  senderAvatar: string | null;
  body: string;
  replyToId: string | null;
  replyToPreview?: {
    id: string;
    senderName: string;
    body: string;
  } | null;
  forwardedFrom?: string | null;
  attachments: AttachmentRecord[];
  locationShare?: { label: string; lat: number; lng: number } | null;
  contactShare?: { userId: string; displayName: string; username: string } | null;
  status: MessageDeliveryStatus;
  editedAt: string | null;
  deletedAt: string | null;
  isPinned: boolean;
  isStarred: boolean;
  reactions: MessageReaction[];
  createdAt: string;
}

export interface ConversationMember {
  userId: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  role: 'owner' | 'admin' | 'member';
  isOnline: boolean;
  joinedAt: string;
}

export interface ConversationSummary {
  id: string;
  type: 'direct' | 'group';
  title: string;
  description: string;
  avatarUrl: string | null;
  inviteCode: string | null;
  isMuted: boolean;
  isArchived: boolean;
  unreadCount: number;
  lastMessage: ChatMessage | null;
  members: ConversationMember[];
  updatedAt: string;
}

export interface StoryItem {
  id: string;
  authorId: string;
  authorName: string;
  authorUsername: string;
  authorAvatar: string | null;
  mediaType: 'text' | 'image' | 'video';
  mediaUrl: string | null;
  textContent: string;
  backgroundStyle: string;
  caption: string;
  stickers: string[];
  audience: StoryAudience;
  viewsCount: number;
  viewedByMe: boolean;
  reactions: { emoji: string; count: number; userReacted: boolean }[];
  expiresAt: string;
  createdAt: string;
}

export interface SocialPost {
  id: string;
  authorId: string;
  authorName: string;
  authorUsername: string;
  authorAvatar: string | null;
  authorVerified: boolean;
  body: string;
  mediaUrls: string[];
  hashtags: string[];
  visibility: 'public' | 'followers' | 'contacts';
  communityId: string | null;
  communityName?: string | null;
  channelId: string | null;
  channelName?: string | null;
  repostOfId: string | null;
  reactionsCount: number;
  userReaction: string | null;
  commentsCount: number;
  isBookmarked: boolean;
  rankingReason?: string;
  rankingScore?: number;
  createdAt: string;
  updatedAt: string;
}

export interface PostComment {
  id: string;
  postId: string;
  authorId: string;
  authorName: string;
  authorUsername: string;
  authorAvatar: string | null;
  parentCommentId: string | null;
  body: string;
  createdAt: string;
}

export interface CommunityInfo {
  id: string;
  slug: string;
  name: string;
  description: string;
  rules: string;
  category: string;
  avatarUrl: string | null;
  ownerId: string;
  membersCount: number;
  isMember: boolean;
  myRole: 'owner' | 'moderator' | 'member' | null;
  createdAt: string;
}

export interface ChannelInfo {
  id: string;
  slug: string;
  name: string;
  description: string;
  isPrivate: boolean;
  avatarUrl: string | null;
  ownerId: string;
  subscribersCount: number;
  isSubscribed: boolean;
  myRole: 'owner' | 'admin' | 'subscriber' | null;
  createdAt: string;
}

export interface CallRecord {
  id: string;
  callerId: string;
  callerName: string;
  callerAvatar: string | null;
  calleeId: string;
  calleeName: string;
  calleeAvatar: string | null;
  callType: 'voice' | 'video';
  status: 'ringing' | 'active' | 'ended' | 'missed' | 'rejected';
  startedAt: string;
  endedAt: string | null;
  durationSeconds: number;
}

export interface NotificationItem {
  id: string;
  userId: string;
  type: 'message' | 'reaction' | 'reply' | 'mention' | 'follow' | 'story' | 'group' | 'community' | 'channel' | 'call' | 'security';
  title: string;
  body: string;
  linkView: string;
  isRead: boolean;
  createdAt: string;
}

export interface StorageBreakdown {
  quotaBytes: number;
  totalBytes: number;
  imagesBytes: number;
  videosBytes: number;
  audioBytes: number;
  documentsBytes: number;
  cachedBytes: number;
  files: AttachmentRecord[];
}
