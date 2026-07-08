import React from 'react';
import { Text as RNText, TextProps as RNTextProps, TextStyle } from 'react-native';
import { theme, variants, withFontFallback, type TypographyVariant } from '@/theme';

interface Props extends RNTextProps {
  variant?: TypographyVariant;
  color?: string;
  align?: TextStyle['textAlign'];
  weight?: 'regular' | 'medium' | 'semibold' | 'bold';
  italic?: boolean;
  // Whether the styles in `variants` map should be loosely applied (skipping
  // the font family) so the system font is used. Useful when fonts haven't
  // loaded yet but we still want to render structure.
  systemFont?: boolean;
}

export function Text({
  variant = 'body',
  color,
  align,
  weight,
  italic,
  style,
  systemFont,
  ...rest
}: Props) {
  const base = variants[variant];
  let resolved: TextStyle = systemFont ? withFontFallback(base) : base;
  if (color) resolved = { ...resolved, color };
  else resolved = { ...resolved, color: theme.text };
  if (align) resolved = { ...resolved, textAlign: align };
  if (italic) resolved = { ...resolved, fontStyle: 'italic' };
  return <RNText {...rest} style={[resolved, style]} />;
}
