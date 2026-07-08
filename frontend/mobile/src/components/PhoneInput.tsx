import React from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme, radius, spacing, variants } from '@/theme';
import { Text } from './Text';
import type { Country } from '@/types';

interface Props {
  country: Country;
  value: string;
  onChangeText: (s: string) => void;
  onPressCountry?: () => void;
  autoFocus?: boolean;
}

export function PhoneInput({ country, value, onChangeText, onPressCountry, autoFocus }: Props) {
  return (
    <View style={styles.row}>
      <Pressable onPress={onPressCountry} style={styles.country} hitSlop={12} accessibilityLabel="Select country code" accessibilityRole="button">
        <Text variant="bodyLarge">{country.flag}</Text>
        <Text variant="label" color={theme.text} style={{ marginLeft: 8 }}>
          {country.dialCode}
        </Text>
        {onPressCountry ? (
          <Ionicons
            name="chevron-down"
            size={14}
            color={theme.textMuted}
            style={{ marginLeft: 4 }}
          />
        ) : null}
      </Pressable>
      <View style={styles.divider} />
      <TextInput
        value={value}
        onChangeText={(t) => onChangeText(t.replace(/[^0-9 ]/g, ''))}
        placeholder="6XX XXX XXX"
        placeholderTextColor={theme.textFaint}
        keyboardType="phone-pad"
        autoFocus={autoFocus}
        style={styles.input}
        maxLength={15}
        accessibilityLabel="Phone number"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.bgGlass,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    height: 58,
  },
  country: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.sm },
  divider: { width: 1, height: 28, backgroundColor: theme.border, marginHorizontal: spacing.sm },
  input: {
    flex: 1,
    color: theme.text,
    fontSize: 17,
    fontFamily: variants.bodyLarge.fontFamily,
    letterSpacing: 0.5,
  },
});
