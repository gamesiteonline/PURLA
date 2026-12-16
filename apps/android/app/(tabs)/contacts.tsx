import React, { useEffect, useState } from 'react';
import { FlatList, Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import type { UserProfile } from '../../../../packages/shared-types';
import { PlushAvatar, PlushCushionCard, PlushTextureOverlay } from '../../src/components/AndroidPlush';
import { useAndroidPurla } from '../../src/context/AndroidPurlaContext';

export default function ContactsTab() {
  const { api, user, theme, plushTexture } = useAndroidPurla();
  const router = useRouter();
  const [contacts, setContacts] = useState<UserProfile[]>([]);

  useEffect(() => {
    api.listContacts().then((r) => setContacts(r.contacts)).catch(() => {});
  }, [api]);

  const handleShareProfile = async () => {
    if (!user) return;
    await Share.share({
      message: `Connect with ${user.displayName} (@${user.username}) on PURLA`,
    });
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.canvas }]}>
      <PlushTextureOverlay enabled={plushTexture} theme={theme} />

      <Pressable onPress={handleShareProfile} style={styles.shareWrapper}>
        <PlushCushionCard theme={theme} plushTexture={plushTexture} tone="velvetShell" style={styles.shareCard}>
          <Text style={[styles.shareTitle, { color: theme.textPrimary }]}>Share My PURLA Profile</Text>
          <Text style={{ color: theme.textSecondary, fontSize: 12 }}>Opens native Android share sheet</Text>
        </PlushCushionCard>
      </Pressable>

      <FlatList
        data={contacts}
        keyExtractor={(u) => u.id}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => (
          <Pressable
            onPress={async () => {
              const res = await api.createDirectConversation(item.id);
              router.push(`/chat/${res.conversation.id}`);
            }}
          >
            <PlushCushionCard theme={theme} plushTexture={plushTexture} tone="surfacePlush" style={styles.row}>
              <View style={styles.rowLeft}>
                <PlushAvatar label={item.displayName} size={42} />
                <View>
                  <Text style={[styles.name, { color: theme.textPrimary }]}>{item.displayName}</Text>
                  <Text style={{ color: theme.textMuted, fontSize: 12 }}>@{item.username}</Text>
                </View>
              </View>
              <Text style={{ color: theme.accent, fontWeight: '700', fontSize: 13 }}>Message</Text>
            </PlushCushionCard>
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  shareWrapper: { paddingHorizontal: 14, paddingTop: 14 },
  shareCard: { padding: 16, borderRadius: 20, gap: 4 },
  shareTitle: { fontSize: 15, fontWeight: '700' },
  listContent: { padding: 14, gap: 10 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    minHeight: 68,
  },
  rowLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  name: { fontSize: 15, fontWeight: '700' },
});
