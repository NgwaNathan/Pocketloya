import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { MotiView } from 'moti';
import { Easing } from 'react-native-reanimated';
import { Screen } from '@/components/Screen';
import { HeroBackground } from '@/components/HeroBackground';
import { ScalesMark } from '@/components/Brand';
import { Text } from '@/components/Text';
import { theme, spacing } from '@/theme';

export default function Splash() {
  const { t } = useTranslation();
  const router = useRouter();

  useEffect(() => {
    const timer = setTimeout(() => router.replace('/(intro)/onboarding'), 2200);
    return () => clearTimeout(timer);
  }, [router]);

  return (
    <Screen edges={[]}>
      <HeroBackground />
      <View style={styles.content}>
        <MotiView
          from={{ opacity: 0, scale: 0.7, rotate: '-12deg' }}
          animate={{ opacity: 1, scale: 1, rotate: '0deg' }}
          transition={{ type: 'timing', duration: 900, easing: Easing.out(Easing.cubic) }}
        >
          <ScalesMark size={140} />
        </MotiView>
        <MotiView
          from={{ opacity: 0, translateY: 20 }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={{ type: 'timing', duration: 700, delay: 600 }}
          style={{ marginTop: spacing.xxl }}
        >
          <Text variant="displayLarge" align="center" color={theme.text}>
            PocketLoya
          </Text>
        </MotiView>
        <MotiView
          from={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ type: 'timing', duration: 600, delay: 1100 }}
        >
          <Text
            variant="overline"
            color={theme.accent}
            align="center"
            style={{ marginTop: spacing.sm, letterSpacing: 4 }}
          >
            {t('splash.tagline')}
          </Text>
        </MotiView>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
