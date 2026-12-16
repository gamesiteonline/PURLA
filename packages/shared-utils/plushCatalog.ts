export type PlushToneCategory =
  | 'soft'
  | 'playful'
  | 'classic'
  | 'elegant'
  | 'gentle'
  | 'purla';

export type NotificationToneCategory = PlushToneCategory;

export interface NotificationToneDefinition {
  id: string;
  name: string;
  category: PlushToneCategory;
  categoryLabel: string;
  description: string;
  durationMs: number;
  notesHz: number[];
  waveform: 'sine' | 'triangle';
}

export const PURLA_NOTIFICATION_TONES: NotificationToneDefinition[] = [
  {
    id: 'purla_velvet_chime',
    name: 'Velvet Heartbeat',
    category: 'purla',
    categoryLabel: 'Unique PURLA',
    description: 'Signature warm fifth chime with a soft rose shimmer',
    durationMs: 920,
    notesHz: [523.25, 659.25, 783.99, 1046.5],
    waveform: 'sine',
  },
  {
    id: 'purla_plush_stitch',
    name: 'Raspberry Bloom',
    category: 'purla',
    categoryLabel: 'Unique PURLA',
    description: 'Ascending cashmere arpeggio crafted for PURLA alerts',
    durationMs: 1050,
    notesHz: [440, 554.37, 659.25, 880],
    waveform: 'triangle',
  },
  {
    id: 'soft_cotton_drop',
    name: 'Cotton Dew',
    category: 'soft',
    categoryLabel: 'Soft',
    description: 'Single cushioned droplet tone',
    durationMs: 650,
    notesHz: [587.33, 739.99],
    waveform: 'sine',
  },
  {
    id: 'soft_cloud_sigh',
    name: 'Cloud Pillow',
    category: 'soft',
    categoryLabel: 'Soft',
    description: 'Ultra-low warmth two-note hush',
    durationMs: 780,
    notesHz: [392.0, 523.25],
    waveform: 'sine',
  },
  {
    id: 'playful_popcorn',
    name: 'Berry Bounce',
    category: 'playful',
    categoryLabel: 'Playful',
    description: 'Lighthearted staccato three-note hop',
    durationMs: 720,
    notesHz: [523.25, 659.25, 880.0],
    waveform: 'triangle',
  },
  {
    id: 'playful_teddy_bell',
    name: 'Button Chime',
    category: 'playful',
    categoryLabel: 'Playful',
    description: 'Bright toybox glockenspiel tap',
    durationMs: 760,
    notesHz: [659.25, 783.99, 987.77],
    waveform: 'sine',
  },
  {
    id: 'classic_double_bell',
    name: 'Atelier Bell',
    category: 'classic',
    categoryLabel: 'Classic',
    description: 'Clean studio desk bell cadence',
    durationMs: 850,
    notesHz: [698.46, 698.46, 932.33],
    waveform: 'triangle',
  },
  {
    id: 'classic_courier',
    name: 'Silk Dispatch',
    category: 'classic',
    categoryLabel: 'Classic',
    description: 'Balanced two-step message ping',
    durationMs: 680,
    notesHz: [493.88, 659.25],
    waveform: 'sine',
  },
  {
    id: 'elegant_champagne',
    name: 'Champagne Harp',
    category: 'elegant',
    categoryLabel: 'Elegant',
    description: 'Sustained major-seventh evening chord',
    durationMs: 1120,
    notesHz: [440.0, 554.37, 659.25, 830.61],
    waveform: 'sine',
  },
  {
    id: 'elegant_moon_silk',
    name: 'Plum Sonata',
    category: 'elegant',
    categoryLabel: 'Elegant',
    description: 'Poised velvet minor-to-major resolve',
    durationMs: 1080,
    notesHz: [392.0, 493.88, 587.33, 783.99],
    waveform: 'sine',
  },
  {
    id: 'gentle_evening_breeze',
    name: 'Lullaby Thread',
    category: 'gentle',
    categoryLabel: 'Gentle',
    description: 'Quiet warm whisper for calm focus',
    durationMs: 900,
    notesHz: [349.23, 440.0, 523.25],
    waveform: 'sine',
  },
  {
    id: 'gentle_rain_petal',
    name: 'Petal Whisper',
    category: 'gentle',
    categoryLabel: 'Gentle',
    description: 'Mellow descending breeze',
    durationMs: 880,
    notesHz: [587.33, 493.88, 392.0],
    waveform: 'sine',
  },
];

export type PlushEmojiCategory =
  | 'hearts'
  | 'faces'
  | 'celebration'
  | 'animals'
  | 'nature'
  | 'gifts';

export type PlushArtworkKind =
  | 'heart_raspberry'
  | 'heart_coral'
  | 'heart_lavender'
  | 'heart_sparkle'
  | 'face_smile'
  | 'face_laugh'
  | 'face_love'
  | 'face_cry'
  | 'face_wink'
  | 'star_gold'
  | 'confetti_burst'
  | 'clap_plush'
  | 'teddy_cocoa'
  | 'teddy_pink'
  | 'bunny_cream'
  | 'kitty_plum'
  | 'flower_cherry'
  | 'rose_velvet'
  | 'gift_plush'
  | 'ribbon_pink'
  | 'crown_plush'
  | 'gem_lavender';

export interface PlushEmojiItem {
  id: string;
  token: string; // serialized compact token persisted in DB reactions/messages e.g. ":purla_heart_raspberry:" or mapped emoji
  unicodeFallback: string;
  label: string;
  category: PlushEmojiCategory;
  keywords: string[];
  artwork: PlushArtworkKind;
  popularScore: number;
}

export interface PlushStickerItem {
  id: string;
  packId: string;
  packName: string;
  label: string;
  caption: string;
  artwork: PlushArtworkKind;
  bgTone: 'fur' | 'velvet' | 'satin' | 'embroidery';
}

export const PURLA_EMOJIS: PlushEmojiItem[] = [
  { id: 'heart_raspberry', token: '❤️', unicodeFallback: '❤️', label: 'Raspberry Plush Heart', category: 'hearts', keywords: ['heart', 'love', 'raspberry', 'plush'], artwork: 'heart_raspberry', popularScore: 100 },
  { id: 'heart_coral', token: '🩷', unicodeFallback: '🩷', label: 'Coral Velvet Heart', category: 'hearts', keywords: ['heart', 'pink', 'soft'], artwork: 'heart_coral', popularScore: 95 },
  { id: 'heart_lavender', token: '💜', unicodeFallback: '💜', label: 'Plum Lavender Heart', category: 'hearts', keywords: ['purple', 'heart', 'plum'], artwork: 'heart_lavender', popularScore: 94 },
  { id: 'heart_sparkle', token: '💖', unicodeFallback: '💖', label: 'Sparkle Plush Heart', category: 'hearts', keywords: ['sparkle', 'love', 'glow'], artwork: 'heart_sparkle', popularScore: 91 },

  { id: 'face_smile', token: '😊', unicodeFallback: '😊', label: 'Cozy Smile', category: 'faces', keywords: ['smile', 'happy', 'warm'], artwork: 'face_smile', popularScore: 96 },
  { id: 'face_laugh', token: '😂', unicodeFallback: '😂', label: 'Laughing Plush', category: 'faces', keywords: ['laugh', 'funny', 'haha', 'joy'], artwork: 'face_laugh', popularScore: 92 },
  { id: 'face_love', token: '🥰', unicodeFallback: '🥰', label: 'Adoring Plush', category: 'faces', keywords: ['love', 'adore', 'hearts'], artwork: 'face_love', popularScore: 93 },
  { id: 'face_cry', token: '🥹', unicodeFallback: '🥹', label: 'Touched / Crying', category: 'faces', keywords: ['cry', 'sad', 'emotional', 'tears'], artwork: 'face_cry', popularScore: 84 },
  { id: 'face_wink', token: '😉', unicodeFallback: '😉', label: 'Playful Wink', category: 'faces', keywords: ['wink', 'playful'], artwork: 'face_wink', popularScore: 80 },

  { id: 'star_gold', token: '⭐', unicodeFallback: '⭐', label: 'Champagne Star', category: 'celebration', keywords: ['star', 'favorite', 'shine'], artwork: 'star_gold', popularScore: 90 },
  { id: 'confetti_burst', token: '🎉', unicodeFallback: '🎉', label: 'Velvet Confetti', category: 'celebration', keywords: ['party', 'celebrate', 'yay'], artwork: 'confetti_burst', popularScore: 89 },
  { id: 'clap_plush', token: '👏', unicodeFallback: '👏', label: 'Soft Applause', category: 'celebration', keywords: ['clap', 'bravo', 'cheer'], artwork: 'clap_plush', popularScore: 85 },
  { id: 'crown_plush', token: '👑', unicodeFallback: '👑', label: 'Plush Crown', category: 'celebration', keywords: ['crown', 'royal', 'queen', 'king'], artwork: 'crown_plush', popularScore: 82 },

  { id: 'teddy_cocoa', token: '🧸', unicodeFallback: '🧸', label: 'Cozy Teddy Bear', category: 'animals', keywords: ['teddy', 'bear', 'cute', 'purla'], artwork: 'teddy_cocoa', popularScore: 98 },
  { id: 'teddy_pink', token: '🐻', unicodeFallback: '🐻', label: 'Rose Plush Bear', category: 'animals', keywords: ['bear', 'pink', 'teddy'], artwork: 'teddy_pink', popularScore: 88 },
  { id: 'bunny_cream', token: '🐰', unicodeFallback: '🐰', label: 'Champagne Bunny', category: 'animals', keywords: ['bunny', 'rabbit', 'soft'], artwork: 'bunny_cream', popularScore: 86 },
  { id: 'kitty_plum', token: '🐱', unicodeFallback: '🐱', label: 'Velvet Kitty', category: 'animals', keywords: ['cat', 'kitty', 'cute'], artwork: 'kitty_plum', popularScore: 87 },

  { id: 'flower_cherry', token: '🌸', unicodeFallback: '🌸', label: 'Silk Blossom', category: 'nature', keywords: ['flower', 'blossom', 'pink'], artwork: 'flower_cherry', popularScore: 90 },
  { id: 'rose_velvet', token: '🌹', unicodeFallback: '🌹', label: 'Raspberry Rose', category: 'nature', keywords: ['rose', 'flower', 'velvet'], artwork: 'rose_velvet', popularScore: 83 },

  { id: 'gift_plush', token: '🎁', unicodeFallback: '🎁', label: 'Satin Gift Box', category: 'gifts', keywords: ['gift', 'present', 'box'], artwork: 'gift_plush', popularScore: 86 },
  { id: 'ribbon_pink', token: '🎀', unicodeFallback: '🎀', label: 'Velvet Bow', category: 'gifts', keywords: ['ribbon', 'bow', 'cute'], artwork: 'ribbon_pink', popularScore: 85 },
  { id: 'gem_lavender', token: '💎', unicodeFallback: '💎', label: 'Lavender Gem', category: 'gifts', keywords: ['gem', 'jewel', 'lavender'], artwork: 'gem_lavender', popularScore: 79 },
];

export const PURLA_STICKERS: PlushStickerItem[] = [
  { id: 'stk_hug_bear', packId: 'cozy_teddy', packName: 'Cozy Teddy', label: 'Big Plush Hug', caption: 'Sending a softer hug', artwork: 'teddy_cocoa', bgTone: 'fur' },
  { id: 'stk_rose_bear', packId: 'cozy_teddy', packName: 'Cozy Teddy', label: 'Berry Teddy', caption: 'Thinking of you', artwork: 'teddy_pink', bgTone: 'satin' },
  { id: 'stk_sleepy_bunny', packId: 'cozy_teddy', packName: 'Cozy Teddy', label: 'Pillow Bunny', caption: 'Cozy vibes tonight', artwork: 'bunny_cream', bgTone: 'velvet' },
  { id: 'stk_velvet_kitty', packId: 'cozy_teddy', packName: 'Cozy Teddy', label: 'Atelier Kitty', caption: 'Purring hello!', artwork: 'kitty_plum', bgTone: 'embroidery' },

  { id: 'stk_velvet_heart', packId: 'velvet_hearts', packName: 'Velvet Hearts', label: 'Raspberry Heart', caption: 'Love you loads', artwork: 'heart_raspberry', bgTone: 'fur' },
  { id: 'stk_sparkle_heart', packId: 'velvet_hearts', packName: 'Velvet Hearts', label: 'Sparkle Felt', caption: 'So grateful!', artwork: 'heart_sparkle', bgTone: 'embroidery' },
  { id: 'stk_coral_bow', packId: 'velvet_hearts', packName: 'Velvet Hearts', label: 'Satin Bow', caption: 'Wrapped with care', artwork: 'ribbon_pink', bgTone: 'satin' },
  { id: 'stk_adore_face', packId: 'velvet_hearts', packName: 'Velvet Hearts', label: 'Heart Eyes Plush', caption: 'Absolutely adorable', artwork: 'face_love', bgTone: 'velvet' },

  { id: 'stk_party_pop', packId: 'celebration', packName: 'Celebration', label: 'Celebration Burst', caption: 'Cheers to this!', artwork: 'confetti_burst', bgTone: 'fur' },
  { id: 'stk_star_prize', packId: 'celebration', packName: 'Celebration', label: 'Golden Star', caption: 'You shine bright', artwork: 'star_gold', bgTone: 'velvet' },
  { id: 'stk_royal_crown', packId: 'celebration', packName: 'Celebration', label: 'Plush Crown', caption: 'Royalty mode', artwork: 'crown_plush', bgTone: 'embroidery' },
  { id: 'stk_gift_drop', packId: 'celebration', packName: 'Celebration', label: 'Surprise Box', caption: 'Little gift for you', artwork: 'gift_plush', bgTone: 'satin' },
];

export function findPlushEmojiByToken(token: string): PlushEmojiItem | undefined {
  return PURLA_EMOJIS.find((e) => e.token === token || e.unicodeFallback === token || `:${e.id}:` === token);
}
