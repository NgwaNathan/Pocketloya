import React, { useEffect } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import { MotiView } from 'moti';
import { Screen } from '@/components/Screen';
import { HeroBackground } from '@/components/HeroBackground';
import { Header } from '@/components/Header';
import { Text } from '@/components/Text';
import { Card } from '@/components/Card';
import { Badge } from '@/components/Badge';
import { ScalesMark } from '@/components/Brand';
import { useAuthStore } from '@/stores/authStore';
import { usePrefStore } from '@/stores/prefStore';
import { theme, spacing, radius } from '@/theme';

export default function MenuScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const refreshProfile = useAuthStore((s) => s.refreshProfile);
  const appMode = usePrefStore((s) => s.appMode);
  const setAppMode = usePrefStore((s) => s.setAppMode);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  const items: {
    icon: keyof typeof Ionicons.glyphMap;
    label: string;
    sub?: string;
    onPress: () => void;
    badge?: string;
  }[] = [
    // {
    //   icon: 'briefcase-outline',
    //   label: t('menu.myCases'),
    //   sub: t('menu.myCasesSub'),
    //   onPress: () => router.push('/(app)/cases'),
    // },
    // {
    //   icon: 'people-outline',
    //   label: t('menu.browseLawyers'),
    //   sub: t('menu.browseLawyersSub'),
    //   onPress: () => router.push('/(app)/lawyers'),
    // },
    {
      icon: 'document-text-outline',
      label: t('documents.title'),
      sub: t('documents.menuSub'),
      onPress: () => router.push('/(app)/documents'),
    },
    {
      icon: 'star-outline',
      label: t('subscription.menuLabel'),
      sub: t('subscription.menuSub'),
      onPress: () => router.push('/(app)/subscription'),
    },
    {
      icon: 'diamond-outline',
      label: t('store.title'),
      sub: t('menu.topUpCredits'),
      onPress: () => router.push('/(app)/store'),
    },
    {
      icon: 'person-circle-outline',
      label: t('aboutYou.menuLabel'),
      sub: t('aboutYou.menuSub'),
      onPress: () => router.push('/(app)/about-you'),
    },
    {
      icon: 'time-outline',
      label: t('menu.chatHistory'),
      onPress: () => router.push('/(app)/history'),
    },
    {
      icon: 'library-outline',
      label: t('legalSources.title'),
      sub: t('legalSources.menuSub'),
      onPress: () => router.push('/(app)/legal-sources'),
    },
    {
      icon: 'gift-outline',
      label: t('menu.referEarn'),
      sub: t('menu.referCodePrefix') + (user?.referralCode ?? '—'),
      onPress: () => router.push('/(app)/referral'),
    },
    {
      icon: 'help-circle-outline',
      label: t('tutorial.title'),
      onPress: () => router.push('/(app)/tutorial'),
    },
    {
      icon: 'settings-outline',
      label: t('settings.title'),
      onPress: () => router.push('/(app)/settings'),
    },
  ];

  return (
    <Screen edges={['top', 'bottom']}>
      <HeroBackground />
      <Header showBack />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <MotiView
          from={{ opacity: 0, translateY: 8 }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={{ type: 'timing', duration: 400 }}
        >
          <Card variant="gold" padding={spacing.lg}>
            <View style={styles.profileRow}>
              <View style={styles.avatar}>
                <ScalesMark size={26} />
              </View>
              <View style={{ flex: 1, marginLeft: spacing.md }}>
                <Text variant="h2" color={theme.text} numberOfLines={1}>
                  {user?.name ?? user?.phone ?? 'You'}
                </Text>
                <Text variant="caption" color={theme.textMuted} style={{ marginTop: 2 }}>
                  {user?.phone}
                </Text>
              </View>
            </View>
            <View style={styles.statsRow}>
              <Pressable
                onPress={() => router.push('/(app)/store')}
                style={styles.balancePill}
                accessibilityRole="button"
              >
                <Ionicons name="diamond" size={14} color={theme.accent} />
                <Text variant="h3" color={theme.text} style={{ marginLeft: 6 }}>
                  {user?.credits ?? 0}
                </Text>
                <Text variant="overline" color={theme.accent} style={{ marginLeft: 4 }}>
                  {t('store.lex')}
                </Text>
              </Pressable>
              {(user?.purchasedCredits ?? 0) > 0 ? (
                <Badge
                  label={t('menu.premium')}
                  tone="gold"
                  size="sm"
                  iconLeft={<Ionicons name="star" size={10} color={theme.accent} />}
                  style={{ marginLeft: spacing.sm }}
                />
              ) : null}
            </View>
          </Card>
        </MotiView>

        {/* Mode toggle / become-a-lawyer — commented out for now */}
        {/* <MotiView
          from={{ opacity: 0, translateY: 8 }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={{ type: 'timing', duration: 400, delay: 100 }}
          style={{ marginTop: spacing.lg }}
        >
          {user?.hasLawyerProfile ? (
            <Card variant="glass">
              <Text variant="overline" color={theme.accent}>
                {t('menu.mode')}
              </Text>
              <View style={styles.modeRow}>
                <Pressable
                  onPress={() => setAppMode('user')}
                  style={[styles.modeBtn, appMode === 'user' && styles.modeBtnActive]}
                >
                  <Ionicons
                    name="person-outline"
                    size={18}
                    color={appMode === 'user' ? theme.bg : theme.text}
                  />
                  <Text
                    variant="label"
                    color={appMode === 'user' ? theme.bg : theme.text}
                    style={{ marginLeft: 6 }}
                  >
                    {t('lawyer.modeUser')}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setAppMode('lawyer')}
                  style={[styles.modeBtn, appMode === 'lawyer' && styles.modeBtnActive]}
                >
                  <Ionicons
                    name="briefcase-outline"
                    size={18}
                    color={appMode === 'lawyer' ? theme.bg : theme.text}
                  />
                  <Text
                    variant="label"
                    color={appMode === 'lawyer' ? theme.bg : theme.text}
                    style={{ marginLeft: 6 }}
                  >
                    {t('lawyer.modeLawyer')}
                  </Text>
                </Pressable>
              </View>
              {user?.lawyerVerificationStatus === 'pending' ? (
                <Badge label={t('lawyer.pendingVerification')} tone="warning" size="sm" style={{ marginTop: spacing.sm }} />
              ) : null}
              {user?.lawyerVerificationStatus === 'verified' ? (
                <Badge label={t('lawyer.verified')} tone="success" size="sm" style={{ marginTop: spacing.sm }} />
              ) : null}
            </Card>
          ) : (
            <Pressable onPress={() => router.push('/(app)/lawyer-onboarding')}>
              <Card variant="gold">
                <View style={styles.becomeRow}>
                  <View style={styles.becomeIcon}>
                    <Ionicons name="briefcase" size={22} color={theme.accent} />
                  </View>
                  <View style={{ flex: 1, marginLeft: spacing.md }}>
                    <Text variant="h3" color={theme.text}>
                      {t('lawyer.becomeTitle')}
                    </Text>
                    <Text variant="caption" color={theme.textMuted} style={{ marginTop: 2 }} numberOfLines={2}>
                      {t('lawyer.becomeBlurb')}
                    </Text>
                  </View>
                  <Ionicons name="arrow-forward" size={18} color={theme.accent} />
                </View>
              </Card>
            </Pressable>
          )}
        </MotiView> */}

        <View style={{ marginTop: spacing.xl, gap: 6 }}>
          {items.map((item, idx) => (
            <MotiView
              key={item.label}
              from={{ opacity: 0, translateX: -6 }}
              animate={{ opacity: 1, translateX: 0 }}
              transition={{ type: 'timing', duration: 300, delay: 150 + idx * 40 }}
            >
              <Pressable
                onPress={item.onPress}
                style={({ pressed }) => [styles.item, pressed && { opacity: 0.7 }]}
              >
                <View style={styles.itemIcon}>
                  <Ionicons name={item.icon} size={20} color={theme.accent} />
                </View>
                <View style={{ flex: 1, marginLeft: spacing.md }}>
                  <Text variant="bodyLarge" color={theme.text}>
                    {item.label}
                  </Text>
                  {item.sub ? (
                    <Text variant="caption" color={theme.textFaint} style={{ marginTop: 2 }}>
                      {item.sub}
                    </Text>
                  ) : null}
                </View>
                <Ionicons name="chevron-forward" size={18} color={theme.textFaint} />
              </Pressable>
            </MotiView>
          ))}
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, paddingBottom: spacing.xxxl },
  profileRow: { flexDirection: 'row', alignItems: 'center' },
  statsRow: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.sm },
  balancePill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(217,180,65,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(217,180,65,0.32)',
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(217,180,65,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(217,180,65,0.3)',
  },
  modeRow: { flexDirection: 'row', gap: 8, marginTop: spacing.sm },
  modeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: radius.md,
    backgroundColor: theme.bgGlass,
    borderWidth: 1,
    borderColor: theme.border,
  },
  modeBtnActive: {
    backgroundColor: theme.accent,
    borderColor: theme.accent,
  },
  becomeRow: { flexDirection: 'row', alignItems: 'center' },
  becomeIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(217,180,65,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    backgroundColor: theme.bgGlass,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: radius.md,
  },
  itemIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(217,180,65,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
