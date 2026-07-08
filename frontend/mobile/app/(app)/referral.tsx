import React from 'react';
import { Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { Screen } from '@/components/Screen';
import { Header } from '@/components/Header';
import { HeroBackground } from '@/components/HeroBackground';
import { Text } from '@/components/Text';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { useAuthStore } from '@/stores/authStore';
import { theme, spacing, radius } from '@/theme';

export default function ReferralScreen() {
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);
  const code = user?.referralCode ?? 'XXX-0000';

  const onShare = async () => {
    await Share.share({
      message: t('referral.shareMessage', { code }),
    });
  };

  const onCopy = async () => {
    await Clipboard.setStringAsync(code);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  };

  return (
    <Screen edges={['top', 'bottom']}>
      <HeroBackground />
      <Header showBack title={t('referral.title')} />
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.huge }}>
        <View style={styles.iconWrap}>
          <View style={styles.bigGift}>
            <Ionicons name="gift" size={42} color={theme.accent} />
          </View>
        </View>
        <Text variant="displayLarge" color={theme.text} align="center" style={{ marginTop: spacing.lg }}>
          {t('referral.heading')}
        </Text>
        <Text variant="body" color={theme.textMuted} align="center" style={{ marginTop: spacing.sm, paddingHorizontal: spacing.md }}>
          {t('referral.body')}
        </Text>

        <Card variant="gold" style={{ marginTop: spacing.xl, alignItems: 'center' }}>
          <Text variant="overline" color={theme.accent}>
            {t('referral.yourCode')}
          </Text>
          <Text variant="displayLarge" color={theme.text} style={{ marginTop: 6, letterSpacing: 4 }}>
            {code}
          </Text>
          <Pressable onPress={onCopy} style={styles.copyBtn}>
            <Ionicons name="copy-outline" size={14} color={theme.accent} />
            <Text variant="caption" color={theme.accent} style={{ marginLeft: 6 }}>
              {t('referral.tapCopy')}
            </Text>
          </Pressable>
        </Card>

        <Button
          label={t('referral.shareCode')}
          onPress={onShare}
          haptic="medium"
          iconLeft={<Ionicons name="share-social" size={18} color={theme.bg} />}
          style={{ marginTop: spacing.xl }}
        />

        <View style={styles.howRow}>
          <How n="1" label={t('referral.step1')} />
          <How n="2" label={t('referral.step2')} />
          <How n="3" label={t('referral.step3')} />
        </View>
      </ScrollView>
    </Screen>
  );
}

function How({ n, label }: { n: string; label: string }) {
  return (
    <View style={styles.howItem}>
      <View style={styles.howNum}>
        <Text variant="h3" color={theme.accent}>
          {n}
        </Text>
      </View>
      <Text variant="body" color={theme.text} style={{ flex: 1, marginLeft: spacing.md }}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  iconWrap: { alignItems: 'center', marginTop: spacing.xl },
  bigGift: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(217,180,65,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(217,180,65,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  copyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(217,180,65,0.12)',
    marginTop: spacing.md,
  },
  howRow: { marginTop: spacing.huge, gap: spacing.md },
  howItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    backgroundColor: theme.bgGlass,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: radius.lg,
  },
  howNum: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(217,180,65,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(217,180,65,0.3)',
  },
});
