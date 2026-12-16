import React, { useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import type { ChatMessage } from '../../../../packages/shared-types';
import { PlushCushionCard, PlushTextureOverlay } from '../../src/components/AndroidPlush';
import {
  PlushButton,
  PlushEmojiPicker,
  PlushIconButton,
  PlushMessageBubble,
} from '../../src/components/PlushKit';
import { useAndroidPurla } from '../../src/context/AndroidPurlaContext';

export default function ConversationScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { api, user, conversations, theme, plushTexture } = useAndroidPurla();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const conversation = useMemo(() => conversations.find((c) => c.id === id) || null, [conversations, id]);
  const peerMember = useMemo(
    () => conversation?.members.find((m) => m.userId !== user?.id) || null,
    [conversation, user]
  );

  useEffect(() => {
    if (!id) return;
    api.listMessages(id).then((r) => setMessages(r.messages)).catch(() => {});
  }, [id, api]);

  const handleSend = async (customBody?: string) => {
    const text = (customBody ?? draft).trim();
    if (!id || !text) return;
    if (!customBody) setDraft('');
    const res = await api.sendMessage({ conversationId: id, body: text });
    setMessages((prev) => [...prev, res.message]);
  };

  const handlePickImage = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'] });
    if (!res.canceled && res.assets[0]) {
      setDraft((d) => `${d} [Selected image: ${res.assets[0].fileName || 'photo'}]`.trim());
    }
  };

  const handlePickDoc = async () => {
    const res = await DocumentPicker.getDocumentAsync();
    if (!res.canceled && res.assets[0]) {
      setDraft((d) => `${d} [File: ${res.assets[0].name}]`.trim());
    }
  };

  const toggleSelect = (msgId: string) => {
    setSelectedIds((prev) => (prev.includes(msgId) ? prev.filter((x) => x !== msgId) : [...prev, msgId]));
  };

  const handleDeleteSelected = async () => {
    for (const msgId of selectedIds) {
      await api.deleteMessage(msgId).catch(() => {});
    }
    setMessages((prev) => prev.filter((m) => !selectedIds.includes(m.id)));
    setSelectedIds([]);
    setSelectionMode(false);
  };

  const launchCall = (callType: 'voice' | 'video') => {
    const peerId = peerMember?.userId || conversation?.id || 'demo';
    const peerName = conversation?.title || peerMember?.displayName || 'Besties';
    router.push({
      pathname: '/call',
      params: {
        peerId,
        peerName,
        callType,
        state: callType === 'video' ? 'active_video' : 'outgoing_voice',
      },
    });
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: theme.canvas }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={84}
    >
      <Stack.Screen
        options={{
          title: conversation?.title || 'Conversation',
          headerRight: () => (
            <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
              <PlushIconButton
                symbol="✆"
                size={34}
                variant="velvet"
                theme={theme}
                plushTexture={plushTexture}
                onPress={() => launchCall('voice')}
              />
              <PlushIconButton
                symbol="📹"
                size={34}
                variant="velvet"
                theme={theme}
                plushTexture={plushTexture}
                onPress={() => launchCall('video')}
              />
              <PlushIconButton
                symbol={selectionMode ? '✕' : '☑'}
                size={34}
                variant={selectionMode ? 'champagne' : 'velvet'}
                theme={theme}
                plushTexture={plushTexture}
                onPress={() => {
                  setSelectionMode((s) => !s);
                  setSelectedIds([]);
                }}
              />
            </View>
          ),
        }}
      />

      <PlushTextureOverlay enabled={plushTexture} theme={theme} tone="canvas" />

      {selectionMode && (
        <PlushCushionCard theme={theme} plushTexture={plushTexture} tone="velvetShell" style={styles.selectionBar}>
          <Text style={{ color: theme.textPrimary, fontWeight: '700' }}>{selectedIds.length} selected</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <PlushButton
              size="sm"
              variant="danger"
              label="Delete"
              disabled={selectedIds.length === 0}
              theme={theme}
              plushTexture={plushTexture}
              onPress={handleDeleteSelected}
            />
            <PlushButton
              size="sm"
              variant="velvet"
              label="Cancel"
              theme={theme}
              plushTexture={plushTexture}
              onPress={() => {
                setSelectionMode(false);
                setSelectedIds([]);
              }}
            />
          </View>
        </PlushCushionCard>
      )}

      <FlatList
        data={messages}
        keyExtractor={(m) => m.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <PlushMessageBubble
            msg={item}
            mine={item.senderId === user?.id}
            theme={theme}
            plushTexture={plushTexture}
            selectionMode={selectionMode}
            selected={selectedIds.includes(item.id)}
            onToggleSelect={() => toggleSelect(item.id)}
            onReact={async (emoji) => {
              const res = await api.reactMessage(item.id, emoji).catch(() => null);
              if (res) {
                setMessages((prev) => prev.map((m) => (m.id === item.id ? { ...m, reactions: res.reactions } : m)));
              }
            }}
          />
        )}
      />

      {showEmojiPicker && (
        <View style={{ paddingHorizontal: 10, paddingBottom: 6 }}>
          <PlushEmojiPicker
            theme={theme}
            plushTexture={plushTexture}
            onSelectEmoji={(item) => setDraft((d) => `${d}${item.token}`)}
            onSelectSticker={(stk) => {
              setShowEmojiPicker(false);
              handleSend(`[STICKER:${stk.id}]`);
            }}
          />
        </View>
      )}

      <View style={[styles.composer, { backgroundColor: theme.velvetShell, borderTopColor: theme.borderSubtle }]}>
        <PlushTextureOverlay enabled={plushTexture} theme={theme} tone="velvetShell" />
        <PlushIconButton
          symbol="☺"
          variant={showEmojiPicker ? 'fur' : 'velvet'}
          size={38}
          theme={theme}
          plushTexture={plushTexture}
          onPress={() => setShowEmojiPicker((v) => !v)}
        />
        <PlushIconButton
          symbol="🖼"
          variant="velvet"
          size={38}
          theme={theme}
          plushTexture={plushTexture}
          onPress={handlePickImage}
        />
        <PlushIconButton
          symbol="📎"
          variant="velvet"
          size={38}
          theme={theme}
          plushTexture={plushTexture}
          onPress={handlePickDoc}
        />
        <TextInput
          value={draft}
          onChangeText={setDraft}
          placeholder="Message..."
          placeholderTextColor={theme.textMuted}
          style={[
            styles.input,
            { backgroundColor: theme.feltInset, color: theme.textPrimary, borderColor: theme.borderSubtle },
          ]}
        />
        <PlushButton
          size="sm"
          variant="primary"
          label="Send"
          theme={theme}
          plushTexture={plushTexture}
          onPress={() => handleSend()}
        />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  selectionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    margin: 12,
    marginBottom: 0,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 18,
  },
  list: { padding: 16, gap: 12 },
  composer: { flexDirection: 'row', alignItems: 'center', padding: 10, gap: 6, borderTopWidth: 1, overflow: 'hidden' },
  input: { flex: 1, borderRadius: 18, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 9, fontSize: 15 },
});
