import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { PURLA_COLORS } from '../../../../packages/design-tokens';
import { PlushAvatar, PlushCushionCard, PlushTextureOverlay } from '../../src/components/AndroidPlush';
import { PlushBadge, PlushButton, PlushSearchField } from '../../src/components/PlushKit';
import { useAndroidPurla } from '../../src/context/AndroidPurlaContext';

export default function ChatsTab() {
  const { conversations, refreshAll, theme, plushTexture } = useAndroidPurla();
  const router = useRouter();
  const [refreshing, setRefreshing] = useState(false);
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        (c.lastMessage?.body || '').toLowerCase().includes(q)
    );
  }, [conversations, query]);

  const onRefresh = async () => {
    setRefreshing(true);
    await refreshAll().catch(() => {});
    setRefreshing(false);
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.canvas }]}>
      <PlushTextureOverlay enabled={plushTexture} theme={theme} />

      <View style={[styles.quickBar, { backgroundColor: theme.velvetShell, borderBottomColor: theme.borderSubtle }]}>
        <PlushTextureOverlay enabled={plushTexture} theme={theme} tone="velvetShell" />
        <PlushSearchField value={query} onChangeText={setQuery} placeholder="Search chats..." theme={theme} />
        <View style={styles.quickRow}>
          <PlushButton
            size="sm"
            variant="velvet"
            label="Feed & Stories"
            theme={theme}
            plushTexture={plushTexture}
            onPress={() => router.push('/social/feed')}
          />
          <PlushButton
            size="sm"
            variant="champagne"
            label="Sounds"
            theme={theme}
            plushTexture={plushTexture}
            onPress={() => router.push('/notifications')}
          />
          <PlushButton
            size="sm"
            variant="velvet"
            label="Privacy"
            theme={theme}
            plushTexture={plushTexture}
            onPress={() => router.push('/privacy-center')}
          />
        </View>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={PURLA_COLORS.raspberryVelvet} />}
        renderItem={({ item }) => (
          <Pressable onPress={() => router.push(`/chat/${item.id}`)}>
            <PlushCushionCard theme={theme} plushTexture={plushTexture} tone="surfacePlush" style={styles.row}>
              <PlushAvatar label={item.title} size={46} embroidered />
              <View style={styles.rowBody}>
                <Text style={[styles.title, { color: theme.textPrimary }]} numberOfLines={1}>
                  {item.title}
                </Text>
                <Text style={[styles.subtitle, { color: theme.textSecondary }]} numberOfLines={1}>
                  {item.lastMessage?.body || 'Open conversation'}
                </Text>
              </View>
              {item.unreadCount > 0 && <PlushBadge label={item.unreadCount} />}
            </PlushCushionCard>
          </Pressable>
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={{ color: theme.textSecondary }}>No conversations yet.</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  quickBar: { gap: 10, padding: 12, borderBottomWidth: 1, overflow: 'hidden' },
  quickRow: { flexDirection: 'row', gap: 8 },
  listContent: { padding: 12, gap: 10 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    gap: 12,
    borderRadius: 22,
    minHeight: 74,
  },
  rowBody: { flex: 1, gap: 3 },
  title: { fontSize: 15, fontWeight: '700' },
  subtitle: { fontSize: 13 },
  empty: { padding: 36, alignItems: 'center' },
});
