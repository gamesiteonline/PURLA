export const PURLA_COLORS = {
  raspberryVelvet: '#C94E83',
  deepPlum: '#321323',
  dustyRose: '#A95778',
  champagneCream: '#F7E8DC',
  softCoral: '#F18BA7',
  mutedLavender: '#A99AC7',
  status: {
    success: '#2E8B6E',
    warning: '#C97B2B',
    danger: '#C93B52',
    info: '#6A5B95',
  },
} as const;

export interface PurlaTheme {
  mode: 'light' | 'dark';
  canvas: string;
  velvetShell: string;
  surface: string;
  surfacePlush: string;
  surfaceMuted: string;
  feltInset: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  accentSoft: string;
  accentText: string;
  borderSubtle: string;
  borderStrong: string;
  bubbleOutgoing: string;
  bubbleOutgoingText: string;
  bubbleIncoming: string;
  bubbleIncomingText: string;
}

export const LIGHT_PLUSH_THEME: PurlaTheme = {
  mode: 'light',
  canvas: '#F3E4DA',
  velvetShell: '#DFB5C5',
  surface: '#FBF4EE',
  surfacePlush: '#EFE0D5',
  surfaceMuted: '#E9D6CA',
  feltInset: '#E6D2C7',
  textPrimary: '#321323',
  textSecondary: '#623D4E',
  textMuted: '#886173',
  accent: '#C94E83',
  accentSoft: '#FCECF2',
  accentText: '#FFFFFF',
  borderSubtle: 'rgba(50, 19, 35, 0.12)',
  borderStrong: 'rgba(50, 19, 35, 0.22)',
  bubbleOutgoing: '#C94E83',
  bubbleOutgoingText: '#FFFFFF',
  bubbleIncoming: '#FFF9F5',
  bubbleIncomingText: '#321323',
};

export const DARK_PLUSH_THEME: PurlaTheme = {
  mode: 'dark',
  canvas: '#220C18',
  velvetShell: '#44182F',
  surface: '#361426',
  surfacePlush: '#471A32',
  surfaceMuted: '#2B0F1E',
  feltInset: '#250C1A',
  textPrimary: '#F7E8DC',
  textSecondary: '#E3C7D3',
  textMuted: '#B994A6',
  accent: '#DF6698',
  accentSoft: 'rgba(201, 78, 131, 0.28)',
  accentText: '#FFFFFF',
  borderSubtle: 'rgba(247, 232, 220, 0.12)',
  borderStrong: 'rgba(247, 232, 220, 0.24)',
  bubbleOutgoing: '#C94E83',
  bubbleOutgoingText: '#FFFFFF',
  bubbleIncoming: '#471A32',
  bubbleIncomingText: '#F7E8DC',
};

export const PURLA_TYPOGRAPHY = {
  headingFont: 'Plus Jakarta Sans',
  bodyFont: 'Inter',
  monoFont: 'JetBrains Mono',
} as const;

export const PURLA_RADII = {
  sm: 10,
  md: 16,
  lg: 22,
  xl: 28,
  pill: 9999,
} as const;

export const PURLA_MOTION = {
  pressScale: 0.97,
  fastMs: 140,
  normalMs: 200,
  easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
} as const;
