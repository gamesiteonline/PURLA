import React, { useEffect, useRef, useState } from 'react';
import { Animated, ScrollView, StyleSheet, Text, Vibration, View } from 'react-native';
import { PURLA_COLORS } from '../../../../packages/design-tokens';
import {
  PURLA_NOTIFICATION_TONES,
  type NotificationToneCategory,
} from '../../../../packages/shared-utils';
import { PlushCushionCard, PlushTextureOverlay } from '../src/components/AndroidPlush';
import {
  PlushBadge,
  PlushButton,
  PlushIconButton,
  PlushSegmentedControl,
  PlushSelect,
  PlushToggle,
} from '../src/components/PlushKit';
import { useAndroidPurla } from '../src/context/AndroidPurlaContext';

const QUIET_TIMES = Array.from({ length: 24 }, (_, h) => {
  const v = `${String(h).padStart(2, '0')}:00`;
  return { value: v, label: v };
});

export default function AndroidNotificationsStudioScreen() {
  const { preferences, updatePreferences, theme, plushTexture } = useAndroidPurla();
  const [toneFilter, setToneFilter] = useState<'all' | NotificationToneCategory>('all');
  const [previewingId, setPreviewingId] = useState<string | null>(null);
  const pulse = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    if (!previewingId) {
      pulse.setValue(0.4);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 320, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0.35, duration: 320, useNativeDriver: true }),
      ])
    );
    loop.start();
    const timer = setTimeout(() => setPreviewingId(null), 1800);
    return () => {
      loop.stop();
      clearTimeout(timer);
    };
  }, [previewingId, pulse]);

  const filteredTones = PURLA_NOTIFICATION_TONES.filter((t) => toneFilter === 'all' || t.category === toneFilter);

  if (!preferences) return null;

  return (
    <View style={[styles.container, { backgroundColor: theme.canvas }]}>
      <PlushTextureOverlay enabled={plushTexture} theme={theme} />

      <ScrollView contentContainerStyle={styles.content}>
        <PlushCushionCard theme={theme} plushTexture={plushTexture} tone="surfacePlush" style={styles.card}>
          <View style={styles.headerRow}>
            <Text style={[styles.title, { color: theme.textPrimary }]}>Notification Preferences</Text>
            <PlushBadge label="Studio" champagne />
          </View>

          <PlushToggle
            label="New message alerts"
            description="Alerts for direct and group replies"
            value={preferences.notifyMessages}
            onValueChange={(v) => updatePreferences({ notifyMessages: v })}
            theme={theme}
            plushTexture={plushTexture}
          />
          <PlushToggle
            label="Incoming call alerts"
            description="Voice & video call rings"
            value={preferences.notifyCalls}
            onValueChange={(v) => updatePreferences({ notifyCalls: v })}
            theme={theme}
            plushTexture={plushTexture}
          />
          <PlushToggle
            label="Social & community activity"
            value={preferences.notifySocial}
            onValueChange={(v) => updatePreferences({ notifySocial: v })}
            theme={theme}
            plushTexture={plushTexture}
          />
          <PlushToggle
            label="Notification sounds"
            value={preferences.notificationSound}
            onValueChange={(v) => updatePreferences({ notificationSound: v })}
            theme={theme}
            plushTexture={plushTexture}
          />
          <PlushToggle
            label="Haptic vibration"
            value={preferences.notificationVibration}
            onValueChange={(v) => updatePreferences({ notificationVibration: v })}
            theme={theme}
            plushTexture={plushTexture}
          />
          <PlushToggle
            label="Quiet hours"
            description="Pause non-urgent alerts on schedule"
            value={preferences.quietHoursEnabled}
            onValueChange={(v) => updatePreferences({ quietHoursEnabled: v })}
            theme={theme}
            plushTexture={plushTexture}
          />

          {preferences.quietHoursEnabled && (
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <PlushSelect
                  label="Start"
                  value={preferences.quietHoursStart}
                  options={QUIET_TIMES}
                  onChange={(v) => updatePreferences({ quietHoursStart: v })}
                  theme={theme}
                  plushTexture={plushTexture}
                />
              </View>
              <View style={{ flex: 1 }}>
                <PlushSelect
                  label="End"
                  value={preferences.quietHoursEnd}
                  options={QUIET_TIMES}
                  onChange={(v) => updatePreferences({ quietHoursEnd: v })}
                  theme={theme}
                  plushTexture={plushTexture}
                />
              </View>
            </View>
          )}
        </PlushCushionCard>

        <PlushCushionCard theme={theme} plushTexture={plushTexture} tone="quilted" style={styles.card}>
          <Text style={[styles.title, { color: theme.textPrimary }]}>Notification Sound Studio</Text>
          <Text style={{ color: theme.textSecondary, fontSize: 12 }}>
            Preview PURLA signature plush chimes and save your preferred alert tone.
          </Text>

          <PlushSegmentedControl
            theme={theme}
            plushTexture={plushTexture}
            value={toneFilter}
            onChange={setToneFilter}
            options={[
              { id: 'all', label: 'All' },
              { id: 'purla', label: 'Unique PURLA' },
              { id: 'soft', label: 'Soft' },
              { id: 'playful', label: 'Playful' },
              { id: 'classic', label: 'Classic' },
              { id: 'elegant', label: 'Elegant' },
              { id: 'gentle', label: 'Gentle' },
            ]}
          />

          <View style={{ gap: 10 }}>
            {filteredTones.map((tone) => {
              const selected = (preferences.notificationTone || 'purla_velvet_chime') === tone.id;
              const previewing = previewingId === tone.id;
              return (
                <PlushCushionCard
                  key={tone.id}
                  theme={theme}
                  plushTexture={plushTexture}
                  tone={selected ? 'velvetShell' : 'surfacePlush'}
                  style={[styles.toneCard, selected && { borderColor: '#F18BA7', borderWidth: 2 }]}
                >
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                    <View style={{ flex: 1, gap: 2 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <Text style={{ color: theme.textPrimary, fontWeight: '800', fontSize: 14 }}>{tone.name}</Text>
                        {selected && <PlushBadge label="Selected" champagne />}
                      </View>
                      <Text style={{ color: theme.textSecondary, fontSize: 12 }}>{tone.description}</Text>
                    </View>
                    <PlushIconButton
                      symbol={previewing ? '■' : '▶'}
                      variant={previewing ? 'fur' : 'champagne'}
                      theme={theme}
                      plushTexture={plushTexture}
                      size={40}
                      onPress={() => {
                        if (previewing) {
                          setPreviewingId(null);
                        } else {
                          setPreviewingId(tone.id);
                          try {
                            Vibration.vibrate([0, 35, 50, 45]);
                          } catch {
                            // ignore
                          }
                        }
                      }}
                    />
                  </View>

                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 4, flex: 1, height: 18 }}>
                      {[10, 16, 12, 18, 13, 16, 9].map((h, i) => (
                        <Animated.View
                          key={i}
                          style={{
                            flex: 1,
                            height: h,
                            borderRadius: 4,
                            backgroundColor: previewing ? PURLA_COLORS.softCoral : theme.textMuted,
                            opacity: previewing ? pulse : 0.3,
                          }}
                        />
                      ))}
                    </View>
                    <PlushButton
                      size="sm"
                      variant={selected ? 'champagne' : 'primary'}
                      label={selected ? 'Active' : 'Use Tone'}
                      theme={theme}
                      plushTexture={plushTexture}
                      onPress={() => updatePreferences({ notificationTone: tone.id })}
                    />
                  </View>
                </PlushCushionCard>
              );
            })}
          </View>
        </PlushCushionCard>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, gap: 14 },
  card: { padding: 18, gap: 14 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 17, fontWeight: '800' },
  toneCard: { padding: 14, borderRadius: 20, gap: 10 },
});
