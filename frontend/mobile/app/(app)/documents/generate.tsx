import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import * as Linking from 'expo-linking';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';

import { Screen } from '@/components/Screen';
import { Header } from '@/components/Header';
import { Text } from '@/components/Text';
import { Card } from '@/components/Card';
import { apiRequest } from '@/services/api';
import { fetchSubscription, type BackendSubscription } from '@/services/billingService';
import { usePrefStore } from '@/stores/prefStore';
import { theme, spacing, radius } from '@/theme';
import type {
  BackendDocTemplate,
  BackendField,
  DocField,
  DocFieldValue,
  DocTemplateSection,
  DocumentGeneration,
} from '@/types';

type Step = 'loading' | 'fill' | 'generating' | 'preview';
type Lang = 'en' | 'fr';

/** Pick a localized string from an object with _en/_fr suffixes */
function pickLang(obj: Record<string, unknown>, base: string, lang: Lang): string {
  return (obj[`${base}_${lang}`] as string | undefined)
    ?? (obj[`${base}_en`] as string | undefined)
    ?? '';
}

/** Resolve a backend field to a language-resolved DocField */
function resolveField(f: BackendField, lang: Lang): DocField {
  const raw = f as unknown as Record<string, unknown>;
  return {
    key: f.key,
    label: pickLang(raw, 'label', lang),
    type: f.type,
    placeholder: pickLang(raw, 'placeholder', lang) || undefined,
    required: f.required,
    options: (raw[`options_${lang}`] as string[] | undefined) ?? f.options_en,
    suffix: f.suffix,
  };
}

/** Resolve backend sections to language-resolved sections */
function resolveSections(template: BackendDocTemplate, lang: Lang): DocTemplateSection[] {
  return template.input_schema.map((s) => {
    const raw = s as unknown as Record<string, unknown>;
    return {
      title: pickLang(raw, 'title', lang),
      fields: s.fields.map((f) => resolveField(f, lang)),
    };
  });
}

export default function GenerateDocument() {
  const { templateId } = useLocalSearchParams<{ templateId: string }>();
  const { t } = useTranslation();
  const language = usePrefStore((s) => s.language) as Lang;

  const [template, setTemplate] = useState<BackendDocTemplate | null>(null);
  const [step, setStep] = useState<Step>('loading');
  const [values, setValues] = useState<Record<string, DocFieldValue>>({});
  const [generationId, setGenerationId] = useState<string | null>(null);
  const [generation, setGeneration] = useState<DocumentGeneration | null>(null);
  const [activeDateField, setActiveDateField] = useState<string | null>(null);
  const [subscription, setSubscription] = useState<BackendSubscription | null>(null);
  const [history, setHistory] = useState<DocumentGeneration[]>([]);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Load the user's subscription so we can show "included" instead of a LEX cost.
  useEffect(() => {
    fetchSubscription().then(setSubscription).catch(() => {});
  }, []);

  // Load this template's previously generated documents for the user.
  const loadHistory = useCallback((docType: string) => {
    apiRequest<DocumentGeneration[]>(
      `/api/documents/generations/?document_type=${encodeURIComponent(docType)}`,
    )
      .then((gens) => setHistory(gens.filter((g) => g.status === 'completed')))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (template) loadHistory(template.document_type);
  }, [template, loadHistory]);

  // Fetch template
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await apiRequest<BackendDocTemplate[]>('/api/documents/templates/');
        const found = data.find((d) => String(d.id) === templateId);
        if (!cancelled && found) {
          setTemplate(found);
          setStep('fill');
        } else if (!cancelled) {
          setStep('fill'); // will show "not found"
        }
      } catch {
        if (!cancelled) setStep('fill');
      }
    })();
    return () => { cancelled = true; };
  }, [templateId]);

  const sections = useMemo(
    () => (template ? resolveSections(template, language) : []),
    [template, language],
  );

  const allRequiredFields = useMemo(
    () => sections.flatMap((s) => s.fields.filter((f) => f.required)),
    [sections],
  );

  const requiredFilled = useMemo(() => {
    return allRequiredFields.every((f) => {
      const v = values[f.key];
      if (f.type === 'list') return Array.isArray(v) && v.length > 0;
      return typeof v === 'string' && v.trim().length > 0;
    });
  }, [allRequiredFields, values]);

  const setValue = useCallback((key: string, value: DocFieldValue) => {
    setValues((prev) => ({ ...prev, [key]: value }));
  }, []);

  const getStr = (key: string): string => {
    const v = values[key];
    return typeof v === 'string' ? v : '';
  };

  const getList = (key: string): string[] => {
    const v = values[key];
    return Array.isArray(v) ? v : [];
  };

  // Flatten values for submission
  const flatInputs = useMemo(() => {
    const flat: Record<string, string | string[]> = {};
    for (const [key, val] of Object.entries(values)) {
      flat[key] = val;
    }
    return flat;
  }, [values]);

  // Poll for generation result
  useEffect(() => {
    if (!generationId || step !== 'generating') return;

    const poll = async () => {
      try {
        const gen = await apiRequest<DocumentGeneration>(
          `/api/documents/generate/${generationId}/`,
        );
        setGeneration(gen);
        if (gen.status === 'completed' || gen.status === 'failed') {
          if (pollRef.current) clearInterval(pollRef.current);
          if (gen.status === 'completed') {
            setStep('preview');
          } else {
            Alert.alert(t('common.error'), gen.error ?? t('common.retry'));
            setStep('fill');
          }
        }
      } catch {
        // keep polling
      }
    };

    poll();
    pollRef.current = setInterval(poll, 3000);
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [generationId, step, t]);

  const handleGenerate = useCallback(async () => {
    if (!template) return;
    setStep('generating');

    try {
      const res = await apiRequest<DocumentGeneration>('/api/documents/generate/', {
        method: 'POST',
        body: JSON.stringify({
          document_type: template.document_type,
          inputs: flatInputs,
        }),
      });
      setGenerationId(res.id);
      setGeneration(res);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : t('common.retry');
      Alert.alert(t('common.error'), msg);
      setStep('fill');
    }
  }, [template, flatInputs, t]);

  const handleDownload = useCallback(async () => {
    if (!generation?.download_url) return;
    // Open the presigned S3 URL in the browser for PDF download
    await Linking.openURL(generation.download_url);
  }, [generation]);

  const handleDownloadDocx = useCallback(async () => {
    if (!generation?.docx_download_url) return;
    // Editable Word (.docx) — most documents need edits/signatures.
    await Linking.openURL(generation.docx_download_url);
  }, [generation]);

  if (step === 'loading') {
    return (
      <Screen edges={['top', 'bottom']}>
        <Header showBack title={t('documents.title')} />
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator size="large" color={theme.accent} />
        </View>
      </Screen>
    );
  }

  if (!template) {
    return (
      <Screen edges={['top', 'bottom']}>
        <Header showBack title={t('documents.title')} />
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <Text variant="body" color={theme.textMuted}>Template not found.</Text>
        </View>
      </Screen>
    );
  }

  if (step === 'generating') {
    return (
      <Screen edges={['top', 'bottom']}>
        <Header showBack title={template.name} />
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md }}>
          <ActivityIndicator size="large" color={theme.accent} />
          <Text variant="body" color={theme.textMuted}>{t('documents.generating')}</Text>
          <Text variant="caption" color={theme.textFaint}>{t('documents.generatingHint')}</Text>
        </View>
      </Screen>
    );
  }

  if (step === 'preview') {
    return (
      <Screen edges={['top', 'bottom']}>
        <Header
          showBack
          title={template.name}
          right={
            <Pressable onPress={() => setStep('fill')} style={styles.editBtn}>
              <Ionicons name="create-outline" size={18} color={theme.accent} />
            </Pressable>
          }
        />
        <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.huge }}>
          <Card variant="glass" padding={spacing.lg}>
            <View style={{ alignItems: 'center', gap: spacing.sm }}>
              <Ionicons name="checkmark-circle" size={48} color={theme.accent} />
              <Text variant="h3" color={theme.text} align="center">
                {t('documents.ready')}
              </Text>
              <Text variant="bodySmall" color={theme.textMuted} align="center">
                {t('documents.readyHint')}
              </Text>
            </View>
          </Card>

          <View style={styles.previewActions}>
            <Pressable onPress={handleDownload} style={styles.primaryBtn}>
              <Ionicons name="document-outline" size={18} color={theme.bg} />
              <Text variant="label" color={theme.bg} style={{ marginLeft: 6 }}>
                {t('documents.downloadPdf')}
              </Text>
            </Pressable>
            {generation?.docx_download_url ? (
              <Pressable onPress={handleDownloadDocx} style={styles.secondaryBtn}>
                <Ionicons name="create-outline" size={18} color={theme.accent} />
                <Text variant="label" color={theme.accent} style={{ marginLeft: 6 }}>
                  {t('documents.downloadWord')}
                </Text>
              </Pressable>
            ) : null}
          </View>

          <Text variant="caption" color={theme.textFaint} align="center" style={{ marginTop: spacing.lg }}>
            {t('documents.disclaimer')}
          </Text>
        </ScrollView>
      </Screen>
    );
  }

  // step === 'fill'
  const creditsCost = Math.ceil(parseFloat(template.estimated_price_lex) || 0);
  // This document is free when it's premium and the user's plan still covers it.
  const includedInPlan =
    !!template.is_premium &&
    !!subscription?.active &&
    subscription.premium_docs &&
    subscription.docs_remaining > 0;
  const costLabel = includedInPlan
    ? t('documents.includedInPlan')
    : `~${creditsCost} ${t('documents.credits')}`;

  return (
    <Screen edges={['top', 'bottom']}>
      <Header showBack title={template.name} />
      <ScrollView
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.huge }}
        keyboardShouldPersistTaps="handled"
      >
        <Text variant="bodySmall" color={theme.textMuted} style={{ marginBottom: spacing.md }}>
          {template.description}
        </Text>

        {sections.map((section, si) => (
          <View key={si} style={styles.sectionCard}>
            <Text variant="label" color={theme.accent} style={{ marginBottom: spacing.sm }}>
              {section.title}
            </Text>

            {section.fields.map((field) => (
              <FieldRenderer
                key={field.key}
                field={field}
                value={values[field.key]}
                getStr={getStr}
                getList={getList}
                onChange={(v) => setValue(field.key, v)}
                activeDateField={activeDateField}
                setActiveDateField={setActiveDateField}
                t={t}
              />
            ))}
          </View>
        ))}

        <Pressable
          onPress={handleGenerate}
          disabled={!requiredFilled}
          style={[styles.generateBtn, !requiredFilled && { opacity: 0.4 }]}
        >
          <Ionicons name={includedInPlan ? 'star' : 'document-text'} size={18} color={theme.bg} />
          <Text variant="label" color={theme.bg} style={{ marginLeft: 6 }}>
            {t('documents.generate')} ({costLabel})
          </Text>
        </Pressable>

        {history.length > 0 ? (
          <View style={{ marginTop: spacing.xl }}>
            <Text variant="overline" color={theme.accent} style={{ marginBottom: spacing.sm }}>
              {t('documents.previousTitle')}
            </Text>
            {history.map((g) => (
              <View key={g.id} style={styles.historyRow}>
                <Ionicons name="document-text-outline" size={16} color={theme.accent} />
                <Text variant="caption" color={theme.textMuted} style={{ flex: 1, marginLeft: 8 }} numberOfLines={1}>
                  {new Date(g.completed_at ?? g.created_at).toLocaleDateString()}
                </Text>
                {g.download_url ? (
                  <Pressable hitSlop={8} onPress={() => Linking.openURL(g.download_url!)} style={styles.historyAction}>
                    <Text variant="caption" color={theme.accent}>PDF</Text>
                  </Pressable>
                ) : null}
                {g.docx_download_url ? (
                  <Pressable hitSlop={8} onPress={() => Linking.openURL(g.docx_download_url!)} style={styles.historyAction}>
                    <Text variant="caption" color={theme.accent}>Word</Text>
                  </Pressable>
                ) : null}
              </View>
            ))}
          </View>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

/* ──────────────────────────────────────────────────────────── */
/*  Field renderer                                              */
/* ──────────────────────────────────────────────────────────── */

interface FieldRendererProps {
  field: DocField;
  value: DocFieldValue | undefined;
  getStr: (key: string) => string;
  getList: (key: string) => string[];
  onChange: (v: DocFieldValue) => void;
  activeDateField: string | null;
  setActiveDateField: (id: string | null) => void;
  t: (key: string) => string;
}

function FieldRenderer({ field, getStr, getList, onChange, activeDateField, setActiveDateField, t }: FieldRendererProps) {
  const [listDraft, setListDraft] = useState('');

  const label = (
    <View style={styles.fieldLabel}>
      <Text variant="caption" color={theme.textMuted}>
        {field.label}
        {field.required ? (
          <Text variant="caption" color={theme.danger}> *</Text>
        ) : (
          <Text variant="caption" color={theme.textFaint}> ({t('documents.optional')})</Text>
        )}
      </Text>
    </View>
  );

  switch (field.type) {
    case 'input':
      return (
        <View style={styles.fieldWrap}>
          {label}
          <TextInput
            value={getStr(field.key)}
            onChangeText={(text) => onChange(text)}
            placeholder={field.placeholder}
            placeholderTextColor={theme.textFaint}
            style={styles.textInput}
          />
        </View>
      );

    case 'textarea':
      return (
        <View style={styles.fieldWrap}>
          {label}
          <TextInput
            value={getStr(field.key)}
            onChangeText={(text) => onChange(text)}
            placeholder={field.placeholder}
            placeholderTextColor={theme.textFaint}
            multiline
            style={[styles.textInput, styles.textareaInput]}
          />
        </View>
      );

    case 'number':
      return (
        <View style={styles.fieldWrap}>
          {label}
          {field.suffix ? (
            <View style={styles.currencyRow}>
              <TextInput
                value={getStr(field.key)}
                onChangeText={(text) => onChange(text.replace(/[^0-9]/g, ''))}
                placeholder={field.placeholder}
                placeholderTextColor={theme.textFaint}
                keyboardType="number-pad"
                style={[styles.textInput, { flex: 1 }]}
              />
              <View style={styles.suffixBadge}>
                <Text variant="caption" color={theme.accent}>{field.suffix}</Text>
              </View>
            </View>
          ) : (
            <TextInput
              value={getStr(field.key)}
              onChangeText={(text) => onChange(text.replace(/[^0-9]/g, ''))}
              placeholder={field.placeholder}
              placeholderTextColor={theme.textFaint}
              keyboardType="number-pad"
              style={styles.textInput}
            />
          )}
        </View>
      );

    case 'date': {
      const dateStr = getStr(field.key);
      const dateObj = dateStr ? new Date(dateStr) : new Date();
      const showPicker = activeDateField === field.key;

      const handleDateChange = (_: DateTimePickerEvent, selected?: Date) => {
        if (Platform.OS === 'android') setActiveDateField(null);
        if (selected) {
          onChange(selected.toISOString().split('T')[0]);
        }
      };

      return (
        <View style={styles.fieldWrap}>
          {label}
          <Pressable onPress={() => setActiveDateField(showPicker ? null : field.key)} style={styles.dateBtn}>
            <Ionicons name="calendar-outline" size={16} color={theme.accent} />
            <Text
              variant="bodySmall"
              color={dateStr ? theme.text : theme.textFaint}
              style={{ marginLeft: spacing.xs }}
            >
              {dateStr || t('documents.selectDate')}
            </Text>
          </Pressable>
          {showPicker && (
            <DateTimePicker
              value={dateObj}
              mode="date"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onChange={handleDateChange}
              themeVariant="dark"
            />
          )}
        </View>
      );
    }

    case 'radio':
      return (
        <View style={styles.fieldWrap}>
          {label}
          <View style={styles.selectGrid}>
            {field.options?.map((option) => {
              const selected = getStr(field.key) === option;
              return (
                <Pressable
                  key={option}
                  onPress={() => onChange(option)}
                  style={[styles.selectChip, selected && styles.selectChipActive]}
                >
                  <Text
                    variant="caption"
                    color={selected ? theme.bg : theme.textMuted}
                    numberOfLines={1}
                  >
                    {option}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      );

    case 'list': {
      const items = getList(field.key);

      const addItem = () => {
        const trimmed = listDraft.trim();
        if (!trimmed) return;
        onChange([...items, trimmed]);
        setListDraft('');
      };

      const removeItem = (index: number) => {
        onChange(items.filter((_, i) => i !== index));
      };

      return (
        <View style={styles.fieldWrap}>
          {label}
          {items.map((item, i) => (
            <View key={i} style={styles.listItem}>
              <View style={styles.listBullet}>
                <Text variant="caption" color={theme.bg} style={{ fontWeight: '700' }}>{i + 1}</Text>
              </View>
              <Text variant="bodySmall" color={theme.text} style={{ flex: 1 }}>{item}</Text>
              <Pressable onPress={() => removeItem(i)} hitSlop={8}>
                <Ionicons name="close-circle" size={18} color={theme.textFaint} />
              </Pressable>
            </View>
          ))}
          <View style={styles.listAddRow}>
            <TextInput
              value={listDraft}
              onChangeText={setListDraft}
              placeholder={field.placeholder}
              placeholderTextColor={theme.textFaint}
              style={[styles.textInput, { flex: 1 }]}
              onSubmitEditing={addItem}
              returnKeyType="done"
            />
            <Pressable onPress={addItem} style={styles.listAddBtn}>
              <Ionicons name="add" size={20} color={theme.bg} />
            </Pressable>
          </View>
        </View>
      );
    }

    default:
      return null;
  }
}

/* ──────────────────────────────────────────────────────────── */
/*  Styles                                                      */
/* ──────────────────────────────────────────────────────────── */

const styles = StyleSheet.create({
  sectionCard: {
    padding: spacing.md,
    backgroundColor: theme.bgGlass,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: radius.md,
    marginBottom: spacing.md,
  },
  fieldWrap: {
    marginBottom: spacing.sm,
  },
  fieldLabel: {
    marginBottom: 4,
  },
  textInput: {
    color: theme.text,
    fontSize: 14,
    fontFamily: 'Poppins-Regular',
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: theme.border,
    paddingHorizontal: spacing.sm,
    paddingVertical: Platform.OS === 'ios' ? 12 : 8,
  },
  textareaInput: {
    minHeight: 70,
    textAlignVertical: 'top',
    paddingTop: 10,
  },
  currencyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  suffixBadge: {
    backgroundColor: 'rgba(217,180,65,0.12)',
    paddingHorizontal: spacing.sm,
    paddingVertical: 10,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: 'rgba(217,180,65,0.25)',
  },
  dateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: theme.border,
    paddingHorizontal: spacing.sm,
    paddingVertical: 12,
  },
  selectGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  selectChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: theme.border,
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  selectChipActive: {
    backgroundColor: theme.accent,
    borderColor: theme.accent,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: 6,
    paddingHorizontal: spacing.sm,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: radius.sm,
    marginBottom: 4,
  },
  listBullet: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: theme.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listAddRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  listAddBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  generateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.accent,
    paddingVertical: 14,
    borderRadius: radius.pill,
    marginTop: spacing.lg,
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: theme.border,
  },
  historyAction: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginLeft: 4,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(217,180,65,0.10)',
  },
  previewActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  primaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.accent,
    paddingVertical: 14,
    borderRadius: radius.pill,
  },
  secondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: theme.accent,
    paddingVertical: 14,
    borderRadius: radius.pill,
  },
  editBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(217,180,65,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
