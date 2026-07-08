import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import { MotiView } from 'moti';
import { theme, spacing, radius } from '@/theme';
import { Text } from './Text';
import { ScalesMark } from './Brand';

interface Props {
  prompts: string[];
  title: string;
  greeting: string;
  greetingSub: string;
  onSelect: (prompt: string) => void;
  countryFlag?: string;
  countryName?: string;
}

export function SuggestedPrompts({ prompts, title, greeting, greetingSub, onSelect, countryFlag, countryName }: Props) {
  const { t } = useTranslation();
  return (
    <ScrollView
      contentContainerStyle={styles.root}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <MotiView
        from={{ opacity: 0, translateY: 8 }}
        animate={{ opacity: 1, translateY: 0 }}
        transition={{ type: 'timing', duration: 600 }}
        style={styles.greeting}
      >
        {countryFlag ? (
          <View style={styles.countryPill}>
            <Text style={{ fontSize: 16 }}>{countryFlag}</Text>
            {countryName ? (
              <Text variant="caption" color={theme.accent} style={{ marginLeft: 6 }}>
                {countryName}
              </Text>
            ) : null}
          </View>
        ) : null}
        <ScalesMark size={56} />
        <Text
          variant="displayLarge"
          color={theme.text}
          align="center"
          style={{ marginTop: spacing.lg }}
        >
          {greeting}
        </Text>
        <Text
          variant="body"
          color={theme.textMuted}
          align="center"
          style={{ marginTop: spacing.xs, paddingHorizontal: spacing.lg }}
        >
          {greetingSub}
        </Text>
      </MotiView>

      {prompts.length > 0 ? (
        <>
          <Text variant="overline" color={theme.accent} style={{ marginTop: spacing.huge }}>
            {title}
          </Text>

          <View style={{ marginTop: spacing.md, gap: spacing.sm }}>
            {prompts.map((p, i) => (
              <MotiView
                key={p}
                from={{ opacity: 0, translateX: -8 }}
                animate={{ opacity: 1, translateX: 0 }}
                transition={{ type: 'timing', duration: 360, delay: 200 + i * 60 }}
              >
                <Pressable
                  onPress={() => onSelect(p)}
                  style={({ pressed }) => [
                    styles.prompt,
                    pressed && { backgroundColor: 'rgba(217,180,65,0.08)' },
                  ]}
                >
                  <Ionicons name="sparkles-outline" size={14} color={theme.accent} />
                  <Text variant="body" color={theme.text} style={styles.promptText}>
                    {p}
                  </Text>
                  <Ionicons name="arrow-forward" size={16} color={theme.textFaint} />
                </Pressable>
              </MotiView>
            ))}
          </View>
        </>
      ) : null}

      <View style={styles.disclaimer}>
        <Ionicons name="shield-checkmark-outline" size={14} color={theme.textFaint} />
        <Text variant="caption" color={theme.textFaint} style={{ marginLeft: 6, flex: 1 }}>
          {t('share.disclaimer')}
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { padding: spacing.xl, paddingBottom: spacing.huge },
  greeting: { alignItems: 'center', paddingVertical: spacing.xl },
  countryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(217,180,65,0.10)',
    borderWidth: 1,
    borderColor: 'rgba(217,180,65,0.30)',
    marginBottom: spacing.lg,
  },
  prompt: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: theme.bgGlass,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: radius.lg,
    gap: spacing.sm,
  },
  promptText: { flex: 1 },
  disclaimer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: spacing.huge,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: theme.bgGlass,
    borderWidth: 1,
    borderColor: theme.border,
  },
});
