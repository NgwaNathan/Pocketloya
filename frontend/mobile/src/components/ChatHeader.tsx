import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { theme, spacing, radius } from '@/theme';
import { formatLex } from '@/utils/lex';
import { Text } from './Text';
import { Badge } from './Badge';
import { ScalesMark } from './Brand';

interface Props {
  credits: number;
  isPremium?: boolean;
  appMode: 'user' | 'lawyer';
  onMenu: () => void;
  onNewChat: () => void;
  onHistory: () => void;
}

export function ChatHeader({ credits, isPremium, appMode, onMenu, onNewChat, onHistory }: Props) {
  const { t } = useTranslation();
  return (
    <View style={styles.root}>
      <Pressable onPress={onMenu} hitSlop={12} style={styles.iconBtn} accessibilityLabel="Menu" accessibilityRole="button">
        <Ionicons name="menu" size={22} color={theme.text} />
      </Pressable>

      <View style={styles.center}>
        <ScalesMark size={20} />
        <View style={{ marginLeft: 6 }}>
          <Text variant="h3" color={theme.text}>
            PocketLoya
          </Text>
          {appMode === 'lawyer' ? (
            <Badge label={t('lawyer.modeLawyer').toUpperCase()} tone="gold" size="sm" style={{ marginTop: 2 }} />
          ) : null}
        </View>
      </View>

      <View style={styles.right}>
        <Pressable onPress={onHistory} hitSlop={12} style={styles.creditsPill} accessibilityLabel="Chat history" accessibilityRole="button">
          <Ionicons name="time-outline" size={14} color={theme.accent} />
        </Pressable>
        <View style={[styles.creditsPill, isPremium && styles.premiumPill]}>
          <Ionicons name={isPremium ? 'star' : 'diamond'} size={12} color={theme.accent} />
          <Text variant="caption" color={theme.text} style={{ marginLeft: 4 }}>
            {formatLex(credits)}
          </Text>
          {isPremium ? (
            <View style={styles.premiumTag}>
              <Text variant="caption" color={theme.accent} style={{ fontSize: 10 }}>
                PRO
              </Text>
            </View>
          ) : null}
        </View>
        <Pressable onPress={onNewChat} hitSlop={12} style={styles.iconBtn} accessibilityLabel="New chat" accessibilityRole="button">
          <Ionicons name="create-outline" size={20} color={theme.text} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: theme.border,
    backgroundColor: theme.bg,
  },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.bgGlass,
    borderWidth: 1,
    borderColor: theme.border,
  },
  center: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  right: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  creditsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    height: 30,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(217,180,65,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(217,180,65,0.32)',
  },
  premiumPill: {
    backgroundColor: 'rgba(217,180,65,0.18)',
    borderColor: 'rgba(217,180,65,0.5)',
  },
  premiumTag: {
    marginLeft: 4,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
    backgroundColor: 'rgba(217,180,65,0.25)',
  },
});
