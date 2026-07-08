/**
 * PocketLoya design palette.
 *
 * Visual identity: midnight navy (justice / depth) + warm gold (gavel, scales,
 * authority) + ivory parchment for text. Inspired by classical law iconography
 * — courthouse, leather-bound books, brass instruments — translated to a
 * modern, clean mobile experience.
 */

export const palette = {
  // Primary — deep midnight navy
  midnight: {
    900: '#050B14',
    800: '#0A1929',
    700: '#0F2238',
    600: '#142B47',
    500: '#1B3658',
    400: '#284A75',
    300: '#3F6594',
  },
  // Accent — warm authoritative gold
  gold: {
    900: '#5C4A14',
    800: '#7A641D',
    700: '#A18429',
    600: '#C7A436',
    500: '#D9B441', // primary gold
    400: '#E5C770',
    300: '#F1DBA0',
    200: '#F8EBC9',
    100: '#FCF6E4',
  },
  // Ivory / parchment text on dark
  ivory: {
    100: '#FAF7F0',
    200: '#EFE9DA',
    300: '#D9D2C0',
    400: '#9F9B8D',
    500: '#6E6B61',
  },
  // Semantic
  success: '#3FA66E',
  warning: '#E0A82E',
  danger: '#D14848',
  info: '#5B8DEF',

  // Glass / translucent
  glass: 'rgba(255,255,255,0.06)',
  glassStrong: 'rgba(255,255,255,0.12)',
  glassBorder: 'rgba(217,180,65,0.18)',
} as const;

export type ThemeMode = 'dark' | 'light';

export const darkTheme = {
  mode: 'dark' as const,
  bg: palette.midnight[900],
  bgElevated: palette.midnight[800],
  bgCard: palette.midnight[700],
  bgGlass: palette.glass,
  bgGlassStrong: palette.glassStrong,
  border: 'rgba(217,180,65,0.16)',
  borderStrong: 'rgba(217,180,65,0.32)',
  text: palette.ivory[100],
  textMuted: palette.ivory[300],
  textFaint: palette.ivory[400],
  accent: palette.gold[500],
  accentSoft: palette.gold[300],
  accentDeep: palette.gold[700],
  primary: palette.midnight[400],
  success: palette.success,
  warning: palette.warning,
  danger: palette.danger,
  info: palette.info,

  gradientHero: [palette.midnight[900], palette.midnight[700], palette.midnight[800]],
  gradientGold: [palette.gold[600], palette.gold[400], palette.gold[500]],
  gradientCard: ['rgba(255,255,255,0.04)', 'rgba(255,255,255,0.01)'],
};

export type Theme = typeof darkTheme;

export const theme = darkTheme;
