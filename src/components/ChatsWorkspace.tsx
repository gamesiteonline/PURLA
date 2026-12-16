import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  BellOff,
  CheckSquare,
  Copy,
  Edit3,
  Info,
  MapPin,
  Mic,
  Paperclip,
  Phone,
  Pin,
  Plus,
  RefreshCw,
  Search,
  Send,
  Smile,
  Square,
  Trash2,
  UserPlus,
  Users,
  Video,
  X,
} from 'lucide-react';
import type { AttachmentRecord, ChatMessage, UserProfile } from '../../packages/shared-types';
import { PURLA_STICKERS, formatRelativeTime } from '../../packages/shared-utils';
import { usePurla } from '../context/PurlaContext';
import {
  AvatarView,
  PlushBadge,
  PlushButton,
  PlushCheckbox,
  PlushDialog,
  PlushEmojiPicker,
  PlushIconButton,
  PlushProgress,
  PlushSearchField,
  PlushSegmentedControl,
  PlushTextField,
  ReportModal,
} from './PlushPrimitives';
import { PlushMessageBubble } from './plush/PlushMessageBubble';
import { StoriesStrip } from './StoriesBarAndViewer';

function formatPreviewBody(body?: string | null) {
  if (!body) return 'Sent an attachment';
  const m = body.trim().match(/^\[STICKER:([a-z0-9_]+)\]$/i);
  if (m) {
    const stk = PURLA_STICKERS.find((s) => s.id === m[1]);
    return stk ? `Sticker · ${stk.label}` : 'Plush Sticker';
  }
  return body;
}

export function ChatsWorkspace() {
  const {
    api,
    token,
    user,
    conversations,
    selectedConversationId,
    setSelectedConversationId,
    messagesByConv,
    typingByConv,
    queuedMessages,
    isOnline,
    refreshCoreData,
    refreshMessages,
    sendMessage,
    retryQueuedMessage,
    sendTyping,
    startCall,
    showToast,
    t,
  } = usePurla();

  const [listFilter, setListFilter] = useState<'all' | 'unread' | 'groups' | 'archived'>('all');
  const [listSearch, setListSearch] = useState('');
  const [inChatSearchOpen, setInChatSearchOpen] = useState(false);
  const [inChatSearch, setInChatSearch] = useState('');
  const [infoDrawerOpen, setInfoDrawerOpen] = useState(false);

  // Multi-message selection state
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedMessageIds, setSelectedMessageIds] = useState<string[]>([]);

  // Composer state
  const [draft, setDraft] = useState('');
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
  const [editingMsg, setEditingMsg] = useState<ChatMessage | null>(null);
  const [forwardingMsg, setForwardingMsg] = useState<ChatMessage | null>(null);
  const [pendingAttachments, setPendingAttachments] = useState<AttachmentRecord[]>([]);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [recordingVoice, setRecordingVoice] = useState(false);
  const [recordingSec, setRecordingSec] = useState(0);
  const [showEmojiComposer, setShowEmojiComposer] = useState(false);

  // Modals
  const [newChatModal, setNewChatModal] = useState<'dm' | 'group' | null>(null);
  const [contactsList, setContactsList] = useState<UserProfile[]>([]);
  const [groupTitle, setGroupTitle] = useState('');
  const [groupDesc, setGroupDesc] = useState('');
  const [groupMemberIds, setGroupMemberIds] = useState<string[]>([]);
  const [reportTarget, setReportTarget] = useState<{ type: 'user' | 'message'; id: string; label: string } | null>(null);
  const [locationConsentOpen, setLocationConsentOpen] = useState(false);
  const [contactShareOpen, setContactShareOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const voiceChunksRef = useRef<Blob[]>([]);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const activeConv = useMemo(
    () => conversations.find((c) => c.id === selectedConversationId) || null,
    [conversations, selectedConversationId]
  );

  const activeMessages = useMemo(
    () => (selectedConversationId ? messagesByConv[selectedConversationId] || [] : []),
    [messagesByConv, selectedConversationId]
  );

  const activeQueued = useMemo(
    () => queuedMessages.filter((q) => q.conversationId === selectedConversationId),
    [queuedMessages, selectedConversationId]
  );

  useEffect(() => {
    setSelectionMode(false);
    setSelectedMessageIds([]);
    setShowEmojiComposer(false);
    if (selectedConversationId) {
      refreshMessages(selectedConversationId).catch(() => {});
    }
  }, [selectedConversationId, refreshMessages]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeMessages.length, activeQueued.length]);

  useEffect(() => {
    if (!recordingVoice) return;
    const id = setInterval(() => setRecordingSec((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [recordingVoice]);

  const filteredConversations = useMemo(() => {
    return conversations.filter((c) => {
      if (listFilter === 'archived' && !c.isArchived) return false;
      if (listFilter !== 'archived' && c.isArchived) return false;
      if (listFilter === 'unread' && c.unreadCount === 0) return false;
      if (listFilter === 'groups' && c.type !== 'group') return false;
      if (listSearch.trim()) {
        const q = listSearch.toLowerCase();
        return c.title.toLowerCase().includes(q) || (c.lastMessage?.body || '').toLowerCase().includes(q);
      }
      return true;
    });
  }, [conversations, listFilter, listSearch]);

  const visibleMessages = useMemo(() => {
    if (!inChatSearch.trim()) return activeMessages;
    const q = inChatSearch.toLowerCase();
    return activeMessages.filter((m) => m.body.toLowerCase().includes(q));
  }, [activeMessages, inChatSearch]);

  const pinnedMessages = useMemo(() => activeMessages.filter((m) => m.isPinned && !m.deletedAt), [activeMessages]);
  const starredMessages = useMemo(() => activeMessages.filter((m) => m.isStarred && !m.deletedAt), [activeMessages]);
  const sharedMedia = useMemo(() => activeMessages.flatMap((m) => m.attachments), [activeMessages]);

  const otherPeer = useMemo(() => {
    if (!activeConv || activeConv.type !== 'direct') return null;
    return activeConv.members.find((m) => m.userId !== user?.id) || null;
  }, [activeConv, user?.id]);

  const openNewModal = async (kind: 'dm' | 'group') => {
    setNewChatModal(kind);
    try {
      const res = await api.listContacts();
      const merged = [...res.contacts, ...res.suggested];
      setContactsList(merged);
    } catch {
      // ignore
    }
  };

  const handleStartDirectChat = async (targetId: string) => {
    try {
      const res = await api.createDirectConversation(targetId);
      await refreshCoreData();
      setSelectedConversationId(res.conversation.id);
      setNewChatModal(null);
    } catch (err: any) {
      showToast(err?.message || 'Unable to start conversation');
    }
  };

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (groupMemberIds.length === 0) {
      showToast('Select at least one member');
      return;
    }
    try {
      const res = await api.createGroupConversation({
        title: groupTitle,
        description: groupDesc,
        memberIds: groupMemberIds,
      });
      await refreshCoreData();
      setSelectedConversationId(res.conversation.id);
      setGroupTitle('');
      setGroupDesc('');
      setGroupMemberIds([]);
      setNewChatModal(null);
      showToast('Group created');
    } catch (err: any) {
      showToast(err?.message || 'Could not create group');
    }
  };

  const uploadFileWithProgress = (file: File, extraKind?: string): Promise<AttachmentRecord> => {
    return new Promise((resolve, reject) => {
      const form = new FormData();
      form.append('file', file);
      if (extraKind) form.append('kind', extraKind);
      if (extraKind === 'voice_note') form.append('durationSeconds', String(recordingSec));

      const xhr = new XMLHttpRequest();
      xhr.open('POST', '/api/media/upload');
      if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);
      xhr.upload.onprogress = (evt) => {
        if (evt.lengthComputable) {
          setUploadProgress(Math.round((evt.loaded / evt.total) * 100));
        }
      };
      xhr.onload = () => {
        setUploadProgress(null);
        if (xhr.status >= 200 && xhr.status < 300) {
          const parsed = JSON.parse(xhr.responseText);
          resolve(parsed.attachment);
        } else {
          let errMsg = 'Upload failed';
          try {
            errMsg = JSON.parse(xhr.responseText).error || errMsg;
          } catch {
            // ignore
          }
          reject(new Error(errMsg));
        }
      };
      xhr.onerror = () => {
        setUploadProgress(null);
        reject(new Error('Network error during upload'));
      };
      xhr.send(form);
    });
  };

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    try {
      const att = await uploadFileWithProgress(file);
      setPendingAttachments((prev) => [...prev, att]);
      showToast(`Attached ${file.name}`);
    } catch (err: any) {
      showToast(err?.message || 'Attachment upload failed');
    }
  };

  const handleToggleVoiceRecord = async () => {
    if (recordingVoice) {
      mediaRecorderRef.current?.stop();
      setRecordingVoice(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      voiceChunksRef.current = [];
      setRecordingSec(0);
      mr.ondataavailable = (ev) => {
        if (ev.data.size > 0) voiceChunksRef.current.push(ev.data);
      };
      mr.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(voiceChunksRef.current, { type: 'audio/webm' });
        const file = new File([blob], `voice-note-${Date.now()}.webm`, { type: 'audio/webm' });
        try {
          const att = await uploadFileWithProgress(file, 'voice_note');
          if (selectedConversationId) {
            await sendMessage({ conversationId: selectedConversationId, body: '', attachmentIds: [att.id] });
          }
        } catch (err: any) {
          showToast(err?.message || 'Voice note upload failed');
        }
      };
      mr.start();
      mediaRecorderRef.current = mr;
      setRecordingVoice(true);
    } catch {
      showToast('Microphone permission is required for voice notes');
    }
  };

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!selectedConversationId) return;

    if (editingMsg) {
      if (!draft.trim()) return;
      try {
        await api.editMessage(editingMsg.id, draft.trim());
        setEditingMsg(null);
        setDraft('');
        await refreshMessages(selectedConversationId);
      } catch (err: any) {
        showToast(err?.message || 'Failed to update message');
      }
      return;
    }

    if (!draft.trim() && pendingAttachments.length === 0) return;
    const text = draft;
    const attIds = pendingAttachments.map((a) => a.id);
    const repId = replyTo?.id || null;

    setDraft('');
    setPendingAttachments([]);
    setReplyTo(null);
    setShowEmojiComposer(false);
    sendTyping(selectedConversationId, false);

    await sendMessage({
      conversationId: selectedConversationId,
      body: text,
      replyToId: repId,
      attachmentIds: attIds,
    });
  };

  const handleSendSticker = async (stickerId: string) => {
    if (!selectedConversationId) return;
    setShowEmojiComposer(false);
    await sendMessage({
      conversationId: selectedConversationId,
      body: `[STICKER:${stickerId}]`,
      replyToId: replyTo?.id || null,
    });
    setReplyTo(null);
  };

  const handleDraftChange = (val: string) => {
    setDraft(val);
    if (!selectedConversationId) return;
    sendTyping(selectedConversationId, val.length > 0);
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => {
      if (selectedConversationId) sendTyping(selectedConversationId, false);
    }, 2200);
  };

  const handleShareLocation = () => {
    if (!selectedConversationId) return;
    if (!navigator.geolocation) {
      showToast('Geolocation is not supported in this browser');
      setLocationConsentOpen(false);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        setLocationConsentOpen(false);
        await sendMessage({
          conversationId: selectedConversationId,
          body: 'Shared current location',
          locationShare: {
            label: 'Current GPS coordinates',
            lat: Number(pos.coords.latitude.toFixed(5)),
            lng: Number(pos.coords.longitude.toFixed(5)),
          },
        });
      },
      () => {
        setLocationConsentOpen(false);
        showToast('Location permission denied');
      }
    );
  };

  const handleOpenContactShare = async () => {
    setContactShareOpen(true);
    try {
      const res = await api.listContacts();
      setContactsList([...res.contacts, ...res.suggested]);
    } catch {
      // ignore
    }
  };

  const handleForwardTo = async (targetConvId: string) => {
    if (!forwardingMsg) return;
    await sendMessage({
      conversationId: targetConvId,
      body: forwardingMsg.body,
      forwardedFrom: forwardingMsg.senderName,
    });
    setForwardingMsg(null);
    showToast('Message forwarded');
  };

  const handleBatchCopy = () => {
    const text = activeMessages
      .filter((m) => selectedMessageIds.includes(m.id))
      .map((m) => `${m.senderName}: ${formatPreviewBody(m.body)}`)
      .join('\n');
    if (text) {
      navigator.clipboard.writeText(text).catch(() => {});
      showToast(`Copied ${selectedMessageIds.length} message(s)`);
    }
    setSelectionMode(false);
    setSelectedMessageIds([]);
  };

  const handleBatchDelete = async () => {
    if (!activeConv) return;
    const ownIds = activeMessages
      .filter((m) => selectedMessageIds.includes(m.id) && m.senderId === user?.id)
      .map((m) => m.id);
    for (const id of ownIds) {
      await api.deleteMessage(id).catch(() => {});
    }
    await refreshMessages(activeConv.id);
    setSelectionMode(false);
    setSelectedMessageIds([]);
    showToast(ownIds.length > 0 ? `Deleted ${ownIds.length} message(s)` : 'Only your own messages can be deleted');
  };

  const typingNames = useMemo(() => {
    if (!activeConv) return [];
    const ids = typingByConv[activeConv.id] || [];
    return ids
      .map((id) => activeConv.members.find((m) => m.userId === id)?.displayName)
      .filter(Boolean) as string[];
  }, [activeConv, typingByConv]);

  return (
    <div className="flex-1 flex flex-col min-h-0">
      {/* Compact Stories Strip */}
      <StoriesStrip />

      <div className="flex-1 flex min-h-0">
        {/* Conversation List Column */}
        <aside
          className={`${
            selectedConversationId ? 'hidden md:flex' : 'flex'
          } relative w-full md:w-80 lg:w-[355px] shrink-0 flex-col border-r border-[#321323]/12 dark:border-[#F7E8DC]/10 plush-velvet-shell plush-nap`}
        >
          <div className="p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display font-bold text-lg text-[#321323] dark:text-[#F7E8DC]">Messages</h2>
              <div className="flex items-center gap-1.5">
                <PlushIconButton size="sm" variant="velvet" onClick={() => openNewModal('dm')} title="New direct message">
                  <Plus className="w-4 h-4" />
                </PlushIconButton>
                <PlushIconButton size="sm" variant="velvet" onClick={() => openNewModal('group')} title="Create group chat">
                  <Users className="w-4 h-4" />
                </PlushIconButton>
              </div>
            </div>

            <PlushSearchField value={listSearch} onChange={setListSearch} placeholder={t('chat.search')} />

            <PlushSegmentedControl
              className="w-full justify-between"
              value={listFilter}
              onChange={setListFilter}
              options={[
                { id: 'all', label: 'All' },
                { id: 'unread', label: 'Unread' },
                { id: 'groups', label: 'Groups' },
                { id: 'archived', label: 'Archive' },
              ]}
            />
          </div>

          <div className="flex-1 overflow-y-auto px-3 pb-20 space-y-2.5">
            {filteredConversations.length === 0 ? (
              <div className="p-6 text-center space-y-3">
                <img
                  src="/src/assets/images/purla_empty_chats_1797424308026.jpg"
                  alt="Embroidered felt envelope representing empty inbox"
                  referrerPolicy="no-referrer"
                  className="w-36 h-28 mx-auto rounded-2xl object-cover border border-[#321323]/10"
                />
                <p className="text-sm font-medium text-[#321323] dark:text-[#F7E8DC]">No conversations in this view</p>
                <PlushButton size="sm" onClick={() => openNewModal('dm')}>
                  Start a conversation
                </PlushButton>
              </div>
            ) : (
              filteredConversations.map((c) => {
                const peer = c.type === 'direct' ? c.members.find((m) => m.userId !== user?.id) : null;
                const active = c.id === selectedConversationId;
                return (
                  <button
                    key={c.id}
                    onClick={() => setSelectedConversationId(c.id)}
                    className={`w-full text-left px-3.5 py-3 rounded-2xl flex items-center gap-3 plush-btn cursor-pointer ${
                      active
                        ? 'plush-mat-secondary-velvet ring-2 ring-[#F18BA7]/75'
                        : 'plush-cushion opacity-95 hover:opacity-100'
                    }`}
                  >
                    <AvatarView src={c.avatarUrl} name={c.title} size="md" isOnline={Boolean(peer?.isOnline)} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display font-bold text-sm truncate">{c.title}</span>
                        <span className="text-[11px] font-mono-tabular opacity-75 shrink-0">
                          {formatRelativeTime(c.updatedAt)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 mt-0.5">
                        <span className="text-xs opacity-85 truncate">
                          {c.lastMessage
                            ? c.lastMessage.deletedAt
                              ? 'Deleted message'
                              : formatPreviewBody(c.lastMessage.body)
                            : c.type === 'group'
                              ? `${c.members.length} members`
                              : 'Say hello'}
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {c.isMuted && <BellOff className="w-3 h-3 opacity-70" />}
                          {c.unreadCount > 0 && <PlushBadge>{c.unreadCount}</PlushBadge>}
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Floating Plush Compose Cushion Button */}
          <PlushButton
            variant="fab"
            onClick={() => openNewModal('dm')}
            title="New message"
            aria-label="Compose new message"
            className="absolute bottom-5 right-5 shadow-2xl"
          >
            <Edit3 className="w-5 h-5" />
          </PlushButton>
        </aside>

        {/* Active Conversation Canvas */}
        <section className={`${selectedConversationId ? 'flex' : 'hidden md:flex'} flex-1 flex-col min-w-0 min-h-0`}>
          {!activeConv ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-4">
              <img
                src="/src/assets/images/purla_empty_chats_1797424308026.jpg"
                alt="Handcrafted felt envelope"
                referrerPolicy="no-referrer"
                className="w-52 h-40 rounded-3xl object-cover border border-[#321323]/10 shadow-sm"
              />
              <h3 className="font-display font-bold text-xl">{t('chat.emptyTitle')}</h3>
              <p className="text-sm text-[#684A58] dark:text-[#D4B7C3] max-w-sm">{t('chat.emptySubtitle')}</p>
              <PlushButton onClick={() => openNewModal('dm')}>New Conversation</PlushButton>
            </div>
          ) : (
            <>
              {/* Chat Header */}
              <header className="px-4 sm:px-6 py-3 border-b border-[#321323]/12 dark:border-[#F7E8DC]/10 plush-velvet-shell plush-nap flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <PlushButton
                    size="sm"
                    variant="secondary"
                    onClick={() => setSelectedConversationId(null)}
                    className="md:hidden"
                  >
                    Back
                  </PlushButton>
                  <AvatarView src={activeConv.avatarUrl} name={activeConv.title} size="sm" isOnline={Boolean(otherPeer?.isOnline)} />
                  <div className="min-w-0">
                    <h3 className="font-display font-bold text-sm sm:text-base truncate">{activeConv.title}</h3>
                    <p className="text-xs text-[#623D4E] dark:text-[#E3C7D3] truncate">
                      {typingNames.length > 0
                        ? `${typingNames.join(', ')} typing...`
                        : activeConv.type === 'group'
                          ? `${activeConv.members.length} members`
                          : otherPeer?.isOnline
                            ? 'Online'
                            : 'Offline'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {otherPeer && (
                    <>
                      <PlushIconButton
                        size="sm"
                        variant="velvet"
                        onClick={() =>
                          startCall({ id: otherPeer.userId, displayName: otherPeer.displayName, avatarUrl: otherPeer.avatarUrl }, 'voice')
                        }
                        title="Voice call"
                      >
                        <Phone className="w-4 h-4" />
                      </PlushIconButton>
                      <PlushIconButton
                        size="sm"
                        variant="velvet"
                        onClick={() =>
                          startCall({ id: otherPeer.userId, displayName: otherPeer.displayName, avatarUrl: otherPeer.avatarUrl }, 'video')
                        }
                        title="Video call"
                      >
                        <Video className="w-4 h-4" />
                      </PlushIconButton>
                    </>
                  )}
                  <PlushIconButton
                    size="sm"
                    variant="velvet"
                    active={selectionMode}
                    onClick={() => {
                      setSelectionMode((s) => !s);
                      setSelectedMessageIds([]);
                    }}
                    title="Select messages"
                  >
                    <CheckSquare className="w-4 h-4" />
                  </PlushIconButton>
                  <PlushIconButton
                    size="sm"
                    variant="velvet"
                    active={inChatSearchOpen}
                    onClick={() => setInChatSearchOpen(!inChatSearchOpen)}
                    title="Search messages"
                  >
                    <Search className="w-4 h-4" />
                  </PlushIconButton>
                  <PlushIconButton
                    size="sm"
                    variant="velvet"
                    active={activeConv.isMuted}
                    onClick={async () => {
                      await api.updateConversationSettings(activeConv.id, { isMuted: !activeConv.isMuted });
                      refreshCoreData();
                    }}
                    title={activeConv.isMuted ? 'Unmute conversation' : 'Mute conversation'}
                  >
                    <BellOff className="w-4 h-4" />
                  </PlushIconButton>
                  <PlushIconButton
                    size="sm"
                    variant="velvet"
                    active={activeConv.isArchived}
                    onClick={async () => {
                      await api.updateConversationSettings(activeConv.id, { isArchived: !activeConv.isArchived });
                      refreshCoreData();
                      showToast(activeConv.isArchived ? 'Unarchived conversation' : 'Conversation archived');
                    }}
                    title={activeConv.isArchived ? 'Unarchive' : 'Archive'}
                  >
                    <Archive className="w-4 h-4" />
                  </PlushIconButton>
                  <PlushIconButton
                    size="sm"
                    variant="velvet"
                    active={infoDrawerOpen}
                    onClick={() => setInfoDrawerOpen(!infoDrawerOpen)}
                    title="Conversation details"
                  >
                    <Info className="w-4 h-4" />
                  </PlushIconButton>
                </div>
              </header>

              {/* Multi-Select Batch Action Bar */}
              {selectionMode && (
                <div className="px-4 py-2.5 plush-mat-secondary-velvet flex items-center justify-between gap-3 text-xs">
                  <span className="font-semibold">
                    {selectedMessageIds.length} message{selectedMessageIds.length === 1 ? '' : 's'} selected
                  </span>
                  <div className="flex items-center gap-2">
                    <PlushButton size="sm" variant="champagne" disabled={selectedMessageIds.length === 0} onClick={handleBatchCopy}>
                      <Copy className="w-3.5 h-3.5" /> Copy
                    </PlushButton>
                    <PlushButton size="sm" variant="danger" disabled={selectedMessageIds.length === 0} onClick={handleBatchDelete}>
                      <Trash2 className="w-3.5 h-3.5" /> Delete
                    </PlushButton>
                    <PlushButton
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setSelectionMode(false);
                        setSelectedMessageIds([]);
                      }}
                    >
                      Done
                    </PlushButton>
                  </div>
                </div>
              )}

              {/* In-chat Search Bar */}
              {inChatSearchOpen && (
                <div className="px-4 py-2 border-b border-[#321323]/10 flex items-center gap-2 plush-velvet-shell">
                  <PlushSearchField
                    className="flex-1"
                    value={inChatSearch}
                    onChange={setInChatSearch}
                    placeholder="Filter messages in this thread..."
                  />
                  <PlushButton
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setInChatSearch('');
                      setInChatSearchOpen(false);
                    }}
                  >
                    Close
                  </PlushButton>
                </div>
              )}

              {/* Pinned Message Banner */}
              {pinnedMessages.length > 0 && (
                <div className="px-4 py-2 plush-cushion border-b border-[#321323]/8 flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2 truncate">
                    <Pin className="w-3.5 h-3.5 text-[#DF6698] shrink-0" />
                    <span className="font-medium truncate">
                      Pinned: {formatPreviewBody(pinnedMessages[pinnedMessages.length - 1].body)}
                    </span>
                  </div>
                </div>
              )}

              {/* Offline Banner */}
              {!isOnline && (
                <div className="px-4 py-2 bg-[#C97B2B]/15 text-[#8A4E10] dark:text-[#F7E8DC] text-xs font-medium">
                  {t('chat.offlineNotice')}
                </div>
              )}

              {/* Messages Stream (Diamond-Quilted Fabric Canvas) */}
              <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-3.5 plush-stitch">
                {visibleMessages.map((msg) => {
                  const mine = msg.senderId === user?.id;
                  const isSelected = selectedMessageIds.includes(msg.id);
                  return (
                    <PlushMessageBubble
                      key={msg.id}
                      msg={msg}
                      mine={mine}
                      isGroup={activeConv.type === 'group'}
                      selectionMode={selectionMode}
                      selected={isSelected}
                      onToggleSelect={() =>
                        setSelectedMessageIds((prev) =>
                          isSelected ? prev.filter((id) => id !== msg.id) : [...prev, msg.id]
                        )
                      }
                      onReact={(tokenVal) => api.reactMessage(msg.id, tokenVal).then(() => refreshMessages(activeConv.id))}
                      onReply={() => setReplyTo(msg)}
                      onForward={() => setForwardingMsg(msg)}
                      onCopy={() => {
                        navigator.clipboard.writeText(formatPreviewBody(msg.body));
                        showToast('Message copied');
                      }}
                      onToggleStar={() => api.toggleStarMessage(msg.id).then(() => refreshMessages(activeConv.id))}
                      onTogglePin={() => api.togglePinMessage(msg.id).then(() => refreshMessages(activeConv.id))}
                      onEdit={() => {
                        setEditingMsg(msg);
                        setDraft(msg.body);
                      }}
                      onDelete={() => api.deleteMessage(msg.id).then(() => refreshMessages(activeConv.id))}
                    />
                  );
                })}

                {/* Offline Queued / Failed Outbox Items */}
                {activeQueued.map((q) => (
                  <div key={q.clientTempId} className="flex flex-col items-end">
                    <div className="max-w-[75%] rounded-3xl px-4 py-2.5 text-sm plush-mat-secondary-velvet">
                      <p>{formatPreviewBody(q.body)}</p>
                      <div className="mt-1 flex items-center gap-2 text-[11px]">
                        <span>{q.status === 'retrying' ? 'Retrying...' : 'Failed / Queued offline'}</span>
                        <button
                          onClick={() => retryQueuedMessage(q.clientTempId)}
                          className="underline inline-flex items-center gap-1 cursor-pointer"
                        >
                          <RefreshCw className="w-3 h-3" /> Retry
                        </button>
                      </div>
                    </div>
                  </div>
                ))}

                <div ref={messagesEndRef} />
              </div>

              {/* Composer Area */}
              <footer className="p-3 sm:p-4 border-t border-[#321323]/12 dark:border-[#F7E8DC]/10 plush-velvet-shell plush-nap space-y-2.5">
                {uploadProgress !== null && (
                  <PlushProgress value={uploadProgress} label="Uploading attachment..." />
                )}

                {pendingAttachments.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {pendingAttachments.map((att) => (
                      <div key={att.id} className="flex items-center gap-2 px-3 py-1.5 rounded-full plush-cushion text-xs">
                        <span className="truncate max-w-[160px] font-medium">{att.fileName}</span>
                        <button
                          type="button"
                          onClick={() => setPendingAttachments((prev) => prev.filter((a) => a.id !== att.id))}
                          className="cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {(replyTo || editingMsg) && (
                  <div className="flex items-center justify-between px-3.5 py-2 rounded-2xl plush-stitch text-xs">
                    <div className="truncate">
                      <span className="font-semibold text-[#F18BA7]">
                        {editingMsg ? 'Editing message: ' : `Replying to ${replyTo?.senderName}: `}
                      </span>
                      <span>{formatPreviewBody((editingMsg || replyTo)?.body)}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setReplyTo(null);
                        setEditingMsg(null);
                        if (editingMsg) setDraft('');
                      }}
                      className="cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {showEmojiComposer && (
                  <PlushEmojiPicker
                    onSelectEmoji={(item) => setDraft((d) => d + item.token)}
                    onSelectSticker={(stk) => handleSendSticker(stk.id)}
                  />
                )}

                <form onSubmit={handleSend} className="flex items-center gap-2">
                  <input ref={fileInputRef} type="file" className="hidden" onChange={handleFilePick} />
                  <PlushIconButton
                    type="button"
                    size="sm"
                    variant="velvet"
                    onClick={() => fileInputRef.current?.click()}
                    title="Attach image, video, audio, or document"
                  >
                    <Paperclip className="w-4 h-4" />
                  </PlushIconButton>
                  <PlushIconButton
                    type="button"
                    size="sm"
                    variant="velvet"
                    className="hidden sm:inline-flex"
                    onClick={() => setLocationConsentOpen(true)}
                    title="Share location (with explicit consent)"
                  >
                    <MapPin className="w-4 h-4" />
                  </PlushIconButton>
                  <PlushIconButton
                    type="button"
                    size="sm"
                    variant="velvet"
                    className="hidden sm:inline-flex"
                    onClick={handleOpenContactShare}
                    title="Share a contact"
                  >
                    <UserPlus className="w-4 h-4" />
                  </PlushIconButton>
                  <PlushIconButton
                    type="button"
                    size="sm"
                    variant="velvet"
                    active={showEmojiComposer}
                    onClick={() => setShowEmojiComposer((s) => !s)}
                    title="Plush emojis & sticker packs"
                  >
                    <Smile className="w-4 h-4" />
                  </PlushIconButton>

                  <input
                    value={draft}
                    onChange={(e) => handleDraftChange(e.target.value)}
                    placeholder={t('chat.typeMessage')}
                    className="flex-1 rounded-full px-4 py-2.5 text-sm plush-felt-inset text-[#321323] dark:text-[#F7E8DC] placeholder:text-[#886173] dark:placeholder:text-[#B994A6] outline-none"
                  />

                  <PlushIconButton
                    type="button"
                    size="sm"
                    variant={recordingVoice ? 'danger' : 'velvet'}
                    onClick={handleToggleVoiceRecord}
                    title={recordingVoice ? 'Stop and send voice note' : 'Record voice note'}
                    className={recordingVoice ? 'w-auto px-3 gap-1.5' : ''}
                  >
                    {recordingVoice ? (
                      <>
                        <Square className="w-3.5 h-3.5 fill-current" />
                        <span className="text-xs font-mono-tabular">{recordingSec}s</span>
                      </>
                    ) : (
                      <Mic className="w-4 h-4" />
                    )}
                  </PlushIconButton>

                  <PlushButton type="submit" size="md" aria-label="Send message">
                    <Send className="w-4 h-4" />
                    <span className="hidden sm:inline">Send</span>
                  </PlushButton>
                </form>
              </footer>
            </>
          )}
        </section>

        {/* Contextual Information Drawer */}
        {infoDrawerOpen && activeConv && (
          <aside className="hidden lg:flex w-80 shrink-0 flex-col border-l border-[#321323]/12 dark:border-[#F7E8DC]/10 plush-velvet-shell plush-nap overflow-y-auto p-5 space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base">Conversation Info</h3>
              <PlushIconButton size="sm" variant="velvet" onClick={() => setInfoDrawerOpen(false)}>
                <X className="w-4 h-4" />
              </PlushIconButton>
            </div>

            <div className="flex flex-col items-center text-center gap-2 pb-4 border-b border-[#321323]/10 dark:border-[#F7E8DC]/10">
              <AvatarView src={activeConv.avatarUrl} name={activeConv.title} size="lg" embroidered />
              <h4 className="font-display font-bold text-base">{activeConv.title}</h4>
              {activeConv.description && <p className="text-xs text-[#684A58] dark:text-[#D4B7C3]">{activeConv.description}</p>}
              {activeConv.inviteCode && (
                <p className="text-xs font-mono-tabular text-[#DF6698]">Invite code: {activeConv.inviteCode}</p>
              )}
            </div>

            {activeConv.type === 'group' && (
              <div className="space-y-2">
                <h4 className="text-xs font-semibold text-[#8C6D7B]">Members ({activeConv.members.length})</h4>
                <div className="space-y-2">
                  {activeConv.members.map((m) => (
                    <div key={m.userId} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <AvatarView src={m.avatarUrl} name={m.displayName} size="xs" isOnline={m.isOnline} />
                        <span>{m.displayName}</span>
                      </div>
                      <span className="text-[#8C6D7B] capitalize">{m.role}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-2">
              <h4 className="text-xs font-semibold text-[#8C6D7B]">Starred Messages ({starredMessages.length})</h4>
              {starredMessages.length === 0 ? (
                <p className="text-xs text-[#8C6D7B]">No starred messages yet.</p>
              ) : (
                <div className="space-y-2">
                  {starredMessages.map((sm) => (
                    <div key={sm.id} className="p-2.5 rounded-2xl plush-felt-inset text-xs">
                      <p className="font-semibold">{sm.senderName}</p>
                      <p className="text-[#684A58] dark:text-[#D4B7C3] line-clamp-2">{formatPreviewBody(sm.body)}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <h4 className="text-xs font-semibold text-[#8C6D7B]">Shared Media ({sharedMedia.length})</h4>
              {sharedMedia.length === 0 ? (
                <p className="text-xs text-[#8C6D7B]">No attachments shared in this thread.</p>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  {sharedMedia.map((att) => (
                    <a
                      key={att.id}
                      href={att.url}
                      target="_blank"
                      rel="noreferrer"
                      className="p-2 rounded-xl plush-felt-inset text-[11px] truncate block"
                    >
                      {att.fileName}
                    </a>
                  ))}
                </div>
              )}
            </div>

            {otherPeer && (
              <div className="pt-3 border-t border-[#321323]/10 dark:border-[#F7E8DC]/10 flex flex-col gap-2">
                <PlushButton
                  variant="velvet"
                  size="sm"
                  onClick={async () => {
                    await api.blockUser(otherPeer.userId);
                    showToast(`Updated block status for ${otherPeer.displayName}`);
                    refreshCoreData();
                  }}
                >
                  Block / Unblock {otherPeer.displayName}
                </PlushButton>
                <PlushButton
                  variant="danger"
                  size="sm"
                  onClick={() => setReportTarget({ type: 'user', id: otherPeer.userId, label: otherPeer.displayName })}
                >
                  Report Conversation
                </PlushButton>
              </div>
            )}
          </aside>
        )}
      </div>

      {/* New DM / Group Modal */}
      <PlushDialog
        open={Boolean(newChatModal)}
        onClose={() => setNewChatModal(null)}
        title={newChatModal === 'dm' ? 'Start Direct Conversation' : 'Create Plush Group'}
        material="velvet"
      >
        {newChatModal === 'dm' ? (
          <div className="max-h-72 overflow-y-auto space-y-1.5">
            {contactsList.map((u) => (
              <button
                key={u.id}
                onClick={() => handleStartDirectChat(u.id)}
                className="w-full p-2.5 rounded-2xl plush-cushion plush-btn flex items-center justify-between cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <AvatarView src={u.avatarUrl} name={u.displayName} size="sm" isOnline={u.isOnline} />
                  <div className="text-left">
                    <p className="text-sm font-semibold">{u.displayName}</p>
                    <p className="text-xs opacity-75">@{u.username}</p>
                  </div>
                </div>
                <span className="text-xs text-[#DF6698] font-semibold">Message</span>
              </button>
            ))}
          </div>
        ) : (
          <form onSubmit={handleCreateGroup} className="space-y-3">
            <PlushTextField
              required
              value={groupTitle}
              onChange={(e) => setGroupTitle(e.target.value)}
              placeholder="Group name (e.g. Weekend Knit Club)"
            />
            <PlushTextField
              value={groupDesc}
              onChange={(e) => setGroupDesc(e.target.value)}
              placeholder="Description (optional)"
            />
            <div className="max-h-48 overflow-y-auto space-y-2 p-2 rounded-2xl plush-felt-inset">
              {contactsList.map((u) => {
                const checked = groupMemberIds.includes(u.id);
                return (
                  <PlushCheckbox
                    key={u.id}
                    checked={checked}
                    onChange={() =>
                      setGroupMemberIds((prev) => (checked ? prev.filter((id) => id !== u.id) : [...prev, u.id]))
                    }
                    label={u.displayName}
                    subtitle={`@${u.username}`}
                    className="w-full p-1.5"
                  />
                );
              })}
            </div>
            <PlushButton type="submit" className="w-full">
              Create Group
            </PlushButton>
          </form>
        )}
      </PlushDialog>

      {/* Forward Message Modal */}
      <PlushDialog open={Boolean(forwardingMsg)} onClose={() => setForwardingMsg(null)} title="Forward message to" material="velvet">
        <div className="space-y-2 max-h-64 overflow-y-auto">
          {conversations.map((c) => (
            <button
              key={c.id}
              onClick={() => handleForwardTo(c.id)}
              className="w-full p-2.5 rounded-2xl plush-cushion plush-btn flex items-center gap-3 text-left cursor-pointer"
            >
              <AvatarView src={c.avatarUrl} name={c.title} size="sm" />
              <span className="text-sm font-semibold">{c.title}</span>
            </button>
          ))}
        </div>
      </PlushDialog>

      {/* Location Consent Modal */}
      <PlushDialog
        open={locationConsentOpen}
        onClose={() => setLocationConsentOpen(false)}
        title="Share Current Location?"
        material="satin"
      >
        <p className="text-xs opacity-85">
          PURLA never collects your exact location in the background. Confirming will read your device location once and send it to{' '}
          {activeConv?.title}.
        </p>
        <div className="flex justify-end gap-2">
          <PlushButton variant="secondary" onClick={() => setLocationConsentOpen(false)}>
            Cancel
          </PlushButton>
          <PlushButton onClick={handleShareLocation}>Share Once</PlushButton>
        </div>
      </PlushDialog>

      {/* Contact Share Modal */}
      <PlushDialog
        open={contactShareOpen}
        onClose={() => setContactShareOpen(false)}
        title="Share Contact Card"
        material="velvet"
      >
        <div className="max-h-64 overflow-y-auto space-y-2">
          {contactsList.map((u) => (
            <button
              key={u.id}
              onClick={async () => {
                if (!selectedConversationId) return;
                setContactShareOpen(false);
                await sendMessage({
                  conversationId: selectedConversationId,
                  body: `Shared contact: ${u.displayName}`,
                  contactShare: { userId: u.id, displayName: u.displayName, username: u.username },
                });
              }}
              className="w-full p-2.5 rounded-2xl plush-cushion plush-btn flex items-center gap-3 text-left cursor-pointer"
            >
              <AvatarView src={u.avatarUrl} name={u.displayName} size="sm" />
              <div>
                <p className="text-sm font-semibold">{u.displayName}</p>
                <p className="text-xs opacity-75">@{u.username}</p>
              </div>
            </button>
          ))}
        </div>
      </PlushDialog>

      {reportTarget && (
        <ReportModal
          targetType={reportTarget.type}
          targetId={reportTarget.id}
          targetLabel={reportTarget.label}
          onClose={() => setReportTarget(null)}
        />
      )}
    </div>
  );
}
