import React from 'react';
import { StyleSheet, View, ViewProps } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { theme, radius, spacing } from '@/theme';

interface Props extends ViewProps {
  children: React.ReactNode;
  variant?: 'glass' | 'solid' | 'gold';
  padding?: number;
  bordered?: boolean;
}

export function Card({
  children,
  variant = 'glass',
  padding = spacing.lg,
  bordered = true,
  style,
  ...rest
}: Props) {
  if (variant === 'gold') {
    return (
      <View
        style={[
          styles.base,
          {
            padding,
            borderWidth: 1,
            borderColor: 'rgba(217,180,65,0.5)',
            overflow: 'hidden',
          },
          style,
        ]}
        {...rest}
      >
        <LinearGradient
          colors={['rgba(217,180,65,0.2)', 'rgba(217,180,65,0.05)'] as unknown as readonly [string, string]}
          style={StyleSheet.absoluteFill}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        />
        {children}
      </View>
    );
  }

  if (variant === 'solid') {
    return (
      <View
        style={[
          styles.base,
          {
            padding,
            backgroundColor: theme.bgCard,
            borderWidth: bordered ? 1 : 0,
            borderColor: theme.border,
          },
          style,
        ]}
        {...rest}
      >
        {children}
      </View>
    );
  }

  // glass
  return (
    <View
      style={[
        styles.base,
        {
          padding,
          backgroundColor: theme.bgGlass,
          borderWidth: bordered ? 1 : 0,
          borderColor: theme.border,
        },
        style,
      ]}
      {...rest}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.lg,
  },
});
