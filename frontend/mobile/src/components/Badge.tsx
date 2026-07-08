import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { theme, radius, spacing } from '@/theme';
import { Text } from './Text';

interface Props {
  label: string;
  tone?: 'gold' | 'success' | 'warning' | 'danger' | 'info' | 'neutral';
  size?: 'sm' | 'md';
  style?: ViewStyle;
  iconLeft?: React.ReactNode;
}

const palette: Record<NonNullable<Props['tone']>, { bg: string; fg: string; border: string }> = {
  gold: {
    bg: 'rgba(217,180,65,0.15)',
    fg: theme.accent,
    border: 'rgba(217,180,65,0.4)',
  },
  success: { bg: 'rgba(63,166,110,0.15)', fg: theme.success, border: 'rgba(63,166,110,0.4)' },
  warning: { bg: 'rgba(224,168,46,0.18)', fg: theme.warning, border: 'rgba(224,168,46,0.4)' },
  danger: { bg: 'rgba(209,72,72,0.15)', fg: theme.danger, border: 'rgba(209,72,72,0.4)' },
  info: { bg: 'rgba(91,141,239,0.15)', fg: theme.info, border: 'rgba(91,141,239,0.4)' },
  neutral: { bg: theme.bgGlass, fg: theme.textMuted, border: theme.border },
};

export function Badge({ label, tone = 'gold', size = 'md', style, iconLeft }: Props) {
  const c = palette[tone];
  const padV = size === 'sm' ? 2 : 4;
  const padH = size === 'sm' ? spacing.sm : spacing.md;
  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: c.bg,
          borderColor: c.border,
          paddingVertical: padV,
          paddingHorizontal: padH,
        },
        style,
      ]}
    >
      {iconLeft ? <View style={{ marginRight: 4 }}>{iconLeft}</View> : null}
      <Text variant={size === 'sm' ? 'caption' : 'bodySmall'} color={c.fg}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.pill,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
});
