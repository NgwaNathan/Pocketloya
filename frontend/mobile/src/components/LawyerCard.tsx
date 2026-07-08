import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme, radius, spacing } from '@/theme';
import { Text } from './Text';
import { Badge } from './Badge';
import type { Lawyer } from '@/types';

interface Props {
  lawyer: Lawyer;
  onPress?: () => void;
  compact?: boolean;
  rightAction?: React.ReactNode;
}

export function LawyerCard({ lawyer, onPress, compact, rightAction }: Props) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, compact && styles.cardCompact, pressed && { opacity: 0.85 }]}
    >
      <View style={styles.header}>
        <View style={styles.avatar}>
          <Text variant="h3" color={theme.accent}>
            {lawyer.initials}
          </Text>
        </View>
        <View style={{ flex: 1, marginLeft: spacing.md }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' }}>
            <Text variant="h3" color={theme.text}>
              {lawyer.fullName}
            </Text>
            {lawyer.verified ? (
              <Ionicons
                name="shield-checkmark"
                size={14}
                color={theme.accent}
                style={{ marginLeft: 6 }}
              />
            ) : null}
          </View>
          <Text variant="caption" color={theme.textFaint} style={{ marginTop: 2 }}>
            {lawyer.city} · {lawyer.yearsExp} years experience
          </Text>
          <View style={styles.metricRow}>
            <Ionicons name="star" size={12} color={theme.accent} />
            <Text variant="caption" color={theme.text} style={{ marginLeft: 4 }}>
              {lawyer.rating} ({lawyer.ratingCount})
            </Text>
            <Text variant="caption" color={theme.textFaint} style={{ marginLeft: 8 }}>
              · responds in ~{lawyer.responseTimeMins}m
            </Text>
          </View>
        </View>
        {rightAction}
      </View>

      {!compact ? (
        <Text variant="bodySmall" color={theme.textMuted} style={{ marginTop: spacing.md }} numberOfLines={3}>
          {lawyer.bio}
        </Text>
      ) : null}

      <View style={styles.tagRow}>
        {lawyer.practiceAreas.slice(0, 3).map((p) => (
          <Badge key={p} label={p} tone="neutral" size="sm" />
        ))}
      </View>

      <View style={styles.priceRow}>
        <View>
          <Text variant="caption" color={theme.textFaint}>
            FIRST CONSULT
          </Text>
          <Text variant="h3" color={theme.text}>
            {lawyer.pricingConsultXaf.toLocaleString()} XAF
          </Text>
        </View>
        <View>
          <Text variant="caption" color={theme.textFaint}>
            HOURLY
          </Text>
          <Text variant="h3" color={theme.text}>
            {lawyer.pricingHourlyXaf.toLocaleString()} XAF
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: spacing.lg,
    backgroundColor: theme.bgGlass,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: radius.lg,
  },
  cardCompact: { padding: spacing.md },
  header: { flexDirection: 'row', alignItems: 'center' },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(217,180,65,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(217,180,65,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricRow: { flexDirection: 'row', alignItems: 'center', marginTop: 2 },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: spacing.md },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: theme.border,
  },
});
