import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';

import { Screen } from '@/components/Screen';
import { Header } from '@/components/Header';
import { Text } from '@/components/Text';
import { Card } from '@/components/Card';
import { apiRequest, uploadAttachment } from '@/services/api';
import { useShareStore } from '@/stores/shareStore';
import { theme, spacing, radius } from '@/theme';
import type { DocumentAnalysis, AnalysisFinding } from '@/types';

type Step = 'upload' | 'uploading' | 'analyzing' | 'results';

export default function AnalyzeDocument() {
  const { t } = useTranslation();

  const [step, setStep] = useState<Step>('upload');
  const [fileName, setFileName] = useState('');
  const [fileUri, setFileUri] = useState('');
  const [analysis, setAnalysis] = useState<DocumentAnalysis | null>(null);
  const [analysisId, setAnalysisId] = useState<string | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const [history, setHistory] = useState<DocumentAnalysis[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);

  useEffect(() => {
    apiRequest<DocumentAnalysis[]>('/api/documents/analyses/')
      .then(setHistory)
      .catch(() => {})
      .finally(() => setHistoryLoading(false));
  }, []);

  // A PDF shared into the app from another app lands here — preload it so the
  // user only has to tap "Analyze".
  const pendingShare = useShareStore((s) => s.pending);
  const consumeShare = useShareStore((s) => s.consume);
  useEffect(() => {
    if (pendingShare?.fileUri && pendingShare.mimeType === 'application/pdf') {
      setFileName(pendingShare.fileName || 'shared-document.pdf');
      setFileUri(pendingShare.fileUri);
      consumeShare();
    }
  }, [pendingShare, consumeShare]);

  const handlePickDocument = useCallback(async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf'],
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets[0]) {
        setFileName(result.assets[0].name);
        setFileUri(result.assets[0].uri);
      }
    } catch {
      Alert.alert(t('common.retry'));
    }
  }, [t]);

  const refreshHistory = useCallback(() => {
    apiRequest<DocumentAnalysis[]>('/api/documents/analyses/')
      .then(setHistory)
      .catch(() => {});
  }, []);

  // Poll for analysis result
  useEffect(() => {
    if (!analysisId || step !== 'analyzing') return;

    const poll = async () => {
      try {
        const res = await apiRequest<DocumentAnalysis>(
          `/api/documents/analyse/${analysisId}/`,
        );
        setAnalysis(res);
        if (res.status === 'completed' || res.status === 'failed') {
          if (pollRef.current) clearInterval(pollRef.current);
          refreshHistory();
          if (res.status === 'completed') {
            setStep('results');
          } else {
            Alert.alert(t('common.error'), res.error ?? t('common.retry'));
            setStep('upload');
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
  }, [analysisId, step, t, refreshHistory]);

  const handleAnalyze = useCallback(async () => {
    if (!fileUri) return;

    setStep('uploading');

    try {
      // Step 1: Upload PDF to S3 via the attachment system
      const attachmentId = await uploadAttachment(fileUri, 'application/pdf', fileName);

      // Step 2: Submit for analysis
      setStep('analyzing');
      const res = await apiRequest<DocumentAnalysis>('/api/documents/analyse/', {
        method: 'POST',
        body: JSON.stringify({ attachment_id: attachmentId }),
      });
      setAnalysisId(res.id);
      setAnalysis(res);

      // If already completed (idempotent re-submit), show results
      if (res.status === 'completed') {
        setStep('results');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : t('common.retry');
      Alert.alert(t('common.error'), msg);
      setStep('upload');
    }
  }, [fileUri, fileName, t]);

  const handleReset = useCallback(() => {
    setStep('upload');
    setFileName('');
    setFileUri('');
    setAnalysis(null);
    setAnalysisId(null);
    refreshHistory();
  }, [refreshHistory]);

  const viewPastAnalysis = useCallback((item: DocumentAnalysis) => {
    setAnalysis(item);
    setAnalysisId(item.id);
    if (item.status === 'completed') {
      setStep('results');
    } else if (item.status === 'pending' || item.status === 'processing') {
      setStep('analyzing');
    }
  }, []);

  const severityColor = (severity: string) => {
    if (severity === 'critical' || severity === 'high') return theme.danger;
    if (severity === 'medium') return theme.warning;
    return theme.info;
  };

  const severityIcon = (severity: string): keyof typeof Ionicons.glyphMap => {
    if (severity === 'critical' || severity === 'high') return 'alert-circle';
    if (severity === 'medium') return 'warning';
    return 'information-circle';
  };

  if (step === 'uploading') {
    return (
      <Screen edges={['top', 'bottom']}>
        <Header showBack title={t('documents.analyzeTitle')} />
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md }}>
          <ActivityIndicator size="large" color={theme.accent} />
          <Text variant="body" color={theme.textMuted}>{t('documents.uploading')}</Text>
        </View>
      </Screen>
    );
  }

  if (step === 'analyzing') {
    return (
      <Screen edges={['top', 'bottom']}>
        <Header showBack title={t('documents.analyzeTitle')} />
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md }}>
          <ActivityIndicator size="large" color={theme.accent} />
          <Text variant="body" color={theme.textMuted}>{t('documents.analyzing')}</Text>
          <Text variant="caption" color={theme.textFaint}>{t('documents.analyzingHint')}</Text>
        </View>
      </Screen>
    );
  }

  if (step === 'results' && analysis) {
    const findings = analysis.findings ?? [];
    const criticalCount = findings.filter((f) => f.severity === 'critical' || f.severity === 'high').length;
    const warningCount = findings.filter((f) => f.severity === 'medium').length;

    return (
      <Screen edges={['top', 'bottom']}>
        <Header showBack title={t('documents.analysisResults')} />
        <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.huge }}>
          {/* File info */}
          <View style={styles.fileRow}>
            <Ionicons name="document-text" size={20} color={theme.accent} />
            <Text variant="bodySmall" color={theme.text} style={{ marginLeft: spacing.sm, flex: 1 }} numberOfLines={1}>
              {analysis.filename}
            </Text>
          </View>

          {/* Infringed badge */}
          {analysis.infringed !== null && (
            <View style={[styles.infringedBadge, { borderColor: analysis.infringed ? theme.danger : theme.success }]}>
              <Ionicons
                name={analysis.infringed ? 'alert-circle' : 'checkmark-circle'}
                size={18}
                color={analysis.infringed ? theme.danger : theme.success}
              />
              <Text
                variant="label"
                color={analysis.infringed ? theme.danger : theme.success}
                style={{ marginLeft: spacing.xs }}
              >
                {analysis.infringed ? t('documents.rightsInfringed') : t('documents.noInfringement')}
              </Text>
            </View>
          )}

          {/* Summary */}
          {analysis.summary ? (
            <Card variant="glass" padding={spacing.lg} style={{ marginTop: spacing.md }}>
              <Text variant="overline" color={theme.accent}>{t('documents.summary')}</Text>
              <Text variant="body" color={theme.text} style={{ marginTop: spacing.xs, lineHeight: 22 }}>
                {analysis.summary}
              </Text>
            </Card>
          ) : null}

          {/* Issue counts */}
          {(criticalCount > 0 || warningCount > 0) && (
            <View style={styles.countsRow}>
              {criticalCount > 0 && (
                <View style={[styles.countBadge, { borderColor: theme.danger }]}>
                  <Ionicons name="alert-circle" size={14} color={theme.danger} />
                  <Text variant="caption" color={theme.danger} style={{ marginLeft: 4 }}>
                    {criticalCount} {t('documents.critical')}
                  </Text>
                </View>
              )}
              {warningCount > 0 && (
                <View style={[styles.countBadge, { borderColor: theme.warning }]}>
                  <Ionicons name="warning" size={14} color={theme.warning} />
                  <Text variant="caption" color={theme.warning} style={{ marginLeft: 4 }}>
                    {warningCount} {t('documents.warnings')}
                  </Text>
                </View>
              )}
            </View>
          )}

          {/* Findings */}
          {findings.length > 0 && (
            <>
              <Text variant="overline" color={theme.accent} style={{ marginTop: spacing.lg, marginBottom: spacing.sm }}>
                {t('documents.issues')}
              </Text>
              {findings.map((finding: AnalysisFinding, idx: number) => (
                <View key={idx} style={[styles.issueCard, { borderLeftColor: severityColor(finding.severity) }]}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
                    <Ionicons name={severityIcon(finding.severity)} size={16} color={severityColor(finding.severity)} />
                    <Text variant="label" color={theme.text}>{finding.right_violated}</Text>
                  </View>
                  {finding.clause_text ? (
                    <View style={styles.clauseBox}>
                      <Text variant="caption" color={theme.textMuted} style={{ fontStyle: 'italic', lineHeight: 18 }}>
                        "{finding.clause_text}"
                      </Text>
                      {finding.page_number > 0 && (
                        <Text variant="caption" color={theme.textFaint} style={{ marginTop: 2 }}>
                          p. {finding.page_number}
                        </Text>
                      )}
                    </View>
                  ) : null}
                  <Text variant="bodySmall" color={theme.textMuted} style={{ marginTop: spacing.xs, lineHeight: 20 }}>
                    {finding.explanation}
                  </Text>
                  {finding.legal_basis ? (
                    <Text variant="caption" color={theme.accent} style={{ marginTop: spacing.xs }}>
                      {t('documents.legalBasis')}: {finding.legal_basis}
                    </Text>
                  ) : null}
                </View>
              ))}
            </>
          )}

          {/* Actions */}
          <Pressable onPress={handleReset} style={styles.newAnalysisBtn}>
            <Ionicons name="add-circle-outline" size={18} color={theme.accent} />
            <Text variant="label" color={theme.accent} style={{ marginLeft: 6 }}>
              {t('documents.analyzeAnother')}
            </Text>
          </Pressable>

          <Text variant="caption" color={theme.textFaint} align="center" style={{ marginTop: spacing.md }}>
            {t('documents.disclaimer')}
          </Text>
        </ScrollView>
      </Screen>
    );
  }

  // step === 'upload'
  return (
    <Screen edges={['top', 'bottom']}>
      <Header showBack title={t('documents.analyzeTitle')} />
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.huge }}>
        <Text variant="bodySmall" color={theme.textMuted} style={{ marginBottom: spacing.lg }}>
          {t('documents.analyzeDescription')}
        </Text>

        {/* Upload area */}
        <Pressable onPress={handlePickDocument} style={styles.uploadArea}>
          <Ionicons name="cloud-upload-outline" size={40} color={theme.accent} />
          <Text variant="body" color={theme.text} style={{ marginTop: spacing.md }}>
            {t('documents.tapToUpload')}
          </Text>
          <Text variant="caption" color={theme.textFaint} style={{ marginTop: spacing.xs }}>
            {t('documents.pdfOnly')}
          </Text>
        </Pressable>

        {/* Selected file */}
        {fileName ? (
          <View style={styles.selectedFile}>
            <Ionicons name="document-text" size={20} color={theme.accent} />
            <Text variant="bodySmall" color={theme.text} style={{ marginLeft: spacing.sm, flex: 1 }} numberOfLines={1}>
              {fileName}
            </Text>
            <Pressable onPress={() => { setFileName(''); setFileUri(''); }}>
              <Ionicons name="close-circle" size={20} color={theme.textFaint} />
            </Pressable>
          </View>
        ) : null}

        {/* Analyze button */}
        <Pressable
          onPress={handleAnalyze}
          disabled={!fileUri}
          style={[styles.analyzeBtn, !fileUri && { opacity: 0.4 }]}
        >
          <Ionicons name="search" size={18} color={theme.bg} />
          <Text variant="label" color={theme.bg} style={{ marginLeft: 6 }}>
            {t('documents.analyze')}
          </Text>
        </Pressable>

        {/* What we check */}
        <Text variant="overline" color={theme.accent} style={{ marginTop: spacing.xl, marginBottom: spacing.sm }}>
          {t('documents.whatWeCheck')}
        </Text>
        {[
          { icon: 'shield-checkmark-outline' as const, text: t('documents.checkCompliance') },
          { icon: 'alert-circle-outline' as const, text: t('documents.checkRisks') },
          { icon: 'bulb-outline' as const, text: t('documents.checkRecommendations') },
          { icon: 'book-outline' as const, text: t('documents.checkCitations') },
        ].map((item) => (
          <View key={item.text} style={styles.checkRow}>
            <Ionicons name={item.icon} size={18} color={theme.accent} />
            <Text variant="bodySmall" color={theme.textMuted} style={{ marginLeft: spacing.sm }}>
              {item.text}
            </Text>
          </View>
        ))}

        {/* Past analyses history */}
        <Text variant="overline" color={theme.accent} style={{ marginTop: spacing.xl, marginBottom: spacing.sm }}>
          {t('documents.historyTitle')}
        </Text>
        {historyLoading ? (
          <ActivityIndicator color={theme.accent} style={{ marginVertical: spacing.lg }} />
        ) : history.length === 0 ? (
          <Card variant="glass" padding={spacing.lg}>
            <Text variant="body" color={theme.textFaint} align="center">
              {t('documents.historyEmpty')}
            </Text>
            <Text variant="caption" color={theme.textFaint} align="center" style={{ marginTop: 4 }}>
              {t('documents.historyEmptySub')}
            </Text>
          </Card>
        ) : (
          history.map((item) => (
            <Pressable
              key={item.id}
              onPress={() => item.status === 'completed' && viewPastAnalysis(item)}
              style={({ pressed }) => [styles.historyCard, pressed && item.status === 'completed' && { opacity: 0.7 }]}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                <Ionicons
                  name={
                    item.status === 'completed'
                      ? item.infringed ? 'alert-circle' : 'checkmark-circle'
                      : item.status === 'failed' ? 'close-circle' : 'hourglass-outline'
                  }
                  size={20}
                  color={
                    item.status === 'completed'
                      ? item.infringed ? theme.danger : theme.success
                      : item.status === 'failed' ? theme.danger : theme.textFaint
                  }
                />
                <View style={{ flex: 1, marginLeft: spacing.sm }}>
                  <Text variant="bodySmall" color={theme.text} numberOfLines={1}>
                    {item.filename}
                  </Text>
                  <Text variant="caption" color={theme.textFaint}>
                    {item.status === 'completed'
                      ? `${(item.findings ?? []).length} findings`
                      : item.status === 'failed'
                        ? t('documents.failed')
                        : t('documents.pending')}
                    {' · '}
                    {new Date(item.created_at).toLocaleDateString()}
                  </Text>
                </View>
              </View>
              {item.status === 'completed' && (
                <Ionicons name="chevron-forward" size={16} color={theme.textFaint} />
              )}
            </Pressable>
          ))
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  uploadArea: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xxxl,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: 'rgba(217,180,65,0.25)',
    borderRadius: radius.lg,
    backgroundColor: 'rgba(217,180,65,0.03)',
  },
  selectedFile: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    backgroundColor: theme.bgGlass,
    borderWidth: 1,
    borderColor: theme.borderStrong,
    borderRadius: radius.md,
    marginTop: spacing.md,
  },
  analyzeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.accent,
    paddingVertical: 14,
    borderRadius: radius.pill,
    marginTop: spacing.lg,
  },
  fileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.sm,
    backgroundColor: theme.bgGlass,
    borderRadius: radius.sm,
  },
  infringedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: 1,
    marginTop: spacing.md,
  },
  countsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  countBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  issueCard: {
    padding: spacing.md,
    backgroundColor: theme.bgGlass,
    borderWidth: 1,
    borderColor: theme.border,
    borderLeftWidth: 3,
    borderRadius: radius.md,
    marginBottom: spacing.sm,
  },
  clauseBox: {
    marginTop: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: radius.sm,
    borderLeftWidth: 2,
    borderLeftColor: theme.textFaint,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  historyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    backgroundColor: theme.bgGlass,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: radius.md,
    marginBottom: 6,
  },
  newAnalysisBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: theme.accent,
    borderRadius: radius.pill,
    marginTop: spacing.lg,
  },
});
