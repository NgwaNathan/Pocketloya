import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { MotiView } from 'moti';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '@/components/Screen';
import { HeroBackground } from '@/components/HeroBackground';
import { Text } from '@/components/Text';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { ScalesMark } from '@/components/Brand';
import { useAuthStore } from '@/stores/authStore';
import { theme, spacing } from '@/theme';

export default function Welcome() {
  const { t } = useTranslation();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const completeFirstTime = useAuthStore((s) => s.completeFirstTime);

  const onContinue = () => {
    completeFirstTime();
    router.replace('/(app)/chat');
  };

  return (
    <Screen edges={['top', 'bottom']}>
      <HeroBackground />
      <ScrollView contentContainerStyle={styles.content}>
        <MotiView
          from={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: 'spring', damping: 14, mass: 0.9 }}
          style={styles.iconWrap}
        >
          <ScalesMark size={84} />
        </MotiView>

        <MotiView
          from={{ opacity: 0, translateY: 10 }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={{ type: 'timing', duration: 500, delay: 200 }}
        >
          <Text variant="overline" color={theme.accent} align="center">
            {t('common.appName')}
          </Text>
          <Text
            variant="displayLarge"
            color={theme.text}
            align="center"
            style={{ marginTop: spacing.sm }}
          >
            {t('firstTime.cm.title')}
          </Text>
        </MotiView>

        <MotiView
          from={{ opacity: 0, translateY: 10 }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={{ type: 'timing', duration: 500, delay: 400 }}
        >
          <Text
            variant="bodyLarge"
            color={theme.textMuted}
            align="center"
            style={{ marginTop: spacing.xl, paddingHorizontal: spacing.md }}
          >
            {t('firstTime.cm.body')}
          </Text>
        </MotiView>

        <MotiView
          from={{ opacity: 0, translateY: 10 }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={{ type: 'timing', duration: 500, delay: 600 }}
          style={{ marginTop: spacing.huge }}
        >
          <Card variant="gold" padding={spacing.lg}>
            <View style={styles.row}>
              <View style={styles.creditCircle}>
                <Ionicons name="sparkles" size={20} color={theme.accent} />
              </View>
              <View style={{ flex: 1, marginLeft: spacing.md }}>
                <Text variant="h3" color={theme.text}>
                  {user?.credits ?? 12} {t('welcome.creditsAdded')}
                </Text>
                <Text variant="bodySmall" color={theme.textMuted} style={{ marginTop: 2 }}>
                  {t('welcome.welcomeGift')}
                </Text>
              </View>
            </View>
          </Card>
        </MotiView>

        <View style={{ marginTop: spacing.huge }}>
          <Button label={t('firstTime.cm.cta')} onPress={onContinue} haptic="medium" />
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.huge,
    paddingBottom: spacing.xxxl,
    justifyContent: 'center',
  },
  iconWrap: { alignItems: 'center', marginBottom: spacing.xl },
  row: { flexDirection: 'row', alignItems: 'center' },
  creditCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(217,180,65,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
