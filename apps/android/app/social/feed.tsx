import React, { useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import type { SocialPost } from '../../../../packages/shared-types';
import { PlushAvatar, PlushCushionCard, PlushTextureOverlay } from '../../src/components/AndroidPlush';
import { PlushArtworkView, PlushBadge, PlushSegmentedControl } from '../../src/components/PlushKit';
import { useAndroidPurla } from '../../src/context/AndroidPurlaContext';

export default function AndroidFeedScreen() {
  const { api, theme, plushTexture } = useAndroidPurla();
  const [tab, setTab] = useState<'for_you' | 'following' | 'trending' | 'bookmarks'>('for_you');
  const [posts, setPosts] = useState<SocialPost[]>([]);

  useEffect(() => {
    api.listFeed(tab).then((r) => setPosts(r.posts)).catch(() => {});
  }, [api, tab]);

  return (
    <View style={[styles.container, { backgroundColor: theme.canvas }]}>
      <PlushTextureOverlay enabled={plushTexture} theme={theme} />

      <View style={styles.tabWrap}>
        <PlushSegmentedControl
          theme={theme}
          plushTexture={plushTexture}
          value={tab}
          onChange={setTab}
          options={[
            { id: 'for_you', label: 'For You' },
            { id: 'following', label: 'Following' },
            { id: 'trending', label: 'Trending' },
            { id: 'bookmarks', label: 'Saved' },
          ]}
        />
      </View>

      <FlatList
        data={posts}
        keyExtractor={(p) => p.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <PlushCushionCard theme={theme} plushTexture={plushTexture} tone="surfacePlush" style={styles.card}>
            <View style={styles.authorRow}>
              <PlushAvatar label={item.authorName} size={38} embroidered />
              <Text style={[styles.author, { color: theme.textPrimary }]}>
                {item.authorName} · @{item.authorUsername}
              </Text>
              {item.authorVerified && <PlushBadge label="✓" champagne />}
            </View>
            <Text style={[styles.body, { color: theme.textPrimary }]}>{item.body}</Text>
            {item.rankingReason && (
              <Text style={{ color: theme.textMuted, fontSize: 11 }}>Why: {item.rankingReason}</Text>
            )}
            <Pressable
              onPress={async () => {
                const res = await api.reactPost(item.id, '💜');
                setPosts((prev) =>
                  prev.map((p) => (p.id === item.id ? { ...p, reactionsCount: res.reactionsCount } : p))
                );
              }}
              style={[styles.reactBtn, { backgroundColor: theme.feltInset, borderColor: theme.borderSubtle }]}
            >
              <PlushArtworkView kind="heart_raspberry" size={18} />
              <Text style={{ color: theme.accent, fontWeight: '700' }}>React ({item.reactionsCount})</Text>
            </Pressable>
          </PlushCushionCard>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  tabWrap: { paddingHorizontal: 14, paddingTop: 12 },
  list: { padding: 14, gap: 12 },
  card: { padding: 16, borderRadius: 22, gap: 10 },
  authorRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  author: { fontSize: 14, fontWeight: '700', flex: 1 },
  body: { fontSize: 14, lineHeight: 20 },
  reactBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 99,
    borderWidth: 1,
  },
});
