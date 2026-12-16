import React, { useEffect, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import type { CallRecord } from '../../../../packages/shared-types';
import { formatCallDuration } from '../../../../packages/shared-utils';
import { PlushAvatar, PlushCushionCard, PlushTextureOverlay } from '../../src/components/AndroidPlush';
import { useAndroidPurla } from '../../src/context/AndroidPurlaContext';

export default function CallsTab() {
  const { api, theme, plushTexture } = useAndroidPurla();
  const [calls, setCalls] = useState<CallRecord[]>([]);

  useEffect(() => {
    api.listCalls().then((r) => setCalls(r.calls)).catch(() => {});
  }, [api]);

  return (
    <View style={[styles.container, { backgroundColor: theme.canvas }]}>
      <PlushTextureOverlay enabled={plushTexture} theme={theme} />

      <FlatList
        data={calls}
        keyExtractor={(c) => c.id}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => (
          <PlushCushionCard theme={theme} plushTexture={plushTexture} tone="surfacePlush" style={styles.row}>
            <PlushAvatar label={item.calleeName} size={42} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={[styles.name, { color: theme.textPrimary }]}>{item.calleeName}</Text>
              <Text style={{ color: theme.textSecondary, fontSize: 12 }}>
                {item.callType.toUpperCase()} · {item.status} · {formatCallDuration(item.durationSeconds)}
              </Text>
            </View>
          </PlushCushionCard>
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={{ color: theme.textSecondary }}>No call history yet.</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  listContent: { padding: 14, gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, minHeight: 68 },
  name: { fontSize: 15, fontWeight: '700' },
  empty: { padding: 36, alignItems: 'center' },
});
