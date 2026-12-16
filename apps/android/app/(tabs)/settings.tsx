import React from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { PURLA_COLORS } from '../../../../packages/design-tokens';
import { PlushAvatar, PlushCushionCard, PlushTextureOverlay } from '../../src/components/AndroidPlush';
import { useAndroidPurla } from '../../src/context/AndroidPurlaContext';

export default function SettingsTab() {
  const {
    user,
    signOut,
    registerPushNotifications,
    unlockWithBiometrics,
    theme,
    plushTexture,
    updatePreferences,
  } = useAndroidPurla();
  const router = useRouter();

  return (
    <View style={[styles.container, { backgroundColor: theme.canvas }]}>
      <PlushTextureOverlay enabled={plushTexture} theme={theme} />

      <ScrollView contentContainerStyle={styles.content}>
        <PlushCushionCard theme={theme} plushTexture={plushTexture} tone="surfacePlush" style={styles.profileCard}>
          <PlushAvatar label={user?.displayName || 'PURLA'} size={54} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[styles.name, { color: theme.textPrimary }]}>{user?.displayName}</Text>
            <Text style={{ color: theme.textSecondary }}>@{user?.username}</Text>
          </View>
        </PlushCushionCard>

        {/* Appearance Card matching Blueprint */}
        <PlushCushionCard theme={theme} plushTexture={plushTexture} tone="surfacePlush" style={styles.appearanceCard}>
          <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>Appearance</Text>

          <View style={styles.themeRow}>
            <Pressable
              onPress={() => updatePreferences({ theme: 'light' })}
              style={[
                styles.themeBtn,
                {
                  backgroundColor: theme.mode === 'light' ? PURLA_COLORS.raspberryVelvet : theme.feltInset,
                  borderColor: theme.borderSubtle,
                },
              ]}
            >
              <Text style={{ color: theme.mode === 'light' ? '#FFFFFF' : theme.textPrimary, fontWeight: '700' }}>
                Light Theme
              </Text>
            </Pressable>

            <Pressable
              onPress={() => updatePreferences({ theme: 'dark' })}
              style={[
                styles.themeBtn,
                {
                  backgroundColor: theme.mode === 'dark' ? PURLA_COLORS.raspberryVelvet : theme.feltInset,
                  borderColor: theme.borderSubtle,
                },
              ]}
            >
              <Text style={{ color: theme.mode === 'dark' ? '#FFFFFF' : theme.textPrimary, fontWeight: '700' }}>
                Dark Theme
              </Text>
            </Pressable>
          </View>

          <View style={[styles.toggleRow, { backgroundColor: theme.feltInset, borderColor: theme.borderSubtle }]}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: theme.textPrimary, fontWeight: '700', fontSize: 14 }}>Plush Texture</Text>
              <Text style={{ color: theme.textMuted, fontSize: 12 }}>Woven velvet grain & soft depth</Text>
            </View>
            <Switch
              value={plushTexture}
              onValueChange={(val) => updatePreferences({ plushTexture: val })}
              trackColor={{ false: theme.surfaceMuted, true: PURLA_COLORS.raspberryVelvet }}
              thumbColor="#F7E8DC"
            />
          </View>
        </PlushCushionCard>

        <Pressable onPress={() => router.push('/privacy-center')}>
          <PlushCushionCard theme={theme} plushTexture={plushTexture} tone="surfacePlush" style={styles.item}>
            <Text style={{ color: theme.textPrimary, fontWeight: '600' }}>Privacy & Security Center</Text>
          </PlushCushionCard>
        </Pressable>

        <Pressable onPress={registerPushNotifications}>
          <PlushCushionCard theme={theme} plushTexture={plushTexture} tone="surfacePlush" style={styles.item}>
            <Text style={{ color: theme.textPrimary, fontWeight: '600' }}>Enable Push Notifications (FCM)</Text>
          </PlushCushionCard>
        </Pressable>

        <Pressable onPress={unlockWithBiometrics}>
          <PlushCushionCard theme={theme} plushTexture={plushTexture} tone="surfacePlush" style={styles.item}>
            <Text style={{ color: theme.textPrimary, fontWeight: '600' }}>Test Biometric Unlock</Text>
          </PlushCushionCard>
        </Pressable>

        <Pressable onPress={signOut}>
          <PlushCushionCard theme={theme} plushTexture={plushTexture} tone="velvetShell" style={styles.item}>
            <Text style={{ color: '#FF7C93', fontWeight: '700' }}>Sign Out</Text>
          </PlushCushionCard>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, gap: 12 },
  profileCard: { flexDirection: 'row', alignItems: 'center', padding: 18, gap: 14 },
  name: { fontSize: 18, fontWeight: '800' },
  appearanceCard: { padding: 18, gap: 12 },
  sectionTitle: { fontSize: 16, fontWeight: '800' },
  themeRow: { flexDirection: 'row', gap: 10 },
  themeBtn: { flex: 1, paddingVertical: 12, borderRadius: 14, borderWidth: 1, alignItems: 'center' },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    gap: 10,
  },
  item: { padding: 16, borderRadius: 18, minHeight: 56, justifyContent: 'center' },
});
