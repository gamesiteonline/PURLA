import React from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { PURLA_COLORS } from '../../../../packages/design-tokens';
import { PlushAvatar, PlushCushionCard, PlushTextureOverlay } from '../../src/components/AndroidPlush';
import { useAndroidPurla } from '../../src/context/AndroidPurlaContext';

export default function ChatsTab() {
  const { conversations, refreshAll, theme, plushTexture } = useAndroidPurla();
  const router = useRouter();
  const [refreshing, setRefreshing] = React.useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    await refreshAll().catch(() => {});
    setRefreshing(false);
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.canvas }]}>
      <PlushTextureOverlay enabled={plushTexture} theme={theme} />

      <View style={[styles.quickBar, { backgroundColor: theme.velvetShell, borderBottomColor: theme.borderSubtle, overflow: 'hidden' }]}>
        <PlushTextureOverlay enabled={plushTexture} theme={theme} tone="velvetShell" />
        <Pressable
          onPress={() => router.push('/social/feed')}
          style={[styles.quickBtn, { backgroundColor: theme.surfacePlush, borderColor: theme.borderSubtle }]}
        >
          <Text style={[styles.quickBtnText, { color: theme.textPrimary }]}>Feed & Stories</Text>
        </Pressable>
        <Pressable
          onPress={() => router.push('/privacy-center')}
          style={[styles.quickBtn, { backgroundColor: theme.surfacePlush, borderColor: theme.borderSubtle }]}
        >
          <Text style={[styles.quickBtnText, { color: theme.textPrimary }]}>Privacy Center</Text>
        </Pressable>
      </View>

      <FlatList
        data={conversations}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={PURLA_COLORS.raspberryVelvet} />}
        renderItem={({ item }) => (
          <Pressable onPress={() => router.push(`/chat/${item.id}`)}>
            <PlushCushionCard theme={theme} plushTexture={plushTexture} tone="surfacePlush" style={styles.row}>
              <PlushAvatar label={item.title} size={44} />
              <View style={styles.rowBody}>
                <Text style={[styles.title, { color: theme.textPrimary }]} numberOfLines={1}>
                  {item.title}
                </Text>
                <Text style={[styles.subtitle, { color: theme.textSecondary }]} numberOfLines={1}>
                  {item.lastMessage?.body || 'Open conversation'}
                </Text>
              </View>
              {item.unreadCount > 0 && (
                <View style={styles.unreadBadge}>
                  <Text style={styles.unreadText}>{item.unreadCount}</Text>
                </View>
              )}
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
  quickBar: { flexDirection: 'row', gap: 10, padding: 12, borderBottomWidth: 1 },
  quickBtn: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 16, borderWidth: 1 },
  quickBtnText: { fontSize: 13, fontWeight: '600' },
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
  unreadBadge: {
    minWidth: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: PURLA_COLORS.raspberryVelvet,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  unreadText: { color: '#FFF', fontSize: 12, fontWeight: '700' },
  empty: { padding: 36, alignItems: 'center' },
});
