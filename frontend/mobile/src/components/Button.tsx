import React from 'react';
import {
  Pressable,
  StyleSheet,
  View,
  ActivityIndicator,
  ViewStyle,
  TextStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { theme, radius, spacing, shadows } from '@/theme';
import { Text } from './Text';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'sm' | 'md' | 'lg';

interface Props {
  label: string;
  onPress?: () => void;
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  disabled?: boolean;
  iconLeft?: React.ReactNode;
  iconRight?: React.ReactNode;
  haptic?: 'light' | 'medium' | 'heavy' | 'none';
  style?: ViewStyle;
  fullWidth?: boolean;
  textStyle?: TextStyle;
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  loading,
  disabled,
  iconLeft,
  iconRight,
  haptic = 'light',
  style,
  fullWidth = true,
  textStyle,
}: Props) {
  const isDisabled = disabled || loading;
  const onPressInner = () => {
    if (isDisabled) return;
    if (haptic !== 'none') {
      const map = {
        light: Haptics.ImpactFeedbackStyle.Light,
        medium: Haptics.ImpactFeedbackStyle.Medium,
        heavy: Haptics.ImpactFeedbackStyle.Heavy,
      } as const;
      Haptics.impactAsync(map[haptic]).catch(() => {});
    }
    onPress?.();
  };

  const heightFor: Record<Size, number> = { sm: 38, md: 50, lg: 58 };
  const paddingH: Record<Size, number> = { sm: spacing.md, md: spacing.xl, lg: spacing.xxl };

  const baseStyle: ViewStyle = {
    height: heightFor[size],
    paddingHorizontal: paddingH[size],
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    alignSelf: fullWidth ? 'stretch' : 'flex-start',
    opacity: isDisabled ? 0.55 : 1,
  };

  if (variant === 'primary') {
    return (
      <Pressable
        onPress={onPressInner}
        disabled={isDisabled}
        android_ripple={{ color: 'rgba(0,0,0,0.15)' }}
        style={({ pressed }) => [
          baseStyle,
          shadows.goldGlow,
          pressed && !isDisabled && { transform: [{ scale: 0.985 }] },
          style,
        ]}
      >
        <LinearGradient
          colors={theme.gradientGold as unknown as readonly [string, string, ...string[]]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <ButtonInner
          label={label}
          loading={loading}
          iconLeft={iconLeft}
          iconRight={iconRight}
          color={theme.bg}
          weight="semibold"
          textStyle={textStyle}
        />
      </Pressable>
    );
  }

  if (variant === 'secondary') {
    return (
      <Pressable
        onPress={onPressInner}
        disabled={isDisabled}
        android_ripple={{ color: 'rgba(255,255,255,0.06)' }}
        style={({ pressed }) => [
          baseStyle,
          {
            backgroundColor: theme.bgGlassStrong,
            borderWidth: 1,
            borderColor: theme.borderStrong,
          },
          pressed && !isDisabled && { transform: [{ scale: 0.985 }] },
          style,
        ]}
      >
        <ButtonInner
          label={label}
          loading={loading}
          iconLeft={iconLeft}
          iconRight={iconRight}
          color={theme.accent}
          weight="semibold"
          textStyle={textStyle}
        />
      </Pressable>
    );
  }

  if (variant === 'danger') {
    return (
      <Pressable
        onPress={onPressInner}
        disabled={isDisabled}
        style={({ pressed }) => [
          baseStyle,
          { backgroundColor: 'rgba(209,72,72,0.16)', borderWidth: 1, borderColor: 'rgba(209,72,72,0.45)' },
          pressed && !isDisabled && { transform: [{ scale: 0.985 }] },
          style,
        ]}
      >
        <ButtonInner
          label={label}
          loading={loading}
          iconLeft={iconLeft}
          iconRight={iconRight}
          color={theme.danger}
          weight="semibold"
          textStyle={textStyle}
        />
      </Pressable>
    );
  }

  // ghost
  return (
    <Pressable
      onPress={onPressInner}
      disabled={isDisabled}
      style={({ pressed }) => [
        baseStyle,
        { backgroundColor: 'transparent' },
        pressed && !isDisabled && { opacity: 0.7 },
        style,
      ]}
    >
      <ButtonInner
        label={label}
        loading={loading}
        iconLeft={iconLeft}
        iconRight={iconRight}
        color={theme.textMuted}
        weight="medium"
        textStyle={textStyle}
      />
    </Pressable>
  );
}

function ButtonInner({
  label,
  loading,
  iconLeft,
  iconRight,
  color,
  weight,
  textStyle,
}: {
  label: string;
  loading?: boolean;
  iconLeft?: React.ReactNode;
  iconRight?: React.ReactNode;
  color: string;
  weight: 'medium' | 'semibold';
  textStyle?: TextStyle;
}) {
  return (
    <View style={styles.row}>
      {loading ? (
        <ActivityIndicator color={color} size="small" />
      ) : (
        <>
          {iconLeft ? <View style={styles.iconLeft}>{iconLeft}</View> : null}
          <Text
            variant={weight === 'semibold' ? 'h3' : 'label'}
            color={color}
            style={textStyle}
          >
            {label}
          </Text>
          {iconRight ? <View style={styles.iconRight}>{iconRight}</View> : null}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  iconLeft: { marginRight: spacing.sm },
  iconRight: { marginLeft: spacing.sm },
});
