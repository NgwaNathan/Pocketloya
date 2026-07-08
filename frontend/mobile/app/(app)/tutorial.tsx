import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import { MotiView } from 'moti';
import { Screen } from '@/components/Screen';
import { Header } from '@/components/Header';
import { HeroBackground } from '@/components/HeroBackground';
import { Text } from '@/components/Text';
import { ScalesMark } from '@/components/Brand';
import { theme, spacing, radius } from '@/theme';

const ICONS: (keyof typeof Ionicons.glyphMap)[] = [
  'language-outline',
  'library-outline',
  'briefcase-outline',
  'camera-outline',
  'sparkles-outline',
];

export default function Tutorial() {
  const { t } = useTranslation();
  const items = (t('tutorial.items', { returnObjects: true }) as { title: string; body: string }[]) ?? [];

  return (
    <Screen edges={['top', 'bottom']}>
      <HeroBackground />
      <Header showBack title={t('tutorial.title')} variant="serif" />
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.huge }}>
        <View style={styles.heroBlock}>
          <ScalesMark size={56} />
          <Text variant="displayLarge" color={theme.text} align="center" style={{ marginTop: spacing.md }}>
            {t('tutorial.heading')}
          </Text>
          <Text variant="body" color={theme.textMuted} align="center" style={{ marginTop: spacing.sm }}>
            {t('tutorial.subtitle')}
          </Text>
        </View>

        <View style={{ marginTop: spacing.xl, gap: spacing.md }}>
          {items.map((it, i) => (
            <MotiView
              key={it.title}
              from={{ opacity: 0, translateY: 8 }}
              animate={{ opacity: 1, translateY: 0 }}
              transition={{ type: 'timing', duration: 360, delay: 120 + i * 80 }}
              style={styles.item}
            >
              <View style={styles.numWrap}>
                <Ionicons name={ICONS[i % ICONS.length]} size={20} color={theme.accent} />
                <Text variant="overline" color={theme.accent} style={{ marginTop: 4 }}>
                  STEP {i + 1}
                </Text>
              </View>
              <View style={{ flex: 1, marginLeft: spacing.md }}>
                <Text variant="h3" color={theme.text}>
                  {it.title}
                </Text>
                <Text variant="body" color={theme.textMuted} style={{ marginTop: 4 }}>
                  {it.body}
                </Text>
              </View>
            </MotiView>
          ))}
        </View>

        <View style={styles.disclaimer}>
          <Ionicons name="shield-checkmark-outline" size={16} color={theme.textFaint} />
          <Text variant="caption" color={theme.textFaint} style={{ marginLeft: 8, flex: 1 }}>
            {t('tutorial.disclaimer')}
          </Text>
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  heroBlock: { alignItems: 'center', marginTop: spacing.lg },
  item: {
    flexDirection: 'row',
    padding: spacing.lg,
    backgroundColor: theme.bgGlass,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: radius.lg,
  },
  numWrap: {
    width: 56,
    alignItems: 'center',
  },
  disclaimer: {
    flexDirection: 'row',
    marginTop: spacing.xl,
    padding: spacing.md,
    backgroundColor: 'rgba(217,180,65,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(217,180,65,0.2)',
    borderRadius: radius.md,
  },
});
