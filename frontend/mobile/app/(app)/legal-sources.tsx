import React, { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import { MotiView } from 'moti';
import { Screen } from '@/components/Screen';
import { Header } from '@/components/Header';
import { Text } from '@/components/Text';
import { apiRequest } from '@/services/api';
import { theme, spacing, radius } from '@/theme';

interface LegalDoc {
  id: number;
  title: string;
  description: string;
  jurisdiction_scope: string;
  scope_display: string;
  scope_entity: string;
  country_name: string;
  released_date: string | null;
}

const SCOPE_ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  international: 'globe-outline',
  national: 'flag-outline',
  regional: 'map-outline',
  municipal: 'business-outline',
  institutional: 'school-outline',
  sectoral: 'construct-outline',
};

export default function LegalSourcesScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const [docs, setDocs] = useState<LegalDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<number | null>(null);

  useEffect(() => {
    apiRequest<LegalDoc[]>('/api/legal-documents/')
      .then(setDocs)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  // Group by scope
  const grouped = docs.reduce<Record<string, LegalDoc[]>>((acc, doc) => {
    const key = doc.jurisdiction_scope;
    if (!acc[key]) acc[key] = [];
    acc[key].push(doc);
    return acc;
  }, {});

  const scopeOrder = ['international', 'national', 'regional', 'municipal', 'institutional', 'sectoral'];
  const sections = scopeOrder
    .filter((s) => grouped[s]?.length)
    .map((s) => ({ scope: s, docs: grouped[s] }));

  return (
    <Screen edges={['top', 'bottom']}>
      <Header showBack title={t('legalSources.title')} />

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={theme.accent} size="large" />
        </View>
      ) : docs.length === 0 ? (
        <View style={styles.center}>
          <Ionicons name="library-outline" size={42} color={theme.textFaint} />
          <Text variant="h3" color={theme.text} align="center" style={{ marginTop: spacing.md }}>
            {t('legalSources.empty')}
          </Text>
          <Text variant="body" color={theme.textMuted} align="center" style={{ marginTop: 4 }}>
            {t('legalSources.emptySub')}
          </Text>
        </View>
      ) : (
        <FlatList
          data={sections}
          keyExtractor={(s) => s.scope}
          contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xxxl }}
          ListHeaderComponent={
            <Text variant="body" color={theme.textMuted} style={{ marginBottom: spacing.lg }}>
              {t('legalSources.subtitle')}
            </Text>
          }
          renderItem={({ item: section, index }) => (
            <MotiView
              from={{ opacity: 0, translateY: 8 }}
              animate={{ opacity: 1, translateY: 0 }}
              transition={{ type: 'timing', duration: 300, delay: index * 60 }}
            >
              <View style={styles.sectionHeader}>
                <Ionicons
                  name={SCOPE_ICONS[section.scope] || 'document-outline'}
                  size={16}
                  color={theme.accent}
                />
                <Text variant="overline" color={theme.accent} style={{ marginLeft: spacing.xs }}>
                  {t(`legalSources.scope.${section.scope}` as never)}
                </Text>
                <View style={styles.countBadge}>
                  <Text variant="caption" color={theme.accent}>
                    {section.docs.length}
                  </Text>
                </View>
              </View>

              {section.docs.map((doc) => {
                const expanded = expandedId === doc.id;
                return (
                  <Pressable
                    key={doc.id}
                    onPress={() => setExpandedId(expanded ? null : doc.id)}
                    style={({ pressed }) => [styles.docRow, pressed && { opacity: 0.7 }]}
                  >
                    <View style={styles.docMain}>
                      <Text variant="bodyLarge" color={theme.text} numberOfLines={expanded ? undefined : 2}>
                        {doc.title}
                      </Text>
                      {doc.scope_entity ? (
                        <View style={styles.entityTag}>
                          <Ionicons name="location-outline" size={11} color={theme.textMuted} />
                          <Text variant="caption" color={theme.textMuted} style={{ marginLeft: 3 }}>
                            {t('legalSources.appliesTo')}: {doc.scope_entity}
                          </Text>
                        </View>
                      ) : null}
                      {doc.released_date ? (
                        <Text variant="caption" color={theme.textFaint} style={{ marginTop: 2 }}>
                          {t('legalSources.released')}: {doc.released_date}
                        </Text>
                      ) : null}
                      {expanded && doc.description ? (
                        <Text variant="body" color={theme.textMuted} style={{ marginTop: spacing.sm }}>
                          {doc.description}
                        </Text>
                      ) : null}
                    </View>
                    <Ionicons
                      name={expanded ? 'chevron-up' : 'chevron-down'}
                      size={16}
                      color={theme.textFaint}
                      style={{ marginLeft: spacing.sm }}
                    />
                  </Pressable>
                );
              })}
            </MotiView>
          )}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
    paddingLeft: 2,
  },
  countBadge: {
    marginLeft: spacing.sm,
    backgroundColor: 'rgba(217,180,65,0.12)',
    borderRadius: 10,
    paddingHorizontal: 7,
    paddingVertical: 1,
  },
  docRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: spacing.md,
    backgroundColor: theme.bgGlass,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: theme.border,
    marginBottom: spacing.sm,
  },
  docMain: { flex: 1 },
  entityTag: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
});
