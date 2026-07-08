import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import { MotiView } from 'moti';
import { Screen } from '@/components/Screen';
import { Header } from '@/components/Header';
import { Text } from '@/components/Text';
import { Card } from '@/components/Card';
import { apiRequest } from '@/services/api';
import { fetchSubscription, type BackendSubscription } from '@/services/billingService';
import type { BackendDocTemplate } from '@/types';
import { theme, spacing, radius } from '@/theme';

export default function DocumentsHub() {
  const { t } = useTranslation();
  const router = useRouter();
  const [templates, setTemplates] = useState<BackendDocTemplate[]>([]);
  const [subscription, setSubscription] = useState<BackendSubscription | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSubscription().then(setSubscription).catch(() => {});
  }, []);

  const coversPremium =
    !!subscription?.active && subscription.premium_docs && subscription.docs_remaining > 0;

  const fetchTemplates = useCallback(async () => {
    try {
      const data = await apiRequest<BackendDocTemplate[]>('/api/documents/templates/');
      setTemplates(data);
    } catch {
      // silently fail — empty list shown
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTemplates();
  }, [fetchTemplates]);

  return (
    <Screen edges={['top', 'bottom']}>
      <Header showBack title={t('documents.title')} />
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.huge }}>
        {/* Analyze Document */}
        <MotiView
          from={{ opacity: 0, translateY: 8 }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={{ type: 'timing', duration: 400 }}
        >
          <Pressable onPress={() => router.push('/(app)/documents/analyze')}>
            <Card variant="gold" padding={spacing.lg}>
              <View style={styles.analyzeRow}>
                <View style={styles.analyzeIcon}>
                  <Ionicons name="search" size={24} color={theme.accent} />
                </View>
                <View style={{ flex: 1, marginLeft: spacing.md }}>
                  <Text variant="h3" color={theme.text}>
                    {t('documents.analyzeTitle')}
                  </Text>
                  <Text variant="bodySmall" color={theme.textMuted} style={{ marginTop: 2 }}>
                    {t('documents.analyzeSubtitle')}
                  </Text>
                </View>
                <Ionicons name="arrow-forward" size={18} color={theme.accent} />
              </View>
            </Card>
          </Pressable>
        </MotiView>

        {/* Generate Section */}
        <Text variant="overline" color={theme.accent} style={{ marginTop: spacing.xl, marginBottom: spacing.sm }}>
          {t('documents.generateSection')}
        </Text>
        <Text variant="bodySmall" color={theme.textMuted} style={{ marginBottom: spacing.md }}>
          {t('documents.generateSubtitle')}
        </Text>

        {loading ? (
          <ActivityIndicator size="small" color={theme.accent} style={{ marginTop: spacing.xl }} />
        ) : templates.length === 0 ? (
          <Text variant="bodySmall" color={theme.textFaint} align="center" style={{ marginTop: spacing.xl }}>
            {t('documents.noTemplates')}
          </Text>
        ) : (
          <View style={{ gap: 6 }}>
            {templates.map((tmpl, idx) => (
              <MotiView
                key={tmpl.id}
                from={{ opacity: 0, translateX: -6 }}
                animate={{ opacity: 1, translateX: 0 }}
                transition={{ type: 'timing', duration: 300, delay: 100 + idx * 40 }}
              >
                <Pressable
                  onPress={() =>
                    router.push({
                      pathname: '/(app)/documents/generate',
                      params: { templateId: String(tmpl.id) },
                    })
                  }
                  style={({ pressed }) => [styles.templateRow, pressed && { opacity: 0.7 }]}
                >
                  <View style={styles.templateIcon}>
                    <Ionicons
                      name={tmpl.icon as keyof typeof Ionicons.glyphMap}
                      size={20}
                      color={theme.accent}
                    />
                  </View>
                  <View style={{ flex: 1, marginLeft: spacing.md }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' }}>
                      <Text variant="bodyLarge" color={theme.text}>
                        {tmpl.name}
                      </Text>
                      {tmpl.is_premium ? (
                        <View style={styles.proBadge}>
                          <Ionicons name="star" size={9} color={theme.accent} />
                          <Text variant="caption" color={theme.accent} style={{ marginLeft: 3, fontSize: 10 }}>
                            PRO
                          </Text>
                        </View>
                      ) : null}
                    </View>
                    <Text variant="caption" color={theme.textFaint} style={{ marginTop: 2 }} numberOfLines={2}>
                      {tmpl.description}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text variant="caption" color={theme.accent}>
                      {tmpl.is_premium && coversPremium
                        ? t('documents.includedInPlan')
                        : `~${Math.ceil(parseFloat(tmpl.estimated_price_lex) || 0)} ${t('documents.credits')}`}
                    </Text>
                    <Ionicons name="chevron-forward" size={16} color={theme.textFaint} style={{ marginTop: 2 }} />
                  </View>
                </Pressable>
              </MotiView>
            ))}
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  analyzeRow: { flexDirection: 'row', alignItems: 'center' },
  analyzeIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(217,180,65,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  templateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    backgroundColor: theme.bgGlass,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: radius.md,
  },
  proBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 6,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(217,180,65,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(217,180,65,0.3)',
  },
  templateIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(217,180,65,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
