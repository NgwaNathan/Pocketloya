import React, { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { MotiView } from 'moti';
import * as Haptics from 'expo-haptics';
import { Screen } from '@/components/Screen';
import { HeroBackground } from '@/components/HeroBackground';
import { Header } from '@/components/Header';
import { Text } from '@/components/Text';
import { Button } from '@/components/Button';
import { ScalesMark } from '@/components/Brand';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '@/stores/authStore';
import { theme, spacing, radius, variants } from '@/theme';

const CODE_LEN = 6;

export default function OtpScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const pendingPhone = useAuthStore((s) => s.pendingPhone);
  const verifyOtp = useAuthStore((s) => s.verifyOtp);

  const [code, setCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(45);
  const inputRef = useRef<TextInput>(null);

  useEffect(() => {
    const t = setInterval(() => setSecondsLeft((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (code.length === CODE_LEN) {
      void verify();
    }
  }, [code]);

  const verify = async () => {
    setSubmitting(true);
    setError(null);
    try {
      // backendId=1 is Cameroon; matches COUNTRIES[0].backendId in mockData
      const { newUser } = await verifyOtp(1, pendingPhone ?? '', code);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      router.replace(newUser ? '/(auth)/referral' : '/(app)/chat');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : t('errors.invalidOtp');
      setError(msg);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      setCode('');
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
        <Header showBack />
        <View style={styles.content}>
          <MotiView
            from={{ opacity: 0, translateY: 12 }}
            animate={{ opacity: 1, translateY: 0 }}
            transition={{ type: 'timing', duration: 500 }}
            style={styles.heroBlock}
          >
            <ScalesMark size={48} />
            <Text variant="h1" color={theme.text} align="center" style={{ marginTop: spacing.lg }}>
              {t('auth.otpTitle')}
            </Text>
            <Text
              variant="body"
              color={theme.textMuted}
              align="center"
              style={{ marginTop: spacing.xs }}
            >
              {t('auth.otpSubtitle')}{' '}
              <Text variant="body" color={theme.text}>
                {pendingPhone}
              </Text>
            </Text>
          </MotiView>

          <Pressable onPress={() => inputRef.current?.focus()}>
            <View style={styles.codeRow}>
              {Array.from({ length: CODE_LEN }).map((_, i) => {
                const ch = code[i];
                const focused = i === code.length;
                return (
                  <View
                    key={i}
                    style={[
                      styles.codeBox,
                      focused && styles.codeBoxFocused,
                      !!ch && styles.codeBoxFilled,
                    ]}
                  >
                    <Text variant="h2" color={theme.text}>
                      {ch ?? ''}
                    </Text>
                  </View>
                );
              })}
            </View>
          </Pressable>

          {/* Hidden input — visual cells above receive its value */}
          <TextInput
            ref={inputRef}
            value={code}
            onChangeText={(t) => setCode(t.replace(/\D/g, '').slice(0, CODE_LEN))}
            keyboardType="number-pad"
            autoFocus
            style={styles.hiddenInput}
            maxLength={CODE_LEN}
            caretHidden
          />

          {error ? (
            <View style={styles.errorBanner}>
              <Ionicons name="alert-circle-outline" size={16} color={theme.danger} />
              <Text variant="caption" color={theme.danger} style={{ flex: 1 }}>
                {error}
              </Text>
            </View>
          ) : null}

          <View style={{ marginTop: spacing.xxxl }}>
            <Button
              label={submitting ? t('auth.verifying') : t('auth.verify')}
              onPress={verify}
              loading={submitting}
              disabled={code.length < CODE_LEN}
            />
            <Pressable
              onPress={() => {
                if (secondsLeft > 0) return;
                setSecondsLeft(45);
              }}
              style={{ marginTop: spacing.lg, alignSelf: 'center' }}
              hitSlop={10}
            >
              <Text
                variant="label"
                color={secondsLeft > 0 ? theme.textFaint : theme.accent}
              >
                {secondsLeft > 0
                  ? t('auth.resendIn', { seconds: secondsLeft })
                  : t('auth.resend')}
              </Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}


const styles = StyleSheet.create({
  content: { flex: 1, paddingHorizontal: spacing.xl, paddingTop: spacing.xxxl },
  heroBlock: { alignItems: 'center', marginBottom: spacing.huge },
  codeRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  codeBox: {
    flex: 1,
    height: 64,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: theme.border,
    backgroundColor: theme.bgGlass,
    alignItems: 'center',
    justifyContent: 'center',
  },
  codeBoxFocused: { borderColor: theme.accent, backgroundColor: 'rgba(217,180,65,0.08)' },
  codeBoxFilled: { borderColor: theme.borderStrong },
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
  hiddenInput: {
    position: 'absolute',
    opacity: 0,
    width: 1,
    height: 1,
  },
});
