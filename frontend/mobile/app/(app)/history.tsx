import React, { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import { formatDistanceToNow } from 'date-fns';
import { Screen } from '@/components/Screen';
import { Header } from '@/components/Header';
import { Text } from '@/components/Text';
import { useChatStore } from '@/stores/chatStore';
import { theme, spacing, radius } from '@/theme';

export default function HistoryScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const sessions = useChatStore((s) => s.sessions);
  const order = useChatStore((s) => s.order);
  const setActiveSession = useChatStore((s) => s.setActiveSession);
  const loadBackendSessions = useChatStore((s) => s.loadBackendSessions);
  const loadSessionHistory = useChatStore((s) => s.loadSessionHistory);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    loadBackendSessions().finally(() => setLoading(false));
  }, [loadBackendSessions]);

  // Only show sessions that have messages or come from backend (non-empty title)
  const data = order.map((id) => sessions[id]).filter((s) => s && s.title !== 'New conversation');

  return (
    <Screen edges={['top', 'bottom']}>
      <Header showBack title={t('history.title')} />
      {loading ? (
        <View style={styles.empty}>
          <ActivityIndicator color={theme.accent} size="large" />
        </View>
      ) : data.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="time-outline" size={42} color={theme.textFaint} />
          <Text variant="h3" color={theme.text} align="center" style={{ marginTop: spacing.md }}>
            {t('history.empty')}
          </Text>
          <Text variant="body" color={theme.textMuted} align="center" style={{ marginTop: 4 }}>
            {t('history.emptySub')}
          </Text>
        </View>
      ) : (
        <FlatList
          data={data}
          keyExtractor={(s) => s.id}
          contentContainerStyle={{ padding: spacing.lg, gap: spacing.sm }}
          renderItem={({ item }) => (
            <Pressable
              onPress={async () => {
                if (item.messages.length === 0) {
                  await loadSessionHistory(item.id).catch(() => {});
                }
                setActiveSession(item.id);
                router.replace('/(app)/chat');
              }}
              style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}
            >
              <View style={styles.iconWrap}>
                <Ionicons name="chatbubbles" size={18} color={theme.accent} />
              </View>
              <View style={{ flex: 1 }}>
                <Text variant="h3" color={theme.text} numberOfLines={1}>
                  {item.title}
                </Text>
                {(item.lastMessagePreview || item.messages.length > 0) ? (
                  <Text variant="body" color={theme.textMuted} numberOfLines={2} style={{ marginTop: 2 }}>
                    {item.lastMessagePreview || item.messages[item.messages.length - 1]?.content}
                  </Text>
                ) : null}
                <Text variant="caption" color={theme.textFaint} style={{ marginTop: 2 }}>
                  {(item.messageCount ?? item.messages.length)} {t('history.messages')} ·{' '}
                  {formatDistanceToNow(new Date(item.updatedAt), { addSuffix: true })}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={theme.textFaint} />
            </Pressable>
          )}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    backgroundColor: theme.bgGlass,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: theme.border,
    gap: spacing.md,
  },
  iconWrap: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(217,180,65,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(217,180,65,0.3)',
  },
});
