import React, { useState } from 'react';
import { Bell, CheckCheck, Search, Trash2, X } from 'lucide-react';
import { formatRelativeTime } from '../../packages/shared-utils';
import { usePurla } from '../context/PurlaContext';
import { AvatarView, PlushButton } from './PlushPrimitives';

export function GlobalSearchModal({ onClose }: { onClose: () => void }) {
  const { api, setActiveNav, setSelectedConversationId, refreshCoreData } = usePurla();
  const [query, setQuery] = useState('');
  const [recent, setRecent] = useState<string[]>(['velvet', 'privacy', 'maya']);
  const [results, setResults] = useState<Awaited<ReturnType<typeof api.globalSearch>> | null>(null);
  const [loading, setLoading] = useState(false);

  const runSearch = async (q: string) => {
    setQuery(q);
    if (!q.trim()) {
      setResults(null);
      return;
    }
    setLoading(true);
    try {
      const res = await api.globalSearch(q);
      setResults(res);
      setRecent((prev) => Array.from(new Set([q.trim(), ...prev])).slice(0, 6));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-start justify-center p-4 pt-16" role="dialog" aria-modal="true">
      <div className="plush-surface rounded-3xl max-w-2xl w-full overflow-hidden">
        <div className="p-4 border-b border-[#321323]/12 dark:border-[#F7E8DC]/10 plush-velvet-shell plush-nap flex items-center gap-3">
          <Search className="w-5 h-5 text-[#DF6698]" />
          <input
            autoFocus
            value={query}
            onChange={(e) => runSearch(e.target.value)}
            placeholder="Search people, authorized messages, posts, communities, channels..."
            className="flex-1 rounded-full px-3.5 py-2 plush-felt-inset text-sm outline-none"
          />
          <button onClick={onClose} className="p-2 rounded-full plush-cushion cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 max-h-[68vh] overflow-y-auto space-y-5">
          {!results && recent.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-[#8C6D7B]">
                <span>Recent searches</span>
                <button onClick={() => setRecent([])} className="inline-flex items-center gap-1 hover:text-[#C93B52] cursor-pointer">
                  <Trash2 className="w-3 h-3" /> Clear history
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {recent.map((r) => (
                  <button
                    key={r}
                    onClick={() => runSearch(r)}
                    className="px-3 py-1.5 rounded-xl bg-[#F7E8DC] dark:bg-[#2C1422] text-xs font-medium cursor-pointer"
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>
          )}

          {loading && <p className="text-xs text-[#8C6D7B]">Searching...</p>}

          {results && (
            <div className="space-y-5">
              {results.users.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold text-[#8C6D7B]">People ({results.users.length})</h4>
                  {results.users.map((u) => (
                    <button
                      key={u.id}
                      onClick={async () => {
                        const conv = await api.createDirectConversation(u.id);
                        await refreshCoreData();
                        setSelectedConversationId(conv.conversation.id);
                        setActiveNav('chats');
                        onClose();
                      }}
                      className="w-full p-2.5 rounded-2xl hover:bg-[#FAF5F1] dark:hover:bg-[#2C1422] flex items-center gap-3 text-left cursor-pointer"
                    >
                      <AvatarView src={u.avatarUrl} name={u.displayName} size="sm" />
                      <div>
                        <p className="text-sm font-semibold">{u.displayName}</p>
                        <p className="text-xs text-[#8C6D7B]">@{u.username}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {results.messages.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold text-[#8C6D7B]">Your Messages ({results.messages.length})</h4>
                  {results.messages.map((m) => (
                    <button
                      key={m.id}
                      onClick={() => {
                        setSelectedConversationId(m.conversationId);
                        setActiveNav('chats');
                        onClose();
                      }}
                      className="w-full p-2.5 rounded-2xl bg-[#FAF5F1] dark:bg-[#160A11] text-left text-xs space-y-0.5 cursor-pointer"
                    >
                      <p className="font-semibold">{m.senderName}</p>
                      <p className="text-[#684A58] dark:text-[#D4B7C3]">{m.body}</p>
                    </button>
                  ))}
                </div>
              )}

              {results.communities.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold text-[#8C6D7B]">Communities ({results.communities.length})</h4>
                  {results.communities.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => {
                        setActiveNav('communities');
                        onClose();
                      }}
                      className="w-full p-2.5 rounded-2xl hover:bg-[#FAF5F1] dark:hover:bg-[#2C1422] text-left text-xs cursor-pointer"
                    >
                      <p className="font-semibold text-sm">{c.name}</p>
                      <p className="text-[#684A58] dark:text-[#D4B7C3]">{c.description}</p>
                    </button>
                  ))}
                </div>
              )}

              {results.channels.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold text-[#8C6D7B]">Channels ({results.channels.length})</h4>
                  {results.channels.map((ch) => (
                    <button
                      key={ch.id}
                      onClick={() => {
                        setActiveNav('channels');
                        onClose();
                      }}
                      className="w-full p-2.5 rounded-2xl hover:bg-[#FAF5F1] dark:hover:bg-[#2C1422] text-left text-xs cursor-pointer"
                    >
                      <p className="font-semibold text-sm">{ch.name}</p>
                      <p className="text-[#684A58] dark:text-[#D4B7C3]">{ch.description}</p>
                    </button>
                  ))}
                </div>
              )}

              {results.posts.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold text-[#8C6D7B]">Posts ({results.posts.length})</h4>
                  {results.posts.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => {
                        setActiveNav('feed');
                        onClose();
                      }}
                      className="w-full p-2.5 rounded-2xl bg-[#FAF5F1] dark:bg-[#160A11] text-left text-xs cursor-pointer"
                    >
                      <p className="font-semibold">{p.authorName}</p>
                      <p className="text-[#684A58] dark:text-[#D4B7C3] line-clamp-2">{p.body}</p>
                    </button>
                  ))}
                </div>
              )}

              {results.users.length === 0 &&
                results.messages.length === 0 &&
                results.posts.length === 0 &&
                results.communities.length === 0 &&
                results.channels.length === 0 && (
                  <p className="text-sm text-center text-[#8C6D7B] py-4">No matching items found.</p>
                )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function NotificationsDrawer({ onClose }: { onClose: () => void }) {
  const { notifications, markAllNotificationsRead, setActiveNav } = usePurla();

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex justify-end" role="dialog" aria-modal="true">
      <div className="w-full max-w-md plush-velvet-shell plush-nap h-full shadow-2xl border-l border-[#321323]/12 dark:border-[#F7E8DC]/12 flex flex-col">
        <div className="p-5 border-b border-[#321323]/12 dark:border-[#F7E8DC]/10 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-[#DF6698]" />
            <h3 className="font-display font-bold text-lg">Notifications</h3>
          </div>
          <div className="flex items-center gap-2">
            <PlushButton size="sm" variant="secondary" onClick={markAllNotificationsRead}>
              <CheckCheck className="w-3.5 h-3.5" /> Read all
            </PlushButton>
            <button onClick={onClose} className="p-2 rounded-full plush-cushion cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
          {notifications.length === 0 ? (
            <p className="p-8 text-center text-sm text-[#886173] dark:text-[#B994A6]">All caught up.</p>
          ) : (
            notifications.map((n) => (
              <button
                key={n.id}
                onClick={() => {
                  if (n.linkView === 'chats' || n.linkView === 'feed' || n.linkView === 'communities' || n.linkView === 'calls' || n.linkView === 'contacts' || n.linkView === 'settings') {
                    setActiveNav(n.linkView);
                  }
                  onClose();
                }}
                className={`w-full text-left p-4 rounded-2xl plush-cushion plush-btn space-y-1 cursor-pointer ${
                  !n.isRead ? 'ring-1 ring-[#DF6698]/60' : 'opacity-90'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display font-semibold text-sm">{n.title}</span>
                  <span className="text-[11px] font-mono-tabular text-[#8C6D7B]">{formatRelativeTime(n.createdAt)}</span>
                </div>
                <p className="text-xs text-[#684A58] dark:text-[#D4B7C3]">{n.body}</p>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
