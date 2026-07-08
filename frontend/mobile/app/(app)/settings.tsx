import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Switch, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import * as Linking from 'expo-linking';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '@/components/Screen';
import { Header } from '@/components/Header';
import { Text } from '@/components/Text';
import { Card } from '@/components/Card';
import { Badge } from '@/components/Badge';
import { VoiceSettings } from '@/components/VoiceSettings';
import { useAuthStore } from '@/stores/authStore';
import { usePrefStore } from '@/stores/prefStore';
import { apiRequest } from '@/services/api';
import {
  requestNotificationPermission,
  registerDeviceToken,
  unregisterDeviceToken,
} from '@/services/pushNotifications';
import { supportedLanguages, setLanguage as setI18nLanguage } from '@/i18n';
import { theme, spacing, radius } from '@/theme';

interface BillingPref {
  sector: string;
  tier: string;
}

const TIERS = ['low', 'medium', 'high'] as const;

// Marketing site pages (About the AI / Terms / Privacy)
const MARKETING_BASE_URL = 'https://pocketloya.com';
const MARKETING_LINKS = {
  aboutAi: `${MARKETING_BASE_URL}/about`,
  terms: `${MARKETING_BASE_URL}/terms`,
  privacy: `${MARKETING_BASE_URL}/privacy`,
} as const;

const openExternal = (url: string) => {
  Linking.openURL(url).catch(() => {});
};

const SECTOR_ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  chat: 'chatbubbles-outline',
  calls: 'call-outline',
  image: 'image-outline',
  transcription: 'mic-outline',
  tts: 'volume-high-outline',
  document_generation: 'document-text-outline',
  document_analysis: 'search-outline',
};

export default function Settings() {
  const { t } = useTranslation();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const updateUser = useAuthStore((s) => s.updateUser);
  const patchProfile = useAuthStore((s) => s.patchProfile);
  const logout = useAuthStore((s) => s.logout);
  const deleteAccount = useAuthStore((s) => s.deleteAccount);

  const onDeleteAccount = useCallback(() => {
    Alert.alert(
      t('settingsScreen.deleteAccountTitle'),
      t('settingsScreen.deleteAccountBody'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('settingsScreen.deleteAccountConfirm'),
          style: 'destructive',
          onPress: () => {
            deleteAccount().catch(() =>
              Alert.alert(t('settingsScreen.deleteAccountError')),
            );
          },
        },
      ],
    );
  }, [deleteAccount, t]);
  const language = usePrefStore((s) => s.language);
  const setLanguage = usePrefStore((s) => s.setLanguage);
  const showCitations = usePrefStore((s) => s.showCitations);
  const setShowCitations = usePrefStore((s) => s.setShowCitations);
  const notificationsEnabled = usePrefStore((s) => s.notificationsEnabled);
  const setNotificationsEnabled = usePrefStore((s) => s.setNotificationsEnabled);
  const voiceAutoPlay = usePrefStore((s) => s.voiceAutoPlay);
  const setVoiceAutoPlay = usePrefStore((s) => s.setVoiceAutoPlay);

  const [name, setName] = useState(user?.name ?? '');
  const [nameSaved, setNameSaved] = useState(false);
  const [billingPrefs, setBillingPrefs] = useState<BillingPref[]>([]);
  const [billingLoading, setBillingLoading] = useState(true);
  const [savingSector, setSavingSector] = useState<string | null>(null);

  useEffect(() => {
    apiRequest<BillingPref[]>('/api/billing/preferences/')
      .then(setBillingPrefs)
      .catch(() => {})
      .finally(() => setBillingLoading(false));
  }, []);

  const setTierForSector = useCallback(async (sector: string, tier: string) => {
    setSavingSector(sector);
    try {
      await apiRequest('/api/billing/preferences/', {
        method: 'POST',
        body: JSON.stringify({ sector, tier }),
      });
      setBillingPrefs((prev) =>
        prev.map((p) => (p.sector === sector ? { ...p, tier } : p)),
      );
    } catch {}
    setSavingSector(null);
  }, []);

  const saveName = useCallback(async () => {
    const trimmed = name.trim();
    if (trimmed && trimmed !== user?.name) {
      try {
        await patchProfile({ name: trimmed });
        setNameSaved(true);
        setTimeout(() => setNameSaved(false), 1500);
      } catch {
        updateUser({ name: trimmed });
      }
    }
  }, [name, patchProfile, updateUser, user?.name]);

  return (
    <Screen edges={['top', 'bottom']}>
      <Header showBack title={t('settings.title')} />
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.huge }}>

        {/* Profile / Name */}
        <Section title={t('profile.title')}>
          <View style={styles.row}>
            <View style={styles.iconCircle}>
              <Ionicons name="person-outline" size={18} color={theme.accent} />
            </View>
            <View style={{ flex: 1, marginLeft: spacing.md }}>
              <Text variant="caption" color={theme.textMuted}>
                {t('profile.yourName')}
              </Text>
              <TextInput
                value={name}
                onChangeText={setName}
                onBlur={saveName}
                onSubmitEditing={saveName}
                placeholder={t('profile.namePlaceholder')}
                placeholderTextColor={theme.textFaint}
                returnKeyType="done"
                style={styles.nameInput}
              />
            </View>
            {nameSaved ? (
              <Ionicons name="checkmark-circle" size={20} color={theme.success} />
            ) : null}
          </View>
        </Section>

        {/* Language */}
        <Section title={t('settingsScreen.language')}>
          <View style={{ gap: 6 }}>
            {supportedLanguages.map((l) => {
              const active = language === l.code;
              return (
                <Pressable
                  key={l.code}
                  onPress={() => {
                    setLanguage(l.code);
                    setI18nLanguage(l.code);
                    // Persist the preference so it follows the user across
                    // sessions and devices (and keeps the voice list in sync).
                    updateUser({ language: l.code });
                    patchProfile({ language_preference: l.code }).catch(() => {});
                  }}
                  style={[styles.row, active && styles.rowActive]}
                >
                  <Text variant="bodyLarge" color={theme.text}>
                    {l.nativeLabel}
                  </Text>
                  <View style={{ flex: 1 }} />
                  {active ? (
                    <Ionicons name="checkmark-circle" size={20} color={theme.accent} />
                  ) : (
                    <View style={styles.radio} />
                  )}
                </Pressable>
              );
            })}
          </View>
        </Section>

        {/* Lawyer Voice */}
        <Section title={t('lawyerVoice.title')}>
          <VoiceSettings />
        </Section>

        {/* Experience */}
        <Section title={t('settingsScreen.experience')}>
          <ToggleRow
            icon="library-outline"
            label={t('settings.citations')}
            value={showCitations}
            onChange={() => {
              const next = !showCitations;
              setShowCitations(next);
              // Persist to the backend so the preference sticks across sessions.
              updateUser({ citationPreference: next });
              patchProfile({ citation_preference: next }).catch(() => {});
            }}
          />
          <ToggleRow
            icon="notifications-outline"
            label={t('settings.notifications')}
            value={notificationsEnabled}
            onChange={async () => {
              const next = !notificationsEnabled;
              if (next) {
                // Enabling: require OS permission, then register this device.
                const granted = await requestNotificationPermission();
                if (!granted) {
                  Alert.alert(
                    t('settingsScreen.notifPermTitle'),
                    t('settingsScreen.notifPermBody'),
                  );
                  return; // keep the toggle off
                }
              }
              setNotificationsEnabled(next);
              updateUser({ notificationsEnabled: next });
              patchProfile({ notifications_enabled: next }).catch(() => {});
              if (next) {
                registerDeviceToken();
              } else {
                unregisterDeviceToken();
              }
            }}
          />
          <ToggleRow
            icon="volume-high-outline"
            label={t('settingsScreen.autoPlayVoice')}
            value={voiceAutoPlay}
            onChange={() => {
              const next = !voiceAutoPlay;
              setVoiceAutoPlay(next);
              updateUser({ voiceAutoplay: next });
              patchProfile({ voice_autoplay: next }).catch(() => {});
            }}
          />
        </Section>

        {/* AI Quality / Billing Preferences */}
        <Section title={t('billingPrefs.title')}>
          <Text variant="bodySmall" color={theme.textMuted} style={{ marginBottom: spacing.md }}>
            {t('billingPrefs.subtitle')}
          </Text>
          {billingLoading ? (
            <ActivityIndicator color={theme.accent} style={{ marginVertical: spacing.lg }} />
          ) : (
            billingPrefs.map((pref) => (
              <View key={pref.sector} style={styles.sectorRow}>
                <View style={styles.sectorHeader}>
                  <View style={styles.iconCircle}>
                    <Ionicons
                      name={SECTOR_ICONS[pref.sector] ?? 'ellipse-outline'}
                      size={18}
                      color={theme.accent}
                    />
                  </View>
                  <Text variant="bodyLarge" color={theme.text} style={{ flex: 1, marginLeft: spacing.md }}>
                    {t(`billingPrefs.sectors.${pref.sector}` as never)}
                  </Text>
                  {savingSector === pref.sector ? (
                    <ActivityIndicator size="small" color={theme.accent} />
                  ) : null}
                </View>
                <View style={styles.tierRow}>
                  {TIERS.map((tier) => {
                    const active = pref.tier === tier;
                    return (
                      <Pressable
                        key={tier}
                        onPress={() => setTierForSector(pref.sector, tier)}
                        style={[styles.tierChip, active && styles.tierChipActive]}
                      >
                        <Text
                          variant="bodySmall"
                          color={active ? theme.bg : theme.text}
                          style={{ fontWeight: active ? '600' : '400' }}
                        >
                          {t(`billingPrefs.tiers.${tier}` as never)}
                        </Text>
                        {active ? (
                          <Text variant="caption" color={theme.bg} style={{ marginTop: 1, opacity: 0.8 }}>
                            {t(`billingPrefs.tierHints.${tier}` as never)}
                          </Text>
                        ) : null}
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ))
          )}
        </Section>

        {/* Referral */}
        <Section title={t('settingsScreen.referralSection')}>
          <Card variant="gold" padding={spacing.lg}>
            <Text variant="overline" color={theme.accent}>
              {t('settingsScreen.yourCode')}
            </Text>
            <Text variant="displayLarge" color={theme.text} style={{ marginTop: spacing.xs }}>
              {user?.referralCode ?? '—'}
            </Text>
            <Text variant="bodySmall" color={theme.textMuted} style={{ marginTop: spacing.sm }}>
              {t('settingsScreen.referralShareBody')}
            </Text>
            <Pressable
              onPress={() => router.push('/(app)/referral')}
              style={[styles.shareBtn, { marginTop: spacing.md }]}
            >
              <Ionicons name="share-social" size={16} color={theme.bg} />
              <Text variant="label" color={theme.bg} style={{ marginLeft: 6 }}>
                {t('settings.referralShare')}
              </Text>
            </Pressable>
          </Card>
        </Section>

        {/* About */}
        <Section title={t('settingsScreen.about')}>
          <NavRow icon="sparkles-outline" label={t('settings.aboutAi')} onPress={() => openExternal(MARKETING_LINKS.aboutAi)} />
          <NavRow icon="document-text-outline" label={t('settings.terms')} onPress={() => openExternal(MARKETING_LINKS.terms)} />
          <NavRow icon="lock-closed-outline" label={t('settings.privacy')} onPress={() => openExternal(MARKETING_LINKS.privacy)} />
        </Section>

        <Pressable
          onPress={logout}
          style={[styles.logout, { marginTop: spacing.xl }]}
        >
          <Ionicons name="log-out-outline" size={18} color={theme.danger} />
          <Text variant="label" color={theme.danger} style={{ marginLeft: 6 }}>
            {t('settings.logout')}
          </Text>
        </Pressable>

        <Pressable
          onPress={onDeleteAccount}
          style={{ alignSelf: 'center', paddingVertical: spacing.md, marginTop: spacing.sm }}
          accessibilityRole="button"
        >
          <Text variant="caption" color={theme.textMuted} style={{ textDecorationLine: 'underline' }}>
            {t('settingsScreen.deleteAccount')}
          </Text>
        </Pressable>

        <Text variant="caption" color={theme.textFaint} align="center" style={{ marginTop: spacing.xl }}>
          {t('settingsScreen.version')}
        </Text>
      </ScrollView>
    </Screen>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ marginTop: spacing.xl }}>
      <Text variant="overline" color={theme.accent} style={{ marginBottom: spacing.sm }}>
        {title}
      </Text>
      {children}
    </View>
  );
}

function ToggleRow({
  icon,
  label,
  value,
  onChange,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: boolean;
  onChange: () => void;
}) {
  return (
    <View style={styles.row}>
      <View style={styles.iconCircle}>
        <Ionicons name={icon} size={18} color={theme.accent} />
      </View>
      <Text variant="bodyLarge" color={theme.text} style={{ flex: 1, marginLeft: spacing.md }}>
        {label}
      </Text>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: theme.bgGlassStrong, true: theme.accent }}
        thumbColor={'#fff'}
      />
    </View>
  );
}

function NavRow({
  icon,
  label,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}>
      <View style={styles.iconCircle}>
        <Ionicons name={icon} size={18} color={theme.accent} />
      </View>
      <Text variant="bodyLarge" color={theme.text} style={{ flex: 1, marginLeft: spacing.md }}>
        {label}
      </Text>
      <Ionicons name="chevron-forward" size={16} color={theme.textFaint} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    backgroundColor: theme.bgGlass,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: radius.md,
    marginBottom: 6,
  },
  rowActive: { borderColor: theme.borderStrong },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(217,180,65,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: theme.border,
  },
  nameInput: {
    color: theme.text,
    fontSize: 15,
    fontFamily: 'Poppins-Regular',
    paddingVertical: 2,
    marginTop: 2,
  },
  shareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: theme.accent,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radius.pill,
  },
  sectorRow: {
    backgroundColor: theme.bgGlass,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: 8,
  },
  sectorHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  tierRow: {
    flexDirection: 'row',
    gap: 6,
    marginLeft: 48,
  },
  tierChip: {
    flex: 1,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radius.sm,
    backgroundColor: theme.bgGlassStrong,
    borderWidth: 1,
    borderColor: theme.border,
    alignItems: 'center',
  },
  tierChipActive: {
    backgroundColor: theme.accent,
    borderColor: theme.accent,
  },
  logout: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.md,
    backgroundColor: 'rgba(209,72,72,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(209,72,72,0.3)',
    borderRadius: radius.pill,
  },
});
