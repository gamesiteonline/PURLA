import React from 'react';
import {
  Image,
  ImageBackground,
  StyleSheet,
  Text,
  View,
  type ImageSourcePropType,
  type ImageStyle,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { PURLA_COLORS, type PurlaTheme } from '../../../../packages/design-tokens';

const APP_ICON = require('../../assets/icon.png');
const PLUM_FUR_TILE = require('../../assets/textures/plum_fur.jpg');
const RASPBERRY_FUR_TILE = require('../../assets/textures/raspberry_fur.jpg');
const CREAM_FELT_TILE = require('../../assets/textures/cream_felt.jpg');
const ROSE_SHELL_FUR_TILE = require('../../assets/textures/rose_shell_fur.jpg');

export function getTextureForTone(
  tone: 'canvas' | 'surfacePlush' | 'velvetShell' | 'feltInset' | 'surface' | 'raspberry',
  theme: PurlaTheme
): ImageSourcePropType {
  if (tone === 'raspberry') return RASPBERRY_FUR_TILE;
  if (tone === 'velvetShell') return ROSE_SHELL_FUR_TILE;
  return theme.mode === 'dark' ? PLUM_FUR_TILE : CREAM_FELT_TILE;
}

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
 * Photorealistic seamless tiled faux-fur & wool-felt texture backdrop for native Expo views.
 * Activated whenever AccountPreferences.plushTexture is enabled.
 */
export function PlushTextureOverlay({
  enabled,
  theme,
  tone = 'canvas',
}: {
  enabled: boolean;
  theme: PurlaTheme;
  tone?: 'canvas' | 'surfacePlush' | 'velvetShell' | 'feltInset' | 'surface' | 'raspberry';
}) {
  if (!enabled) return null;
  const isDark = theme.mode === 'dark';
  const tile = getTextureForTone(tone, theme);

  const glazeColor =
    tone === 'raspberry'
      ? 'rgba(182, 54, 108, 0.38)'
      : tone === 'velvetShell'
        ? isDark
          ? 'rgba(72, 22, 48, 0.48)'
          : 'rgba(225, 180, 198, 0.56)'
        : tone === 'feltInset'
          ? isDark
            ? 'rgba(22, 6, 15, 0.68)'
            : 'rgba(218, 194, 182, 0.68)'
          : tone === 'canvas'
            ? isDark
              ? 'rgba(28, 8, 19, 0.44)'
              : 'rgba(247, 232, 220, 0.56)'
            : isDark
              ? 'rgba(54, 20, 38, 0.52)'
              : 'rgba(255, 249, 245, 0.72)';

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Image
        source={tile}
        resizeMode="repeat"
        style={[StyleSheet.absoluteFill, { width: '100%', height: '100%', opacity: 0.94 }]}
      />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: glazeColor }]} />
      <View
        style={[
          styles.topNapHighlight,
          { backgroundColor: isDark ? 'rgba(255, 226, 240, 0.22)' : 'rgba(255, 255, 255, 0.8)' },
        ]}
      />
      <View
        style={[
          styles.bottomVelvetShade,
          { backgroundColor: isDark ? 'rgba(10, 2, 7, 0.45)' : 'rgba(136, 70, 99, 0.16)' },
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
  tone?: 'surfacePlush' | 'velvetShell' | 'feltInset' | 'surface' | 'raspberry';
  style?: StyleProp<ViewStyle>;
}) {
  const bg =
    tone === 'raspberry'
      ? PURLA_COLORS.raspberryVelvet
      : tone === 'velvetShell'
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
          shadowOpacity: plushTexture && !isInset ? (theme.mode === 'dark' ? 0.58 : 0.22) : 0,
          elevation: plushTexture && !isInset ? 7 : 0,
        },
        style,
      ]}
    >
      <PlushTextureOverlay enabled={plushTexture} theme={theme} tone={tone} />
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
  const ringRadius = Math.round((size + 8) / 2);
  return (
    <ImageBackground
      source={ROSE_SHELL_FUR_TILE}
      resizeMode="repeat"
      imageStyle={{ borderRadius: ringRadius }}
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
    </ImageBackground>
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
    height: 2,
  },
  bottomVelvetShade: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 3,
  },
  cushionCard: {
    borderRadius: 24,
    borderWidth: 1.5,
    overflow: 'hidden',
    shadowColor: '#060104',
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 12,
  },
  avatarRing: {
    padding: 3.5,
    backgroundColor: PURLA_COLORS.dustyRose,
    elevation: 4,
    shadowColor: '#0A0207',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.38,
    shadowRadius: 5,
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
