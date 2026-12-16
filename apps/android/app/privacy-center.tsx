import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import type { PrivacySettings, VisibilityAudience } from '../../../../packages/shared-types';
import { PlushCushionCard, PlushTextureOverlay } from '../src/components/AndroidPlush';
import { PlushSelect, PlushToggle } from '../src/components/PlushKit';
import { useAndroidPurla } from '../src/context/AndroidPurlaContext';

const AUDIENCE_OPTIONS: Array<{ value: VisibilityAudience; label: string }> = [
  { value: 'everyone', label: 'Everyone' },
  { value: 'contacts', label: 'Contacts' },
  { value: 'followers', label: 'Followers' },
  { value: 'nobody', label: 'Nobody' },
];

const MESSAGE_OPTIONS: Array<{ value: PrivacySettings['whoCanMessage']; label: string }> = [
  { value: 'everyone', label: 'Everyone' },
  { value: 'contacts', label: 'Contacts' },
  { value: 'followers', label: 'Followers' },
];

const CALL_OPTIONS: Array<{ value: PrivacySettings['whoCanCall']; label: string }> = [
  { value: 'everyone', label: 'Everyone' },
  { value: 'contacts', label: 'Contacts' },
  { value: 'nobody', label: 'Nobody' },
];

export default function AndroidPrivacyCenterScreen() {
  const { api, privacy, theme, plushTexture } = useAndroidPurla();
  const [state, setState] = useState<Partial<PrivacySettings>>({
    readReceipts: privacy?.readReceipts ?? true,
    typingIndicators: privacy?.typingIndicators ?? true,
    privateNotificationPreviews: privacy?.privateNotificationPreviews ?? false,
    searchableByUsername: privacy?.searchableByUsername ?? true,
    profileVisibility: privacy?.profileVisibility ?? 'everyone',
    lastSeenVisibility: privacy?.lastSeenVisibility ?? 'contacts',
    whoCanMessage: privacy?.whoCanMessage ?? 'everyone',
    whoCanCall: privacy?.whoCanCall ?? 'contacts',
  });

  const patch = async <K extends keyof PrivacySettings>(key: K, val: PrivacySettings[K]) => {
    setState((prev) => ({ ...prev, [key]: val }));
    await api.updatePrivacy({ [key]: val }).catch(() => {});
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.canvas }]}>
      <PlushTextureOverlay enabled={plushTexture} theme={theme} />

      <ScrollView contentContainerStyle={styles.content}>
        <PlushCushionCard theme={theme} plushTexture={plushTexture} tone="quilted" style={styles.card}>
          <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>Messaging & Presence</Text>

          <PlushToggle
            label="Read Receipts"
            description="Show checkmarks when messages are read"
            value={Boolean(state.readReceipts)}
            onValueChange={(v) => patch('readReceipts', v)}
            theme={theme}
            plushTexture={plushTexture}
          />
          <PlushToggle
            label="Typing Indicators"
            description="Show when you are composing a reply"
            value={Boolean(state.typingIndicators)}
            onValueChange={(v) => patch('typingIndicators', v)}
            theme={theme}
            plushTexture={plushTexture}
          />
          <PlushToggle
            label="Hide Notification Previews"
            description="Mask message text on lock screen alerts"
            value={Boolean(state.privateNotificationPreviews)}
            onValueChange={(v) => patch('privateNotificationPreviews', v)}
            theme={theme}
            plushTexture={plushTexture}
          />
          <PlushToggle
            label="Discoverable by @username"
            value={Boolean(state.searchableByUsername)}
            onValueChange={(v) => patch('searchableByUsername', v)}
            theme={theme}
            plushTexture={plushTexture}
          />
        </PlushCushionCard>

        <PlushCushionCard theme={theme} plushTexture={plushTexture} tone="surfacePlush" style={styles.card}>
          <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>Audience Controls</Text>

          <PlushSelect
            label="Profile Visibility"
            value={state.profileVisibility || 'everyone'}
            options={AUDIENCE_OPTIONS}
            onChange={(v) => patch('profileVisibility', v)}
            theme={theme}
            plushTexture={plushTexture}
          />
          <PlushSelect
            label="Last Seen Visibility"
            value={state.lastSeenVisibility || 'contacts'}
            options={AUDIENCE_OPTIONS}
            onChange={(v) => patch('lastSeenVisibility', v)}
            theme={theme}
            plushTexture={plushTexture}
          />
          <PlushSelect
            label="Who Can Message Me"
            value={state.whoCanMessage || 'everyone'}
            options={MESSAGE_OPTIONS}
            onChange={(v) => patch('whoCanMessage', v)}
            theme={theme}
            plushTexture={plushTexture}
          />
          <PlushSelect
            label="Who Can Call Me"
            value={state.whoCanCall || 'contacts'}
            options={CALL_OPTIONS}
            onChange={(v) => patch('whoCanCall', v)}
            theme={theme}
            plushTexture={plushTexture}
          />
        </PlushCushionCard>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, gap: 14 },
  card: { padding: 18, borderRadius: 24, gap: 14 },
  sectionTitle: { fontSize: 16, fontWeight: '800' },
});
