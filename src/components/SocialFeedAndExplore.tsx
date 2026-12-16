import React, { useEffect, useState } from 'react';
import {
  Bookmark,
  Flag,
  HelpCircle,
  Image as ImageIcon,
  MessageSquare,
  Share2,
  Sparkles,
  Trash2,
  UserPlus,
} from 'lucide-react';
import type { PostComment, SocialPost, UserProfile } from '../../packages/shared-types';
import { formatRelativeTime } from '../../packages/shared-utils';
import { usePurla } from '../context/PurlaContext';
import { AvatarView, PlushButton, QrShareModal, ReportModal } from './PlushPrimitives';
import { StoriesStrip } from './StoriesBarAndViewer';

export function SocialFeedAndExplore({ initialMode = 'feed' }: { initialMode?: 'feed' | 'explore' }) {
  const { api, token, user, privacy, updatePrivacyState, showToast } = usePurla();
  const [tab, setTab] = useState<'for_you' | 'following' | 'trending' | 'bookmarks'>(
    initialMode === 'explore' ? 'trending' : 'for_you'
  );
  const [posts, setPosts] = useState<SocialPost[]>([]);
  const [risingCreators, setRisingCreators] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);

  // Composer
  const [body, setBody] = useState('');
  const [visibility, setVisibility] = useState<'public' | 'followers' | 'contacts'>('public');
  const [mediaUrls, setMediaUrls] = useState<string[]>([]);

  // Comments & Transparency
  const [openCommentsPostId, setOpenCommentsPostId] = useState<string | null>(null);
  const [commentsByPost, setCommentsByPost] = useState<Record<string, PostComment[]>>({});
  const [commentDraft, setCommentDraft] = useState('');
  const [whyPostId, setWhyPostId] = useState<string | null>(null);
  const [sharePost, setSharePost] = useState<SocialPost | null>(null);
  const [reportPost, setReportPost] = useState<SocialPost | null>(null);

  const loadFeed = async (selectedTab = tab) => {
    setLoading(true);
    try {
      const res = await api.listFeed(selectedTab);
      setPosts(res.posts);
      setRisingCreators(res.risingCreators);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFeed(tab);
  }, [tab]);

  const handleUploadPostMedia = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const form = new FormData();
    form.append('file', file);
    const res = await fetch('/api/media/upload', {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: form,
    });
    if (res.ok) {
      const d = await res.json();
      setMediaUrls((prev) => [...prev, d.attachment.url]);
    } else {
      showToast('Image upload failed');
    }
  };

  const handlePublishPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!body.trim()) return;
    try {
      await api.createPost({ body, mediaUrls, visibility });
      setBody('');
      setMediaUrls([]);
      await loadFeed(tab);
      showToast('Post published');
    } catch (err: any) {
      showToast(err?.message || 'Failed to publish post');
    }
  };

  const handleToggleComments = async (postId: string) => {
    if (openCommentsPostId === postId) {
      setOpenCommentsPostId(null);
      return;
    }
    setOpenCommentsPostId(postId);
    const res = await api.listComments(postId);
    setCommentsByPost((prev) => ({ ...prev, [postId]: res.comments }));
  };

  const handleAddComment = async (e: React.FormEvent, postId: string) => {
    e.preventDefault();
    if (!commentDraft.trim()) return;
    const res = await api.createComment(postId, commentDraft.trim());
    setCommentsByPost((prev) => ({ ...prev, [postId]: [...(prev[postId] || []), res.comment] }));
    setPosts((prev) => prev.map((p) => (p.id === postId ? { ...p, commentsCount: p.commentsCount + 1 } : p)));
    setCommentDraft('');
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-y-auto">
      <StoriesStrip />

      <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Main Feed Column */}
        <div className="lg:col-span-8 space-y-5">
          {/* Post Composer */}
          <form onSubmit={handlePublishPost} className="plush-surface rounded-3xl p-5 space-y-3">
            <div className="flex items-start gap-3">
              <AvatarView src={user?.avatarUrl} name={user?.displayName || 'User'} size="sm" />
              <textarea
                rows={3}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Share a reflection, studio study, or #topic with PURLA..."
                className="flex-1 bg-transparent text-sm outline-none resize-none placeholder:text-[#8C6D7B]"
              />
            </div>

            {mediaUrls.length > 0 && (
              <div className="flex gap-2 flex-wrap">
                {mediaUrls.map((u, i) => (
                  <img key={i} src={u} alt="Post attachment" className="w-24 h-24 rounded-2xl object-cover border border-[#321323]/10" />
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#321323]/8 dark:border-[#F7E8DC]/8">
              <div className="flex items-center gap-2">
                <label className="px-3 py-1.5 rounded-xl bg-[#F7E8DC] dark:bg-[#2C1422] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer">
                  <ImageIcon className="w-3.5 h-3.5" /> Add photo
                  <input type="file" accept="image/*" className="hidden" onChange={handleUploadPostMedia} />
                </label>
                <select
                  value={visibility}
                  onChange={(e) => setVisibility(e.target.value as any)}
                  className="rounded-xl px-2.5 py-1.5 text-xs bg-[#FAF5F1] dark:bg-[#160A11] border border-[#321323]/12"
                >
                  <option value="public">Public</option>
                  <option value="followers">Followers</option>
                  <option value="contacts">Contacts only</option>
                </select>
              </div>
              <PlushButton type="submit" size="sm" disabled={!body.trim()}>
                Publish Post
              </PlushButton>
            </div>
          </form>

          {/* Feed Filter Tabs */}
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-1 p-1 rounded-2xl plush-felt-inset">
              {(
                [
                  { id: 'for_you', label: 'For You' },
                  { id: 'following', label: 'Following' },
                  { id: 'trending', label: 'Trending' },
                  { id: 'bookmarks', label: 'Saved' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  onClick={() => setTab(item.id)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                    tab === item.id
                      ? 'plush-cushion text-[#321323] dark:text-[#F7E8DC]'
                      : 'text-[#623D4E] dark:text-[#B994A6]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {privacy && (
              <button
                onClick={() =>
                  updatePrivacyState({ personalizedRecommendations: !privacy.personalizedRecommendations }).then(() =>
                    loadFeed(tab)
                  )
                }
                className="text-xs text-[#A95778] dark:text-[#F18BA7] hover:underline cursor-pointer"
              >
                {privacy.personalizedRecommendations ? 'Personalization: On' : 'Personalization: Off'}
              </button>
            )}
          </div>

          {/* Posts List */}
          {loading ? (
            <div className="space-y-4">
              {[1, 2].map((n) => (
                <div key={n} className="plush-surface rounded-3xl p-6 h-40 animate-pulse" />
              ))}
            </div>
          ) : posts.length === 0 ? (
            <div className="plush-surface rounded-3xl p-8 text-center space-y-2">
              <p className="font-display font-semibold">Nothing in this feed view yet</p>
              <p className="text-xs text-[#684A58] dark:text-[#D4B7C3]">Follow creators or publish the first post above.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {posts.map((post) => (
                <article key={post.id} className="plush-surface rounded-3xl p-5 sm:p-6 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <AvatarView src={post.authorAvatar} name={post.authorName} size="md" verified={post.authorVerified} />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-display font-bold text-sm">{post.authorName}</span>
                          <span className="text-xs text-[#8C6D7B]">@{post.authorUsername}</span>
                          <span aria-hidden="true" className="text-xs text-[#8C6D7B]">·</span>
                          <span className="text-xs text-[#8C6D7B] font-mono-tabular">{formatRelativeTime(post.createdAt)}</span>
                          <span aria-hidden="true" className="text-xs text-[#8C6D7B]">·</span>
                          <span className="text-xs text-[#8C6D7B] capitalize">{post.visibility}</span>
                        </div>
                        {(post.communityName || post.channelName) && (
                          <p className="text-xs text-[#A95778] dark:text-[#F18BA7] mt-0.5">
                            {post.communityName ? `Community: ${post.communityName}` : `Channel: ${post.channelName}`}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => setWhyPostId(whyPostId === post.id ? null : post.id)}
                        title="Why am I seeing this?"
                        className="p-2 rounded-xl hover:bg-[#F7E8DC] dark:hover:bg-[#2C1422] text-[#8C6D7B] cursor-pointer"
                      >
                        <HelpCircle className="w-4 h-4" />
                      </button>
                      {post.authorId === user?.id ? (
                        <button
                          onClick={async () => {
                            await api.deletePost(post.id);
                            loadFeed(tab);
                            showToast('Post deleted');
                          }}
                          title="Delete post"
                          className="p-2 rounded-xl hover:bg-[#C93B52]/10 text-[#C93B52] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      ) : (
                        <button
                          onClick={() => setReportPost(post)}
                          title="Report post"
                          className="p-2 rounded-xl hover:bg-[#F7E8DC] dark:hover:bg-[#2C1422] text-[#8C6D7B] cursor-pointer"
                        >
                          <Flag className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  {whyPostId === post.id && (
                    <div className="p-3 rounded-2xl bg-[#F7E8DC]/75 dark:bg-[#2C1422] text-xs space-y-1">
                      <p className="font-semibold">Transparent Ranking Explanation</p>
                      <p className="text-[#684A58] dark:text-[#D4B7C3]">
                        Reason: {post.rankingReason} · Score: <span className="font-mono-tabular">{post.rankingScore}</span>
                      </p>
                    </div>
                  )}

                  <p className="text-sm leading-relaxed whitespace-pre-wrap">{post.body}</p>

                  {post.mediaUrls.length > 0 && (
                    <div className={`grid gap-2 ${post.mediaUrls.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>
                      {post.mediaUrls.map((url, idx) => (
                        <img
                          key={idx}
                          src={url}
                          alt={`Post attachment ${idx + 1}`}
                          referrerPolicy="no-referrer"
                          className="w-full max-h-80 object-cover rounded-2xl border border-[#321323]/10"
                        />
                      ))}
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-2 border-t border-[#321323]/8 dark:border-[#F7E8DC]/8 text-xs">
                    <div className="flex items-center gap-4">
                      <button
                        onClick={async () => {
                          const res = await api.reactPost(post.id, '💜');
                          setPosts((prev) =>
                            prev.map((p) =>
                              p.id === post.id ? { ...p, reactionsCount: res.reactionsCount, userReaction: res.userReaction } : p
                            )
                          );
                        }}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl cursor-pointer ${
                          post.userReaction ? 'bg-[#C94E83]/15 text-[#C94E83] font-semibold' : 'hover:bg-[#F7E8DC] dark:hover:bg-[#2C1422]'
                        }`}
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span className="font-mono-tabular">{post.reactionsCount}</span>
                      </button>

                      <button
                        onClick={() => handleToggleComments(post.id)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl hover:bg-[#F7E8DC] dark:hover:bg-[#2C1422] cursor-pointer"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span className="font-mono-tabular">{post.commentsCount}</span>
                      </button>

                      <button
                        onClick={() => setSharePost(post)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl hover:bg-[#F7E8DC] dark:hover:bg-[#2C1422] cursor-pointer"
                      >
                        <Share2 className="w-3.5 h-3.5" /> Share
                      </button>
                    </div>

                    <button
                      onClick={async () => {
                        const res = await api.bookmarkPost(post.id);
                        setPosts((prev) => prev.map((p) => (p.id === post.id ? { ...p, isBookmarked: res.isBookmarked } : p)));
                      }}
                      className={`p-2 rounded-xl cursor-pointer ${
                        post.isBookmarked ? 'text-[#C94E83]' : 'text-[#8C6D7B] hover:bg-[#F7E8DC] dark:hover:bg-[#2C1422]'
                      }`}
                    >
                      <Bookmark className={`w-4 h-4 ${post.isBookmarked ? 'fill-current' : ''}`} />
                    </button>
                  </div>

                  {openCommentsPostId === post.id && (
                    <div className="pt-3 border-t border-[#321323]/8 dark:border-[#F7E8DC]/8 space-y-3">
                      {(commentsByPost[post.id] || []).map((c) => (
                        <div key={c.id} className="flex items-start gap-2.5 text-xs">
                          <AvatarView src={c.authorAvatar} name={c.authorName} size="xs" />
                          <div className="flex-1 p-2.5 rounded-2xl plush-felt-inset">
                            <p className="font-semibold">
                              {c.authorName} <span className="font-normal text-[#886173] dark:text-[#B994A6]">@{c.authorUsername}</span>
                            </p>
                            <p className="mt-0.5 text-[#321323] dark:text-[#F7E8DC]">{c.body}</p>
                          </div>
                        </div>
                      ))}
                      <form onSubmit={(e) => handleAddComment(e, post.id)} className="flex gap-2">
                        <input
                          value={commentDraft}
                          onChange={(e) => setCommentDraft(e.target.value)}
                          placeholder="Write a thoughtful reply..."
                          className="flex-1 rounded-full px-3.5 py-2 text-xs plush-felt-inset text-[#321323] dark:text-[#F7E8DC] outline-none"
                        />
                        <PlushButton type="submit" size="sm">
                          Reply
                        </PlushButton>
                      </form>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>

        {/* Right Discovery Rail */}
        <aside className="lg:col-span-4 space-y-5">
          <div className="plush-surface rounded-3xl p-5 space-y-4">
            <h3 className="font-display font-bold text-base">Rising Creators</h3>
            <div className="space-y-3">
              {risingCreators.map((creator) => (
                <div key={creator.id} className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <AvatarView src={creator.avatarUrl} name={creator.displayName} size="sm" verified={creator.verified} />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate">{creator.displayName}</p>
                      <p className="text-xs text-[#8C6D7B] truncate">@{creator.username}</p>
                    </div>
                  </div>
                  <PlushButton
                    size="sm"
                    variant={creator.isFollowing ? 'secondary' : 'primary'}
                    onClick={async () => {
                      const res = await api.followUser(creator.id);
                      setRisingCreators((prev) =>
                        prev.map((c) => (c.id === creator.id ? { ...c, isFollowing: res.following } : c))
                      );
                    }}
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    {creator.isFollowing ? 'Following' : 'Follow'}
                  </PlushButton>
                </div>
              ))}
            </div>
          </div>

          <div className="plush-panel rounded-3xl p-5 space-y-2">
            <h3 className="font-display font-bold text-sm">How PURLA Ranks Discovery</h3>
            <p className="text-xs text-[#684A58] dark:text-[#D4B7C3] leading-relaxed">
              Posts are ordered by conversation depth, recency, and your chosen interests. PURLA never sells hidden organic ranking boosts.
            </p>
          </div>
        </aside>
      </div>

      {sharePost && (
        <QrShareModal
          title={`Post by ${sharePost.authorName}`}
          subtitle={sharePost.body.slice(0, 70)}
          shareUrl={`${window.location.origin}/?post=${sharePost.id}`}
          onClose={() => setSharePost(null)}
        />
      )}

      {reportPost && (
        <ReportModal
          targetType="post"
          targetId={reportPost.id}
          targetLabel={reportPost.body.slice(0, 60)}
          onClose={() => setReportPost(null)}
        />
      )}
    </div>
  );
}
