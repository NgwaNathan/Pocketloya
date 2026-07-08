import React from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import { formatDistanceToNow } from 'date-fns';
import { Screen } from '@/components/Screen';
import { Header } from '@/components/Header';
import { Text } from '@/components/Text';
import { Badge } from '@/components/Badge';
import { useCaseStore } from '@/stores/caseStore';
import { theme, spacing, radius } from '@/theme';

export default function CasesIndex() {
  const { t } = useTranslation();
  const router = useRouter();
  const cases = useCaseStore((s) => s.cases);
  const order = useCaseStore((s) => s.order);

  const data = order.map((id) => cases[id]).filter(Boolean);

  return (
    <Screen edges={['top', 'bottom']}>
      <Header showBack title={t('cases.title')} />
      {data.length === 0 ? (
        <View style={styles.empty}>
          <View style={styles.emptyIcon}>
            <Ionicons name="briefcase-outline" size={42} color={theme.accent} />
          </View>
          <Text variant="h3" color={theme.text} align="center" style={{ marginTop: spacing.lg }}>
            {t('cases.title')}
          </Text>
          <Text variant="body" color={theme.textMuted} align="center" style={{ marginTop: spacing.sm, paddingHorizontal: spacing.xl }}>
            {t('cases.empty')}
          </Text>
        </View>
      ) : (
        <FlatList
          data={data}
          keyExtractor={(c) => c.id}
          contentContainerStyle={{ padding: spacing.lg, gap: spacing.sm }}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => router.push({ pathname: '/(app)/cases/[id]', params: { id: item.id } })}
              style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }]}
            >
              <View style={styles.headerRow}>
                <Badge
                  label={item.urgency.toUpperCase()}
                  tone={item.urgency === 'high' ? 'danger' : item.urgency === 'medium' ? 'warning' : 'info'}
                  size="sm"
                />
                <Badge
                  label={item.status.toUpperCase()}
                  tone={item.status === 'engaged' ? 'success' : 'neutral'}
                  size="sm"
                  style={{ marginLeft: 6 }}
                />
                <View style={{ flex: 1 }} />
                <Text variant="caption" color={theme.textFaint}>
                  {formatDistanceToNow(new Date(item.createdAt), { addSuffix: true })}
                </Text>
              </View>
              <Text variant="h3" color={theme.text} numberOfLines={1} style={{ marginTop: spacing.sm }}>
                {item.title}
              </Text>
              <Text variant="bodySmall" color={theme.textMuted} numberOfLines={2} style={{ marginTop: 4 }}>
                {item.summary}
              </Text>
              <View style={styles.footerRow}>
                <Ionicons name="people-outline" size={14} color={theme.accent} />
                <Text variant="caption" color={theme.accent} style={{ marginLeft: 4 }}>
                  {item.interestedLawyerIds.length} interested
                </Text>
                <View style={{ flex: 1 }} />
                <Text variant="caption" color={theme.textFaint}>
                  {item.category}
                </Text>
              </View>
            </Pressable>
          )}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  emptyIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(217,180,65,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(217,180,65,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    padding: spacing.lg,
    backgroundColor: theme.bgGlass,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: radius.lg,
  },
  headerRow: { flexDirection: 'row', alignItems: 'center' },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: theme.border,
  },
});
