import type { TextStyle, ViewStyle } from 'react-native';

/**
 * ChronoAI design tokens: the single source of truth for the look.
 * Components never hard-code colours, sizes or fonts; they read these.
 */

export const lightColors = {
  background: '#F8F9FC',
  surface: '#FFFFFF',
  surfaceMuted: '#F1F3F9',
  border: '#E7EAF2',

  textPrimary: '#172033',
  // As specified. ~3:1 on white, below WCAG AA for small text.
  // Recommended accessible alternative: '#6B7488' (~4.6:1). See docs/ARCHITECTURE.md.
  textSecondary: '#8A94A6',
  textOnPrimary: '#FFFFFF',

  primary: '#635BFF',
  primarySoft: '#EEEDFF',
  secondary: '#8B7CFF', // reserved for AI moments
  secondarySoft: '#F3F1FF',

  success: '#16A34A',
  successSoft: '#E8F7EE',
  warning: '#F97316',
  warningSoft: '#FFF1E7',
  danger: '#E5484D',
  dangerSoft: '#FDECEC',

  tabBar: '#FFFFFF',
  overlay: 'rgba(23, 32, 51, 0.45)',

  category: {
    work: '#635BFF',
    personal: '#F97316',
    health: '#16A34A',
    social: '#8B7CFF',
  },
  categorySoft: {
    work: '#EEEDFF',
    personal: '#FFF1E7',
    health: '#E8F7EE',
    social: '#F3F1FF',
  },
};

export type ThemeColors = typeof lightColors;

export const darkColors: ThemeColors = {
  background: '#0D111C',
  surface: '#161B29',
  surfaceMuted: '#1D2333',
  border: '#262D3F',

  textPrimary: '#F3F5FA',
  textSecondary: '#98A2B6',
  textOnPrimary: '#FFFFFF',

  primary: '#7A73FF',
  primarySoft: '#25234A',
  secondary: '#A396FF',
  secondarySoft: '#262243',

  success: '#34C77B',
  successSoft: '#15301F',
  warning: '#FB923C',
  warningSoft: '#3A2414',
  danger: '#F26D71',
  dangerSoft: '#3A1A1C',

  tabBar: '#161B29',
  overlay: 'rgba(0, 0, 0, 0.55)',

  category: {
    work: '#7A73FF',
    personal: '#FB923C',
    health: '#34C77B',
    social: '#A396FF',
  },
  categorySoft: {
    work: '#25234A',
    personal: '#3A2414',
    health: '#15301F',
    social: '#262243',
  },
};

export const spacing = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 40,
} as const;

export const radius = {
  sm: 10,
  md: 14,
  lg: 20,
  xl: 28,
  pill: 999,
} as const;

export const fonts = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
} as const;

export const typography = {
  display: { fontFamily: fonts.bold, fontSize: 30, lineHeight: 36, letterSpacing: -0.6 },
  title: { fontFamily: fonts.bold, fontSize: 22, lineHeight: 28, letterSpacing: -0.3 },
  heading: { fontFamily: fonts.semibold, fontSize: 17, lineHeight: 22, letterSpacing: -0.1 },
  body: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22 },
  bodyStrong: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 22 },
  label: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 18 },
  caption: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 16 },
  overline: { fontFamily: fonts.semibold, fontSize: 11, lineHeight: 14, letterSpacing: 0.8, textTransform: 'uppercase' },
} satisfies Record<string, TextStyle>;

export type TypographyVariant = keyof typeof typography;

/** Soft shadows; stronger in dark mode where black shadows are subtle. */
export function makeShadows(scheme: 'light' | 'dark') {
  const color = scheme === 'dark' ? '#000000' : '#172033';
  const k = scheme === 'dark' ? 3 : 1;
  return {
    card: {
      shadowColor: color,
      shadowOpacity: 0.06 * k,
      shadowRadius: 16,
      shadowOffset: { width: 0, height: 6 },
      elevation: 3,
    },
    floating: {
      shadowColor: color,
      shadowOpacity: 0.1 * k,
      shadowRadius: 24,
      shadowOffset: { width: 0, height: 10 },
      elevation: 10,
    },
    glow: {
      shadowColor: '#635BFF',
      shadowOpacity: 0.35,
      shadowRadius: 14,
      shadowOffset: { width: 0, height: 6 },
      elevation: 8,
    },
  } satisfies Record<string, ViewStyle>;
}

export type Shadows = ReturnType<typeof makeShadows>;

export const motion = {
  fast: 150,
  normal: 250,
  slow: 400,
  pressScale: 0.97,
  enterOffset: 12,
} as const;

/** Minimum touch target (Android and iOS guidelines). */
export const TOUCH_TARGET = 44;
