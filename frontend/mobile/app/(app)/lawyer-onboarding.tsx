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
import { Ionicons } from '@expo/vector-icons';
import { MotiView } from 'moti';
import { Screen } from '@/components/Screen';
import { Header } from '@/components/Header';
import { HeroBackground } from '@/components/HeroBackground';
import { Text } from '@/components/Text';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Badge } from '@/components/Badge';
import { useAuthStore } from '@/stores/authStore';
import { usePrefStore } from '@/stores/prefStore';
import { PRACTICE_AREAS, VERIFICATION_DOCS } from '@/data/mockData';
import { theme, spacing, radius, variants } from '@/theme';

type Step = 0 | 1 | 2;

export default function LawyerOnboarding() {
  const { t } = useTranslation();
  const router = useRouter();
  const updateUser = useAuthStore((s) => s.updateUser);
  const setAppMode = usePrefStore((s) => s.setAppMode);

  const [step, setStep] = useState<Step>(0);
  const [name, setName] = useState('');
  const [barId, setBarId] = useState('');
  const [yearsExp, setYearsExp] = useState('');
  const [bio, setBio] = useState('');
  const [areas, setAreas] = useState<string[]>([]);
  const [langs, setLangs] = useState<string[]>(['English']);
  const [hourly, setHourly] = useState('');
  const [consult, setConsult] = useState('');
  const [docsUploaded, setDocsUploaded] = useState<Record<string, boolean>>({});

  const stepLabels = [t('lawyer.formStep1'), t('lawyer.formStep2'), t('lawyer.formStep3')];

  const canAdvance = () => {
    if (step === 0) return name.trim().length > 2 && barId.trim().length > 2;
    if (step === 1) return areas.length > 0 && hourly && consult;
    if (step === 2) {
      const required = VERIFICATION_DOCS.filter((d) => d.required);
      return required.every((d) => docsUploaded[d.id]);
    }
    return false;
  };

  const onNext = () => {
    if (step < 2) {
      setStep((s) => (s + 1) as Step);
    } else {
      updateUser({
        hasLawyerProfile: true,
        lawyerVerificationStatus: 'pending',
        name: name || undefined,
      });
      setAppMode('lawyer');
      router.replace('/(app)/chat');
    }
  };

  return (
    <Screen edges={['top', 'bottom']}>
      <HeroBackground />
      <Header showBack title={t('lawyer.becomeTitle')} />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <View style={styles.stepperRow}>
          {stepLabels.map((label, i) => (
            <View key={label} style={styles.stepItem}>
              <View style={[styles.stepDot, i <= step && styles.stepDotActive]}>
                {i < step ? (
                  <Ionicons name="checkmark" size={14} color={theme.bg} />
                ) : (
                  <Text variant="caption" color={i === step ? theme.bg : theme.textFaint}>
                    {i + 1}
                  </Text>
                )}
              </View>
              <Text
                variant="caption"
                color={i === step ? theme.text : theme.textFaint}
                style={{ marginLeft: 4 }}
              >
                {label}
              </Text>
              {i < stepLabels.length - 1 ? <View style={styles.stepLine} /> : null}
            </View>
          ))}
        </View>

        <ScrollView
          contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.huge }}
          keyboardShouldPersistTaps="handled"
        >
          <MotiView
            key={step}
            from={{ opacity: 0, translateX: 16 }}
            animate={{ opacity: 1, translateX: 0 }}
            transition={{ type: 'timing', duration: 320 }}
          >
            {step === 0 && (
              <View>
                <Field label={t('lawyer.fullName').toUpperCase()}>
                  <TextInput
                    value={name}
                    onChangeText={setName}
                    placeholder="Me. Florence Njie"
                    placeholderTextColor={theme.textFaint}
                    style={styles.input}
                  />
                </Field>
                <Field label={t('lawyer.barId').toUpperCase()}>
                  <TextInput
                    value={barId}
                    onChangeText={setBarId}
                    placeholder="CM/BAR/2013/0421"
                    placeholderTextColor={theme.textFaint}
                    style={styles.input}
                  />
                </Field>
                <Field label={t('lawyer.yearsExp').toUpperCase()}>
                  <TextInput
                    value={yearsExp}
                    onChangeText={setYearsExp}
                    keyboardType="numeric"
                    placeholder="12"
                    placeholderTextColor={theme.textFaint}
                    style={styles.input}
                  />
                </Field>
                <Field label={t('lawyer.bio').toUpperCase()}>
                  <TextInput
                    value={bio}
                    onChangeText={setBio}
                    multiline
                    placeholder="Specialist in family and tenancy disputes…"
                    placeholderTextColor={theme.textFaint}
                    style={[styles.input, { minHeight: 90, textAlignVertical: 'top' }]}
                  />
                </Field>
              </View>
            )}

            {step === 1 && (
              <View>
                <Field label={t('lawyer.practiceAreas').toUpperCase()}>
                  <View style={styles.tagRow}>
                    {PRACTICE_AREAS.map((p) => {
                      const active = areas.includes(p);
                      return (
                        <Pressable
                          key={p}
                          onPress={() =>
                            setAreas((cur) =>
                              active ? cur.filter((x) => x !== p) : [...cur, p],
                            )
                          }
                          style={[styles.tag, active && styles.tagActive]}
                        >
                          <Text variant="caption" color={active ? theme.bg : theme.textMuted}>
                            {p}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </Field>

                <Field label={t('lawyer.languagesSpoken').toUpperCase()}>
                  <View style={styles.tagRow}>
                    {['English', 'French', 'Spanish', 'Arabic'].map((l) => {
                      const active = langs.includes(l);
                      return (
                        <Pressable
                          key={l}
                          onPress={() =>
                            setLangs((cur) =>
                              active ? cur.filter((x) => x !== l) : [...cur, l],
                            )
                          }
                          style={[styles.tag, active && styles.tagActive]}
                        >
                          <Text variant="caption" color={active ? theme.bg : theme.textMuted}>
                            {l}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </Field>

                <Field label={t('lawyer.pricingConsult').toUpperCase()}>
                  <TextInput
                    value={consult}
                    onChangeText={setConsult}
                    keyboardType="numeric"
                    placeholder="10000"
                    placeholderTextColor={theme.textFaint}
                    style={styles.input}
                  />
                </Field>
                <Field label={t('lawyer.pricingHourly').toUpperCase()}>
                  <TextInput
                    value={hourly}
                    onChangeText={setHourly}
                    keyboardType="numeric"
                    placeholder="30000"
                    placeholderTextColor={theme.textFaint}
                    style={styles.input}
                  />
                </Field>
              </View>
            )}

            {step === 2 && (
              <View>
                <Text variant="bodySmall" color={theme.textMuted} style={{ marginBottom: spacing.md }}>
                  {t('lawyer.docsSubtitle')}
                </Text>
                {VERIFICATION_DOCS.map((doc) => {
                  const uploaded = docsUploaded[doc.id];
                  return (
                    <Pressable
                      key={doc.id}
                      onPress={() => setDocsUploaded((cur) => ({ ...cur, [doc.id]: !cur[doc.id] }))}
                      style={[styles.docCard, uploaded && styles.docCardUploaded]}
                    >
                      <View style={styles.docIcon}>
                        <Ionicons
                          name={uploaded ? 'checkmark-circle' : 'cloud-upload-outline'}
                          size={22}
                          color={uploaded ? theme.success : theme.accent}
                        />
                      </View>
                      <View style={{ flex: 1, marginLeft: spacing.md }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                          <Text variant="bodyLarge" color={theme.text}>
                            {doc.label}
                          </Text>
                          {!doc.required ? (
                            <Badge label="Optional" tone="neutral" size="sm" style={{ marginLeft: 6 }} />
                          ) : null}
                        </View>
                        <Text variant="caption" color={theme.textFaint} style={{ marginTop: 2 }}>
                          {doc.description}
                        </Text>
                      </View>
                      <Text
                        variant="caption"
                        color={uploaded ? theme.success : theme.accent}
                      >
                        {uploaded ? t('lawyer.uploaded') : t('lawyer.upload')}
                      </Text>
                    </Pressable>
                  );
                })}

                <Card variant="glass" style={{ marginTop: spacing.lg }}>
                  <View style={{ flexDirection: 'row' }}>
                    <Ionicons name="information-circle-outline" size={18} color={theme.info} />
                    <Text variant="caption" color={theme.textMuted} style={{ marginLeft: 8, flex: 1 }}>
                      Tap each row above to simulate an upload. In production this opens the photo
                      picker / scanner.
                    </Text>
                  </View>
                </Card>
              </View>
            )}
          </MotiView>

          <Button
            label={step < 2 ? t('common.continue') : t('lawyer.submitProfile')}
            onPress={onNext}
            disabled={!canAdvance()}
            haptic="medium"
            style={{ marginTop: spacing.xl }}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={{ marginBottom: spacing.md }}>
      <Text variant="overline" color={theme.accent} style={{ marginBottom: spacing.xs }}>
        {label}
      </Text>
      <View style={styles.fieldShell}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },
  stepItem: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  stepDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: theme.bgGlass,
    borderWidth: 1,
    borderColor: theme.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepDotActive: { backgroundColor: theme.accent, borderColor: theme.accent },
  stepLine: { flex: 1, height: 1, backgroundColor: theme.border, marginHorizontal: 4 },
  fieldShell: {
    backgroundColor: theme.bgGlass,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    minHeight: 50,
    justifyContent: 'center',
  },
  input: {
    color: theme.text,
    fontSize: 15,
    paddingVertical: 8,
    fontFamily: variants.body.fontFamily,
  },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingVertical: 4 },
  tag: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: theme.border,
    backgroundColor: theme.bgGlass,
  },
  tagActive: { backgroundColor: theme.accent, borderColor: theme.accent },
  docCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    backgroundColor: theme.bgGlass,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: radius.md,
    marginBottom: spacing.sm,
  },
  docCardUploaded: { borderColor: 'rgba(63,166,110,0.5)', backgroundColor: 'rgba(63,166,110,0.05)' },
  docIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(217,180,65,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
