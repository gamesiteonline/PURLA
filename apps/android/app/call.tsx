import React, { useEffect, useRef, useState } from 'react';
import { Animated, SafeAreaView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { PURLA_COLORS } from '../../../../packages/design-tokens';
import { formatCallDuration } from '../../../../packages/shared-utils';
import { PlushAvatar, PlushCushionCard, PlushTextureOverlay } from '../src/components/AndroidPlush';
import { PlushButton, PlushIconButton } from '../src/components/PlushKit';
import { useAndroidPurla } from '../src/context/AndroidPurlaContext';

type AndroidCallState =
  | 'outgoing_voice'
  | 'incoming_voice'
  | 'active_voice'
  | 'incoming_video'
  | 'active_video'
  | 'reconnecting'
  | 'missed';

export default function AndroidImmersiveCallScreen() {
  const params = useLocalSearchParams<{
    peerId?: string;
    peerName?: string;
    callType?: 'voice' | 'video';
    state?: AndroidCallState;
  }>();
  const router = useRouter();
  const { api, theme, plushTexture } = useAndroidPurla();

  const peerName = params.peerName || 'Besties';
  const callType = params.callType === 'video' ? 'video' : 'voice';
  const [callState, setCallState] = useState<AndroidCallState>(
    params.state || (callType === 'video' ? 'active_video' : 'outgoing_voice')
  );
  const [muted, setMuted] = useState(false);
  const [speaker, setSpeaker] = useState(true);
  const [cameraOff, setCameraOff] = useState(callType === 'voice');
  const [elapsedSec, setElapsedSec] = useState(0);

  const breathe = useRef(new Animated.Value(1)).current;
  const wave = useRef(new Animated.Value(0.5)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(breathe, { toValue: 1.06, duration: 1500, useNativeDriver: true }),
        Animated.timing(breathe, { toValue: 1, duration: 1500, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [breathe]);

  useEffect(() => {
    const wLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(wave, { toValue: 1, duration: 360, useNativeDriver: true }),
        Animated.timing(wave, { toValue: 0.35, duration: 360, useNativeDriver: true }),
      ])
    );
    wLoop.start();
    return () => wLoop.stop();
  }, [wave]);

  useEffect(() => {
    if (callState === 'outgoing_voice') {
      const id = setTimeout(() => setCallState('active_voice'), 2400);
      return () => clearTimeout(id);
    }
  }, [callState]);

  useEffect(() => {
    if (callState !== 'active_voice' && callState !== 'active_video') return;
    const id = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [callState]);

  const handleEndCall = async () => {
    if (params.peerId) {
      await api
        .createCallLog({
          calleeId: params.peerId,
          callType,
          status: callState === 'active_voice' || callState === 'active_video' ? 'ended' : 'missed',
          durationSeconds: elapsedSec,
        })
        .catch(() => {});
    }
    router.back();
  };

  const statusText =
    callState === 'missed'
      ? `Missed ${callType} call`
      : callState === 'reconnecting'
        ? 'Reconnecting softly...'
        : callState === 'incoming_voice'
          ? 'Incoming voice call...'
          : callState === 'incoming_video'
            ? 'Incoming video call...'
            : callState === 'outgoing_voice'
              ? 'Ringing...'
              : `Connected · ${formatCallDuration(elapsedSec)}`;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: PURLA_COLORS.plumNight }]}>
      <PlushTextureOverlay enabled={plushTexture} theme={theme} tone="velvetShell" />

      <View style={styles.topRow}>
        <PlushCushionCard theme={theme} plushTexture={plushTexture} tone="surfacePlush" style={styles.statusChip}>
          <Text style={{ color: '#F7E8DC', fontWeight: '700', fontSize: 12 }}>
            PURLA {callType.toUpperCase()} · {callState.replace('_', ' ')}
          </Text>
        </PlushCushionCard>

        <PlushButton
          size="sm"
          variant="champagne"
          label="Message"
          theme={theme}
          plushTexture={plushTexture}
          onPress={() => router.back()}
        />
      </View>

      <View style={styles.center}>
        <Animated.View style={{ transform: [{ scale: callState === 'missed' ? 1 : breathe }] }}>
          <PlushAvatar label={peerName} size={118} embroidered />
        </Animated.View>

        <Text style={styles.peerName}>{peerName}</Text>
        <Text style={styles.statusText}>{statusText}</Text>

        {callState !== 'missed' && (
          <View style={styles.wavePill}>
            {[16, 26, 20, 32, 22, 28, 16, 24, 18].map((h, i) => (
              <Animated.View
                key={i}
                style={{
                  width: 5,
                  height: muted ? 8 : h,
                  borderRadius: 4,
                  backgroundColor: PURLA_COLORS.softCoral,
                  opacity: muted ? 0.3 : wave,
                }}
              />
            ))}
          </View>
        )}
      </View>

      <View style={styles.dockWrap}>
        <PlushCushionCard theme={theme} plushTexture={plushTexture} tone="velvetShell" style={styles.dock}>
          {callState === 'incoming_voice' || callState === 'incoming_video' ? (
            <View style={styles.incomingRow}>
              <PlushIconButton
                symbol="✕"
                variant="danger"
                size={64}
                theme={theme}
                plushTexture={plushTexture}
                onPress={handleEndCall}
              />
              <PlushButton
                variant="champagne"
                label="Message"
                theme={theme}
                plushTexture={plushTexture}
                onPress={() => router.back()}
              />
              <PlushIconButton
                symbol="✆"
                variant="fur"
                size={64}
                theme={theme}
                plushTexture={plushTexture}
                onPress={() => setCallState(callState === 'incoming_video' ? 'active_video' : 'active_voice')}
              />
            </View>
          ) : callState === 'missed' ? (
            <View style={styles.incomingRow}>
              <PlushButton
                label="Call Back"
                theme={theme}
                plushTexture={plushTexture}
                onPress={() => setCallState('outgoing_voice')}
              />
              <PlushButton
                variant="champagne"
                label="Dismiss"
                theme={theme}
                plushTexture={plushTexture}
                onPress={() => router.back()}
              />
            </View>
          ) : (
            <View style={styles.controlsRow}>
              <PlushIconButton
                symbol={muted ? '🔇' : '🎙'}
                variant={muted ? 'danger' : 'velvet'}
                size={52}
                theme={theme}
                plushTexture={plushTexture}
                onPress={() => setMuted((m) => !m)}
              />
              <PlushIconButton
                symbol={speaker ? '🔊' : '🔈'}
                variant={speaker ? 'champagne' : 'velvet'}
                size={52}
                theme={theme}
                plushTexture={plushTexture}
                onPress={() => setSpeaker((s) => !s)}
              />
              {callType === 'video' && (
                <PlushIconButton
                  symbol={cameraOff ? '🚫' : '📹'}
                  variant={cameraOff ? 'danger' : 'velvet'}
                  size={52}
                  theme={theme}
                  plushTexture={plushTexture}
                  onPress={() => setCameraOff((c) => !c)}
                />
              )}
              <PlushButton
                variant="danger"
                label="End Call"
                theme={theme}
                plushTexture={plushTexture}
                onPress={handleEndCall}
              />
            </View>
          )}
        </PlushCushionCard>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'space-between' },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 14,
  },
  statusChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 99 },
  center: { alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 24 },
  peerName: { color: '#FFF4EC', fontSize: 28, fontWeight: '800', marginTop: 8 },
  statusText: { color: '#E3C7D3', fontSize: 15, fontWeight: '600' },
  wavePill: {
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 5,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 99,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  dockWrap: { padding: 18 },
  dock: { padding: 18, borderRadius: 30 },
  incomingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around' },
  controlsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
});
