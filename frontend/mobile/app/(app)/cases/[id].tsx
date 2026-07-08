import React, { useMemo } from 'react';
import { Alert, Linking, ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import { formatDistanceToNow } from 'date-fns';
import { Screen } from '@/components/Screen';
import { Header } from '@/components/Header';
import { Text } from '@/components/Text';
import { Card } from '@/components/Card';
import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { LawyerCard } from '@/components/LawyerCard';
import { useCaseStore } from '@/stores/caseStore';
import { MOCK_LAWYERS } from '@/data/mockData';
import { useAuthStore } from '@/stores/authStore';
import { theme, spacing, radius } from '@/theme';

export default function CaseDetail() {
  const { t } = useTranslation();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const cases = useCaseStore((s) => s.cases);
  const engage = useCaseStore((s) => s.engage);
  const user = useAuthStore((s) => s.user);

  const c = id ? cases[id] : undefined;
  const interestedLawyers = useMemo(() => {
    if (!c) return [];
    return c.interestedLawyerIds
      .map((id) => MOCK_LAWYERS.find((l) => l.id === id))
      .filter(Boolean) as typeof MOCK_LAWYERS;
  }, [c]);

  if (!c) {
    return (
      <Screen edges={['top', 'bottom']}>
        <Header showBack title={t('caseDetail.title')} />
        <View style={styles.center}>
          <Text variant="body" color={theme.textMuted}>
            {t('caseDetail.notFound')}
          </Text>
        </View>
      </Screen>
    );
  }

  const onContact = (lawyerId: string, phone?: string) => {
    Alert.alert(
      'Engage this lawyer?',
      'Their first consultation will be booked. Their contact details will appear here once you accept.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Engage',
          onPress: () => {
            engage(c.id, lawyerId);
            // Mock contact action — in real app would open in-app chat or VOIP.
            const tel = phone || '237600000000';
            Linking.openURL(`tel:+${tel}`).catch(() => {});
          },
        },
      ],
    );
  };

  return (
    <Screen edges={['top', 'bottom']}>
      <Header showBack title={t('caseDetail.title')} />
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.huge }}>
        {/* Case summary */}
        <Card variant="glass" padding={spacing.lg}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            <Badge
              label={c.urgency.toUpperCase()}
              tone={c.urgency === 'high' ? 'danger' : c.urgency === 'medium' ? 'warning' : 'info'}
              size="sm"
            />
            <Badge
              label={c.status.toUpperCase()}
              tone={c.status === 'engaged' ? 'success' : 'neutral'}
              size="sm"
            />
            <Badge label={c.category} tone="neutral" size="sm" />
          </View>
          <Text variant="h2" color={theme.text} style={{ marginTop: spacing.sm }}>
            {c.title}
          </Text>
          <Text variant="body" color={theme.textMuted} style={{ marginTop: spacing.sm }}>
            {c.summary}
          </Text>
          <View style={styles.metaRow}>
            <View style={styles.metaItem}>
              <Ionicons name="time-outline" size={14} color={theme.textFaint} />
              <Text variant="caption" color={theme.textFaint} style={{ marginLeft: 4 }}>
                Posted {formatDistanceToNow(new Date(c.createdAt), { addSuffix: true })}
              </Text>
            </View>
            {c.budgetXaf ? (
              <View style={styles.metaItem}>
                <Ionicons name="wallet-outline" size={14} color={theme.textFaint} />
                <Text variant="caption" color={theme.textFaint} style={{ marginLeft: 4 }}>
                  {c.budgetXaf.toLocaleString()} XAF
                </Text>
              </View>
            ) : null}
          </View>
        </Card>

        <View style={{ marginTop: spacing.xl }}>
          <Text variant="overline" color={theme.accent}>
            {t('caseDetail.interestedLawyers')}
          </Text>
          <Text variant="h2" color={theme.text} style={{ marginTop: 4 }}>
            {interestedLawyers.length === 0
              ? t('caseDetail.waitingLawyers')
              : t('cases.interestedTitle', { count: interestedLawyers.length })}
          </Text>
          {interestedLawyers.length === 0 ? (
            <Text variant="body" color={theme.textMuted} style={{ marginTop: spacing.sm }}>
              {t('cases.noInterestYet')}
            </Text>
          ) : null}
        </View>

        <View style={{ marginTop: spacing.lg, gap: spacing.md }}>
          {interestedLawyers.map((l) => (
            <View key={l.id}>
              <LawyerCard
                lawyer={l}
                onPress={() => router.push({ pathname: '/(app)/lawyers/[id]', params: { id: l.id } })}
              />
              <Button
                label={t('cases.contactLawyer')}
                onPress={() => onContact(l.id)}
                variant={c.engagedLawyerId === l.id ? 'primary' : 'secondary'}
                style={{ marginTop: spacing.sm }}
              />
            </View>
          ))}
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: spacing.md,
    gap: spacing.lg,
  },
  metaItem: { flexDirection: 'row', alignItems: 'center' },
});
