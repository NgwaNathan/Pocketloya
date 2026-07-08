import React from 'react';
import { StyleSheet, View } from 'react-native';
import { theme, spacing } from '@/theme';
import { Text } from './Text';

interface Props {
  label?: string;
}

export function Divider({ label }: Props) {
  if (!label) return <View style={styles.line} />;
  return (
    <View style={styles.row}>
      <View style={styles.line} />
      <Text variant="overline" color={theme.textFaint} style={styles.label}>
        {label}
      </Text>
      <View style={styles.line} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', marginVertical: spacing.lg },
  line: { flex: 1, height: 1, backgroundColor: theme.border },
  label: { marginHorizontal: spacing.md },
});
