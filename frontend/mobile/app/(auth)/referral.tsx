import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { MotiView } from 'moti';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '@/components/Screen';
import { HeroBackground } from '@/components/HeroBackground';
import { Header } from '@/components/Header';
import { Text } from '@/components/Text';
import { Button } from '@/components/Button';
import { useAuthStore } from '@/stores/authStore';
import { theme, spacing, radius, variants } from '@/theme';

export default function Referral() {
  const { t } = useTranslation();
  const router = useRouter();
  const setReferralEntered = useAuthStore((s) => s.setReferralEntered);
  const [code, setCode] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const onRedeem = async () => {
    setSubmitting(true);
    await new Promise((r) => setTimeout(r, 600));
    if (code.trim()) {
      setReferralEntered();
    }
    setSubmitting(false);
    router.replace('/(auth)/welcome');
  };

  const onSkip = () => router.replace('/(auth)/welcome');

  return (
    <Screen edges={['top', 'bottom']}>
      <HeroBackground />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <Header showBack={false} />
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <MotiView
            from={{ opacity: 0, translateY: 12 }}
            animate={{ opacity: 1, translateY: 0 }}
            transition={{ type: 'timing', duration: 500 }}
            style={styles.heroBlock}
          >
            <View style={styles.giftBubble}>
              <Ionicons name="gift" size={36} color={theme.accent} />
            </View>
            <Text variant="h1" color={theme.text} align="center" style={{ marginTop: spacing.lg }}>
              {t('auth.referralTitle')}
            </Text>
            <Text
              variant="body"
              color={theme.textMuted}
              align="center"
              style={{ marginTop: spacing.sm, paddingHorizontal: spacing.lg }}
            >
              {t('auth.referralSubtitle')}
            </Text>
          </MotiView>

          <View style={styles.inputWrap}>
            <TextInput
              value={code}
              onChangeText={(t) => setCode(t.toUpperCase())}
              placeholder={t('auth.referralPlaceholder')}
              placeholderTextColor={theme.textFaint}
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={12}
              style={styles.input}
            />
          </View>

          <Button
            label={t('auth.redeem')}
            onPress={onRedeem}
            loading={submitting}
            disabled={code.trim().length < 4}
            haptic="medium"
            style={{ marginTop: spacing.xxl }}
          />
          <Pressable onPress={onSkip} style={{ marginTop: spacing.lg, alignSelf: 'center' }} hitSlop={10}>
            <Text variant="label" color={theme.textMuted}>
              {t('auth.skipReferral')}
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.huge,
    paddingBottom: spacing.xxxl,
  },
  heroBlock: { alignItems: 'center' },
  giftBubble: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: 'rgba(217,180,65,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(217,180,65,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  inputWrap: {
    marginTop: spacing.huge,
    backgroundColor: theme.bgGlass,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: theme.border,
    paddingHorizontal: spacing.lg,
    height: 58,
    justifyContent: 'center',
  },
  input: {
    color: theme.text,
    fontSize: 18,
    letterSpacing: 3,
    textAlign: 'center',
    fontFamily: variants.h3.fontFamily,
  },
});
