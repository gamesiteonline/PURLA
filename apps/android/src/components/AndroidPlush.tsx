import React from 'react';
import { Image, StyleSheet, Text, View, type ImageStyle, type StyleProp, type ViewStyle } from 'react-native';
import { PURLA_COLORS, type PurlaTheme } from '../../../../packages/design-tokens';

const APP_ICON = require('../../assets/icon.png');

export function PurlaAppIcon({
  size = 64,
  style,
}: {
  size?: number;
  style?: StyleProp<ImageStyle>;
}) {
  return (
    <View
      style={[
        styles.iconFrame,
        {
          width: size,
          height: size,
          borderRadius: Math.round(size * 0.28),
        },
      ]}
    >
      <Image
        source={APP_ICON}
        style={[
          {
            width: size,
            height: size,
            borderRadius: Math.round(size * 0.28),
          },
          style,
        ]}
        resizeMode="cover"
      />
    </View>
  );
}

/**
 * Lightweight native velvet-nap gleam + plush stitch sheen overlay.
 * Activated whenever AccountPreferences.plushTexture is enabled.
 */
export function PlushTextureOverlay({
  enabled,
  theme,
}: {
  enabled: boolean;
  theme: PurlaTheme;
}) {
  if (!enabled) return null;
  const isDark = theme.mode === 'dark';

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View
        style={[
          styles.topNapHighlight,
          { backgroundColor: isDark ? 'rgba(255, 226, 240, 0.08)' : 'rgba(255, 255, 255, 0.55)' },
        ]}
      />
      <View
        style={[
          styles.ambientPlumGlow,
          { backgroundColor: isDark ? 'rgba(201, 78, 131, 0.06)' : 'rgba(201, 78, 131, 0.04)' },
        ]}
      />
      <View
        style={[
          styles.bottomVelvetShade,
          { backgroundColor: isDark ? 'rgba(10, 2, 7, 0.22)' : 'rgba(85, 29, 55, 0.05)' },
        ]}
      />
    </View>
  );
}

export function PlushCushionCard({
  children,
  theme,
  plushTexture = true,
  tone = 'surfacePlush',
  style,
}: {
  children: React.ReactNode;
  theme: PurlaTheme;
  plushTexture?: boolean;
  tone?: 'surfacePlush' | 'velvetShell' | 'feltInset' | 'surface';
  style?: StyleProp<ViewStyle>;
}) {
  const bg =
    tone === 'velvetShell'
      ? theme.velvetShell
      : tone === 'feltInset'
        ? theme.feltInset
        : tone === 'surface'
          ? theme.surface
          : theme.surfacePlush;

  const isInset = tone === 'feltInset';

  return (
    <View
      style={[
        styles.cushionCard,
        {
          backgroundColor: bg,
          borderColor: theme.borderSubtle,
          shadowOpacity: plushTexture && !isInset ? (theme.mode === 'dark' ? 0.42 : 0.16) : 0,
          elevation: plushTexture && !isInset ? 5 : 0,
        },
        style,
      ]}
    >
      <PlushTextureOverlay enabled={plushTexture && !isInset} theme={theme} />
      {children}
    </View>
  );
}

export function PlushAvatar({
  label,
  size = 44,
}: {
  label: string;
  size?: number;
}) {
  const ringRadius = Math.round((size + 6) / 2);
  return (
    <View
      style={[
        styles.avatarRing,
        {
          borderRadius: ringRadius,
        },
      ]}
    >
      <View
        style={[
          styles.avatarCore,
          {
            width: size,
            height: size,
            borderRadius: Math.round(size / 2),
          },
        ]}
      >
        <Text style={[styles.avatarText, { fontSize: Math.max(14, Math.round(size * 0.38)) }]}>
          {(label.trim()[0] || 'P').toUpperCase()}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  iconFrame: {
    overflow: 'hidden',
    elevation: 8,
    shadowColor: '#12040B',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.45,
    shadowRadius: 12,
  },
  topNapHighlight: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1.5,
  },
  ambientPlumGlow: {
    ...StyleSheet.absoluteFillObject,
  },
  bottomVelvetShade: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 2,
  },
  cushionCard: {
    borderRadius: 22,
    borderWidth: 1,
    overflow: 'hidden',
    shadowColor: '#0A0207',
    shadowOffset: { width: 0, height: 5 },
    shadowRadius: 10,
  },
  avatarRing: {
    padding: 2.5,
    backgroundColor: PURLA_COLORS.dustyRose,
    elevation: 3,
    shadowColor: '#0A0207',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  avatarCore: {
    backgroundColor: PURLA_COLORS.deepPlum,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: PURLA_COLORS.champagneCream,
    fontWeight: '700',
  },
});
