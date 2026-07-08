import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '@/components/Screen';
import { Header } from '@/components/Header';
import { Text } from '@/components/Text';
import { Card } from '@/components/Card';
import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { MOCK_LAWYERS } from '@/data/mockData';
import { theme, spacing, radius } from '@/theme';

export default function LawyerProfile() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const lawyer = MOCK_LAWYERS.find((l) => l.id === id);

  if (!lawyer) {
    return (
      <Screen edges={['top', 'bottom']}>
        <Header showBack title={t('lawyerProfile.title')} />
        <View style={styles.center}>
          <Text variant="body" color={theme.textMuted}>
            {t('lawyerProfile.notFound')}
          </Text>
        </View>
      </Screen>
    );
  }

  return (
    <Screen edges={['top', 'bottom']}>
      <Header showBack title={lawyer.fullName} variant="serif" />
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.huge }}>
        {/* Hero */}
        <Card variant="gold" padding={spacing.xl}>
          <View style={styles.heroRow}>
            <View style={styles.bigAvatar}>
              <Text variant="displayLarge" color={theme.accent}>
                {lawyer.initials}
              </Text>
            </View>
            <View style={{ flex: 1, marginLeft: spacing.md }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text variant="h1" color={theme.text}>
                  {lawyer.fullName}
                </Text>
                {lawyer.verified ? (
                  <Ionicons name="shield-checkmark" size={18} color={theme.accent} style={{ marginLeft: 8 }} />
                ) : null}
              </View>
              <Text variant="caption" color={theme.textMuted}>
                {lawyer.city} · {t('lawyerProfile.bar')}{lawyer.barId}
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6 }}>
                <Ionicons name="star" size={14} color={theme.accent} />
                <Text variant="bodySmall" color={theme.text} style={{ marginLeft: 4 }}>
                  {lawyer.rating} · {lawyer.ratingCount} {t('lawyerProfile.reviews')}
                </Text>
              </View>
            </View>
          </View>
        </Card>

        {/* Quick stats */}
        <View style={styles.statsRow}>
          <StatCell label={t('lawyerProfile.experience')} value={`${lawyer.yearsExp}y`} />
          <StatCell label={t('lawyerProfile.cases')} value={`${lawyer.casesHandled}`} />
          <StatCell label={t('lawyerProfile.respondsIn')} value={`${lawyer.responseTimeMins}m`} />
        </View>

        <Section title={t('lawyerProfile.about')}>
          <Text variant="body" color={theme.text}>
            {lawyer.bio}
          </Text>
        </Section>

        <Section title={t('lawyerProfile.practiceAreas')}>
          <View style={styles.tagRow}>
            {lawyer.practiceAreas.map((p) => (
              <Badge key={p} label={p} tone="gold" size="sm" />
            ))}
          </View>
        </Section>

        <Section title={t('lawyerProfile.languages')}>
          <View style={styles.tagRow}>
            {lawyer.languages.map((l) => (
              <Badge key={l} label={l} tone="neutral" size="sm" />
            ))}
          </View>
        </Section>

        <Section title={t('lawyerProfile.pricing')}>
          <View style={styles.priceRow}>
            <View style={styles.priceCell}>
              <Text variant="caption" color={theme.textFaint}>
                {t('lawyerProfile.firstConsultation')}
              </Text>
              <Text variant="h2" color={theme.text}>
                {lawyer.pricingConsultXaf.toLocaleString()}{' '}
                <Text variant="bodySmall" color={theme.textFaint}>{t('lawyerProfile.xaf')}</Text>
              </Text>
            </View>
            <View style={styles.priceCell}>
              <Text variant="caption" color={theme.textFaint}>
                {t('lawyerProfile.hourly')}
              </Text>
              <Text variant="h2" color={theme.text}>
                {lawyer.pricingHourlyXaf.toLocaleString()}{' '}
                <Text variant="bodySmall" color={theme.textFaint}>{t('lawyerProfile.xaf')}</Text>
              </Text>
            </View>
          </View>
        </Section>

        <Button
          label={t('lawyerProfile.contact')}
          onPress={() => {}}
          haptic="medium"
          style={{ marginTop: spacing.xl }}
          iconLeft={<Ionicons name="call-outline" size={18} color={theme.bg} />}
        />
        <Button
          label={t('lawyerProfile.saveFavorite')}
          variant="secondary"
          onPress={() => {}}
          style={{ marginTop: spacing.sm }}
          iconLeft={<Ionicons name="bookmark-outline" size={18} color={theme.accent} />}
        />
      </ScrollView>
    </Screen>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ marginTop: spacing.xl }}>
      <Text variant="overline" color={theme.accent} style={{ marginBottom: spacing.sm }}>
        {title}
      </Text>
      {children}
    </View>
  );
}

function StatCell({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.statCell}>
      <Text variant="overline" color={theme.textFaint}>
        {label}
      </Text>
      <Text variant="h2" color={theme.text}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  heroRow: { flexDirection: 'row', alignItems: 'center' },
  bigAvatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(217,180,65,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(217,180,65,0.4)',
  },
  statsRow: {
    flexDirection: 'row',
    marginTop: spacing.lg,
    gap: spacing.sm,
  },
  statCell: {
    flex: 1,
    padding: spacing.md,
    backgroundColor: theme.bgGlass,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: theme.border,
    alignItems: 'center',
    gap: 4,
  },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  priceRow: { flexDirection: 'row', gap: spacing.sm },
  priceCell: {
    flex: 1,
    padding: spacing.md,
    backgroundColor: theme.bgGlass,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: radius.md,
  },
});
