import React from 'react';
import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { PURLA_COLORS } from '../../../packages/design-tokens';
import { PlushCushionCard, PlushTextureOverlay } from '../src/components/AndroidPlush';
import { useAndroidPurla } from '../src/context/AndroidPurlaContext';

export default function AndroidPrivacyCenterScreen() {
  const { api, privacy, theme, plushTexture } = useAndroidPurla();
  const [readReceipts, setReadReceipts] = React.useState(privacy?.readReceipts ?? true);
  const [typingIndicators, setTypingIndicators] = React.useState(privacy?.typingIndicators ?? true);
  const [privatePreviews, setPrivatePreviews] = React.useState(privacy?.privateNotificationPreviews ?? false);

  const toggle = async (key: 'readReceipts' | 'typingIndicators' | 'privateNotificationPreviews', val: boolean) => {
    if (key === 'readReceipts') setReadReceipts(val);
    if (key === 'typingIndicators') setTypingIndicators(val);
    if (key === 'privateNotificationPreviews') setPrivatePreviews(val);
    await api.updatePrivacy({ [key]: val }).catch(() => {});
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.canvas }]}>
      <PlushTextureOverlay enabled={plushTexture} theme={theme} />

      <ScrollView contentContainerStyle={styles.content}>
        <PlushCushionCard theme={theme} plushTexture={plushTexture} tone="surfacePlush" style={styles.row}>
          <Text style={[styles.label, { color: theme.textPrimary }]}>Read Receipts</Text>
          <Switch
            value={readReceipts}
            onValueChange={(v) => toggle('readReceipts', v)}
            trackColor={{ false: theme.surfaceMuted, true: PURLA_COLORS.raspberryVelvet }}
            thumbColor="#F7E8DC"
          />
        </PlushCushionCard>

        <PlushCushionCard theme={theme} plushTexture={plushTexture} tone="surfacePlush" style={styles.row}>
          <Text style={[styles.label, { color: theme.textPrimary }]}>Typing Indicators</Text>
          <Switch
            value={typingIndicators}
            onValueChange={(v) => toggle('typingIndicators', v)}
            trackColor={{ false: theme.surfaceMuted, true: PURLA_COLORS.raspberryVelvet }}
            thumbColor="#F7E8DC"
          />
        </PlushCushionCard>

        <PlushCushionCard theme={theme} plushTexture={plushTexture} tone="surfacePlush" style={styles.row}>
          <Text style={[styles.label, { color: theme.textPrimary }]}>Hide Notification Previews</Text>
          <Switch
            value={privatePreviews}
            onValueChange={(v) => toggle('privateNotificationPreviews', v)}
            trackColor={{ false: theme.surfaceMuted, true: PURLA_COLORS.raspberryVelvet }}
            thumbColor="#F7E8DC"
          />
        </PlushCushionCard>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, borderRadius: 20 },
  label: { fontSize: 15, fontWeight: '600' },
});
