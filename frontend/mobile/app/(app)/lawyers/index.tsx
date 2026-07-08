import React, { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Screen } from '@/components/Screen';
import { Header } from '@/components/Header';
import { Text } from '@/components/Text';
import { LawyerCard } from '@/components/LawyerCard';
import { MOCK_LAWYERS, PRACTICE_AREAS } from '@/data/mockData';
import { theme, spacing, radius } from '@/theme';
import { Pressable, ScrollView } from 'react-native';

export default function LawyersIndex() {
  const { t } = useTranslation();
  const router = useRouter();
  const [filter, setFilter] = useState<string | null>(null);

  const data = filter ? MOCK_LAWYERS.filter((l) => l.practiceAreas.includes(filter)) : MOCK_LAWYERS;

  return (
    <Screen edges={['top', 'bottom']}>
      <Header showBack title={t('lawyers.title')} />

      <View style={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.sm }}>
        <Text variant="overline" color={theme.accent} style={{ marginBottom: spacing.sm }}>
          {t('lawyerProfile.practiceAreas')}
        </Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={styles.chipRow}>
            <Pressable
              onPress={() => setFilter(null)}
              style={[styles.chip, !filter && styles.chipActive]}
            >
              <Text variant="caption" color={!filter ? theme.bg : theme.textMuted}>
                {t('lawyers.all')}
              </Text>
            </Pressable>
            {PRACTICE_AREAS.map((p) => (
              <Pressable
                key={p}
                onPress={() => setFilter(p)}
                style={[styles.chip, filter === p && styles.chipActive]}
              >
                <Text variant="caption" color={filter === p ? theme.bg : theme.textMuted}>
                  {p}
                </Text>
              </Pressable>
            ))}
          </View>
        </ScrollView>
      </View>

      <FlatList
        data={data}
        keyExtractor={(l) => l.id}
        contentContainerStyle={{ padding: spacing.lg, gap: spacing.md }}
        renderItem={({ item }) => (
          <LawyerCard
            lawyer={item}
            onPress={() => router.push({ pathname: '/(app)/lawyers/[id]', params: { id: item.id } })}
          />
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  chipRow: { flexDirection: 'row', gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: theme.border,
    backgroundColor: theme.bgGlass,
  },
  chipActive: { backgroundColor: theme.accent, borderColor: theme.accent },
});
