import React, { forwardRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from 'react-i18next';
import { Text } from './Text';
import { ScalesMark } from './Brand';
import { theme, radius, spacing, palette } from '@/theme';

interface Props {
  question: string;
  answer: string;
}

/**
 * A screenshot-friendly card. Rendered off-screen at fixed dimensions and
 * captured via react-native-view-shot for sharing. Branded so it's recognizable
 * if reposted on social media.
 */
export const ShareCard = forwardRef<View, Props>(({ question, answer }, ref) => {
  const { t } = useTranslation();
  return (
    <View ref={ref} collapsable={false} style={styles.outer}>
      <LinearGradient
        colors={[palette.midnight[900], palette.midnight[700]] as unknown as readonly [string, string]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.bg}
      />
      <View style={styles.brandRow}>
        <ScalesMark size={36} />
        <View style={{ marginLeft: spacing.sm }}>
          <Text variant="h3" color={theme.text}>
            PocketLoya
          </Text>
          <Text variant="overline" color={theme.accent}>
            {t('splash.tagline')}
          </Text>
        </View>
      </View>

      <View style={styles.questionBox}>
        <Text variant="overline" color={theme.accent}>
          {t('share.theQuestion')}
        </Text>
        <Text variant="bodyLarge" color={theme.text} style={{ marginTop: 6 }}>
          "{question}"
        </Text>
      </View>

      <View style={styles.answerBox}>
        <Text variant="overline" color={theme.accent}>
          {t('share.theLawSays')}
        </Text>
        <Text variant="body" color={theme.text} style={{ marginTop: 6 }} numberOfLines={14}>
          {answer}
        </Text>
      </View>

      <View style={styles.footer}>
        <View style={styles.footerLine} />
        <Text variant="caption" color={theme.textMuted} align="center">
          {t('share.cta')}
        </Text>
        <Text variant="caption" color={theme.textFaint} align="center" style={{ marginTop: 2 }}>
          {t('share.disclaimer')}
        </Text>
      </View>
    </View>
  );
});

ShareCard.displayName = 'ShareCard';

const styles = StyleSheet.create({
  outer: {
    width: 600,
    height: 800,
    padding: 36,
    overflow: 'hidden',
    borderRadius: radius.xl,
  },
  bg: { ...StyleSheet.absoluteFillObject },
  brandRow: { flexDirection: 'row', alignItems: 'center' },
  questionBox: {
    marginTop: 36,
    padding: 20,
    borderRadius: radius.lg,
    backgroundColor: 'rgba(217,180,65,0.10)',
    borderWidth: 1,
    borderColor: 'rgba(217,180,65,0.30)',
  },
  answerBox: {
    marginTop: 20,
    padding: 20,
    borderRadius: radius.lg,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    flex: 1,
  },
  footer: {
    marginTop: 20,
    alignItems: 'center',
  },
  footerLine: {
    width: 60,
    height: 2,
    backgroundColor: theme.accent,
    marginBottom: 12,
  },
});
