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
const QUILTED_FABRIC_TILE = require('../../assets/textures/quilted_fabric.jpg');
const EMBROIDERY_TILE = require('../../assets/textures/embroidery.jpg');

export type PlushTone =
  | 'canvas'
  | 'surfacePlush'
  | 'velvetShell'
  | 'feltInset'
  | 'surface'
  | 'raspberry'
  | 'quilted'
  | 'embroidery'
  | 'satin';

export function getTextureForTone(tone: PlushTone, theme: PurlaTheme): ImageSourcePropType {
  if (tone === 'raspberry') return RASPBERRY_FUR_TILE;
  if (tone === 'velvetShell') return ROSE_SHELL_FUR_TILE;
  if (tone === 'quilted') return QUILTED_FABRIC_TILE;
  if (tone === 'embroidery') return EMBROIDERY_TILE;
  if (tone === 'satin') return CREAM_FELT_TILE;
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
 * Photorealistic seamless tiled plush fur, velvet, quilted fabric, satin & embroidery texture overlay.
 */
export function PlushTextureOverlay({
  enabled,
  theme,
  tone = 'canvas',
}: {
  enabled: boolean;
  theme: PurlaTheme;
  tone?: PlushTone;
}) {
  if (!enabled) return null;
  const isDark = theme.mode === 'dark';
  const tile = getTextureForTone(tone, theme);

  const glazeColor =
    tone === 'raspberry'
      ? 'rgba(182, 54, 108, 0.36)'
      : tone === 'velvetShell'
        ? isDark
          ? 'rgba(72, 22, 48, 0.48)'
          : 'rgba(225, 180, 198, 0.56)'
        : tone === 'quilted'
          ? isDark
            ? 'rgba(38, 12, 26, 0.56)'
            : 'rgba(247, 232, 220, 0.58)'
          : tone === 'embroidery'
            ? 'rgba(64, 19, 43, 0.42)'
            : tone === 'satin'
              ? 'rgba(255, 241, 230, 0.78)'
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
          { backgroundColor: isDark || tone === 'embroidery' || tone === 'raspberry' ? 'rgba(255, 226, 240, 0.24)' : 'rgba(255, 255, 255, 0.85)' },
        ]}
      />
      <View
        style={[
          styles.bottomVelvetShade,
          { backgroundColor: isDark || tone === 'embroidery' ? 'rgba(10, 2, 7, 0.48)' : 'rgba(136, 70, 99, 0.18)' },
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
  tone?: Exclude<PlushTone, 'canvas'>;
  style?: StyleProp<ViewStyle>;
}) {
  const bg =
    tone === 'raspberry'
      ? PURLA_COLORS.raspberryVelvet
      : tone === 'satin'
        ? PURLA_COLORS.champagneCream
        : tone === 'embroidery'
          ? '#4D1836'
          : tone === 'quilted'
            ? theme.surfacePlush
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
          borderColor: tone === 'satin' ? 'rgba(201, 78, 131, 0.35)' : theme.borderSubtle,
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
  embroidered = false,
}: {
  label: string;
  size?: number;
  embroidered?: boolean;
}) {
  const ringRadius = Math.round((size + 10) / 2);
  return (
    <ImageBackground
      source={embroidered ? EMBROIDERY_TILE : ROSE_SHELL_FUR_TILE}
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
    padding: 4,
    backgroundColor: PURLA_COLORS.dustyRose,
    elevation: 5,
    shadowColor: '#0A0207',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.4,
    shadowRadius: 6,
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
