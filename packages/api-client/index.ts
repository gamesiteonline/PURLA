import type {
  AccountPreferences,
  CallRecord,
  ChannelInfo,
  ChatMessage,
  CommunityInfo,
  ConversationSummary,
  NotificationItem,
  PostComment,
  PrivacySettings,
  SocialPost,
  StorageBreakdown,
  StoryItem,
  UserProfile,
  UserSessionInfo,
} from '../shared-types';

export interface AuthResponse {
  token: string;
  user: UserProfile;
  privacy: PrivacySettings;
  preferences: AccountPreferences;
  verificationPending?: boolean;
  verificationHint?: string;
}

export class PurlaApiClient {
  private baseUrl: string;
  private getToken: () => string | null;

  constructor(baseUrl: string, getToken: () => string | null) {
    this.baseUrl = baseUrl.replace(/\/$/, '');
    this.getToken = getToken;
  }

  private async request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const token = this.getToken();
    const headers = new Headers(init.headers);
    if (!headers.has('Content-Type') && !(init.body instanceof FormData)) {
      headers.set('Content-Type', 'application/json');
    }
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }

    const res = await fetch(`${this.baseUrl}${path}`, {
      ...init,
      headers,
    });

    if (!res.ok) {
      let msg = `Request failed (${res.status})`;
      try {
        const errBody = await res.json();
        msg = errBody.error || errBody.message || msg;
      } catch {
        // ignore parse failure
      }
      throw new Error(msg);
    }

    if (res.status === 204) {
      return undefined as T;
    }
    return (await res.json()) as T;
  }

  register(payload: { email: string; password: string; username: string; displayName: string; phone?: string | null }) {
    return this.request<AuthResponse>('/api/auth/register', { method: 'POST', body: JSON.stringify(payload) });
  }

  login(payload: { identifier: string; password: string; deviceName?: string; platform?: 'web' | 'android' | 'desktop' }) {
    return this.request<AuthResponse>('/api/auth/login', { method: 'POST', body: JSON.stringify(payload) });
  }

  checkUsername(username: string) {
    return this.request<{ available: boolean; reason?: string }>(`/api/auth/check-username?username=${encodeURIComponent(username)}`);
  }

  verifyEmail(code: string) {
    return this.request<{ verified: boolean }>('/api/auth/verify-email', { method: 'POST', body: JSON.stringify({ code }) });
  }

  requestPasswordRecovery(email: string) {
    return this.request<{ ok: boolean; recoveryTokenPreview?: string; message: string }>('/api/auth/recover', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  }

  resetPassword(token: string, newPassword: string) {
    return this.request<{ ok: boolean }>('/api/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ token, newPassword }),
    });
  }

  me() {
    return this.request<{ user: UserProfile; privacy: PrivacySettings; preferences: AccountPreferences }>('/api/auth/me');
  }

  logout() {
    return this.request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' });
  }

  listSessions() {
    return this.request<{ sessions: UserSessionInfo[] }>('/api/sessions');
  }

  revokeSession(sessionId: string) {
    return this.request<{ ok: boolean }>(`/api/sessions/${encodeURIComponent(sessionId)}`, { method: 'DELETE' });
  }

  revokeOtherSessions() {
    return this.request<{ ok: boolean }>('/api/sessions/revoke-others', { method: 'POST' });
  }

  changePassword(currentPassword: string, newPassword: string) {
    return this.request<{ ok: boolean }>('/api/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  }

  updateProfile(payload: Partial<UserProfile>) {
    return this.request<{ user: UserProfile }>('/api/profile', { method: 'PATCH', body: JSON.stringify(payload) });
  }

  getProfile(username: string) {
    return this.request<{ user: UserProfile; posts: SocialPost[] }>(`/api/profiles/${encodeURIComponent(username)}`);
  }

  updatePrivacy(payload: Partial<PrivacySettings>) {
    return this.request<{ privacy: PrivacySettings }>('/api/privacy', { method: 'PATCH', body: JSON.stringify(payload) });
  }

  updatePreferences(payload: Partial<AccountPreferences>) {
    return this.request<{ preferences: AccountPreferences }>('/api/preferences', { method: 'PATCH', body: JSON.stringify(payload) });
  }

  exportMyData() {
    return this.request<Record<string, unknown>>('/api/privacy/export');
  }

  deleteAccount(password: string, reason: string) {
    return this.request<{ ok: boolean; deletionId: string; retentionNote: string }>('/api/account/delete', {
      method: 'POST',
      body: JSON.stringify({ password, reason }),
    });
  }

  listContacts() {
    return this.request<{ contacts: UserProfile[]; blocked: UserProfile[]; suggested: UserProfile[] }>('/api/contacts');
  }

  followUser(userId: string) {
    return this.request<{ following: boolean }>(`/api/users/${encodeURIComponent(userId)}/follow`, { method: 'POST' });
  }

  addContact(userId: string) {
    return this.request<{ isContact: boolean }>(`/api/users/${encodeURIComponent(userId)}/contact`, { method: 'POST' });
  }

  blockUser(userId: string) {
    return this.request<{ blocked: boolean }>(`/api/users/${encodeURIComponent(userId)}/block`, { method: 'POST' });
  }

  listConversations() {
    return this.request<{ conversations: ConversationSummary[] }>('/api/conversations');
  }

  createDirectConversation(targetUserId: string) {
    return this.request<{ conversation: ConversationSummary }>('/api/conversations/direct', {
      method: 'POST',
      body: JSON.stringify({ targetUserId }),
    });
  }

  createGroupConversation(payload: { title: string; description: string; memberIds: string[] }) {
    return this.request<{ conversation: ConversationSummary }>('/api/conversations/group', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  updateConversationSettings(conversationId: string, payload: { isMuted?: boolean; isArchived?: boolean; title?: string; description?: string }) {
    return this.request<{ ok: boolean }>(`/api/conversations/${encodeURIComponent(conversationId)}/settings`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  }

  listMessages(conversationId: string) {
    return this.request<{ messages: ChatMessage[] }>(`/api/conversations/${encodeURIComponent(conversationId)}/messages`);
  }

  sendMessage(payload: Record<string, unknown>) {
    return this.request<{ message: ChatMessage }>('/api/messages', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  editMessage(messageId: string, body: string) {
    return this.request<{ message: ChatMessage }>(`/api/messages/${encodeURIComponent(messageId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ body }),
    });
  }

  deleteMessage(messageId: string) {
    return this.request<{ ok: boolean }>(`/api/messages/${encodeURIComponent(messageId)}`, { method: 'DELETE' });
  }

  reactMessage(messageId: string, emoji: string) {
    return this.request<{ reactions: ChatMessage['reactions'] }>(`/api/messages/${encodeURIComponent(messageId)}/react`, {
      method: 'POST',
      body: JSON.stringify({ emoji }),
    });
  }

  toggleStarMessage(messageId: string) {
    return this.request<{ isStarred: boolean }>(`/api/messages/${encodeURIComponent(messageId)}/star`, { method: 'POST' });
  }

  togglePinMessage(messageId: string) {
    return this.request<{ isPinned: boolean }>(`/api/messages/${encodeURIComponent(messageId)}/pin`, { method: 'POST' });
  }

  markConversationRead(conversationId: string) {
    return this.request<{ ok: boolean }>(`/api/conversations/${encodeURIComponent(conversationId)}/read`, { method: 'POST' });
  }

  listStories() {
    return this.request<{ stories: StoryItem[] }>('/api/stories');
  }

  createStory(payload: Record<string, unknown>) {
    return this.request<{ story: StoryItem }>('/api/stories', { method: 'POST', body: JSON.stringify(payload) });
  }

  viewStory(storyId: string) {
    return this.request<{ viewsCount: number }>(`/api/stories/${encodeURIComponent(storyId)}/view`, { method: 'POST' });
  }

  reactStory(storyId: string, emoji: string) {
    return this.request<{ reactions: StoryItem['reactions'] }>(`/api/stories/${encodeURIComponent(storyId)}/react`, {
      method: 'POST',
      body: JSON.stringify({ emoji }),
    });
  }

  deleteStory(storyId: string) {
    return this.request<{ ok: boolean }>(`/api/stories/${encodeURIComponent(storyId)}`, { method: 'DELETE' });
  }

  listFeed(tab: 'for_you' | 'following' | 'trending' | 'bookmarks' = 'for_you') {
    return this.request<{ posts: SocialPost[]; communities: CommunityInfo[]; channels: ChannelInfo[]; risingCreators: UserProfile[] }>(
      `/api/feed?tab=${encodeURIComponent(tab)}`
    );
  }

  createPost(payload: Record<string, unknown>) {
    return this.request<{ post: SocialPost }>('/api/posts', { method: 'POST', body: JSON.stringify(payload) });
  }

  deletePost(postId: string) {
    return this.request<{ ok: boolean }>(`/api/posts/${encodeURIComponent(postId)}`, { method: 'DELETE' });
  }

  reactPost(postId: string, emoji: string) {
    return this.request<{ reactionsCount: number; userReaction: string | null }>(`/api/posts/${encodeURIComponent(postId)}/react`, {
      method: 'POST',
      body: JSON.stringify({ emoji }),
    });
  }

  bookmarkPost(postId: string) {
    return this.request<{ isBookmarked: boolean }>(`/api/posts/${encodeURIComponent(postId)}/bookmark`, { method: 'POST' });
  }

  listComments(postId: string) {
    return this.request<{ comments: PostComment[] }>(`/api/posts/${encodeURIComponent(postId)}/comments`);
  }

  createComment(postId: string, body: string, parentCommentId: string | null = null) {
    return this.request<{ comment: PostComment }>(`/api/posts/${encodeURIComponent(postId)}/comments`, {
      method: 'POST',
      body: JSON.stringify({ body, parentCommentId }),
    });
  }

  listCommunities() {
    return this.request<{ communities: CommunityInfo[] }>('/api/communities');
  }

  createCommunity(payload: { name: string; description: string; rules: string; category: string }) {
    return this.request<{ community: CommunityInfo }>('/api/communities', { method: 'POST', body: JSON.stringify(payload) });
  }

  toggleJoinCommunity(communityId: string) {
    return this.request<{ isMember: boolean; membersCount: number }>(`/api/communities/${encodeURIComponent(communityId)}/join`, {
      method: 'POST',
    });
  }

  listChannels() {
    return this.request<{ channels: ChannelInfo[] }>('/api/channels');
  }

  createChannel(payload: { name: string; description: string; isPrivate: boolean }) {
    return this.request<{ channel: ChannelInfo }>('/api/channels', { method: 'POST', body: JSON.stringify(payload) });
  }

  toggleSubscribeChannel(channelId: string) {
    return this.request<{ isSubscribed: boolean; subscribersCount: number }>(`/api/channels/${encodeURIComponent(channelId)}/subscribe`, {
      method: 'POST',
    });
  }

  listCalls() {
    return this.request<{ calls: CallRecord[] }>('/api/calls');
  }

  createCallLog(payload: { calleeId: string; callType: 'voice' | 'video'; status: CallRecord['status']; durationSeconds: number }) {
    return this.request<{ call: CallRecord }>('/api/calls', { method: 'POST', body: JSON.stringify(payload) });
  }

  listNotifications() {
    return this.request<{ notifications: NotificationItem[]; unreadCount: number }>('/api/notifications');
  }

  markNotificationsRead() {
    return this.request<{ ok: boolean }>('/api/notifications/read-all', { method: 'POST' });
  }

  globalSearch(query: string) {
    return this.request<{
      users: UserProfile[];
      messages: ChatMessage[];
      posts: SocialPost[];
      communities: CommunityInfo[];
      channels: ChannelInfo[];
      conversations: ConversationSummary[];
    }>(`/api/search?q=${encodeURIComponent(query)}`);
  }

  getStorageUsage() {
    return this.request<StorageBreakdown>('/api/storage');
  }

  deleteAttachment(attachmentId: string) {
    return this.request<{ ok: boolean }>(`/api/media/${encodeURIComponent(attachmentId)}`, { method: 'DELETE' });
  }

  submitReport(payload: { targetType: string; targetId: string; reason: string; details: string }) {
    return this.request<{ ok: boolean; reportId: string }>('/api/reports', { method: 'POST', body: JSON.stringify(payload) });
  }

  listReports() {
    return this.request<{ reports: Array<{ id: string; targetType: string; targetId: string; reason: string; details: string; status: string; createdAt: string }> }>('/api/reports');
  }

  resolveReport(reportId: string, action: 'resolved' | 'dismissed') {
    return this.request<{ ok: boolean }>(`/api/reports/${encodeURIComponent(reportId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: action }),
    });
  }
}
