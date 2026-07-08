import React from 'react';
import { Pressable, StyleSheet, View, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { theme, spacing } from '@/theme';
import { Text } from './Text';

interface Props {
  title?: string;
  subtitle?: string;
  showBack?: boolean;
  onBack?: () => void;
  right?: React.ReactNode;
  style?: ViewStyle;
  variant?: 'plain' | 'serif';
}

export function Header({ title, subtitle, showBack, onBack, right, style, variant = 'plain' }: Props) {
  const router = useRouter();
  return (
    <View style={[styles.row, style]}>
      <View style={styles.left}>
        {showBack ? (
          <Pressable
            hitSlop={12}
            onPress={() => (onBack ? onBack() : router.canGoBack() ? router.back() : null)}
            style={styles.backBtn}
            accessibilityLabel="Go back"
            accessibilityRole="button"
          >
            <Ionicons name="chevron-back" size={22} color={theme.text} />
          </Pressable>
        ) : null}
      </View>
      <View style={styles.center}>
        {title ? (
          <Text
            variant={variant === 'serif' ? 'titleSerif' : 'h3'}
            color={theme.text}
            align="center"
            numberOfLines={1}
          >
            {title}
          </Text>
        ) : null}
        {subtitle ? (
          <Text variant="caption" color={theme.textFaint} align="center" numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      <View style={styles.right}>{right}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    minHeight: 52,
  },
  left: { width: 56, alignItems: 'flex-start' },
  right: { width: 56, alignItems: 'flex-end' },
  center: { flex: 1, alignItems: 'center' },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.bgGlass,
    borderWidth: 1,
    borderColor: theme.border,
  },
});
