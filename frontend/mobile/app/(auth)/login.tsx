import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { MotiView } from 'moti';
import { Screen } from '@/components/Screen';
import { HeroBackground } from '@/components/HeroBackground';
import { Header } from '@/components/Header';
import { Text } from '@/components/Text';
import { Button } from '@/components/Button';
import { ScalesMark } from '@/components/Brand';
import { PhoneInput } from '@/components/PhoneInput';
import { COUNTRIES, getDefaultCountry } from '@/data/mockData';
import { useAuthStore } from '@/stores/authStore';
import { Ionicons } from '@expo/vector-icons';
import { theme, spacing, radius } from '@/theme';

export default function Login() {
  const { t } = useTranslation();
  const router = useRouter();
  const startLogin = useAuthStore((s) => s.startLogin);
  const [country, setCountry] = useState(getDefaultCountry());
  const [phone, setPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isValid = phone.replace(/\s/g, '').length >= 8;

  const requestOtp = useAuthStore((s) => s.requestOtp);

  const onContinue = async () => {
    if (!isValid) {
      setError(t('errors.invalidPhone'));
      return;
    }
    setError(null);
    setSubmitting(true);
    const fullPhone = `${country.dialCode}${phone.replace(/\s/g, '')}`;
    startLogin(country.code, fullPhone);
    try {
      await requestOtp(country.backendId, fullPhone);
      router.push('/(auth)/otp');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : t('errors.networkError');
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Screen edges={['top', 'bottom']}>
      <HeroBackground />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <Header showBack={false} title="" />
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
            <ScalesMark size={60} />
            <Text variant="displayLarge" color={theme.text} align="center" style={{ marginTop: spacing.xl }}>
              {t('auth.welcomeTitle')}
            </Text>
            <Text variant="body" color={theme.textMuted} align="center" style={{ marginTop: spacing.sm }}>
              {t('auth.welcomeSubtitle')}
            </Text>
          </MotiView>

          <View style={{ marginTop: spacing.huge }}>
            <Text variant="overline" color={theme.textFaint} style={{ marginBottom: spacing.sm }}>
              {t('auth.phoneLabel')}
            </Text>
            <PhoneInput
              country={country}
              value={phone}
              onChangeText={setPhone}
              onPressCountry={
                COUNTRIES.length > 1
                  ? () => {
                      // For now we only have one country; backend will deliver more.
                      const next = COUNTRIES[(COUNTRIES.indexOf(country) + 1) % COUNTRIES.length];
                      setCountry(next);
                    }
                  : undefined
              }
              autoFocus
            />
            {error ? (
              <View style={styles.errorBanner}>
                <Ionicons name="alert-circle-outline" size={16} color={theme.danger} />
                <Text variant="caption" color={theme.danger} style={styles.errorText}>
                  {error}
                </Text>
              </View>
            ) : null}
          </View>

          <Button
            label={t('auth.sendCode')}
            onPress={onContinue}
            loading={submitting}
            disabled={!isValid}
            haptic="medium"
            style={{ marginTop: spacing.huge }}
          />

          <Text
            variant="caption"
            color={theme.textFaint}
            align="center"
            style={{ marginTop: spacing.xl, paddingHorizontal: spacing.lg }}
          >
            {t('auth.termsAccept')}
          </Text>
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
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: 'rgba(209,72,72,0.10)',
    borderWidth: 1,
    borderColor: 'rgba(209,72,72,0.25)',
  },
  errorText: { flex: 1 },
});
