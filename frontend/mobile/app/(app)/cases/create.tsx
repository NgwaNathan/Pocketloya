import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  TextInput,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import { MotiView } from 'moti';
import { Screen } from '@/components/Screen';
import { Header } from '@/components/Header';
import { Text } from '@/components/Text';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { useChatStore } from '@/stores/chatStore';
import { useCaseStore } from '@/stores/caseStore';
import { generateCaseSummaryMock } from '@/services/aiService';
import { theme, spacing, radius, variants } from '@/theme';
import type { CaseUrgency } from '@/types';

type Step = 'params' | 'review';

export default function CreateCase() {
  const { t } = useTranslation();
  const router = useRouter();
  const { chatId } = useLocalSearchParams<{ chatId?: string }>();
  const sessions = useChatStore((s) => s.sessions);
  const setCaseId = useChatStore((s) => s.setCaseId);
  const ensureBackendSession = useChatStore((s) => s.ensureBackendSession);
  const createCase = useCaseStore((s) => s.createCase);

  const session = chatId ? sessions[chatId] : undefined;

  const [step, setStep] = useState<Step>('params');
  const [urgency, setUrgency] = useState<CaseUrgency>('medium');
  const [budget, setBudget] = useState('');
  const [shareChatWithLawyer, setShareChatWithLawyer] = useState(false);

  // AI-generated fields (editable in step 2)
  const [generating, setGenerating] = useState(false);
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [category, setCategory] = useState('General');

  const onContinue = async () => {
    setGenerating(true);
    try {
      const messages = session?.messages ?? [];
      const result = await generateCaseSummaryMock(messages);
      setTitle(result.title);
      setSummary(result.summary);
      setCategory(result.category);
    } finally {
      setGenerating(false);
      setStep('review');
    }
  };

  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async () => {
    if (!chatId) return;
    setSubmitting(true);
    try {
      const backendSessionId = await ensureBackendSession(chatId);
      const id = await createCase({
        backendSessionId,
        urgency,
        budgetXaf: budget ? parseInt(budget.replace(/\D/g, ''), 10) : undefined,
        caseDetails: shareChatWithLawyer,
        fromChatId: chatId,
      });
      setCaseId(chatId, id);
      router.replace({ pathname: '/(app)/cases/[id]', params: { id } });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : t('common.error');
      Alert.alert(t('cases.createError') ?? 'Error', msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Screen edges={['top', 'bottom']}>
      <Header showBack title={t('cases.createTitle')} />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        {generating ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="large" color={theme.accent} />
            <Text
              variant="body"
              color={theme.textMuted}
              align="center"
              style={{ marginTop: spacing.lg }}
            >
              {t('caseCreate.generatingTitle')}
            </Text>
          </View>
        ) : step === 'params' ? (
          <StepParams
            urgency={urgency}
            setUrgency={setUrgency}
            budget={budget}
            setBudget={setBudget}
            shareChatWithLawyer={shareChatWithLawyer}
            setShareChatWithLawyer={setShareChatWithLawyer}
            hasChat={!!session}
            onContinue={onContinue}
          />
        ) : (
          <StepReview
            title={title}
            setTitle={setTitle}
            summary={summary}
            setSummary={setSummary}
            category={category}
            onSubmit={onSubmit}
            submitting={submitting}
          />
        )}
      </KeyboardAvoidingView>
    </Screen>
  );
}

function StepParams({
  urgency,
  setUrgency,
  budget,
  setBudget,
  shareChatWithLawyer,
  setShareChatWithLawyer,
  hasChat,
  onContinue,
}: {
  urgency: CaseUrgency;
  setUrgency: (v: CaseUrgency) => void;
  budget: string;
  setBudget: (v: string) => void;
  shareChatWithLawyer: boolean;
  setShareChatWithLawyer: (v: boolean) => void;
  hasChat: boolean;
  onContinue: () => void;
}) {
  const { t } = useTranslation();

  return (
    <ScrollView
      contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xxxl }}
      keyboardShouldPersistTaps="handled"
    >
      <MotiView
        from={{ opacity: 0, translateY: 12 }}
        animate={{ opacity: 1, translateY: 0 }}
        transition={{ type: 'timing', duration: 400 }}
      >
        <Text variant="overline" color={theme.textMuted} style={{ marginBottom: spacing.sm }}>
          {t('caseCreate.step1')}
        </Text>

        <Text variant="overline" color={theme.accent} style={{ marginTop: spacing.lg, marginBottom: spacing.xs }}>
          {t('cases.urgency').toUpperCase()}
        </Text>
        <View style={styles.urgencyRow}>
          <UrgencyChip label={t('cases.urgencyLow')} value="low" current={urgency} setUrgency={setUrgency} />
          <UrgencyChip label={t('cases.urgencyMed')} value="medium" current={urgency} setUrgency={setUrgency} />
          <UrgencyChip label={t('cases.urgencyHigh')} value="high" current={urgency} setUrgency={setUrgency} />
        </View>

        <Text variant="overline" color={theme.accent} style={{ marginTop: spacing.xl, marginBottom: spacing.xs }}>
          {t('cases.budget').toUpperCase()} (XAF)
        </Text>
        <View style={styles.field}>
          <TextInput
            value={budget}
            onChangeText={setBudget}
            keyboardType="numeric"
            placeholder="50,000"
            placeholderTextColor={theme.textFaint}
            style={styles.input}
          />
        </View>

        {hasChat && (
          <>
            <Text variant="overline" color={theme.accent} style={{ marginTop: spacing.xl, marginBottom: spacing.xs }}>
              {t('caseCreate.chatSharingLabel')}
            </Text>
            <Pressable
              onPress={() => setShareChatWithLawyer(!shareChatWithLawyer)}
              style={styles.shareToggleRow}
            >
              <View style={{ flex: 1, marginRight: spacing.sm }}>
                <Text variant="bodySmall" color={theme.text}>
                  {t('caseCreate.shareChatTitle')}
                </Text>
                <Text variant="caption" color={theme.textFaint} style={{ marginTop: 2 }}>
                  {t('caseCreate.shareChatDescription')}
                </Text>
              </View>
              <Switch
                value={shareChatWithLawyer}
                onValueChange={setShareChatWithLawyer}
                trackColor={{ false: theme.border, true: 'rgba(217,180,65,0.4)' }}
                thumbColor={shareChatWithLawyer ? theme.accent : theme.textMuted}
              />
            </Pressable>
          </>
        )}

        <Card variant="glass" style={{ marginTop: spacing.xl }}>
          <View style={{ flexDirection: 'row' }}>
            <Ionicons name="information-circle-outline" size={18} color={theme.info} />
            <Text variant="bodySmall" color={theme.textMuted} style={{ marginLeft: 8, flex: 1 }}>
              {t('caseCreate.phoneNote')}
            </Text>
          </View>
        </Card>

        <Button
          label={t('common.continue')}
          onPress={onContinue}
          haptic="medium"
          style={{ marginTop: spacing.xl }}
        />
      </MotiView>
    </ScrollView>
  );
}

function StepReview({
  title,
  setTitle,
  summary,
  setSummary,
  category,
  onSubmit,
  submitting,
}: {
  title: string;
  setTitle: (v: string) => void;
  summary: string;
  setSummary: (v: string) => void;
  category: string;
  onSubmit: () => void;
  submitting: boolean;
}) {
  const { t } = useTranslation();

  return (
    <ScrollView
      contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xxxl }}
      keyboardShouldPersistTaps="handled"
    >
      <MotiView
        from={{ opacity: 0, translateY: 12 }}
        animate={{ opacity: 1, translateY: 0 }}
        transition={{ type: 'timing', duration: 400 }}
      >
        <Text variant="overline" color={theme.textMuted} style={{ marginBottom: spacing.xs }}>
          {t('caseCreate.step2')}
        </Text>

        <View style={styles.hintRow}>
          <Ionicons name="sparkles" size={14} color={theme.accent} />
          <Text variant="caption" color={theme.textMuted} style={{ marginLeft: 6, flex: 1 }}>
            {t('caseCreate.generatedHint')}
          </Text>
        </View>

        <Text variant="overline" color={theme.accent} style={{ marginTop: spacing.lg, marginBottom: spacing.xs }}>
          {t('caseCreate.caseTitle')}
        </Text>
        <View style={styles.field}>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder={t('caseCreate.caseTitlePlaceholder')}
            placeholderTextColor={theme.textFaint}
            style={styles.input}
          />
        </View>

        <Text variant="overline" color={theme.accent} style={{ marginTop: spacing.lg, marginBottom: spacing.xs }}>
          {t('caseCreate.summary')}
        </Text>
        <View style={[styles.field, { minHeight: 110 }]}>
          <TextInput
            value={summary}
            onChangeText={setSummary}
            placeholder={t('cases.summaryPlaceholder')}
            placeholderTextColor={theme.textFaint}
            multiline
            style={[styles.input, { minHeight: 100, textAlignVertical: 'top' }]}
          />
        </View>

        <Text variant="overline" color={theme.accent} style={{ marginTop: spacing.lg, marginBottom: spacing.xs }}>
          {t('cases.category').toUpperCase()}
        </Text>
        <View style={[styles.field, styles.categoryDisplay]}>
          <Ionicons name="briefcase-outline" size={16} color={theme.accent} />
          <Text variant="body" color={theme.text} style={{ marginLeft: 8 }}>
            {category}
          </Text>
        </View>

        <Button
          label={t('cases.submit')}
          onPress={onSubmit}
          haptic="medium"
          loading={submitting}
          disabled={!title.trim() || !summary.trim() || submitting}
          style={{ marginTop: spacing.xl }}
        />
      </MotiView>
    </ScrollView>
  );
}

function UrgencyChip({
  label,
  value,
  current,
  setUrgency,
}: {
  label: string;
  value: CaseUrgency;
  current: CaseUrgency;
  setUrgency: (v: CaseUrgency) => void;
}) {
  const active = current === value;
  return (
    <Pressable
      onPress={() => setUrgency(value)}
      style={[styles.urgChip, active && styles.urgChipActive]}
    >
      <Text variant="bodySmall" color={active ? theme.bg : theme.text}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  loadingWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  field: {
    backgroundColor: theme.bgGlass,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    minHeight: 56,
    justifyContent: 'center',
  },
  input: { color: theme.text, fontSize: 14, fontFamily: variants.body.fontFamily },
  urgencyRow: { flexDirection: 'row', gap: 8 },
  urgChip: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: theme.border,
    backgroundColor: theme.bgGlass,
  },
  urgChipActive: { backgroundColor: theme.accent, borderColor: theme.accent },
  hintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    backgroundColor: 'rgba(217,180,65,0.06)',
    borderRadius: radius.md,
    marginBottom: spacing.sm,
  },
  categoryDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  shareToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.bgGlass,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
});
