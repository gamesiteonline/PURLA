import React, { useEffect, useMemo, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import type { CallRecord } from '../../../../packages/shared-types';
import { formatCallDuration } from '../../../../packages/shared-utils';
import { PlushAvatar, PlushCushionCard, PlushTextureOverlay } from '../../src/components/AndroidPlush';
import { PlushButton, PlushIconButton, PlushSegmentedControl } from '../../src/components/PlushKit';
import { useAndroidPurla } from '../../src/context/AndroidPurlaContext';

export default function CallsTab() {
  const { api, theme, plushTexture } = useAndroidPurla();
  const router = useRouter();
  const [calls, setCalls] = useState<CallRecord[]>([]);
  const [filter, setFilter] = useState<'all' | 'voice' | 'video' | 'missed'>('all');

  useEffect(() => {
    api.listCalls().then((r) => setCalls(r.calls)).catch(() => {});
  }, [api]);

  const filtered = useMemo(() => {
    return calls.filter((c) => {
      if (filter === 'missed') return c.status === 'missed';
      if (filter === 'voice' || filter === 'video') return c.callType === filter;
      return true;
    });
  }, [calls, filter]);

  const startCall = (peerId: string, peerName: string, callType: 'voice' | 'video', state?: string) => {
    router.push({
      pathname: '/call',
      params: { peerId, peerName, callType, ...(state ? { state } : {}) },
    });
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.canvas }]}>
      <PlushTextureOverlay enabled={plushTexture} theme={theme} />

      <View style={styles.headerControls}>
        <PlushSegmentedControl
          theme={theme}
          plushTexture={plushTexture}
          value={filter}
          onChange={setFilter}
          options={[
            { id: 'all', label: 'All Calls' },
            { id: 'voice', label: 'Voice' },
            { id: 'video', label: 'Video' },
            { id: 'missed', label: 'Missed' },
          ]}
        />
        <View style={styles.previewRow}>
          <PlushButton
            size="sm"
            variant="champagne"
            label="Test Incoming Voice"
            theme={theme}
            plushTexture={plushTexture}
            onPress={() => startCall('amina', 'Amina Khan', 'voice', 'incoming_voice')}
          />
          <PlushButton
            size="sm"
            variant="velvet"
            label="Test Reconnecting"
            theme={theme}
            plushTexture={plushTexture}
            onPress={() => startCall('amina', 'Amina Khan', 'video', 'reconnecting')}
          />
        </View>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(c) => c.id}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => (
          <PlushCushionCard theme={theme} plushTexture={plushTexture} tone="surfacePlush" style={styles.row}>
            <PlushAvatar label={item.calleeName} size={44} embroidered />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={[styles.name, { color: theme.textPrimary }]}>{item.calleeName}</Text>
              <Text style={{ color: theme.textSecondary, fontSize: 12 }}>
                {item.callType.toUpperCase()} · {item.status} · {formatCallDuration(item.durationSeconds)}
              </Text>
            </View>
            <PlushIconButton
              symbol="✆"
              size={38}
              variant="fur"
              theme={theme}
              plushTexture={plushTexture}
              onPress={() => startCall(item.calleeId, item.calleeName, 'voice')}
            />
            <PlushIconButton
              symbol="📹"
              size={38}
              variant="champagne"
              theme={theme}
              plushTexture={plushTexture}
              onPress={() => startCall(item.calleeId, item.calleeName, 'video')}
            />
          </PlushCushionCard>
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={{ color: theme.textSecondary }}>No call history matching this filter.</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  headerControls: { paddingHorizontal: 14, paddingTop: 14, gap: 10 },
  previewRow: { flexDirection: 'row', gap: 8 },
  listContent: { padding: 14, gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, minHeight: 72 },
  name: { fontSize: 15, fontWeight: '700' },
  empty: { padding: 36, alignItems: 'center' },
});
