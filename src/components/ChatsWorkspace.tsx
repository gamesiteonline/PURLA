import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  BellOff,
  Check,
  CheckCheck,
  Copy,
  Edit3,
  FileText,
  Forward,
  Info,
  MapPin,
  Mic,
  Paperclip,
  Phone,
  Pin,
  Plus,
  RefreshCw,
  Reply,
  Search,
  Send,
  Smile,
  Square,
  Star,
  Trash2,
  UserPlus,
  Users,
  Video,
  X,
} from 'lucide-react';
import type { AttachmentRecord, ChatMessage, UserProfile } from '../../packages/shared-types';
import { formatBytes, formatRelativeTime } from '../../packages/shared-utils';
import { usePurla } from '../context/PurlaContext';
import { AvatarView, PlushButton, ReportModal } from './PlushPrimitives';
import { StoriesStrip } from './StoriesBarAndViewer';

const QUICK_EMOJIS = ['💜', '✨', '👍', '😊', '🎉', '🙏'];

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

  // Composer state
  const [draft, setDraft] = useState('');
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
  const [editingMsg, setEditingMsg] = useState<ChatMessage | null>(null);
  const [forwardingMsg, setForwardingMsg] = useState<ChatMessage | null>(null);
  const [pendingAttachments, setPendingAttachments] = useState<AttachmentRecord[]>([]);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [recordingVoice, setRecordingVoice] = useState(false);
  const [recordingSec, setRecordingSec] = useState(0);
  const [emojiMenuMsgId, setEmojiMenuMsgId] = useState<string | null>(null);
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
    sendTyping(selectedConversationId, false);

    await sendMessage({
      conversationId: selectedConversationId,
      body: text,
      replyToId: repId,
      attachmentIds: attIds,
    });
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
          } relative w-full md:w-80 lg:w-[350px] shrink-0 flex-col border-r border-[#321323]/12 dark:border-[#F7E8DC]/10 plush-velvet-shell plush-nap`}
        >
          <div className="p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display font-bold text-lg text-[#321323] dark:text-[#F7E8DC]">Messages</h2>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => openNewModal('dm')}
                  title="New direct message"
                  className="p-2 rounded-full plush-cushion text-[#321323] dark:text-[#F7E8DC] plush-btn cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
                <button
                  onClick={() => openNewModal('group')}
                  title="Create group chat"
                  className="p-2 rounded-full plush-cushion text-[#321323] dark:text-[#F7E8DC] plush-btn cursor-pointer"
                >
                  <Users className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="relative plush-felt-inset rounded-full px-3.5 py-2 flex items-center gap-2">
              <Search className="w-4 h-4 text-[#8C6D7B] shrink-0" />
              <input
                value={listSearch}
                onChange={(e) => setListSearch(e.target.value)}
                placeholder={t('chat.search')}
                className="w-full bg-transparent text-xs text-[#321323] dark:text-[#F7E8DC] placeholder:text-[#8C6D7B] outline-none"
              />
            </div>

            <div className="flex items-center gap-1 p-1 rounded-2xl plush-felt-inset">
              {(['all', 'unread', 'groups', 'archived'] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setListFilter(tab)}
                  className={`flex-1 py-1.5 text-xs font-semibold rounded-xl capitalize transition-all cursor-pointer whitespace-nowrap ${
                    listFilter === tab
                      ? 'plush-cushion text-[#321323] dark:text-[#F7E8DC]'
                      : 'text-[#623D4E] dark:text-[#B994A6]'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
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
                        ? 'plush-cushion ring-2 ring-[#C94E83]/60'
                        : 'plush-cushion opacity-95 hover:opacity-100'
                    }`}
                  >
                    <AvatarView src={c.avatarUrl} name={c.title} size="md" isOnline={Boolean(peer?.isOnline)} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display font-bold text-sm truncate text-[#321323] dark:text-[#F7E8DC]">
                          {c.title}
                        </span>
                        <span className="text-[11px] font-mono-tabular text-[#886173] dark:text-[#B994A6] shrink-0">
                          {formatRelativeTime(c.updatedAt)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 mt-0.5">
                        <span className="text-xs text-[#623D4E] dark:text-[#E3C7D3] truncate">
                          {c.lastMessage
                            ? c.lastMessage.deletedAt
                              ? 'Deleted message'
                              : c.lastMessage.body || 'Sent an attachment'
                            : c.type === 'group'
                            ? `${c.members.length} members`
                            : 'Say hello'}
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {c.isMuted && <BellOff className="w-3 h-3 text-[#886173] dark:text-[#B994A6]" />}
                          {c.unreadCount > 0 && (
                            <span className="min-w-[22px] h-[22px] px-1.5 rounded-full plush-medallion text-[11px] font-mono-tabular font-bold inline-flex items-center justify-center">
                              {c.unreadCount}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Floating Plush Compose Cushion Button */}
          <button
            onClick={() => openNewModal('dm')}
            title="New message"
            aria-label="Compose new message"
            className="absolute bottom-5 right-5 w-12 h-12 rounded-full plush-medallion plush-btn flex items-center justify-center cursor-pointer"
          >
            <Edit3 className="w-5 h-5" />
          </button>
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
                  <button
                    onClick={() => setSelectedConversationId(null)}
                    className="md:hidden px-3 py-1.5 rounded-full plush-cushion text-xs font-semibold cursor-pointer"
                  >
                    Back
                  </button>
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
                      <button
                        onClick={() =>
                          startCall({ id: otherPeer.userId, displayName: otherPeer.displayName, avatarUrl: otherPeer.avatarUrl }, 'voice')
                        }
                        title="Voice call"
                        className="p-2 rounded-full plush-cushion plush-btn text-[#321323] dark:text-[#F7E8DC] cursor-pointer"
                      >
                        <Phone className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() =>
                          startCall({ id: otherPeer.userId, displayName: otherPeer.displayName, avatarUrl: otherPeer.avatarUrl }, 'video')
                        }
                        title="Video call"
                        className="p-2 rounded-full plush-cushion plush-btn text-[#321323] dark:text-[#F7E8DC] cursor-pointer"
                      >
                        <Video className="w-4 h-4" />
                      </button>
                    </>
                  )}
                  <button
                    onClick={() => setInChatSearchOpen(!inChatSearchOpen)}
                    title="Search messages"
                    className="p-2 rounded-full plush-cushion plush-btn text-[#321323] dark:text-[#F7E8DC] cursor-pointer"
                  >
                    <Search className="w-4 h-4" />
                  </button>
                  <button
                    onClick={async () => {
                      await api.updateConversationSettings(activeConv.id, { isMuted: !activeConv.isMuted });
                      refreshCoreData();
                    }}
                    title={activeConv.isMuted ? 'Unmute conversation' : 'Mute conversation'}
                    className="p-2 rounded-full plush-cushion plush-btn text-[#321323] dark:text-[#F7E8DC] cursor-pointer"
                  >
                    <BellOff className={`w-4 h-4 ${activeConv.isMuted ? 'text-[#C94E83]' : ''}`} />
                  </button>
                  <button
                    onClick={async () => {
                      await api.updateConversationSettings(activeConv.id, { isArchived: !activeConv.isArchived });
                      refreshCoreData();
                      showToast(activeConv.isArchived ? 'Unarchived conversation' : 'Conversation archived');
                    }}
                    title={activeConv.isArchived ? 'Unarchive' : 'Archive'}
                    className="p-2 rounded-full plush-cushion plush-btn text-[#321323] dark:text-[#F7E8DC] cursor-pointer"
                  >
                    <Archive className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setInfoDrawerOpen(!infoDrawerOpen)}
                    title="Conversation details"
                    className={`p-2 rounded-full plush-btn cursor-pointer ${
                      infoDrawerOpen ? 'plush-medallion' : 'plush-cushion text-[#321323] dark:text-[#F7E8DC]'
                    }`}
                  >
                    <Info className="w-4 h-4" />
                  </button>
                </div>
              </header>

              {/* In-chat Search Bar */}
              {inChatSearchOpen && (
                <div className="px-4 py-2 plush-felt-inset border-b border-[#321323]/10 flex items-center gap-2">
                  <Search className="w-4 h-4 text-[#886173] dark:text-[#B994A6]" />
                  <input
                    value={inChatSearch}
                    onChange={(e) => setInChatSearch(e.target.value)}
                    placeholder="Filter messages in this thread..."
                    className="flex-1 bg-transparent text-xs outline-none"
                  />
                  <button onClick={() => { setInChatSearch(''); setInChatSearchOpen(false); }} className="text-xs text-[#623D4E] dark:text-[#E3C7D3]">
                    Close
                  </button>
                </div>
              )}

              {/* Pinned Message Banner */}
              {pinnedMessages.length > 0 && (
                <div className="px-4 py-2 plush-cushion border-b border-[#321323]/8 flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2 truncate">
                    <Pin className="w-3.5 h-3.5 text-[#DF6698] shrink-0" />
                    <span className="font-medium truncate">
                      Pinned: {pinnedMessages[pinnedMessages.length - 1].body}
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

              {/* Messages Stream */}
              <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-3 plush-stitch">
                {visibleMessages.map((msg) => {
                  const mine = msg.senderId === user?.id;
                  return (
                    <div key={msg.id} className={`group flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                      {activeConv.type === 'group' && !mine && (
                        <span className="text-[11px] font-medium text-[#8C6D7B] mb-1 ml-1">{msg.senderName}</span>
                      )}

                      <div
                        className={`relative max-w-[82%] sm:max-w-[68%] rounded-3xl px-4 py-2.5 text-sm ${
                          mine
                            ? 'plush-bubble-out rounded-br-md'
                            : 'plush-bubble-in rounded-bl-md'
                        }`}
                      >
                        {msg.forwardedFrom && (
                          <p className={`text-[11px] italic mb-1 ${mine ? 'text-white/80' : 'text-[#8C6D7B]'}`}>
                            Forwarded from {msg.forwardedFrom}
                          </p>
                        )}

                        {msg.replyToPreview && (
                          <div
                            className={`mb-2 px-2.5 py-1.5 rounded-xl text-xs ${
                              mine ? 'bg-black/15 text-white/90' : 'bg-white/60 dark:bg-black/20 text-[#684A58] dark:text-[#D4B7C3]'
                            }`}
                          >
                            <p className="font-semibold">{msg.replyToPreview.senderName}</p>
                            <p className="truncate">{msg.replyToPreview.body}</p>
                          </div>
                        )}

                        {msg.attachments.map((att) => (
                          <div key={att.id} className="mb-2">
                            {att.kind === 'image' ? (
                              <img
                                src={att.url}
                                alt={att.fileName}
                                referrerPolicy="no-referrer"
                                className="rounded-xl max-h-64 object-cover border border-black/10"
                              />
                            ) : att.kind === 'video' ? (
                              <video src={att.url} controls className="rounded-xl max-h-64 w-full" />
                            ) : att.kind === 'audio' || att.kind === 'voice_note' ? (
                              <div className="space-y-1">
                                <span className="text-[11px] opacity-80 block">
                                  {att.kind === 'voice_note' ? 'Voice note' : att.fileName}
                                </span>
                                <audio src={att.url} controls className="max-w-full h-9" />
                              </div>
                            ) : (
                              <a
                                href={att.url}
                                download={att.fileName}
                                className={`flex items-center gap-2 p-2.5 rounded-xl text-xs ${
                                  mine ? 'bg-black/15 text-white' : 'bg-white/70 dark:bg-black/25 text-[#321323] dark:text-[#F7E8DC]'
                                }`}
                              >
                                <FileText className="w-4 h-4 shrink-0" />
                                <span className="truncate">{att.fileName}</span>
                                <span className="font-mono-tabular opacity-75 shrink-0">{formatBytes(att.sizeBytes)}</span>
                              </a>
                            )}
                          </div>
                        ))}

                        {msg.locationShare && (
                          <div
                            className={`mb-1.5 p-2.5 rounded-xl text-xs flex items-center gap-2 ${
                              mine ? 'bg-black/15' : 'bg-white/70 dark:bg-black/25'
                            }`}
                          >
                            <MapPin className="w-4 h-4 shrink-0" />
                            <div>
                              <p className="font-medium">{msg.locationShare.label}</p>
                              <p className="font-mono-tabular text-[11px] opacity-80">
                                {msg.locationShare.lat}, {msg.locationShare.lng}
                              </p>
                            </div>
                          </div>
                        )}

                        {msg.contactShare && (
                          <div
                            className={`mb-1.5 p-2.5 rounded-xl text-xs flex items-center gap-2 ${
                              mine ? 'bg-black/15' : 'bg-white/70 dark:bg-black/25'
                            }`}
                          >
                            <UserPlus className="w-4 h-4 shrink-0" />
                            <div>
                              <p className="font-medium">{msg.contactShare.displayName}</p>
                              <p className="opacity-80">@{msg.contactShare.username}</p>
                            </div>
                          </div>
                        )}

                        {msg.body && <p className="whitespace-pre-wrap break-words leading-relaxed">{msg.body}</p>}

                        <div className={`mt-1 flex items-center justify-end gap-1.5 text-[10px] font-mono-tabular ${mine ? 'text-white/80' : 'text-[#8C6D7B]'}`}>
                          {msg.isStarred && <Star className="w-2.5 h-2.5 fill-current" />}
                          {msg.isPinned && <Pin className="w-2.5 h-2.5" />}
                          {msg.editedAt && <span>Edited</span>}
                          <span>{new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                          {mine && (
                            <span title={`Status: ${msg.status}`}>
                              {msg.status === 'read' ? (
                                <CheckCheck className="w-3.5 h-3.5 text-[#F7E8DC]" />
                              ) : msg.status === 'delivered' ? (
                                <CheckCheck className="w-3.5 h-3.5 opacity-75" />
                              ) : (
                                <Check className="w-3.5 h-3.5 opacity-75" />
                              )}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Reactions row */}
                      {msg.reactions.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1">
                          {msg.reactions.map((rx) => (
                            <button
                              key={rx.emoji}
                              onClick={() => api.reactMessage(msg.id, rx.emoji).then(() => refreshMessages(activeConv.id))}
                              className={`px-2 py-0.5 rounded-full text-xs border cursor-pointer ${
                                rx.userReacted
                                  ? 'bg-[#C94E83]/15 border-[#C94E83] text-[#C94E83]'
                                  : 'bg-white dark:bg-[#210F19] border-[#321323]/12 dark:border-[#F7E8DC]/15'
                              }`}
                            >
                              {rx.emoji} <span className="font-mono-tabular">{rx.count}</span>
                            </button>
                          ))}
                        </div>
                      )}

                      {/* Hover action bar */}
                      {!msg.deletedAt && (
                        <div className="opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity flex items-center gap-1 mt-1 text-[#684A58] dark:text-[#D4B7C3]">
                          <button onClick={() => setEmojiMenuMsgId(emojiMenuMsgId === msg.id ? null : msg.id)} title="React" className="p-1 rounded hover:bg-[#321323]/8 cursor-pointer">
                            <Smile className="w-3.5 h-3.5" />
                          </button>
                          <button onClick={() => setReplyTo(msg)} title="Reply" className="p-1 rounded hover:bg-[#321323]/8 cursor-pointer">
                            <Reply className="w-3.5 h-3.5" />
                          </button>
                          <button onClick={() => setForwardingMsg(msg)} title="Forward" className="p-1 rounded hover:bg-[#321323]/8 cursor-pointer">
                            <Forward className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => {
                              navigator.clipboard.writeText(msg.body);
                              showToast('Message copied');
                            }}
                            title="Copy"
                            className="p-1 rounded hover:bg-[#321323]/8 cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => api.toggleStarMessage(msg.id).then(() => refreshMessages(activeConv.id))}
                            title="Star"
                            className="p-1 rounded hover:bg-[#321323]/8 cursor-pointer"
                          >
                            <Star className={`w-3.5 h-3.5 ${msg.isStarred ? 'text-[#C94E83] fill-current' : ''}`} />
                          </button>
                          <button
                            onClick={() => api.togglePinMessage(msg.id).then(() => refreshMessages(activeConv.id))}
                            title="Pin"
                            className="p-1 rounded hover:bg-[#321323]/8 cursor-pointer"
                          >
                            <Pin className="w-3.5 h-3.5" />
                          </button>
                          {mine && (
                            <>
                              <button
                                onClick={() => {
                                  setEditingMsg(msg);
                                  setDraft(msg.body);
                                }}
                                title="Edit"
                                className="p-1 rounded hover:bg-[#321323]/8 cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => api.deleteMessage(msg.id).then(() => refreshMessages(activeConv.id))}
                                title="Delete"
                                className="p-1 rounded hover:bg-[#C93B52]/10 text-[#C93B52] cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      )}

                      {emojiMenuMsgId === msg.id && (
                        <div className="mt-1 p-1.5 rounded-2xl plush-surface flex items-center gap-1">
                          {QUICK_EMOJIS.map((em) => (
                            <button
                              key={em}
                              onClick={() => {
                                api.reactMessage(msg.id, em).then(() => refreshMessages(activeConv.id));
                                setEmojiMenuMsgId(null);
                              }}
                              className="px-1.5 py-1 rounded-lg hover:bg-[#F7E8DC] dark:hover:bg-[#2C1422] text-sm cursor-pointer"
                            >
                              {em}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}

                {/* Offline Queued / Failed Outbox Items */}
                {activeQueued.map((q) => (
                  <div key={q.clientTempId} className="flex flex-col items-end">
                    <div className="max-w-[75%] rounded-2xl px-4 py-2.5 text-sm bg-[#C94E83]/70 text-white">
                      <p>{q.body}</p>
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
              <footer className="p-3 sm:p-4 border-t border-[#321323]/12 dark:border-[#F7E8DC]/10 plush-velvet-shell plush-nap space-y-2">
                {uploadProgress !== null && (
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span>Uploading attachment...</span>
                      <span className="font-mono-tabular">{uploadProgress}%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#F2EAE4] dark:bg-[#2C1422] overflow-hidden">
                      <div className="h-full bg-[#C94E83] transition-all" style={{ width: `${uploadProgress}%` }} />
                    </div>
                  </div>
                )}

                {pendingAttachments.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {pendingAttachments.map((att) => (
                      <div key={att.id} className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#F7E8DC] dark:bg-[#2C1422] text-xs">
                        <span className="truncate max-w-[160px]">{att.fileName}</span>
                        <button onClick={() => setPendingAttachments((prev) => prev.filter((a) => a.id !== att.id))}>
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {(replyTo || editingMsg) && (
                  <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#F7E8DC] dark:bg-[#2C1422] text-xs">
                    <div className="truncate">
                      <span className="font-semibold text-[#C94E83]">
                        {editingMsg ? 'Editing message: ' : `Replying to ${replyTo?.senderName}: `}
                      </span>
                      <span>{(editingMsg || replyTo)?.body}</span>
                    </div>
                    <button
                      onClick={() => {
                        setReplyTo(null);
                        setEditingMsg(null);
                        if (editingMsg) setDraft('');
                      }}
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {showEmojiComposer && (
                  <div className="flex items-center gap-2 px-2 py-1.5 rounded-xl bg-[#FAF5F1] dark:bg-[#160A11] border border-[#321323]/10">
                    {['💜', '✨', '🧵', '🌸', '☕', '😊', '👍', '🎧', '📌', '🎉'].map((em) => (
                      <button
                        key={em}
                        type="button"
                        onClick={() => setDraft((d) => d + em)}
                        className="p-1.5 rounded-lg hover:bg-[#F7E8DC] dark:hover:bg-[#2C1422] cursor-pointer"
                      >
                        {em}
                      </button>
                    ))}
                  </div>
                )}

                <form onSubmit={handleSend} className="flex items-center gap-2">
                  <input ref={fileInputRef} type="file" className="hidden" onChange={handleFilePick} />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    title="Attach image, video, audio, or document"
                    className="p-2.5 rounded-xl hover:bg-[#F7E8DC] dark:hover:bg-[#2C1422] text-[#684A58] dark:text-[#D4B7C3] cursor-pointer"
                  >
                    <Paperclip className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setLocationConsentOpen(true)}
                    title="Share location (with explicit consent)"
                    className="hidden sm:inline-flex p-2.5 rounded-xl hover:bg-[#F7E8DC] dark:hover:bg-[#2C1422] text-[#684A58] dark:text-[#D4B7C3] cursor-pointer"
                  >
                    <MapPin className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleOpenContactShare}
                    title="Share a contact"
                    className="hidden sm:inline-flex p-2.5 rounded-xl hover:bg-[#F7E8DC] dark:hover:bg-[#2C1422] text-[#684A58] dark:text-[#D4B7C3] cursor-pointer"
                  >
                    <UserPlus className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowEmojiComposer(!showEmojiComposer)}
                    title="Emoji"
                    className="p-2.5 rounded-xl hover:bg-[#F7E8DC] dark:hover:bg-[#2C1422] text-[#684A58] dark:text-[#D4B7C3] cursor-pointer"
                  >
                    <Smile className="w-4 h-4" />
                  </button>

                  <input
                    value={draft}
                    onChange={(e) => handleDraftChange(e.target.value)}
                    placeholder={t('chat.typeMessage')}
                    className="flex-1 rounded-full px-4 py-2.5 text-sm plush-felt-inset text-[#321323] dark:text-[#F7E8DC] placeholder:text-[#886173] dark:placeholder:text-[#B994A6] outline-none"
                  />

                  <button
                    type="button"
                    onClick={handleToggleVoiceRecord}
                    title={recordingVoice ? 'Stop and send voice note' : 'Record voice note'}
                    className={`p-2.5 rounded-xl cursor-pointer inline-flex items-center gap-1.5 ${
                      recordingVoice
                        ? 'bg-[#C93B52] text-white'
                        : 'hover:bg-[#F7E8DC] dark:hover:bg-[#2C1422] text-[#684A58] dark:text-[#D4B7C3]'
                    }`}
                  >
                    {recordingVoice ? (
                      <>
                        <Square className="w-3.5 h-3.5 fill-current" />
                        <span className="text-xs font-mono-tabular">{recordingSec}s</span>
                      </>
                    ) : (
                      <Mic className="w-4 h-4" />
                    )}
                  </button>

                  <PlushButton type="submit" size="md" aria-label="Send message">
                    <Send className="w-4 h-4" />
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
              <button onClick={() => setInfoDrawerOpen(false)} className="p-1.5 rounded-full plush-cushion cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col items-center text-center gap-2 pb-4 border-b border-[#321323]/10 dark:border-[#F7E8DC]/10">
              <AvatarView src={activeConv.avatarUrl} name={activeConv.title} size="lg" />
              <h4 className="font-display font-bold text-base">{activeConv.title}</h4>
              {activeConv.description && <p className="text-xs text-[#684A58] dark:text-[#D4B7C3]">{activeConv.description}</p>}
              {activeConv.inviteCode && (
                <p className="text-xs font-mono-tabular text-[#A95778]">Invite code: {activeConv.inviteCode}</p>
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
                    <div key={sm.id} className="p-2.5 rounded-xl plush-felt-inset text-[#321323] dark:text-[#F7E8DC] outline-none text-xs">
                      <p className="font-semibold">{sm.senderName}</p>
                      <p className="text-[#684A58] dark:text-[#D4B7C3] line-clamp-2">{sm.body}</p>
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
                      className="p-2 rounded-xl plush-felt-inset text-[#321323] dark:text-[#F7E8DC] outline-none text-[11px] truncate block border border-[#321323]/8"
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
                  variant="secondary"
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
                  variant="ghost"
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
      {newChatModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="plush-surface rounded-3xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-lg">
                {newChatModal === 'dm' ? 'Start Direct Conversation' : 'Create Plush Group'}
              </h3>
              <button onClick={() => setNewChatModal(null)} className="p-1.5 rounded-lg hover:bg-[#321323]/8">
                <X className="w-4 h-4" />
              </button>
            </div>

            {newChatModal === 'dm' ? (
              <div className="max-h-72 overflow-y-auto divide-y divide-[#321323]/8">
                {contactsList.map((u) => (
                  <button
                    key={u.id}
                    onClick={() => handleStartDirectChat(u.id)}
                    className="w-full py-2.5 flex items-center justify-between hover:bg-[#FAF5F1] dark:hover:bg-[#2C1422] px-2 rounded-xl cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <AvatarView src={u.avatarUrl} name={u.displayName} size="sm" isOnline={u.isOnline} />
                      <div className="text-left">
                        <p className="text-sm font-semibold">{u.displayName}</p>
                        <p className="text-xs text-[#8C6D7B]">@{u.username}</p>
                      </div>
                    </div>
                    <span className="text-xs text-[#C94E83] font-medium">Message</span>
                  </button>
                ))}
              </div>
            ) : (
              <form onSubmit={handleCreateGroup} className="space-y-3">
                <input
                  required
                  value={groupTitle}
                  onChange={(e) => setGroupTitle(e.target.value)}
                  placeholder="Group name (e.g. Weekend Knit Club)"
                  className="w-full rounded-xl px-3.5 py-2 text-sm plush-felt-inset text-[#321323] dark:text-[#F7E8DC] outline-none border border-[#321323]/15"
                />
                <input
                  value={groupDesc}
                  onChange={(e) => setGroupDesc(e.target.value)}
                  placeholder="Description (optional)"
                  className="w-full rounded-xl px-3.5 py-2 text-sm plush-felt-inset text-[#321323] dark:text-[#F7E8DC] outline-none border border-[#321323]/15"
                />
                <div className="max-h-44 overflow-y-auto space-y-1.5">
                  {contactsList.map((u) => {
                    const checked = groupMemberIds.includes(u.id);
                    return (
                      <label key={u.id} className="flex items-center gap-2.5 p-2 rounded-xl hover:bg-[#FAF5F1] dark:hover:bg-[#2C1422] cursor-pointer text-sm">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setGroupMemberIds((prev) =>
                              checked ? prev.filter((id) => id !== u.id) : [...prev, u.id]
                            )
                          }
                        />
                        <span>{u.displayName}</span>
                        <span className="text-xs text-[#8C6D7B]">@{u.username}</span>
                      </label>
                    );
                  })}
                </div>
                <PlushButton type="submit" className="w-full">
                  Create Group
                </PlushButton>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Forward Message Modal */}
      {forwardingMsg && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="plush-surface rounded-3xl max-w-sm w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base">Forward message to</h3>
              <button onClick={() => setForwardingMsg(null)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-1.5 max-h-64 overflow-y-auto">
              {conversations.map((c) => (
                <button
                  key={c.id}
                  onClick={() => handleForwardTo(c.id)}
                  className="w-full p-2.5 rounded-xl flex items-center gap-3 hover:bg-[#F7E8DC] dark:hover:bg-[#2C1422] text-left cursor-pointer"
                >
                  <AvatarView src={c.avatarUrl} name={c.title} size="sm" />
                  <span className="text-sm font-medium">{c.title}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Location Consent Modal */}
      {locationConsentOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="plush-surface rounded-3xl max-w-sm w-full p-6 space-y-4">
            <h3 className="font-display font-bold text-lg">Share Current Location?</h3>
            <p className="text-xs text-[#684A58] dark:text-[#D4B7C3]">
              PURLA never collects your exact location in the background. Confirming will read your device location once and send it to {activeConv?.title}.
            </p>
            <div className="flex justify-end gap-2">
              <PlushButton variant="secondary" onClick={() => setLocationConsentOpen(false)}>
                Cancel
              </PlushButton>
              <PlushButton onClick={handleShareLocation}>Share Once</PlushButton>
            </div>
          </div>
        </div>
      )}

      {/* Contact Share Modal */}
      {contactShareOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="plush-surface rounded-3xl max-w-sm w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base">Share Contact Card</h3>
              <button onClick={() => setContactShareOpen(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="max-h-60 overflow-y-auto space-y-1.5">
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
                  className="w-full p-2.5 rounded-xl flex items-center gap-3 hover:bg-[#F7E8DC] dark:hover:bg-[#2C1422] text-left cursor-pointer"
                >
                  <AvatarView src={u.avatarUrl} name={u.displayName} size="sm" />
                  <div>
                    <p className="text-sm font-medium">{u.displayName}</p>
                    <p className="text-xs text-[#8C6D7B]">@{u.username}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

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
