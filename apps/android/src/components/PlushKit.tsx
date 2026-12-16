import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  Vibration,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { PURLA_COLORS, type PurlaTheme } from '../../../../packages/design-tokens';
import type { ChatMessage } from '../../../../packages/shared-types';
import {
  PURLA_EMOJIS,
  PURLA_STICKERS,
  findPlushEmojiByToken,
  type PlushArtworkKind,
  type PlushEmojiCategory,
  type PlushEmojiItem,
  type PlushStickerItem,
} from '../../../../packages/shared-utils';
import { PlushCushionCard, PlushTextureOverlay, type PlushTone } from './AndroidPlush';

function hapticPress() {
  try {
    Vibration.vibrate(10);
  } catch {
    // ignore on platforms without vibrator
  }
}

/* -------------------------------------------------------------------------- */
/*  PlushButton & PlushIconButton                                             */
/* -------------------------------------------------------------------------- */
export function PlushButton({
  label,
  onPress,
  theme,
  plushTexture = true,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  icon,
  style,
}: {
  label: string;
  onPress: () => void;
  theme: PurlaTheme;
  plushTexture?: boolean;
  variant?: 'primary' | 'velvet' | 'champagne' | 'secondary' | 'danger' | 'ghost' | 'fab';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  disabled?: boolean;
  icon?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const scale = useRef(new Animated.Value(1)).current;
  const isDisabled = disabled || loading;

  const tone: PlushTone =
    variant === 'primary' || variant === 'fab'
      ? 'raspberry'
      : variant === 'champagne'
        ? 'satin'
        : variant === 'velvet'
          ? 'velvetShell'
          : 'surfacePlush';

  const bg =
    variant === 'danger'
      ? '#B02F44'
      : variant === 'ghost'
        ? 'transparent'
        : variant === 'champagne'
          ? PURLA_COLORS.champagneCream
          : variant === 'primary' || variant === 'fab'
            ? PURLA_COLORS.raspberryVelvet
            : variant === 'velvet'
              ? theme.velvetShell
              : theme.surfacePlush;

  const textColor =
    variant === 'champagne'
      ? PURLA_COLORS.deepPlum
      : variant === 'primary' || variant === 'danger' || variant === 'fab'
        ? '#FFFFFF'
        : theme.textPrimary;

  const padV = size === 'sm' ? 9 : size === 'lg' ? 15 : 12;
  const padH = size === 'sm' ? 14 : size === 'lg' ? 22 : 18;

  const onPressIn = () => {
    Animated.spring(scale, { toValue: 0.96, useNativeDriver: true }).start();
  };
  const onPressOut = () => {
    Animated.spring(scale, { toValue: 1, friction: 4, useNativeDriver: true }).start();
  };

  return (
    <Animated.View style={[{ transform: [{ scale }], opacity: isDisabled ? 0.45 : 1 }, style]}>
      <Pressable
        disabled={isDisabled}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        onPress={() => {
          hapticPress();
          onPress();
        }}
        style={[
          styles.btnBase,
          variant === 'fab' && styles.fabBase,
          {
            backgroundColor: bg,
            borderColor: variant === 'ghost' ? 'transparent' : theme.borderSubtle,
            borderWidth: variant === 'ghost' ? 0 : 1.5,
            paddingVertical: variant === 'fab' ? 0 : padV,
            paddingHorizontal: variant === 'fab' ? 0 : padH,
          },
        ]}
      >
        {variant !== 'ghost' && variant !== 'danger' && (
          <PlushTextureOverlay enabled={plushTexture} theme={theme} tone={tone} />
        )}
        <View style={styles.btnInner}>
          {loading ? (
            <ActivityIndicator size="small" color={textColor} />
          ) : icon ? (
            <Text style={{ color: textColor, fontWeight: '800', fontSize: 14 }}>{icon}</Text>
          ) : null}
          <Text style={[styles.btnText, { color: textColor, fontSize: size === 'sm' ? 12 : 14 }]}>{label}</Text>
        </View>
      </Pressable>
    </Animated.View>
  );
}

export function PlushIconButton({
  symbol,
  onPress,
  theme,
  plushTexture = true,
  variant = 'velvet',
  active = false,
  size = 44,
  accessibilityLabel,
}: {
  symbol: string;
  onPress: () => void;
  theme: PurlaTheme;
  plushTexture?: boolean;
  variant?: 'fur' | 'velvet' | 'champagne' | 'danger';
  active?: boolean;
  size?: number;
  accessibilityLabel?: string;
}) {
  const tone: PlushTone = active || variant === 'fur' ? 'raspberry' : variant === 'champagne' ? 'satin' : 'surfacePlush';
  const bg =
    active || variant === 'fur'
      ? PURLA_COLORS.raspberryVelvet
      : variant === 'danger'
        ? '#B02F44'
        : variant === 'champagne'
          ? PURLA_COLORS.champagneCream
          : theme.surfacePlush;
  const color =
    active || variant === 'fur' || variant === 'danger'
      ? '#FFFFFF'
      : variant === 'champagne'
        ? PURLA_COLORS.deepPlum
        : theme.textPrimary;

  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      onPress={() => {
        hapticPress();
        onPress();
      }}
      style={({ pressed }) => [
        styles.iconBtnBase,
        {
          width: size,
          height: size,
          borderRadius: Math.round(size / 2),
          backgroundColor: bg,
          borderColor: theme.borderSubtle,
          transform: [{ scale: pressed ? 0.92 : 1 }],
        },
      ]}
    >
      {variant !== 'danger' && <PlushTextureOverlay enabled={plushTexture} theme={theme} tone={tone} />}
      <Text style={{ color, fontWeight: '800', fontSize: Math.round(size * 0.36) }}>{symbol}</Text>
    </Pressable>
  );
}

/* -------------------------------------------------------------------------- */
/*  PlushToggle, PlushCheckbox, PlushRadio, PlushSlider, SegmentedControl     */
/* -------------------------------------------------------------------------- */
export function PlushToggle({
  value,
  onValueChange,
  theme,
  plushTexture = true,
  label,
  description,
}: {
  value: boolean;
  onValueChange: (next: boolean) => void;
  theme: PurlaTheme;
  plushTexture?: boolean;
  label?: string;
  description?: string;
}) {
  const anim = useRef(new Animated.Value(value ? 1 : 0)).current;

  useEffect(() => {
    Animated.spring(anim, {
      toValue: value ? 1 : 0,
      friction: 6,
      tension: 80,
      useNativeDriver: true,
    }).start();
  }, [value, anim]);

  const translateX = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [2, 24],
  });

  const switchTrack = (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      onPress={() => {
        hapticPress();
        onValueChange(!value);
      }}
      style={[
        styles.toggleTrack,
        {
          backgroundColor: value ? PURLA_COLORS.raspberryVelvet : theme.feltInset,
          borderColor: theme.borderSubtle,
        },
      ]}
    >
      <PlushTextureOverlay enabled={plushTexture && value} theme={theme} tone="raspberry" />
      <Animated.View
        style={[
          styles.toggleThumb,
          {
            transform: [{ translateX }],
            backgroundColor: value ? '#FFF8F3' : '#B994A6',
          },
        ]}
      />
    </Pressable>
  );

  if (!label) return switchTrack;

  return (
    <Pressable
      onPress={() => {
        hapticPress();
        onValueChange(!value);
      }}
      style={styles.toggleRow}
    >
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ color: theme.textPrimary, fontWeight: '700', fontSize: 14 }}>{label}</Text>
        {description && <Text style={{ color: theme.textMuted, fontSize: 12 }}>{description}</Text>}
      </View>
      {switchTrack}
    </Pressable>
  );
}

export function PlushCheckbox({
  checked,
  onChange,
  theme,
  plushTexture = true,
  label,
  subtitle,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  theme: PurlaTheme;
  plushTexture?: boolean;
  label?: string;
  subtitle?: string;
}) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      onPress={() => {
        hapticPress();
        onChange(!checked);
      }}
      style={styles.checkRow}
    >
      <View
        style={[
          styles.checkBox,
          {
            backgroundColor: checked ? PURLA_COLORS.raspberryVelvet : theme.feltInset,
            borderColor: checked ? '#F18BA7' : theme.borderStrong,
          },
        ]}
      >
        {checked && <PlushTextureOverlay enabled={plushTexture} theme={theme} tone="raspberry" />}
        {checked && <Text style={{ color: '#FFF', fontWeight: '900', fontSize: 13 }}>✓</Text>}
      </View>
      {label && (
        <View style={{ flex: 1 }}>
          <Text style={{ color: theme.textPrimary, fontWeight: '600', fontSize: 14 }}>{label}</Text>
          {subtitle && <Text style={{ color: theme.textMuted, fontSize: 12 }}>{subtitle}</Text>}
        </View>
      )}
    </Pressable>
  );
}

export function PlushRadio({
  selected,
  onSelect,
  label,
  theme,
}: {
  selected: boolean;
  onSelect: () => void;
  label: string;
  theme: PurlaTheme;
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      onPress={() => {
        hapticPress();
        onSelect();
      }}
      style={styles.checkRow}
    >
      <View
        style={[
          styles.radioOuter,
          {
            backgroundColor: selected ? PURLA_COLORS.raspberryVelvet : theme.feltInset,
            borderColor: selected ? '#F18BA7' : theme.borderStrong,
          },
        ]}
      >
        {selected && <View style={styles.radioDot} />}
      </View>
      <Text style={{ color: theme.textPrimary, fontWeight: '600', fontSize: 14 }}>{label}</Text>
    </Pressable>
  );
}

export function PlushSegmentedControl<T extends string>({
  options,
  value,
  onChange,
  theme,
  plushTexture = true,
}: {
  options: Array<{ id: T; label: string }>;
  value: T;
  onChange: (val: T) => void;
  theme: PurlaTheme;
  plushTexture?: boolean;
}) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.segContainer}>
      <View style={[styles.segTrack, { backgroundColor: theme.feltInset, borderColor: theme.borderSubtle }]}>
        {options.map((opt) => {
          const active = opt.id === value;
          return (
            <Pressable
              key={opt.id}
              onPress={() => {
                hapticPress();
                onChange(opt.id);
              }}
              style={[
                styles.segItem,
                active && {
                  backgroundColor: PURLA_COLORS.raspberryVelvet,
                },
              ]}
            >
              {active && <PlushTextureOverlay enabled={plushTexture} theme={theme} tone="raspberry" />}
              <Text style={{ color: active ? '#FFFFFF' : theme.textSecondary, fontWeight: '700', fontSize: 12 }}>
                {opt.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </ScrollView>
  );
}

export function PlushSelect<T extends string>({
  label,
  value,
  options,
  onChange,
  theme,
  plushTexture = true,
}: {
  label?: string;
  value: T;
  options: Array<{ value: T; label: string }>;
  onChange: (val: T) => void;
  theme: PurlaTheme;
  plushTexture?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value) || options[0];

  return (
    <View style={{ gap: 6 }}>
      {label && <Text style={{ color: theme.textSecondary, fontSize: 12, fontWeight: '700' }}>{label}</Text>}
      <Pressable
        onPress={() => setOpen(true)}
        style={[
          styles.selectTrigger,
          { backgroundColor: theme.surfacePlush, borderColor: theme.borderSubtle },
        ]}
      >
        <PlushTextureOverlay enabled={plushTexture} theme={theme} tone="surfacePlush" />
        <Text style={{ color: theme.textPrimary, fontWeight: '600', fontSize: 14, textTransform: 'capitalize' }}>
          {selected?.label}
        </Text>
        <Text style={{ color: PURLA_COLORS.raspberryVelvet, fontWeight: '900' }}>▾</Text>
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.modalOverlay} onPress={() => setOpen(false)}>
          <PlushCushionCard theme={theme} plushTexture={plushTexture} tone="velvetShell" style={styles.selectSheet}>
            <Text style={{ color: theme.textPrimary, fontSize: 16, fontWeight: '800', marginBottom: 8 }}>
              {label || 'Select option'}
            </Text>
            <ScrollView style={{ maxHeight: 320 }}>
              {options.map((opt) => {
                const active = opt.value === value;
                return (
                  <Pressable
                    key={opt.value}
                    onPress={() => {
                      hapticPress();
                      onChange(opt.value);
                      setOpen(false);
                    }}
                    style={[
                      styles.selectOption,
                      active && { backgroundColor: PURLA_COLORS.raspberryVelvet },
                    ]}
                  >
                    <Text
                      style={{
                        color: active ? '#FFF' : theme.textPrimary,
                        fontWeight: active ? '800' : '600',
                        textTransform: 'capitalize',
                      }}
                    >
                      {opt.label}
                    </Text>
                    {active && <Text style={{ color: '#FFF', fontWeight: '900' }}>✓</Text>}
                  </Pressable>
                );
              })}
            </ScrollView>
          </PlushCushionCard>
        </Pressable>
      </Modal>
    </View>
  );
}

export function PlushSearchField({
  value,
  onChangeText,
  placeholder = 'Search...',
  theme,
}: {
  value: string;
  onChangeText: (t: string) => void;
  placeholder?: string;
  theme: PurlaTheme;
}) {
  return (
    <View style={[styles.searchField, { backgroundColor: theme.feltInset, borderColor: theme.borderSubtle }]}>
      <Text style={{ color: PURLA_COLORS.softCoral, fontWeight: '800', fontSize: 14 }}>⌕</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={theme.textMuted}
        style={{ flex: 1, color: theme.textPrimary, fontSize: 14 }}
      />
      {value.length > 0 && (
        <Pressable onPress={() => onChangeText('')}>
          <Text style={{ color: theme.textMuted, fontWeight: '800' }}>✕</Text>
        </Pressable>
      )}
    </View>
  );
}

export function PlushBadge({ label, champagne = false }: { label: string | number; champagne?: boolean }) {
  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: champagne ? PURLA_COLORS.champagneCream : PURLA_COLORS.raspberryVelvet },
      ]}
    >
      <Text style={{ color: champagne ? PURLA_COLORS.deepPlum : '#FFFFFF', fontSize: 11, fontWeight: '800' }}>
        {label}
      </Text>
    </View>
  );
}

export function PlushProgress({ value, theme }: { value: number; theme: PurlaTheme }) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <View style={[styles.progressTrack, { backgroundColor: theme.feltInset, borderColor: theme.borderSubtle }]}>
      <View style={[styles.progressFill, { width: `${pct}%` }]} />
    </View>
  );
}

export function PlushLoader({ label = 'Loading...', theme }: { label?: string; theme: PurlaTheme }) {
  return (
    <View style={[styles.loaderPill, { backgroundColor: theme.surfacePlush, borderColor: theme.borderSubtle }]}>
      <ActivityIndicator size="small" color={PURLA_COLORS.raspberryVelvet} />
      <Text style={{ color: theme.textSecondary, fontSize: 12, fontWeight: '600' }}>{label}</Text>
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/*  Custom 3D Layered Plush Artwork & Emoji/Sticker Pickers                   */
/* -------------------------------------------------------------------------- */
export function PlushArtworkView({ kind, size = 28 }: { kind: PlushArtworkKind; size?: number }) {
  const isHeart = kind.startsWith('heart');
  const isFace = kind.startsWith('face');
  const isTeddy = kind.startsWith('teddy');
  const isFlower = kind === 'flower_cherry' || kind === 'rose_velvet';

  const bg =
    kind === 'heart_coral' || kind === 'ribbon_pink'
      ? '#E96A92'
      : kind === 'heart_lavender' || kind === 'gem_lavender'
        ? '#8B73B8'
        : isFace || kind === 'star_gold' || kind === 'crown_plush'
          ? '#F0AE5A'
          : kind === 'teddy_cocoa'
            ? '#A96B4B'
            : kind === 'bunny_cream'
              ? '#F7E8DC'
              : kind === 'kitty_plum'
                ? '#783658'
                : isFlower
                  ? '#D85F8E'
                  : PURLA_COLORS.raspberryVelvet;

  const badgeSymbol = isHeart
    ? '♥'
    : kind === 'face_love'
      ? '😍'
      : kind === 'face_laugh'
        ? '😂'
        : kind === 'face_wink'
          ? '😉'
          : kind === 'face_cry'
            ? '😢'
            : isFace
              ? '☺'
              : isTeddy
                ? 'ʕ•ᴥ•ʔ'
                : kind === 'bunny_cream'
                  ? '૮₍･ᴥ･₎ა'
                  : kind === 'kitty_plum'
                    ? '(=^･^=)'
                    : kind === 'star_gold'
                      ? '★'
                      : kind === 'crown_plush'
                        ? '♔'
                        : isFlower
                          ? '✿'
                          : kind === 'gem_lavender'
                            ? '◆'
                            : '✦';

  const textColor = kind === 'bunny_cream' ? PURLA_COLORS.deepPlum : '#FFF9F5';

  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size / 2),
        backgroundColor: bg,
        borderWidth: 1.5,
        borderColor: 'rgba(255,240,235,0.65)',
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: '#12040B',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.42,
        shadowRadius: 4,
        elevation: 4,
      }}
    >
      <View
        style={{
          position: 'absolute',
          top: 2,
          left: Math.round(size * 0.22),
          width: Math.round(size * 0.42),
          height: Math.max(3, Math.round(size * 0.14)),
          borderRadius: 99,
          backgroundColor: 'rgba(255,255,255,0.42)',
        }}
      />
      <Text
        style={{
          color: textColor,
          fontWeight: '900',
          fontSize: isTeddy || kind === 'bunny_cream' || kind === 'kitty_plum' ? Math.max(8, Math.round(size * 0.25)) : Math.round(size * 0.48),
        }}
      >
        {badgeSymbol}
      </Text>
    </View>
  );
}

export function PlushEmojiPicker({
  theme,
  plushTexture = true,
  onSelectEmoji,
  onSelectSticker,
}: {
  theme: PurlaTheme;
  plushTexture?: boolean;
  onSelectEmoji: (item: PlushEmojiItem) => void;
  onSelectSticker?: (stk: PlushStickerItem) => void;
}) {
  const [tab, setTab] = useState<'emojis' | 'stickers'>('emojis');
  const [category, setCategory] = useState<'all' | PlushEmojiCategory>('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PURLA_EMOJIS.filter((item) => {
      if (category !== 'all' && item.category !== category) return false;
      if (q) return item.label.toLowerCase().includes(q) || item.keywords.some((k) => k.includes(q));
      return true;
    });
  }, [category, query]);

  return (
    <PlushCushionCard theme={theme} plushTexture={plushTexture} tone="velvetShell" style={{ padding: 12, gap: 10 }}>
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
        <PlushSegmentedControl
          theme={theme}
          plushTexture={plushTexture}
          value={tab}
          onChange={setTab}
          options={[
            { id: 'emojis', label: '3D Emojis' },
            ...(onSelectSticker ? [{ id: 'stickers' as const, label: 'Sticker Packs' }] : []),
          ]}
        />
      </View>

      <PlushSearchField value={query} onChangeText={setQuery} placeholder="Search plush emojis..." theme={theme} />

      {tab === 'emojis' ? (
        <>
          <PlushSegmentedControl
            theme={theme}
            plushTexture={plushTexture}
            value={category}
            onChange={setCategory}
            options={[
              { id: 'all', label: 'All' },
              { id: 'hearts', label: 'Hearts' },
              { id: 'faces', label: 'Faces' },
              { id: 'animals', label: 'Teddy' },
              { id: 'celebration', label: 'Celebrate' },
              { id: 'nature', label: 'Flowers' },
              { id: 'gifts', label: 'Gifts' },
            ]}
          />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {filtered.map((item) => (
              <Pressable
                key={item.id}
                onPress={() => {
                  hapticPress();
                  onSelectEmoji(item);
                }}
                style={[styles.emojiTile, { backgroundColor: theme.surfacePlush, borderColor: theme.borderSubtle }]}
              >
                <PlushArtworkView kind={item.artwork} size={30} />
              </Pressable>
            ))}
          </View>
        </>
      ) : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {PURLA_STICKERS.map((stk) => (
            <Pressable
              key={stk.id}
              onPress={() => {
                hapticPress();
                onSelectSticker?.(stk);
              }}
              style={[styles.stickerTile, { backgroundColor: theme.surfacePlush, borderColor: theme.borderSubtle }]}
            >
              <PlushArtworkView kind={stk.artwork} size={42} />
              <Text style={{ color: theme.textPrimary, fontSize: 11, fontWeight: '700' }} numberOfLines={1}>
                {stk.label}
              </Text>
            </Pressable>
          ))}
        </View>
      )}
    </PlushCushionCard>
  );
}

/* -------------------------------------------------------------------------- */
/*  PlushMessageBubble (with Stickers, Reactions, Selection Mode)             */
/* -------------------------------------------------------------------------- */
export function PlushMessageBubble({
  msg,
  mine,
  theme,
  plushTexture = true,
  selectionMode = false,
  selected = false,
  onToggleSelect,
  onReact,
}: {
  msg: ChatMessage;
  mine: boolean;
  theme: PurlaTheme;
  plushTexture?: boolean;
  selectionMode?: boolean;
  selected?: boolean;
  onToggleSelect?: () => void;
  onReact?: (token: string) => void;
}) {
  const stickerMatch = !msg.deletedAt ? msg.body.trim().match(/^\[STICKER:([a-z0-9_]+)\]$/i) : null;
  const sticker = stickerMatch ? PURLA_STICKERS.find((s) => s.id === stickerMatch[1]) || null : null;

  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: mine ? 'flex-end' : 'flex-start', gap: 8 }}>
      {selectionMode && onToggleSelect && (
        <PlushCheckbox checked={selected} onChange={onToggleSelect} theme={theme} plushTexture={plushTexture} />
      )}

      <View style={{ maxWidth: '82%', alignItems: mine ? 'flex-end' : 'flex-start', gap: 4 }}>
        {sticker ? (
          <PlushCushionCard
            theme={theme}
            plushTexture={plushTexture}
            tone={sticker.bgTone === 'fur' ? 'raspberry' : sticker.bgTone === 'satin' ? 'satin' : 'embroidery'}
            style={{ padding: 14, alignItems: 'center', gap: 6, borderRadius: 24 }}
          >
            <PlushArtworkView kind={sticker.artwork} size={62} />
            <Text style={{ color: sticker.bgTone === 'satin' ? PURLA_COLORS.deepPlum : '#FFF', fontWeight: '800', fontSize: 13 }}>
              {sticker.label}
            </Text>
            <Text style={{ color: sticker.bgTone === 'satin' ? PURLA_COLORS.deepPlum : 'rgba(255,255,255,0.82)', fontSize: 11 }}>
              {sticker.caption}
            </Text>
          </PlushCushionCard>
        ) : (
          <Pressable
            onLongPress={() => onReact?.('💜')}
            style={[
              styles.bubble,
              mine
                ? {
                    backgroundColor: theme.bubbleOutgoing,
                    borderBottomRightRadius: 6,
                  }
                : {
                    backgroundColor: theme.bubbleIncoming,
                    borderColor: theme.borderSubtle,
                    borderWidth: 1.5,
                    borderBottomLeftRadius: 6,
                  },
            ]}
          >
            <PlushTextureOverlay enabled={plushTexture} theme={theme} tone={mine ? 'raspberry' : 'surfacePlush'} />

            {msg.replyToPreview && (
              <View style={[styles.replyBox, { backgroundColor: mine ? 'rgba(0,0,0,0.22)' : theme.feltInset }]}>
                <Text style={{ color: mine ? '#FFF' : theme.accent, fontWeight: '700', fontSize: 11 }}>
                  {msg.replyToPreview.senderName}
                </Text>
                <Text style={{ color: mine ? 'rgba(255,255,255,0.85)' : theme.textSecondary, fontSize: 11 }} numberOfLines={1}>
                  {msg.replyToPreview.body}
                </Text>
              </View>
            )}

            <Text style={{ color: mine ? theme.bubbleOutgoingText : theme.bubbleIncomingText, fontSize: 15, lineHeight: 21 }}>
              {msg.body}
            </Text>
            <Text style={{ color: mine ? 'rgba(255,255,255,0.78)' : theme.textMuted, fontSize: 10, marginTop: 4, textAlign: 'right' }}>
              {msg.status}
            </Text>
          </Pressable>
        )}

        {msg.reactions.length > 0 && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {msg.reactions.map((rx) => {
              const mapped = findPlushEmojiByToken(rx.emoji);
              return (
                <Pressable
                  key={rx.emoji}
                  onPress={() => onReact?.(rx.emoji)}
                  style={[
                    styles.rxChip,
                    {
                      backgroundColor: rx.userReacted ? PURLA_COLORS.raspberryVelvet : theme.surfacePlush,
                      borderColor: theme.borderSubtle,
                    },
                  ]}
                >
                  <PlushArtworkView kind={mapped?.artwork || 'heart_raspberry'} size={16} />
                  <Text style={{ color: rx.userReacted ? '#FFF' : theme.textPrimary, fontSize: 11, fontWeight: '700' }}>
                    {rx.count}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  btnBase: {
    borderRadius: 18,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: '#0A0207',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.38,
    shadowRadius: 10,
  },
  fabBase: {
    width: 56,
    height: 56,
    borderRadius: 28,
  },
  btnInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  btnText: {
    fontWeight: '700',
  },
  iconBtnBase: {
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    elevation: 5,
    shadowColor: '#0A0207',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
  },
  toggleTrack: {
    width: 54,
    height: 32,
    borderRadius: 16,
    borderWidth: 1.5,
    justifyContent: 'center',
    overflow: 'hidden',
  },
  toggleThumb: {
    width: 24,
    height: 24,
    borderRadius: 12,
    elevation: 4,
    shadowColor: '#0A0207',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.4,
    shadowRadius: 4,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  checkBox: {
    width: 24,
    height: 24,
    borderRadius: 9,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  radioOuter: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: '#FFFFFF',
  },
  segContainer: { flexGrow: 1 },
  segTrack: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: 18,
    borderWidth: 1,
    gap: 4,
  },
  segItem: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 14,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 16,
    borderWidth: 1.5,
    overflow: 'hidden',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(14, 4, 10, 0.72)',
    justifyContent: 'center',
    padding: 20,
  },
  selectSheet: {
    padding: 18,
    borderRadius: 26,
  },
  selectOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    marginBottom: 4,
  },
  searchField: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 99,
    borderWidth: 1,
  },
  badge: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    paddingHorizontal: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressTrack: {
    height: 12,
    borderRadius: 6,
    borderWidth: 1,
    padding: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
    backgroundColor: PURLA_COLORS.raspberryVelvet,
  },
  loaderPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 18,
    borderWidth: 1,
    alignSelf: 'center',
  },
  emojiTile: {
    width: 48,
    height: 48,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stickerTile: {
    width: '30%',
    padding: 10,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    gap: 6,
  },
  bubble: {
    padding: 13,
    borderRadius: 22,
    overflow: 'hidden',
    elevation: 5,
    shadowColor: '#0A0207',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.36,
    shadowRadius: 8,
  },
  replyBox: {
    padding: 8,
    borderRadius: 12,
    borderLeftWidth: 3,
    borderLeftColor: '#F18BA7',
    marginBottom: 6,
  },
  rxChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 99,
    borderWidth: 1,
  },
});
