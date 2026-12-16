import React, { useEffect, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { PURLA_COLORS } from '../../../../packages/design-tokens';
import type { ChatMessage } from '../../../../packages/shared-types';
import { PlushTextureOverlay } from '../../src/components/AndroidPlush';
import { useAndroidPurla } from '../../src/context/AndroidPurlaContext';

export default function ConversationScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { api, user, theme, plushTexture } = useAndroidPurla();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');

  useEffect(() => {
    if (!id) return;
    api.listMessages(id).then((r) => setMessages(r.messages)).catch(() => {});
  }, [id, api]);

  const handleSend = async () => {
    if (!id || !draft.trim()) return;
    const text = draft.trim();
    setDraft('');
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

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: theme.canvas }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={84}
    >
      <PlushTextureOverlay enabled={plushTexture} theme={theme} tone="canvas" />

      <FlatList
        data={messages}
        keyExtractor={(m) => m.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => {
          const mine = item.senderId === user?.id;
          return (
            <View
              style={[
                styles.bubble,
                mine
                  ? {
                      alignSelf: 'flex-end',
                      backgroundColor: theme.bubbleOutgoing,
                      borderBottomRightRadius: 6,
                    }
                  : {
                      alignSelf: 'flex-start',
                      backgroundColor: theme.bubbleIncoming,
                      borderColor: theme.borderSubtle,
                      borderWidth: 1.5,
                      borderBottomLeftRadius: 6,
                    },
              ]}
            >
              <PlushTextureOverlay
                enabled={plushTexture}
                theme={theme}
                tone={mine ? 'raspberry' : 'surfacePlush'}
              />
              <Text style={{ color: mine ? theme.bubbleOutgoingText : theme.bubbleIncomingText, fontSize: 15 }}>
                {item.body}
              </Text>
              <Text style={{ color: mine ? 'rgba(255,255,255,0.78)' : theme.textMuted, fontSize: 10, marginTop: 4 }}>
                {item.status}
              </Text>
            </View>
          );
        }}
      />

      <View style={[styles.composer, { backgroundColor: theme.velvetShell, borderTopColor: theme.borderSubtle }]}>
        <PlushTextureOverlay enabled={plushTexture} theme={theme} tone="velvetShell" />
        <Pressable
          onPress={handlePickImage}
          style={[styles.iconBtn, { backgroundColor: theme.surfacePlush, borderColor: theme.borderSubtle }]}
        >
          <Text style={{ color: theme.textPrimary, fontWeight: '700', fontSize: 12 }}>Img</Text>
        </Pressable>
        <Pressable
          onPress={handlePickDoc}
          style={[styles.iconBtn, { backgroundColor: theme.surfacePlush, borderColor: theme.borderSubtle }]}
        >
          <Text style={{ color: theme.textPrimary, fontWeight: '700', fontSize: 12 }}>Doc</Text>
        </Pressable>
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
        <Pressable onPress={handleSend} style={styles.sendBtn}>
          <PlushTextureOverlay enabled={plushTexture} theme={theme} tone="raspberry" />
          <Text style={{ color: '#FFF', fontWeight: '700' }}>Send</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  list: { padding: 16, gap: 10 },
  bubble: {
    maxWidth: '80%',
    padding: 13,
    borderRadius: 22,
    overflow: 'hidden',
    elevation: 5,
    shadowColor: '#0A0207',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.36,
    shadowRadius: 8,
  },
  composer: { flexDirection: 'row', alignItems: 'center', padding: 10, gap: 8, borderTopWidth: 1, overflow: 'hidden' },
  iconBtn: { paddingHorizontal: 10, paddingVertical: 9, borderRadius: 14, borderWidth: 1 },
  input: { flex: 1, borderRadius: 18, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 10, fontSize: 15 },
  sendBtn: {
    backgroundColor: PURLA_COLORS.raspberryVelvet,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 16,
    overflow: 'hidden',
    elevation: 5,
  },
});
