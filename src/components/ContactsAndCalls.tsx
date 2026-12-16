import React, { useEffect, useState } from 'react';
import { MessageSquare, Phone, PhoneIncoming, PhoneMissed, PhoneOutgoing, QrCode, ShieldOff, UserCheck, UserPlus, Video } from 'lucide-react';
import type { UserProfile } from '../../packages/shared-types';
import { formatCallDuration, formatRelativeTime } from '../../packages/shared-utils';
import { usePurla } from '../context/PurlaContext';
import { AvatarView, PlushButton, PlushCard, PlushIconButton, QrShareModal } from './PlushPrimitives';

export function ContactsAndCalls({ mode }: { mode: 'contacts' | 'calls' }) {
  const { api, user, calls, startCall, setActiveNav, setSelectedConversationId, refreshCoreData, showToast } = usePurla();
  const [contacts, setContacts] = useState<UserProfile[]>([]);
  const [suggested, setSuggested] = useState<UserProfile[]>([]);
  const [blocked, setBlocked] = useState<UserProfile[]>([]);
  const [qrUser, setQrUser] = useState<UserProfile | null>(null);

  const loadContacts = async () => {
    try {
      const res = await api.listContacts();
      setContacts(res.contacts);
      setSuggested(res.suggested);
      setBlocked(res.blocked);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadContacts();
  }, []);

  const openChatWith = async (targetId: string) => {
    try {
      const res = await api.createDirectConversation(targetId);
      await refreshCoreData();
      setSelectedConversationId(res.conversation.id);
      setActiveNav('chats');
    } catch (err: any) {
      showToast(err?.message || 'Cannot open chat');
    }
  };

  if (mode === 'calls') {
    return (
      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6">
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display font-bold text-2xl">Voice & Video Calls</h2>
              <p className="text-sm text-[#684A58] dark:text-[#D4B7C3]">
                Real-time WebRTC peer-to-peer calling with immersive plush voice & video controls.
              </p>
            </div>
          </div>

          <PlushCard material="velvet" className="p-5 space-y-3">
            <h3 className="font-display font-bold text-base">Quick Call a Contact</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {contacts.map((c) => (
                <div key={c.id} className="p-3 rounded-2xl plush-stitch flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <AvatarView src={c.avatarUrl} name={c.displayName} size="sm" isOnline={c.isOnline} />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate">{c.displayName}</p>
                      <p className="text-xs text-[#886173] dark:text-[#B994A6] truncate">@{c.username}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <PlushIconButton
                      size="sm"
                      variant="velvet"
                      onClick={() => startCall({ id: c.id, displayName: c.displayName, avatarUrl: c.avatarUrl }, 'voice')}
                      title="Voice call"
                    >
                      <Phone className="w-4 h-4" />
                    </PlushIconButton>
                    <PlushIconButton
                      size="sm"
                      variant="fur"
                      onClick={() => startCall({ id: c.id, displayName: c.displayName, avatarUrl: c.avatarUrl }, 'video')}
                      title="Video call"
                    >
                      <Video className="w-4 h-4" />
                    </PlushIconButton>
                  </div>
                </div>
              ))}
            </div>
          </PlushCard>

          <PlushCard material="velvet" className="p-5 space-y-3">
            <h3 className="font-display font-bold text-base">Call History</h3>
            {calls.length === 0 ? (
              <p className="text-xs text-[#8C6D7B]">No recent calls logged yet.</p>
            ) : (
              <div className="divide-y divide-[#321323]/8 dark:divide-[#F7E8DC]/8">
                {calls.map((call) => {
                  const isOutgoing = call.callerId === user?.id;
                  const peerName = isOutgoing ? call.calleeName : call.callerName;
                  const peerAvatar = isOutgoing ? call.calleeAvatar : call.callerAvatar;
                  const peerId = isOutgoing ? call.calleeId : call.callerId;
                  return (
                    <div key={call.id} className="py-3 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <AvatarView src={peerAvatar} name={peerName} size="sm" />
                        <div>
                          <p className="text-sm font-semibold">{peerName}</p>
                          <p className="text-xs text-[#8C6D7B] inline-flex items-center gap-1.5">
                            {call.status === 'missed' ? (
                              <PhoneMissed className="w-3.5 h-3.5 text-[#E54D67]" />
                            ) : isOutgoing ? (
                              <PhoneOutgoing className="w-3.5 h-3.5 text-[#3CD070]" />
                            ) : (
                              <PhoneIncoming className="w-3.5 h-3.5 text-[#DF6698]" />
                            )}
                            <span className="capitalize">{call.callType}</span>
                            <span>·</span>
                            <span className="font-mono-tabular">
                              {call.durationSeconds > 0 ? formatCallDuration(call.durationSeconds) : call.status}
                            </span>
                            <span>·</span>
                            <span>{formatRelativeTime(call.startedAt)}</span>
                          </p>
                        </div>
                      </div>
                      <PlushButton
                        size="sm"
                        variant="champagne"
                        onClick={() => startCall({ id: peerId, displayName: peerName, avatarUrl: peerAvatar }, call.callType)}
                      >
                        Call back
                      </PlushButton>
                    </div>
                  );
                })}
              </div>
            )}
          </PlushCard>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display font-bold text-2xl">Contacts & Connections</h2>
            <p className="text-sm text-[#684A58] dark:text-[#D4B7C3]">
              Manage your trusted contacts, follows, QR profile sharing, and blocked accounts.
            </p>
          </div>
          {user && (
            <PlushButton variant="champagne" onClick={() => setQrUser(user)}>
              <QrCode className="w-4 h-4" /> My Profile QR
            </PlushButton>
          )}
        </div>

        <PlushCard material="velvet" className="p-5 space-y-4">
          <h3 className="font-display font-bold text-base">Your Contacts ({contacts.length})</h3>
          {contacts.length === 0 ? (
            <p className="text-xs text-[#8C6D7B]">Add people below to build your contact list.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {contacts.map((c) => (
                <div key={c.id} className="p-3.5 rounded-2xl plush-stitch flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <AvatarView src={c.avatarUrl} name={c.displayName} size="md" isOnline={c.isOnline} verified={c.verified} />
                    <div className="min-w-0">
                      <p className="text-sm font-bold truncate">{c.displayName}</p>
                      <p className="text-xs text-[#886173] dark:text-[#B994A6] truncate">
                        @{c.username} · {c.occupation || 'Member'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <PlushIconButton size="sm" variant="velvet" onClick={() => openChatWith(c.id)} title="Message">
                      <MessageSquare className="w-4 h-4" />
                    </PlushIconButton>
                    <PlushIconButton
                      size="sm"
                      variant="velvet"
                      onClick={() => startCall({ id: c.id, displayName: c.displayName, avatarUrl: c.avatarUrl }, 'voice')}
                      title="Call"
                    >
                      <Phone className="w-4 h-4" />
                    </PlushIconButton>
                    <PlushIconButton size="sm" variant="champagne" onClick={() => setQrUser(c)} title="QR code">
                      <QrCode className="w-4 h-4" />
                    </PlushIconButton>
                  </div>
                </div>
              ))}
            </div>
          )}
        </PlushCard>

        <PlushCard material="velvet" className="p-5 space-y-4">
          <h3 className="font-display font-bold text-base">People You May Know</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {suggested.map((s) => (
              <div key={s.id} className="p-3.5 rounded-2xl plush-felt-inset flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <AvatarView src={s.avatarUrl} name={s.displayName} size="md" verified={s.verified} />
                  <div className="min-w-0">
                    <p className="text-sm font-bold truncate">{s.displayName}</p>
                    <p className="text-xs text-[#8C6D7B] truncate">@{s.username}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <PlushButton
                    size="sm"
                    variant="velvet"
                    onClick={async () => {
                      await api.addContact(s.id);
                      loadContacts();
                      showToast(`Added ${s.displayName} to contacts`);
                    }}
                  >
                    <UserCheck className="w-3.5 h-3.5" /> Add
                  </PlushButton>
                  <PlushButton
                    size="sm"
                    onClick={async () => {
                      await api.followUser(s.id);
                      loadContacts();
                    }}
                  >
                    <UserPlus className="w-3.5 h-3.5" /> {s.isFollowing ? 'Following' : 'Follow'}
                  </PlushButton>
                </div>
              </div>
            ))}
          </div>
        </PlushCard>

        {blocked.length > 0 && (
          <PlushCard material="velvet" className="p-5 space-y-3">
            <h3 className="font-display font-bold text-base">Blocked Accounts ({blocked.length})</h3>
            <div className="space-y-2">
              {blocked.map((b) => (
                <div key={b.id} className="flex items-center justify-between text-sm">
                  <span>
                    {b.displayName} <span className="text-xs text-[#8C6D7B]">@{b.username}</span>
                  </span>
                  <PlushButton
                    size="sm"
                    variant="secondary"
                    onClick={async () => {
                      await api.blockUser(b.id);
                      loadContacts();
                      showToast(`Unblocked ${b.displayName}`);
                    }}
                  >
                    <ShieldOff className="w-3.5 h-3.5" /> Unblock
                  </PlushButton>
                </div>
              ))}
            </div>
          </PlushCard>
        )}
      </div>

      {qrUser && (
        <QrShareModal
          title={qrUser.displayName}
          subtitle={`@${qrUser.username} on PURLA`}
          shareUrl={`${window.location.origin}/?profile=${qrUser.username}`}
          onClose={() => setQrUser(null)}
        />
      )}
    </div>
  );
}
