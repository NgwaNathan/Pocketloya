import { Platform, TextStyle } from 'react-native';

/**
 * We pair a serif display face (CormorantGaramond) for hero / headlines —
 * evoking law books and authority — with Poppins for body / UI. Fonts are
 * loaded via expo-font in the root layout. Falls back to the system serif/sans
 * if the font hasn't loaded yet so the screen still renders.
 */

export const fonts = {
  serif: 'CormorantGaramond-SemiBold',
  serifRegular: 'CormorantGaramond-Regular',
  serifBold: 'CormorantGaramond-Bold',
  sans: 'Poppins-Regular',
  sansMedium: 'Poppins-Medium',
  sansSemibold: 'Poppins-SemiBold',
  sansBold: 'Poppins-Bold',
} as const;

const sansFallback = Platform.select({
  ios: 'System',
  android: 'sans-serif',
  default: 'System',
});

const serifFallback = Platform.select({
  ios: 'Georgia',
  android: 'serif',
  default: 'serif',
});

type Variant =
  | 'displayHero'
  | 'displayLarge'
  | 'h1'
  | 'h2'
  | 'h3'
  | 'titleSerif'
  | 'bodyLarge'
  | 'body'
  | 'bodySmall'
  | 'label'
  | 'caption'
  | 'overline'
  | 'monoSmall';

export const variants: Record<Variant, TextStyle> = {
  displayHero: {
    fontFamily: fonts.serifBold,
    fontSize: 44,
    lineHeight: 52,
    letterSpacing: -0.5,
  },
  displayLarge: {
    fontFamily: fonts.serif,
    fontSize: 36,
    lineHeight: 44,
    letterSpacing: -0.3,
  },
  h1: {
    fontFamily: fonts.serif,
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.2,
  },
  h2: {
    fontFamily: fonts.sansSemibold,
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: -0.2,
  },
  h3: {
    fontFamily: fonts.sansSemibold,
    fontSize: 18,
    lineHeight: 24,
  },
  titleSerif: {
    fontFamily: fonts.serif,
    fontSize: 20,
    lineHeight: 26,
  },
  bodyLarge: {
    fontFamily: fonts.sans,
    fontSize: 15,
    lineHeight: 23,
  },
  body: {
    fontFamily: fonts.sans,
    fontSize: 14,
    lineHeight: 21,
  },
  bodySmall: {
    fontFamily: fonts.sans,
    fontSize: 13,
    lineHeight: 19,
  },
  label: {
    fontFamily: fonts.sansMedium,
    fontSize: 14,
    lineHeight: 20,
  },
  caption: {
    fontFamily: fonts.sans,
    fontSize: 12,
    lineHeight: 17,
  },
  overline: {
    fontFamily: fonts.sansSemibold,
    fontSize: 11,
    lineHeight: 15,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  monoSmall: {
    fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }),
    fontSize: 12,
    lineHeight: 17,
  },
};

export type TypographyVariant = Variant;

export function withFontFallback(style: TextStyle): TextStyle {
  // Replace not-yet-loaded font names with platform fallback
  const family = style.fontFamily;
  if (!family) return style;
  if (family.startsWith('Cormorant')) return { ...style, fontFamily: serifFallback };
  if (family.startsWith('Poppins')) return { ...style, fontFamily: sansFallback };
  return style;
}
