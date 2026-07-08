import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import { MotiView } from 'moti';
import { Screen } from '@/components/Screen';
import { Header } from '@/components/Header';
import { Text } from '@/components/Text';
import { Card } from '@/components/Card';
import { apiRequest } from '@/services/api';
import { theme, spacing, radius } from '@/theme';

interface ProfileData {
  life_situations: string[];
  legal_interests: string[];
  occupation: string;
  additional_info: string;
  profile_completed: boolean;
}

interface Choice {
  value: string;
  label: string;
}

interface Choices {
  life_situations: Choice[];
  legal_interests: Choice[];
  occupations: Choice[];
}

export default function AboutYouScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [choices, setChoices] = useState<Choices>({ life_situations: [], legal_interests: [], occupations: [] });
  const [situations, setSituations] = useState<string[]>([]);
  const [interests, setInterests] = useState<string[]>([]);
  const [occupation, setOccupation] = useState('');
  const [additionalInfo, setAdditionalInfo] = useState('');
  const [saved, setSaved] = useState(false);
  const scrollRef = useRef<ScrollView>(null);

  useEffect(() => {
    apiRequest<{ profile: ProfileData; choices: Choices }>('/api/auth/profile/about/')
      .then((data) => {
        setChoices(data.choices);
        setSituations(data.profile.life_situations);
        setInterests(data.profile.legal_interests);
        setOccupation(data.profile.occupation);
        setAdditionalInfo(data.profile.additional_info);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const toggleTag = (list: string[], setList: (v: string[]) => void, tag: string) => {
    setList(list.includes(tag) ? list.filter((t) => t !== tag) : [...list, tag]);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await apiRequest('/api/auth/profile/about/', {
        method: 'PUT',
        body: JSON.stringify({
          life_situations: situations,
          legal_interests: interests,
          occupation,
          additional_info: additionalInfo,
        }),
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch {}
    setSaving(false);
  };

  if (loading) {
    return (
      <Screen edges={['top', 'bottom']}>
        <Header showBack title={t('aboutYou.title')} />
        <View style={styles.center}>
          <ActivityIndicator color={theme.accent} size="large" />
        </View>
      </Screen>
    );
  }

  return (
    <Screen edges={['top', 'bottom']}>
      <Header showBack title={t('aboutYou.title')} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView ref={scrollRef} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {/* Why section */}
        <MotiView
          from={{ opacity: 0, translateY: 8 }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={{ type: 'timing', duration: 400 }}
        >
          <Card variant="gold" padding={spacing.lg}>
            <View style={styles.whyRow}>
              <View style={styles.whyIcon}>
                <Ionicons name="sparkles" size={22} color={theme.accent} />
              </View>
              <View style={{ flex: 1, marginLeft: spacing.md }}>
                <Text variant="h3" color={theme.text}>
                  {t('aboutYou.whyTitle')}
                </Text>
                <Text variant="body" color={theme.textMuted} style={{ marginTop: 4 }}>
                  {t('aboutYou.whyBody')}
                </Text>
              </View>
            </View>
          </Card>
        </MotiView>

        {/* Life situations */}
        <MotiView
          from={{ opacity: 0, translateY: 8 }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={{ type: 'timing', duration: 400, delay: 100 }}
        >
          <Section title={t('aboutYou.situationsTitle')} subtitle={t('aboutYou.situationsSub')}>
            <View style={styles.chipGrid}>
              {choices.life_situations.map((c) => {
                const tag = c.value;
                const active = situations.includes(tag);
                return (
                  <Pressable
                    key={tag}
                    onPress={() => toggleTag(situations, setSituations, tag)}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Ionicons
                      name={SITUATION_ICONS[tag] || 'ellipse-outline'}
                      size={16}
                      color={active ? theme.bg : theme.accent}
                    />
                    <Text
                      variant="bodySmall"
                      color={active ? theme.bg : theme.text}
                      style={{ marginLeft: 6 }}
                    >
                      {t(`aboutYou.situations.${tag}` as never)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </Section>
        </MotiView>

        {/* Legal interests */}
        <MotiView
          from={{ opacity: 0, translateY: 8 }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={{ type: 'timing', duration: 400, delay: 200 }}
        >
          <Section title={t('aboutYou.interestsTitle')} subtitle={t('aboutYou.interestsSub')}>
            <View style={styles.chipGrid}>
              {choices.legal_interests.map((c) => {
                const tag = c.value;
                const active = interests.includes(tag);
                return (
                  <Pressable
                    key={tag}
                    onPress={() => toggleTag(interests, setInterests, tag)}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Ionicons
                      name={INTEREST_ICONS[tag] || 'book-outline'}
                      size={16}
                      color={active ? theme.bg : theme.accent}
                    />
                    <Text
                      variant="bodySmall"
                      color={active ? theme.bg : theme.text}
                      style={{ marginLeft: 6 }}
                    >
                      {t(`aboutYou.interests.${tag}` as never)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </Section>
        </MotiView>

        {/* Occupation */}
        <MotiView
          from={{ opacity: 0, translateY: 8 }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={{ type: 'timing', duration: 400, delay: 300 }}
        >
          <Section title={t('aboutYou.occupationTitle')}>
            <View style={styles.chipGrid}>
              {choices.occupations.map((o) => {
                const occ = o.value;
                const active = occupation === occ;
                return (
                  <Pressable
                    key={occ}
                    onPress={() => setOccupation(active ? '' : occ)}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text
                      variant="bodySmall"
                      color={active ? theme.bg : theme.text}
                    >
                      {t(`aboutYou.occupations.${occ}` as never)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </Section>
        </MotiView>

        {/* Additional info */}
        <MotiView
          from={{ opacity: 0, translateY: 8 }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={{ type: 'timing', duration: 400, delay: 400 }}
        >
          <Section title={t('aboutYou.additionalTitle')} subtitle={t('aboutYou.additionalSub')}>
            <TextInput
              value={additionalInfo}
              onChangeText={setAdditionalInfo}
              placeholder={t('aboutYou.additionalPlaceholder')}
              placeholderTextColor={theme.textFaint}
              multiline
              textAlignVertical="top"
              style={styles.textArea}
              onFocus={() => setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 300)}
            />
          </Section>
        </MotiView>

        {/* Save */}
        <MotiView
          from={{ opacity: 0, translateY: 8 }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={{ type: 'timing', duration: 400, delay: 500 }}
        >
          <Pressable
            onPress={handleSave}
            disabled={saving}
            style={({ pressed }) => [styles.saveBtn, pressed && { opacity: 0.8 }]}
          >
            {saving ? (
              <ActivityIndicator color={theme.bg} size="small" />
            ) : saved ? (
              <>
                <Ionicons name="checkmark-circle" size={18} color={theme.bg} />
                <Text variant="label" color={theme.bg} style={{ marginLeft: 6 }}>
                  {t('aboutYou.saved')}
                </Text>
              </>
            ) : (
              <>
                <Ionicons name="save-outline" size={18} color={theme.bg} />
                <Text variant="label" color={theme.bg} style={{ marginLeft: 6 }}>
                  {t('common.save')}
                </Text>
              </>
            )}
          </Pressable>
        </MotiView>
      </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

function Section({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <View style={{ marginTop: spacing.xl }}>
      <Text variant="overline" color={theme.accent}>
        {title}
      </Text>
      {subtitle ? (
        <Text variant="body" color={theme.textMuted} style={{ marginTop: 2, marginBottom: spacing.sm }}>
          {subtitle}
        </Text>
      ) : (
        <View style={{ height: spacing.sm }} />
      )}
      {children}
    </View>
  );
}

const SITUATION_ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  business_owner: 'storefront-outline',
  landlord: 'home-outline',
  tenant: 'key-outline',
  employee: 'briefcase-outline',
  employer: 'people-outline',
  student: 'school-outline',
  parent: 'heart-outline',
  retiree: 'sunny-outline',
  freelancer: 'laptop-outline',
};

const INTEREST_ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  property: 'home-outline',
  business: 'business-outline',
  employment: 'briefcase-outline',
  family: 'people-outline',
  criminal: 'shield-outline',
  traffic: 'car-outline',
  consumer: 'cart-outline',
  immigration: 'airplane-outline',
  tax: 'calculator-outline',
  land_agriculture: 'leaf-outline',
  education: 'school-outline',
  health: 'medkit-outline',
  digital_rights: 'phone-portrait-outline',
};

const styles = StyleSheet.create({
  content: { padding: spacing.lg, paddingBottom: spacing.xxxl },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  whyRow: { flexDirection: 'row', alignItems: 'flex-start' },
  whyIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(217,180,65,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    borderRadius: radius.pill,
    backgroundColor: theme.bgGlass,
    borderWidth: 1,
    borderColor: theme.border,
  },
  chipActive: {
    backgroundColor: theme.accent,
    borderColor: theme.accent,
  },
  textArea: {
    color: theme.text,
    fontSize: 14,
    fontFamily: 'Poppins-Regular',
    backgroundColor: theme.bgGlass,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: radius.md,
    padding: spacing.md,
    minHeight: 100,
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.accent,
    paddingVertical: 14,
    borderRadius: radius.pill,
    marginTop: spacing.xl,
  },
});
