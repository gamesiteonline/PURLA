import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { PurlaApiClient } from '../../packages/api-client';
import type {
  AccountPreferences,
  CallRecord,
  ChatMessage,
  ConversationSummary,
  LanguageCode,
  NotificationItem,
  PrivacySettings,
  UserProfile,
} from '../../packages/shared-types';
import { t as translateKey } from '../../packages/shared-utils';

export type MainNavSection =
  | 'chats'
  | 'feed'
  | 'explore'
  | 'communities'
  | 'channels'
  | 'contacts'
  | 'calls'
  | 'settings';

export interface ActiveCallState {
  peerId: string;
  peerName: string;
  peerAvatar: string | null;
  callType: 'voice' | 'video';
  direction: 'outgoing' | 'incoming';
  status: 'ringing' | 'connecting' | 'active' | 'reconnecting' | 'missed';
  startedAtMs: number | null;
  muted: boolean;
  speakerMuted: boolean;
  cameraOff: boolean;
  facingMode: 'user' | 'environment';
  incomingOffer?: RTCSessionDescriptionInit;
}

export interface QueuedOutboundMessage {
  clientTempId: string;
  conversationId: string;
  body: string;
  replyToId?: string | null;
  createdAt: string;
  status: 'failed' | 'retrying';
}

interface PurlaContextValue {
  api: PurlaApiClient;
  token: string | null;
  user: UserProfile | null;
  privacy: PrivacySettings | null;
  preferences: AccountPreferences | null;
  theme: 'light' | 'dark';
  plushTexture: boolean;
  language: LanguageCode;
  isOnline: boolean;
  wsConnected: boolean;
  activeNav: MainNavSection;
  setActiveNav: (nav: MainNavSection) => void;
  conversations: ConversationSummary[];
  selectedConversationId: string | null;
  setSelectedConversationId: (id: string | null) => void;
  messagesByConv: Record<string, ChatMessage[]>;
  typingByConv: Record<string, string[]>;
  queuedMessages: QueuedOutboundMessage[];
  notifications: NotificationItem[];
  unreadNotifications: number;
  calls: CallRecord[];
  activeCall: ActiveCallState | null;
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
  toastMessage: string | null;
  showToast: (msg: string) => void;
  t: (key: string) => string;
  completeAuth: (token: string, user: UserProfile, privacy: PrivacySettings, preferences: AccountPreferences) => void;
  logout: () => Promise<void>;
  refreshCoreData: () => Promise<void>;
  refreshMessages: (conversationId: string) => Promise<void>;
  sendMessage: (payload: {
    conversationId: string;
    body: string;
    replyToId?: string | null;
    forwardedFrom?: string | null;
    attachmentIds?: string[];
    locationShare?: { label: string; lat: number; lng: number } | null;
    contactShare?: { userId: string; displayName: string; username: string } | null;
  }) => Promise<void>;
  retryQueuedMessage: (tempId: string) => Promise<void>;
  sendTyping: (conversationId: string, isTyping: boolean) => void;
  toggleTheme: () => Promise<void>;
  updatePreferencesState: (patch: Partial<AccountPreferences>) => Promise<void>;
  updatePrivacyState: (patch: Partial<PrivacySettings>) => Promise<void>;
  setUser: React.Dispatch<React.SetStateAction<UserProfile | null>>;
  startCall: (peer: { id: string; displayName: string; avatarUrl: string | null }, callType: 'voice' | 'video') => Promise<void>;
  acceptIncomingCall: () => Promise<void>;
  rejectIncomingCall: () => void;
  endCall: () => Promise<void>;
  toggleCallMute: () => void;
  toggleCallSpeaker: () => void;
  toggleCallCamera: () => void;
  flipCallCamera: () => Promise<void>;
  openCallPeerChat: () => Promise<void>;
  dismissMissedCall: () => void;
  markAllNotificationsRead: () => Promise<void>;
}

const PurlaContext = createContext<PurlaContextValue | null>(null);

export function PurlaProvider({ children }: { children: React.ReactNode }) {
  // Bearer token strictly held in React memory (never localStorage/sessionStorage)
  const [token, setToken] = useState<string | null>(null);
  const tokenRef = useRef<string | null>(null);
  tokenRef.current = token;

  const [user, setUser] = useState<UserProfile | null>(null);
  const [privacy, setPrivacy] = useState<PrivacySettings | null>(null);
  const [preferences, setPreferences] = useState<AccountPreferences | null>(null);
  const [localTheme, setLocalTheme] = useState<'light' | 'dark'>('dark');
  const [isOnline, setIsOnline] = useState<boolean>(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [wsConnected, setWsConnected] = useState(false);

  const [activeNav, setActiveNav] = useState<MainNavSection>('chats');
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);
  const [messagesByConv, setMessagesByConv] = useState<Record<string, ChatMessage[]>>({});
  const [typingByConv, setTypingByConv] = useState<Record<string, string[]>>({});
  const [queuedMessages, setQueuedMessages] = useState<QueuedOutboundMessage[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [calls, setCalls] = useState<CallRecord[]>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [activeCall, setActiveCall] = useState<ActiveCallState | null>(null);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const activeCallRef = useRef<ActiveCallState | null>(null);
  activeCallRef.current = activeCall;
  const localStreamRef = useRef<MediaStream | null>(null);
  localStreamRef.current = localStream;

  const api = useMemo(() => new PurlaApiClient('', () => tokenRef.current), []);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((cur) => (cur === msg ? null : cur));
    }, 3200);
  }, []);

  const theme: 'light' | 'dark' = preferences?.theme === 'dark' ? 'dark' : preferences?.theme === 'light' ? 'light' : localTheme;
  const plushTexture: boolean = preferences?.plushTexture ?? true;
  const language: LanguageCode = preferences?.language === 'sw' ? 'sw' : 'en';
  const t = useCallback((key: string) => translateKey(language, key), [language]);

  // Apply theme, plush texture & accessibility classes onto <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');

    if (plushTexture) root.classList.remove('plush-flat');
    else root.classList.add('plush-flat');

    if (preferences?.reducedMotion) root.classList.add('reduce-motion');
    else root.classList.remove('reduce-motion');

    if (preferences?.highContrast) root.classList.add('high-contrast');
    else root.classList.remove('high-contrast');

    if (preferences?.textScale === 'large') root.style.fontSize = '17px';
    else if (preferences?.textScale === 'xlarge') root.style.fontSize = '19px';
    else root.style.fontSize = '16px';
  }, [theme, plushTexture, preferences?.reducedMotion, preferences?.highContrast, preferences?.textScale]);

  // Online / Offline listeners
  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const refreshCoreData = useCallback(async () => {
    if (!tokenRef.current) return;
    try {
      const [convRes, notifRes, callRes] = await Promise.all([
        api.listConversations(),
        api.listNotifications(),
        api.listCalls(),
      ]);
      setConversations(convRes.conversations);
      setNotifications(notifRes.notifications);
      setUnreadNotifications(notifRes.unreadCount);
      setCalls(callRes.calls);
      setSelectedConversationId((prev) => prev || convRes.conversations[0]?.id || null);
    } catch (err) {
      console.error('Failed loading core data', err);
    }
  }, [api]);

  const refreshMessages = useCallback(
    async (conversationId: string) => {
      if (!tokenRef.current) return;
      const res = await api.listMessages(conversationId);
      setMessagesByConv((prev) => ({ ...prev, [conversationId]: res.messages }));
      await api.markConversationRead(conversationId).catch(() => {});
      setConversations((prev) =>
        prev.map((c) => (c.id === conversationId ? { ...c, unreadCount: 0 } : c))
      );
    },
    [api]
  );

  // WebRTC cleanup helper
  const cleanupCallResources = useCallback(() => {
    if (pcRef.current) {
      pcRef.current.close();
      pcRef.current = null;
    }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((tr) => tr.stop());
      setLocalStream(null);
    }
    setRemoteStream(null);
    setActiveCall(null);
  }, []);

  const createPeerConnection = useCallback((peerId: string) => {
    const pc = new RTCPeerConnection({
      iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
    });
    const remote = new MediaStream();
    setRemoteStream(remote);

    pc.ontrack = (evt) => {
      evt.streams[0]?.getTracks().forEach((track) => remote.addTrack(track));
    };

    pc.onicecandidate = (evt) => {
      if (evt.candidate && wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(
          JSON.stringify({
            event: 'call:ice',
            payload: { targetUserId: peerId, candidate: evt.candidate },
          })
        );
      }
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'connected') {
        setActiveCall((cur) => (cur ? { ...cur, status: 'active', startedAtMs: cur.startedAtMs || Date.now() } : null));
      } else if (pc.connectionState === 'disconnected') {
        setActiveCall((cur) => (cur && cur.status === 'active' ? { ...cur, status: 'reconnecting' } : cur));
      }
    };

    pc.oniceconnectionstatechange = () => {
      if (pc.iceConnectionState === 'disconnected') {
        setActiveCall((cur) => (cur && cur.status === 'active' ? { ...cur, status: 'reconnecting' } : cur));
      } else if (pc.iceConnectionState === 'connected' || pc.iceConnectionState === 'completed') {
        setActiveCall((cur) => (cur && cur.status === 'reconnecting' ? { ...cur, status: 'active' } : cur));
      }
    };

    pcRef.current = pc;
    return pc;
  }, []);

  // Real-time WebSocket connection
  useEffect(() => {
    if (!token) {
      wsRef.current?.close();
      wsRef.current = null;
      setWsConnected(false);
      return;
    }

    let closedIntentionally = false;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

    const connect = () => {
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${proto}//${window.location.host}/ws?token=${encodeURIComponent(token)}`);
      wsRef.current = ws;

      ws.onopen = () => {
        setWsConnected(true);
      };

      ws.onmessage = async (evt) => {
        try {
          const frame = JSON.parse(evt.data) as { event: string; payload: any };
          const { event, payload } = frame;

          if (event === 'message:new') {
            const msg = payload as ChatMessage;
            setMessagesByConv((prev) => {
              const list = prev[msg.conversationId] || [];
              if (list.some((m) => m.id === msg.id)) return prev;
              return { ...prev, [msg.conversationId]: [...list, msg] };
            });
            setConversations((prev) =>
              prev.map((c) =>
                c.id === msg.conversationId
                  ? {
                      ...c,
                      lastMessage: msg,
                      updatedAt: msg.createdAt,
                      unreadCount: msg.senderId !== user?.id ? c.unreadCount + 1 : c.unreadCount,
                    }
                  : c
              )
            );
          } else if (event === 'message:updated') {
            const msg = payload as ChatMessage;
            setMessagesByConv((prev) => ({
              ...prev,
              [msg.conversationId]: (prev[msg.conversationId] || []).map((m) => (m.id === msg.id ? msg : m)),
            }));
          } else if (event === 'message:deleted') {
            const { id, conversationId } = payload as { id: string; conversationId: string };
            setMessagesByConv((prev) => ({
              ...prev,
              [conversationId]: (prev[conversationId] || []).map((m) =>
                m.id === id ? { ...m, body: 'This message was deleted', deletedAt: new Date().toISOString(), attachments: [] } : m
              ),
            }));
          } else if (event === 'message:receipt') {
            const { conversationId, status } = payload as { conversationId: string; status: 'read' };
            setMessagesByConv((prev) => ({
              ...prev,
              [conversationId]: (prev[conversationId] || []).map((m) =>
                m.senderId === user?.id ? { ...m, status } : m
              ),
            }));
          } else if (event === 'typing:start') {
            const { conversationId, userId } = payload as { conversationId: string; userId: string };
            setTypingByConv((prev) => {
              const cur = prev[conversationId] || [];
              if (cur.includes(userId)) return prev;
              return { ...prev, [conversationId]: [...cur, userId] };
            });
          } else if (event === 'typing:stop') {
            const { conversationId, userId } = payload as { conversationId: string; userId: string };
            setTypingByConv((prev) => ({
              ...prev,
              [conversationId]: (prev[conversationId] || []).filter((id) => id !== userId),
            }));
          } else if (event === 'presence:update') {
            const { userId, isOnline: onlineState } = payload as { userId: string; isOnline: boolean };
            setConversations((prev) =>
              prev.map((c) => ({
                ...c,
                members: c.members.map((m) => (m.userId === userId ? { ...m, isOnline: onlineState } : m)),
              }))
            );
          } else if (event === 'notification:new') {
            const notif = payload as NotificationItem;
            setNotifications((prev) => [notif, ...prev]);
            setUnreadNotifications((c) => c + 1);
          } else if (event === 'conversation:created') {
            refreshCoreData();
          } else if (event === 'call:offer') {
            setActiveCall({
              peerId: payload.fromUserId,
              peerName: payload.callerName || 'Incoming Call',
              peerAvatar: payload.callerAvatar || null,
              callType: payload.callType === 'video' ? 'video' : 'voice',
              direction: 'incoming',
              status: 'ringing',
              startedAtMs: null,
              muted: false,
              speakerMuted: false,
              cameraOff: payload.callType !== 'video',
              facingMode: 'user',
              incomingOffer: payload.sdp,
            });
          } else if (event === 'call:answer' && pcRef.current) {
            await pcRef.current.setRemoteDescription(new RTCSessionDescription(payload.sdp));
            setActiveCall((cur) => (cur ? { ...cur, status: 'active', startedAtMs: Date.now() } : null));
          } else if (event === 'call:ice' && pcRef.current && payload.candidate) {
            await pcRef.current.addIceCandidate(new RTCIceCandidate(payload.candidate)).catch(() => {});
          } else if (event === 'call:hangup' || event === 'call:reject') {
            const curCall = activeCallRef.current;
            if (curCall && curCall.status === 'ringing') {
              if (pcRef.current) {
                pcRef.current.close();
                pcRef.current = null;
              }
              if (localStreamRef.current) {
                localStreamRef.current.getTracks().forEach((tr) => tr.stop());
                setLocalStream(null);
              }
              setRemoteStream(null);
              setActiveCall({ ...curCall, status: 'missed' });
            } else {
              showToast(event === 'call:reject' ? 'Call declined' : 'Call ended');
              cleanupCallResources();
            }
            api.listCalls().then((r) => setCalls(r.calls)).catch(() => {});
          }
        } catch {
          // ignore invalid frame
        }
      };

      ws.onclose = () => {
        setWsConnected(false);
        if (!closedIntentionally && tokenRef.current) {
          reconnectTimer = setTimeout(connect, 2500);
        }
      };
    };

    connect();
    return () => {
      closedIntentionally = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      wsRef.current?.close();
    };
  }, [token, user?.id, refreshCoreData, cleanupCallResources, showToast, api]);

  const completeAuth = useCallback(
    (newToken: string, newUser: UserProfile, newPrivacy: PrivacySettings, newPrefs: AccountPreferences) => {
      tokenRef.current = newToken;
      setToken(newToken);
      setUser(newUser);
      setPrivacy(newPrivacy);
      setPreferences(newPrefs);
      setLocalTheme(newPrefs.theme === 'dark' ? 'dark' : 'light');
    },
    []
  );

  useEffect(() => {
    if (token) {
      refreshCoreData();
    }
  }, [token, refreshCoreData]);

  const logout = useCallback(async () => {
    try {
      await api.logout();
    } catch {
      // ignore
    }
    cleanupCallResources();
    tokenRef.current = null;
    setToken(null);
    setUser(null);
    setPrivacy(null);
    setPreferences(null);
    setConversations([]);
    setMessagesByConv({});
    setSelectedConversationId(null);
  }, [api, cleanupCallResources]);

  const sendMessage = useCallback(
    async (payload: {
      conversationId: string;
      body: string;
      replyToId?: string | null;
      forwardedFrom?: string | null;
      attachmentIds?: string[];
      locationShare?: { label: string; lat: number; lng: number } | null;
      contactShare?: { userId: string; displayName: string; username: string } | null;
    }) => {
      const clientTempId = `tmp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      if (!isOnline) {
        setQueuedMessages((prev) => [
          ...prev,
          {
            clientTempId,
            conversationId: payload.conversationId,
            body: payload.body,
            replyToId: payload.replyToId,
            createdAt: new Date().toISOString(),
            status: 'failed',
          },
        ]);
        showToast('Offline: message queued in outbox');
        return;
      }

      try {
        const res = await api.sendMessage({ ...payload, clientTempId });
        const msg = res.message;
        setMessagesByConv((prev) => {
          const list = prev[msg.conversationId] || [];
          if (list.some((m) => m.id === msg.id)) return prev;
          return { ...prev, [msg.conversationId]: [...list, msg] };
        });
        setConversations((prev) =>
          prev.map((c) => (c.id === msg.conversationId ? { ...c, lastMessage: msg, updatedAt: msg.createdAt } : c))
        );
      } catch (err: any) {
        setQueuedMessages((prev) => [
          ...prev,
          {
            clientTempId,
            conversationId: payload.conversationId,
            body: payload.body,
            replyToId: payload.replyToId,
            createdAt: new Date().toISOString(),
            status: 'failed',
          },
        ]);
        showToast(err?.message || 'Failed to send — saved to retry queue');
      }
    },
    [api, isOnline, showToast]
  );

  const retryQueuedMessage = useCallback(
    async (tempId: string) => {
      const item = queuedMessages.find((q) => q.clientTempId === tempId);
      if (!item) return;
      setQueuedMessages((prev) => prev.map((q) => (q.clientTempId === tempId ? { ...q, status: 'retrying' } : q)));
      try {
        await api.sendMessage({ conversationId: item.conversationId, body: item.body, replyToId: item.replyToId });
        setQueuedMessages((prev) => prev.filter((q) => q.clientTempId !== tempId));
        await refreshMessages(item.conversationId);
        showToast('Queued message sent');
      } catch {
        setQueuedMessages((prev) => prev.map((q) => (q.clientTempId === tempId ? { ...q, status: 'failed' } : q)));
        showToast('Retry failed — still offline or unreachable');
      }
    },
    [queuedMessages, api, refreshMessages, showToast]
  );

  // Auto-flush queued messages on reconnect
  useEffect(() => {
    if (isOnline && token && queuedMessages.some((q) => q.status === 'failed')) {
      queuedMessages.forEach((q) => {
        if (q.status === 'failed') retryQueuedMessage(q.clientTempId);
      });
    }
  }, [isOnline, token, queuedMessages, retryQueuedMessage]);

  const sendTyping = useCallback((conversationId: string, isTyping: boolean) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({
          event: isTyping ? 'typing:start' : 'typing:stop',
          payload: { conversationId },
        })
      );
    }
  }, []);

  const toggleTheme = useCallback(async () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setLocalTheme(nextTheme);
    if (tokenRef.current && preferences) {
      const res = await api.updatePreferences({ theme: nextTheme });
      setPreferences(res.preferences);
    }
  }, [theme, preferences, api]);

  const updatePreferencesState = useCallback(
    async (patch: Partial<AccountPreferences>) => {
      const res = await api.updatePreferences(patch);
      setPreferences(res.preferences);
      showToast('Preferences saved');
    },
    [api, showToast]
  );

  const updatePrivacyState = useCallback(
    async (patch: Partial<PrivacySettings>) => {
      const res = await api.updatePrivacy(patch);
      setPrivacy(res.privacy);
      showToast('Privacy setting updated');
    },
    [api, showToast]
  );

  const startCall = useCallback(
    async (peer: { id: string; displayName: string; avatarUrl: string | null }, callType: 'voice' | 'video') => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: callType === 'video',
        });
        setLocalStream(stream);
        const callState: ActiveCallState = {
          peerId: peer.id,
          peerName: peer.displayName,
          peerAvatar: peer.avatarUrl,
          callType,
          direction: 'outgoing',
          status: 'ringing',
          startedAtMs: null,
          muted: false,
          speakerMuted: false,
          cameraOff: callType === 'voice',
          facingMode: 'user',
        };
        setActiveCall(callState);

        const pc = createPeerConnection(peer.id);
        stream.getTracks().forEach((tr) => pc.addTrack(tr, stream));
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);

        if (wsRef.current?.readyState === WebSocket.OPEN) {
          wsRef.current.send(
            JSON.stringify({
              event: 'call:offer',
              payload: {
                targetUserId: peer.id,
                callType,
                callerName: user?.displayName,
                callerAvatar: user?.avatarUrl,
                sdp: offer,
              },
            })
          );
        }
      } catch (err: any) {
        cleanupCallResources();
        showToast(err?.message || 'Microphone or camera permission is required to place a call');
      }
    },
    [createPeerConnection, user?.displayName, user?.avatarUrl, cleanupCallResources, showToast]
  );

  const acceptIncomingCall = useCallback(async () => {
    const call = activeCallRef.current;
    if (!call || !call.incomingOffer) return;
    try {
      setActiveCall((cur) => (cur ? { ...cur, status: 'connecting' } : null));
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: call.callType === 'video',
      });
      setLocalStream(stream);
      const pc = createPeerConnection(call.peerId);
      stream.getTracks().forEach((tr) => pc.addTrack(tr, stream));
      await pc.setRemoteDescription(new RTCSessionDescription(call.incomingOffer));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);

      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(
          JSON.stringify({
            event: 'call:answer',
            payload: { targetUserId: call.peerId, sdp: answer },
          })
        );
      }
      setActiveCall((cur) => (cur ? { ...cur, status: 'active', startedAtMs: Date.now() } : null));
    } catch (err: any) {
      cleanupCallResources();
      showToast(err?.message || 'Unable to access microphone/camera');
    }
  }, [createPeerConnection, cleanupCallResources, showToast]);

  const rejectIncomingCall = useCallback(() => {
    const call = activeCallRef.current;
    if (!call) return;
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ event: 'call:reject', payload: { targetUserId: call.peerId } }));
    }
    cleanupCallResources();
  }, [cleanupCallResources]);

  const endCall = useCallback(async () => {
    const call = activeCallRef.current;
    if (!call) return;
    const durationSeconds = call.startedAtMs ? Math.max(1, Math.floor((Date.now() - call.startedAtMs) / 1000)) : 0;
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ event: 'call:hangup', payload: { targetUserId: call.peerId } }));
    }
    if (call.direction === 'outgoing') {
      await api
        .createCallLog({
          calleeId: call.peerId,
          callType: call.callType,
          status: call.status === 'active' ? 'ended' : 'missed',
          durationSeconds,
        })
        .catch(() => {});
      api.listCalls().then((r) => setCalls(r.calls)).catch(() => {});
    }
    cleanupCallResources();
  }, [api, cleanupCallResources]);

  const toggleCallMute = useCallback(() => {
    if (!localStreamRef.current) return;
    const nextMuted = !activeCallRef.current?.muted;
    localStreamRef.current.getAudioTracks().forEach((t) => {
      t.enabled = !nextMuted;
    });
    setActiveCall((cur) => (cur ? { ...cur, muted: nextMuted } : null));
  }, []);

  const toggleCallSpeaker = useCallback(() => {
    setActiveCall((cur) => (cur ? { ...cur, speakerMuted: !cur.speakerMuted } : null));
  }, []);

  const toggleCallCamera = useCallback(() => {
    if (!localStreamRef.current) return;
    const nextOff = !activeCallRef.current?.cameraOff;
    localStreamRef.current.getVideoTracks().forEach((t) => {
      t.enabled = !nextOff;
    });
    setActiveCall((cur) => (cur ? { ...cur, cameraOff: nextOff } : null));
  }, []);

  const flipCallCamera = useCallback(async () => {
    const cur = activeCallRef.current;
    if (!cur || !localStreamRef.current) return;
    const nextFacing: 'user' | 'environment' = cur.facingMode === 'user' ? 'environment' : 'user';
    try {
      const fresh = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: nextFacing },
      });
      const newTrack = fresh.getVideoTracks()[0];
      if (!newTrack) return;
      const oldTracks = localStreamRef.current.getVideoTracks();
      oldTracks.forEach((tr) => {
        localStreamRef.current?.removeTrack(tr);
        tr.stop();
      });
      localStreamRef.current.addTrack(newTrack);
      const sender = pcRef.current?.getSenders().find((s) => s.track?.kind === 'video');
      if (sender) {
        await sender.replaceTrack(newTrack).catch(() => {});
      }
      setActiveCall((c) => (c ? { ...c, facingMode: nextFacing, cameraOff: false } : null));
    } catch {
      showToast('Secondary camera unavailable on this device');
    }
  }, [showToast]);

  const openCallPeerChat = useCallback(async () => {
    const cur = activeCallRef.current;
    if (!cur) return;
    try {
      const res = await api.createDirectConversation(cur.peerId);
      await refreshCoreData();
      setSelectedConversationId(res.conversation.id);
      setActiveNav('chats');
      if (cur.status === 'ringing' && cur.direction === 'incoming') {
        rejectIncomingCall();
      } else if (cur.status === 'missed') {
        setActiveCall(null);
      }
    } catch {
      showToast('Unable to open chat');
    }
  }, [api, refreshCoreData, rejectIncomingCall, showToast]);

  const dismissMissedCall = useCallback(() => {
    setActiveCall(null);
  }, []);

  const markAllNotificationsRead = useCallback(async () => {
    await api.markNotificationsRead();
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadNotifications(0);
  }, [api]);

  const value: PurlaContextValue = {
    api,
    token,
    user,
    privacy,
    preferences,
    theme,
    plushTexture,
    language,
    isOnline,
    wsConnected,
    activeNav,
    setActiveNav,
    conversations,
    selectedConversationId,
    setSelectedConversationId,
    messagesByConv,
    typingByConv,
    queuedMessages,
    notifications,
    unreadNotifications,
    calls,
    activeCall,
    localStream,
    remoteStream,
    toastMessage,
    showToast,
    t,
    completeAuth,
    logout,
    refreshCoreData,
    refreshMessages,
    sendMessage,
    retryQueuedMessage,
    sendTyping,
    toggleTheme,
    updatePreferencesState,
    updatePrivacyState,
    setUser,
    startCall,
    acceptIncomingCall,
    rejectIncomingCall,
    endCall,
    toggleCallMute,
    toggleCallSpeaker,
    toggleCallCamera,
    flipCallCamera,
    openCallPeerChat,
    dismissMissedCall,
    markAllNotificationsRead,
  };

  return <PurlaContext.Provider value={value}>{children}</PurlaContext.Provider>;
}

export function usePurla() {
  const ctx = useContext(PurlaContext);
  if (!ctx) throw new Error('usePurla must be used inside PurlaProvider');
  return ctx;
}
