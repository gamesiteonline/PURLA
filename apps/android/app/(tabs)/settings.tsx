import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { PlushAvatar, PlushCushionCard, PlushTextureOverlay } from '../../src/components/AndroidPlush';
import { PlushBadge, PlushButton, PlushToggle } from '../../src/components/PlushKit';
import { useAndroidPurla } from '../../src/context/AndroidPurlaContext';

export default function SettingsTab() {
  const {
    user,
    signOut,
    registerPushNotifications,
    unlockWithBiometrics,
    theme,
    plushTexture,
    preferences,
    updatePreferences,
  } = useAndroidPurla();
  const router = useRouter();

  return (
    <View style={[styles.container, { backgroundColor: theme.canvas }]}>
      <PlushTextureOverlay enabled={plushTexture} theme={theme} />

      <ScrollView contentContainerStyle={styles.content}>
        <PlushCushionCard theme={theme} plushTexture={plushTexture} tone="embroidery" style={styles.profileCard}>
          <PlushAvatar label={user?.displayName || 'PURLA'} size={58} embroidered />
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={[styles.name, { color: theme.textPrimary }]}>{user?.displayName}</Text>
            <Text style={{ color: theme.textSecondary }}>@{user?.username}</Text>
          </View>
          {user?.verified && <PlushBadge label="Verified" champagne />}
        </PlushCushionCard>

        {/* Appearance Card matching Blueprint */}
        <PlushCushionCard theme={theme} plushTexture={plushTexture} tone="quilted" style={styles.appearanceCard}>
          <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>Appearance & Materials</Text>

          <View style={styles.themeRow}>
            <View style={{ flex: 1 }}>
              <PlushButton
                label="Light Theme"
                variant={theme.mode === 'light' ? 'primary' : 'velvet'}
                theme={theme}
                plushTexture={plushTexture}
                onPress={() => updatePreferences({ theme: 'light' })}
              />
            </View>
            <View style={{ flex: 1 }}>
              <PlushButton
                label="Dark Theme"
                variant={theme.mode === 'dark' ? 'primary' : 'velvet'}
                theme={theme}
                plushTexture={plushTexture}
                onPress={() => updatePreferences({ theme: 'dark' })}
              />
            </View>
          </View>

          <PlushToggle
            label="Plush Texture"
            description="Woven velvet grain, quilted stitching & satin sheen"
            value={plushTexture}
            onValueChange={(val) => updatePreferences({ plushTexture: val })}
            theme={theme}
            plushTexture={plushTexture}
          />
        </PlushCushionCard>

        <Pressable onPress={() => router.push('/notifications')}>
          <PlushCushionCard theme={theme} plushTexture={plushTexture} tone="surfacePlush" style={styles.navCard}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ color: theme.textPrimary, fontWeight: '700', fontSize: 15 }}>
                Notifications & Sound Studio
              </Text>
              <Text style={{ color: theme.textMuted, fontSize: 12 }}>
                Tone: {(preferences?.notificationTone || 'purla_velvet_chime').replace(/_/g, ' ')}
              </Text>
            </View>
            <PlushBadge label="Studio" champagne />
          </PlushCushionCard>
        </Pressable>

        <Pressable onPress={() => router.push('/privacy-center')}>
          <PlushCushionCard theme={theme} plushTexture={plushTexture} tone="surfacePlush" style={styles.navCard}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ color: theme.textPrimary, fontWeight: '700', fontSize: 15 }}>
                Privacy & Security Center
              </Text>
              <Text style={{ color: theme.textMuted, fontSize: 12 }}>
                Visibility, receipts, call permissions & previews
              </Text>
            </View>
            <Text style={{ color: theme.accent, fontWeight: '800' }}>›</Text>
          </PlushCushionCard>
        </Pressable>

        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <PlushButton
              label="Enable FCM Push"
              variant="champagne"
              size="sm"
              theme={theme}
              plushTexture={plushTexture}
              onPress={registerPushNotifications}
            />
          </View>
          <View style={{ flex: 1 }}>
            <PlushButton
              label="Biometric Unlock"
              variant="velvet"
              size="sm"
              theme={theme}
              plushTexture={plushTexture}
              onPress={unlockWithBiometrics}
            />
          </View>
        </View>

        <PlushButton
          label="Sign Out"
          variant="danger"
          theme={theme}
          plushTexture={plushTexture}
          onPress={signOut}
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, gap: 12 },
  profileCard: { flexDirection: 'row', alignItems: 'center', padding: 18, gap: 14 },
  name: { fontSize: 18, fontWeight: '800' },
  appearanceCard: { padding: 18, gap: 14 },
  sectionTitle: { fontSize: 16, fontWeight: '800' },
  themeRow: { flexDirection: 'row', gap: 10 },
  navCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderRadius: 20,
    minHeight: 64,
    gap: 12,
  },
});
