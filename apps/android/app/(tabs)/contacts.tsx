import React, { useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import type { UserProfile } from '../../../../packages/shared-types';
import { PlushAvatar, PlushCushionCard, PlushTextureOverlay } from '../../src/components/AndroidPlush';
import { PlushButton, PlushIconButton, PlushSearchField } from '../../src/components/PlushKit';
import { useAndroidPurla } from '../../src/context/AndroidPurlaContext';

export default function ContactsTab() {
  const { api, user, theme, plushTexture } = useAndroidPurla();
  const router = useRouter();
  const [contacts, setContacts] = useState<UserProfile[]>([]);
  const [query, setQuery] = useState('');

  useEffect(() => {
    api.listContacts().then((r) => setContacts(r.contacts)).catch(() => {});
  }, [api]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return contacts;
    return contacts.filter(
      (c) => c.displayName.toLowerCase().includes(q) || c.username.toLowerCase().includes(q)
    );
  }, [contacts, query]);

  const handleShareProfile = async () => {
    if (!user) return;
    await Share.share({
      message: `Connect with ${user.displayName} (@${user.username}) on PURLA`,
    });
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.canvas }]}>
      <PlushTextureOverlay enabled={plushTexture} theme={theme} />

      <View style={styles.topSection}>
        <PlushSearchField value={query} onChangeText={setQuery} placeholder="Search contacts..." theme={theme} />

        <PlushCushionCard theme={theme} plushTexture={plushTexture} tone="embroidery" style={styles.shareCard}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[styles.shareTitle, { color: theme.textPrimary }]}>Share My PURLA Profile</Text>
            <Text style={{ color: theme.textSecondary, fontSize: 12 }}>Send your @handle via Android share sheet</Text>
          </View>
          <PlushButton
            size="sm"
            variant="champagne"
            label="Share"
            theme={theme}
            plushTexture={plushTexture}
            onPress={handleShareProfile}
          />
        </PlushCushionCard>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(u) => u.id}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => (
          <PlushCushionCard theme={theme} plushTexture={plushTexture} tone="surfacePlush" style={styles.row}>
            <Pressable
              style={styles.rowLeft}
              onPress={async () => {
                const res = await api.createDirectConversation(item.id);
                router.push(`/chat/${res.conversation.id}`);
              }}
            >
              <PlushAvatar label={item.displayName} size={44} embroidered />
              <View style={{ flex: 1 }}>
                <Text style={[styles.name, { color: theme.textPrimary }]}>{item.displayName}</Text>
                <Text style={{ color: theme.textMuted, fontSize: 12 }}>@{item.username}</Text>
              </View>
            </Pressable>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              <PlushIconButton
                symbol="💬"
                size={36}
                variant="velvet"
                theme={theme}
                plushTexture={plushTexture}
                onPress={async () => {
                  const res = await api.createDirectConversation(item.id);
                  router.push(`/chat/${res.conversation.id}`);
                }}
              />
              <PlushIconButton
                symbol="✆"
                size={36}
                variant="fur"
                theme={theme}
                plushTexture={plushTexture}
                onPress={() =>
                  router.push({
                    pathname: '/call',
                    params: { peerId: item.id, peerName: item.displayName, callType: 'voice' },
                  })
                }
              />
              <PlushIconButton
                symbol="📹"
                size={36}
                variant="champagne"
                theme={theme}
                plushTexture={plushTexture}
                onPress={() =>
                  router.push({
                    pathname: '/call',
                    params: { peerId: item.id, peerName: item.displayName, callType: 'video' },
                  })
                }
              />
            </View>
          </PlushCushionCard>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  topSection: { paddingHorizontal: 14, paddingTop: 14, gap: 10 },
  shareCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderRadius: 22,
    gap: 10,
  },
  shareTitle: { fontSize: 15, fontWeight: '800' },
  listContent: { padding: 14, gap: 10 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    minHeight: 72,
    gap: 8,
  },
  rowLeft: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  name: { fontSize: 15, fontWeight: '700' },
});
