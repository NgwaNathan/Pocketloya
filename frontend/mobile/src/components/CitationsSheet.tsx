import React, { forwardRef, useCallback, useImperativeHandle, useMemo, useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import BottomSheet, {
  BottomSheetBackdrop,
  BottomSheetScrollView,
} from '@gorhom/bottom-sheet';
import { Ionicons } from '@expo/vector-icons';
import { theme, radius, spacing } from '@/theme';
import { Text } from './Text';
import { Badge } from './Badge';
import { Button } from './Button';
import type { Citation } from '@/types';

export interface CitationsSheetRef {
  open: (cs: Citation[]) => void;
  close: () => void;
}

interface Props {
  onReportWrong?: (citationId: string) => void;
}

export const CitationsSheet = forwardRef<CitationsSheetRef, Props>(({ onReportWrong }, ref) => {
  const { t } = useTranslation();
  const sheetRef = useRef<BottomSheet>(null);
  const [citations, setCitations] = React.useState<Citation[]>([]);

  const snapPoints = useMemo(() => ['70%', '92%'], []);

  useImperativeHandle(ref, () => ({
    open: (cs) => {
      setCitations(cs);
      sheetRef.current?.snapToIndex(0);
    },
    close: () => sheetRef.current?.close(),
  }));

  const renderBackdrop = useCallback(
    (props: any) => (
      <BottomSheetBackdrop
        {...props}
        appearsOnIndex={0}
        disappearsOnIndex={-1}
        opacity={0.7}
      />
    ),
    [],
  );

  return (
    <BottomSheet
      ref={sheetRef}
      index={-1}
      snapPoints={snapPoints}
      enablePanDownToClose
      backdropComponent={renderBackdrop}
      backgroundStyle={{ backgroundColor: theme.bgElevated }}
      handleIndicatorStyle={{ backgroundColor: theme.accent, width: 48 }}
    >
      <BottomSheetScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <View style={styles.headerIcon}>
            <Ionicons name="library" size={20} color={theme.accent} />
          </View>
          <View style={{ flex: 1, marginLeft: spacing.sm }}>
            <Text variant="overline" color={theme.accent}>
              {t('chat.citationsTitle').toUpperCase()}
            </Text>
            <Text variant="h2" color={theme.text}>
              {t('chat.citationsTitle')}
            </Text>
          </View>
        </View>
        <Text
          variant="bodySmall"
          color={theme.textMuted}
          style={{ marginTop: spacing.sm, marginBottom: spacing.lg }}
        >
          {t('chat.citationsHint')}
        </Text>

        {citations.map((c, i) => (
          <View key={`${c.id}-${i}`} style={styles.card}>
            <View style={styles.cardHeader}>
              <Badge label={`#${i + 1}`} tone="gold" size="sm" />
              {c.reportedWrong ? (
                <Badge
                  label="Reported"
                  tone="warning"
                  size="sm"
                  style={{ marginLeft: 6 }}
                />
              ) : null}
            </View>
            <Text variant="h3" color={theme.text} style={{ marginTop: spacing.sm }}>
              {c.title}
            </Text>
            {c.reference ? (
              <Text variant="caption" color={theme.accent} style={{ marginTop: 2 }}>
                {c.reference}
              </Text>
            ) : null}
            {c.source && c.source !== c.title ? (
              <Text variant="caption" color={theme.textFaint} style={{ marginTop: 2 }}>
                {c.source}
              </Text>
            ) : null}
            {c.excerpt ? (
              <View style={styles.excerpt}>
                <Text variant="body" color={theme.text} italic>
                  "{c.excerpt}"
                </Text>
              </View>
            ) : null}
            {!c.reportedWrong ? (
              <Pressable
                onPress={() => onReportWrong?.(c.id)}
                style={styles.reportBtn}
                hitSlop={6}
              >
                <Ionicons name="flag-outline" size={14} color={theme.warning} />
                <Text variant="caption" color={theme.warning} style={{ marginLeft: 6 }}>
                  {t('chat.citationCorrect')}
                </Text>
              </Pressable>
            ) : (
              <Text variant="caption" color={theme.textMuted} style={{ marginTop: spacing.md }}>
                {t('chat.correctionThanks')}
              </Text>
            )}
          </View>
        ))}

        {citations.length === 0 ? (
          <Text variant="body" color={theme.textMuted} align="center" style={{ marginTop: spacing.huge }}>
            {t('chat.citationsEmpty')}
          </Text>
        ) : null}

        <View style={{ marginTop: spacing.xl, marginBottom: spacing.huge }}>
          <Button
            label={t('common.done')}
            variant="secondary"
            onPress={() => sheetRef.current?.close()}
          />
        </View>
      </BottomSheetScrollView>
    </BottomSheet>
  );
});

CitationsSheet.displayName = 'CitationsSheet';

const styles = StyleSheet.create({
  scrollContent: { padding: spacing.xl, paddingTop: spacing.lg },
  header: { flexDirection: 'row', alignItems: 'center' },
  headerIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(217,180,65,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    marginTop: spacing.lg,
    padding: spacing.lg,
    backgroundColor: theme.bgGlass,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: theme.border,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center' },
  excerpt: {
    marginTop: spacing.md,
    paddingLeft: spacing.md,
    borderLeftWidth: 2,
    borderLeftColor: theme.accent,
  },
  reportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.md,
  },
});
