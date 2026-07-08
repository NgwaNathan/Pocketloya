import React, { useEffect, useRef, useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, View, Animated, Easing } from 'react-native';
import { Image } from 'expo-image';
import { Audio } from 'expo-av';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Markdown from 'react-native-markdown-display';
import { formatDistanceToNow } from 'date-fns';

// eslint-disable-next-line @typescript-eslint/no-var-requires
const pocketloyaAvatar = require('../../assets/pocketloya-avatar.png');
import { MotiView } from 'moti';
import { useTranslation } from 'react-i18next';
import { Text } from './Text';
import { theme, radius, spacing } from '@/theme';
import type { ChatMessage } from '@/types';

const mdStyles = StyleSheet.create({
  body: { color: theme.text, fontSize: 15, lineHeight: 22 },
  strong: { fontWeight: '700', color: theme.text },
  em: { fontStyle: 'italic' },
  heading1: { fontSize: 20, fontWeight: '700', color: theme.text, marginBottom: 6, marginTop: 10 },
  heading2: { fontSize: 18, fontWeight: '700', color: theme.text, marginBottom: 4, marginTop: 8 },
  heading3: { fontSize: 16, fontWeight: '600', color: theme.text, marginBottom: 4, marginTop: 6 },
  bullet_list: { marginVertical: 4 },
  ordered_list: { marginVertical: 4 },
  list_item: { flexDirection: 'row', marginVertical: 2 },
  bullet_list_icon: { color: theme.accent, fontSize: 15, marginRight: 6 },
  ordered_list_icon: { color: theme.accent, fontSize: 15, marginRight: 6 },
  paragraph: { marginVertical: 4 },
  link: { color: theme.accent, textDecorationLine: 'underline' },
  blockquote: {
    borderLeftWidth: 3,
    borderLeftColor: theme.accent,
    paddingLeft: 10,
    marginVertical: 6,
    opacity: 0.85,
  },
  code_inline: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 4,
    paddingHorizontal: 5,
    paddingVertical: 1,
    fontFamily: 'monospace',
    fontSize: 13,
    color: theme.accent,
  },
  fence: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 8,
    padding: 10,
    marginVertical: 6,
    fontFamily: 'monospace',
    fontSize: 13,
    color: theme.text,
  },
});

interface Props {
  message: ChatMessage;
  showCitationsInline?: boolean;
  onPressCitations?: () => void;
  onRetry?: () => void;
  onCopy?: () => void;
  onShare?: () => void;
  onShareCard?: () => void;
  onAudio?: () => void;
  onLike?: () => void;
  onDislike?: () => void;
  onCreateCase?: () => void;
  onContinueInCall?: () => void;
  audioPlaying?: boolean;
  copied?: boolean;
}

export function MessageBubble({
  message,
  showCitationsInline,
  onPressCitations,
  onRetry,
  onCopy,
  onShare,
  onShareCard,
  onAudio,
  onLike,
  onDislike,
  onCreateCase,
  onContinueInCall,
  audioPlaying,
  copied,
}: Props) {
  const { t } = useTranslation();
  const isUser = message.role === 'user';
  const hasCitations = (message.citations?.length ?? 0) > 0;
  // Citations are collapsed by default so long answers stay readable.
  const [citationsExpanded, setCitationsExpanded] = useState(false);

  // Call record entry
  if (message.type === 'call') {
    return <CallRecordBubble message={message} onContinueInCall={onContinueInCall} />;
  }

  if (isUser) {
    return (
      <MotiView
        from={{ opacity: 0, translateY: 8 }}
        animate={{ opacity: 1, translateY: 0 }}
        transition={{ type: 'timing', duration: 250 }}
        style={[styles.row, styles.rowUser]}
      >
        <View style={styles.userBubbleWrap}>
          {message.imageUri ? (
            <Image
              source={{ uri: message.imageUri }}
              style={styles.imageAttachment}
              contentFit="cover"
              accessibilityLabel="Attached image"
            />
          ) : null}
          {message.audioUri ? (
            <VoicePlayer uri={message.audioUri} />
          ) : null}
          {message.content ? (
            <LinearGradient
              colors={['rgba(217,180,65,0.18)', 'rgba(217,180,65,0.08)'] as unknown as readonly [string, string]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[styles.userBubble, message.failed && styles.userBubbleFailed]}
            >
              <Text variant="bodyLarge" color={theme.text}>
                {message.content}
              </Text>
            </LinearGradient>
          ) : null}
          {message.failed ? (
            <Pressable
              onPress={onRetry}
              style={styles.retryRow}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={t('chat.retrySend')}
            >
              <Ionicons name="refresh" size={13} color={theme.warning} />
              <Text variant="caption" color={theme.warning} style={{ marginLeft: 4 }}>
                {t('chat.retrySend')}
              </Text>
            </Pressable>
          ) : null}
        </View>
      </MotiView>
    );
  }

  return (
    <MotiView
      from={{ opacity: 0, translateY: 8 }}
      animate={{ opacity: 1, translateY: 0 }}
      transition={{ type: 'timing', duration: 300 }}
      style={[styles.row, styles.rowAssistant]}
    >
      <View style={styles.assistantWrap}>
        <View style={styles.assistantHeader}>
          <Image
            source={pocketloyaAvatar}
            style={styles.avatar}
            contentFit="cover"
            accessibilityLabel="PocketLoya"
          />
          <Text variant="overline" color={theme.accentSoft}>
            POCKETLOYA
          </Text>
          {message.streaming ? (
            <View style={styles.streamingDot}>
              <PulsingDot />
            </View>
          ) : null}
        </View>

        <View style={[styles.assistantBubble, message.error && !message.content && styles.assistantBubbleError]}>
          {message.error && !message.content ? (
            <View style={styles.errorRow}>
              <Ionicons name="alert-circle-outline" size={18} color={theme.warning} style={{ marginTop: 1 }} />
              <Text variant="body" color={theme.textMuted} style={{ marginLeft: 8, flexShrink: 1 }}>
                {t('chat.errorAnswer')}
              </Text>
            </View>
          ) : message.streaming && !message.content ? (
            <TypingIndicator />
          ) : (
            <>
              <Markdown style={mdStyles}>
                {message.content}
              </Markdown>
              {message.streaming ? (
                <Text variant="bodyLarge" color={theme.accent}>
                  {'▍'}
                </Text>
              ) : null}
            </>
          )}

          {showCitationsInline && hasCitations ? (
            <View style={styles.inlineCitations}>
              <Pressable
                onPress={() => setCitationsExpanded((v) => !v)}
                style={styles.citationsToggle}
                hitSlop={6}
                accessibilityRole="button"
              >
                <Ionicons name="library-outline" size={13} color={theme.accent} />
                <Text variant="overline" color={theme.accent} style={{ marginLeft: 6, flex: 1 }}>
                  {`${t('chat.citationsTitle').toUpperCase()} (${message.citations!.length})`}
                </Text>
                <Ionicons
                  name={citationsExpanded ? 'chevron-up' : 'chevron-down'}
                  size={14}
                  color={theme.accent}
                />
              </Pressable>
              {citationsExpanded
                ? message.citations!.map((c, i) => (
                    <View key={`${c.id}-${i}`} style={styles.inlineCitation}>
                      <Text variant="caption" color={theme.text}>
                        {c.title}
                        {c.reference ? ` · ${c.reference}` : ''}
                      </Text>
                      <Text variant="caption" color={theme.textMuted} style={{ marginTop: 2 }}>
                        {c.excerpt}
                      </Text>
                    </View>
                  ))
                : null}
            </View>
          ) : null}
        </View>

        {!message.streaming && !(message.error && !message.content) ? (
          <View style={styles.actionRow}>
            {hasCitations ? (
              <ActionPill
                icon="library-outline"
                label={t('chat.actions.cite')}
                onPress={onPressCitations}
                accent
                count={message.citations!.length}
              />
            ) : null}
            <ActionPill
              icon={copied ? 'checkmark' : 'copy-outline'}
              label={copied ? t('chat.actions.copied') : t('chat.actions.copy')}
              onPress={onCopy}
            />
            <ActionPill
              icon={audioPlaying ? 'pause' : 'volume-high-outline'}
              label={audioPlaying ? t('chat.actions.stop') : t('chat.actions.audio')}
              onPress={onAudio}
            />
            <ActionPill icon="share-outline" label={t('chat.actions.share')} onPress={onShareCard} />
            <ActionPill
              icon={message.liked ? 'thumbs-up' : 'thumbs-up-outline'}
              label={t('chat.actions.like')}
              onPress={onLike}
              active={message.liked}
            />
            <ActionPill
              icon={message.disliked ? 'thumbs-down' : 'thumbs-down-outline'}
              label=""
              onPress={onDislike}
              active={message.disliked}
            />
            {/* Make-a-case functionality commented out for now
            <ActionPill icon="briefcase-outline" label={t('chat.actions.createCase')} onPress={onCreateCase} />
            */}
          </View>
        ) : null}
      </View>
    </MotiView>
  );
}

function TypingIndicator() {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingVertical: 4 }}>
      {([0, 1, 2] as const).map((i) => (
        <MotiView
          key={i}
          from={{ translateY: 0, opacity: 0.3 }}
          animate={{ translateY: -5, opacity: 1 }}
          transition={{ type: 'timing', duration: 450, loop: true, delay: i * 140 }}
          style={{ width: 7, height: 7, borderRadius: 3.5, backgroundColor: theme.accent }}
        />
      ))}
    </View>
  );
}

function VoicePlayer({ uri }: { uri: string }) {
  const soundRef = useRef<Audio.Sound | null>(null);
  const [playing, setPlaying] = useState(false);
  const [durationMs, setDurationMs] = useState(0);
  const [positionMs, setPositionMs] = useState(0);

  useEffect(() => {
    let mounted = true;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const onStatus = (status: any) => {
      if (!status.isLoaded) return;
      setPositionMs(status.positionMillis);
      setDurationMs(status.durationMillis ?? 0);
      if (status.didJustFinish) {
        setPlaying(false);
        setPositionMs(0);
      }
    };
    Audio.Sound.createAsync({ uri }, { shouldPlay: false }, onStatus)
      .then(({ sound, status }) => {
        if (!mounted) { sound.unloadAsync().catch(() => {}); return; }
        soundRef.current = sound;
        if (status.isLoaded) setDurationMs(status.durationMillis ?? 0);
      })
      .catch(() => {});
    return () => {
      mounted = false;
      soundRef.current?.unloadAsync().catch(() => {});
      soundRef.current = null;
    };
  }, [uri]);

  const toggle = async () => {
    if (!soundRef.current) return;
    if (playing) {
      await soundRef.current.pauseAsync();
      setPlaying(false);
    } else {
      await soundRef.current.playAsync();
      setPlaying(true);
    }
  };

  const fmt = (ms: number) => {
    const s = Math.floor(ms / 1000);
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  };

  const progress = durationMs > 0 ? positionMs / durationMs : 0;

  return (
    <View style={styles.voicePlayer}>
      <Pressable onPress={toggle} style={styles.voiceBtn} hitSlop={8}>
        <Ionicons name={playing ? 'pause' : 'play'} size={18} color={theme.accent} />
      </Pressable>
      <View style={styles.voiceTrack}>
        <View style={[styles.voiceFill, { flex: progress }]} />
        <View style={[styles.voiceEmpty, { flex: 1 - progress }]} />
      </View>
      <Text variant="caption" color={theme.textMuted} style={{ minWidth: 34, textAlign: 'right' }}>
        {durationMs > 0 ? fmt(durationMs - positionMs) : '—'}
      </Text>
    </View>
  );
}

function ActionPill({
  icon,
  label,
  onPress,
  accent,
  active,
  count,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress?: () => void;
  accent?: boolean;
  active?: boolean;
  count?: number;
}) {
  const fg = accent || active ? theme.accent : theme.textMuted;
  return (
    <Pressable
      onPress={onPress}
      hitSlop={10}
      style={({ pressed }) => [
        styles.pill,
        accent && styles.pillAccent,
        active && styles.pillActive,
        pressed && { opacity: 0.6 },
      ]}
      accessibilityLabel={label || icon.replace(/-outline$/, '').replace(/-/g, ' ')}
      accessibilityRole="button"
    >
      <Ionicons name={icon} size={14} color={fg} />
      {label ? (
        <Text variant="caption" color={fg} style={{ marginLeft: 4 }}>
          {label}
          {typeof count === 'number' ? ` · ${count}` : ''}
        </Text>
      ) : null}
    </Pressable>
  );
}

function PulsingDot() {
  const [scale] = React.useState(new Animated.Value(1));
  React.useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(scale, { toValue: 1.5, duration: 600, useNativeDriver: true, easing: Easing.inOut(Easing.ease) }),
        Animated.timing(scale, { toValue: 1, duration: 600, useNativeDriver: true, easing: Easing.inOut(Easing.ease) }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [scale]);
  return (
    <Animated.View
      style={{
        width: 6,
        height: 6,
        borderRadius: 3,
        backgroundColor: theme.accent,
        transform: [{ scale }],
      }}
    />
  );
}

function formatCallDuration(seconds?: number | null): string | null {
  if (seconds == null || seconds < 0) return null;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function CallRecordBubble({
  message,
  onContinueInCall,
}: {
  message: ChatMessage;
  onContinueInCall?: () => void;
}) {
  const { t } = useTranslation();
  const [showTranscript, setShowTranscript] = useState(false);
  const [showSummary, setShowSummary] = useState(false);
  const transcripts = message.callTranscripts ?? [];
  const status = message.callStatus ?? 'completed';
  const duration = formatCallDuration(message.callDurationSeconds);
  const callTime = formatDistanceToNow(new Date(message.createdAt), { addSuffix: true });

  const statusMeta: Record<string, { label: string; color: string }> = {
    in_progress: { label: t('callCard.statusInProgress'), color: theme.accent },
    summarizing: { label: t('callCard.statusSummarizing'), color: theme.textMuted },
    completed: { label: t('callCard.statusCompleted'), color: theme.success },
  };
  const meta = statusMeta[status] ?? statusMeta.completed;

  const hasSummary = !!(message.callSummary && message.callSummary.trim());
  const topics = message.callKeyTopics ?? [];
  const actions = message.callActionItems ?? [];

  // Sub-line: duration when known, otherwise relative time, plus message count.
  const subParts: string[] = [];
  if (status === 'in_progress') subParts.push(t('callCard.live'));
  else if (duration) subParts.push(duration);
  else subParts.push(callTime);
  if (transcripts.length > 0) {
    subParts.push(t('callCard.messages', { count: transcripts.length }));
  }

  return (
    <MotiView
      from={{ opacity: 0, translateY: 8 }}
      animate={{ opacity: 1, translateY: 0 }}
      transition={{ type: 'timing', duration: 300 }}
      style={[styles.row, { justifyContent: 'center' }]}
    >
      <View style={styles.callCard}>
        <View style={styles.callCardHeader}>
          <View style={styles.callCardIcon}>
            <Ionicons name="call" size={20} color={theme.accent} />
          </View>
          <View style={{ flex: 1 }}>
            <Text variant="h3" color={theme.text}>
              {t('callCard.title')}
            </Text>
            <Text variant="caption" color={theme.textMuted} style={{ marginTop: 2 }}>
              {subParts.join(' · ')}
            </Text>
          </View>
          <View style={[styles.callStatusBadge, { borderColor: meta.color }]}>
            {status === 'summarizing' ? (
              <Ionicons name="time-outline" size={12} color={meta.color} style={{ marginRight: 4 }} />
            ) : null}
            <Text variant="overline" color={meta.color}>
              {meta.label}
            </Text>
          </View>
        </View>

        <View style={styles.callActions}>
          <Pressable
            onPress={() => setShowSummary(true)}
            style={styles.callActionBtn}
            hitSlop={8}
          >
            <Ionicons name="document-text-outline" size={15} color={theme.accent} />
            <Text variant="label" color={theme.accent} style={{ marginLeft: 6 }}>
              {t('callCard.viewSummary')}
            </Text>
          </Pressable>
          {transcripts.length > 0 ? (
            <Pressable
              onPress={() => setShowTranscript(true)}
              style={styles.callActionBtn}
              hitSlop={8}
            >
              <Ionicons name="list-outline" size={15} color={theme.textMuted} />
              <Text variant="label" color={theme.textMuted} style={{ marginLeft: 6 }}>
                {t('callCard.transcript')}
              </Text>
            </Pressable>
          ) : null}
          {onContinueInCall && status !== 'in_progress' ? (
            <Pressable
              onPress={onContinueInCall}
              style={styles.callActionBtn}
              hitSlop={8}
            >
              <Ionicons name="call-outline" size={15} color={theme.accent} />
              <Text variant="label" color={theme.accent} style={{ marginLeft: 6 }}>
                {t('callCard.continue')}
              </Text>
            </Pressable>
          ) : null}
        </View>
      </View>

      {/* Summary sheet */}
      <Modal
        visible={showSummary}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowSummary(false)}
      >
        <View style={styles.transcriptModal}>
          <View style={styles.transcriptHeader}>
            <Text variant="h2" color={theme.text}>{t('callCard.summaryTitle')}</Text>
            <Pressable onPress={() => setShowSummary(false)} hitSlop={12}>
              <Ionicons name="close" size={24} color={theme.text} />
            </Pressable>
          </View>
          <View style={{ padding: spacing.lg, gap: spacing.lg }}>
            {status === 'summarizing' ? (
              <View style={styles.summaryPending}>
                <Ionicons name="time-outline" size={18} color={theme.textMuted} />
                <Text variant="body" color={theme.textMuted} style={{ marginLeft: 8, flex: 1 }}>
                  {t('callCard.summaryPending')}
                </Text>
              </View>
            ) : hasSummary ? (
              <>
                <View>
                  <Text variant="overline" color={theme.accent}>{t('callCard.summaryTitle')}</Text>
                  <Text variant="body" color={theme.text} style={{ marginTop: 6 }}>
                    {message.callSummary}
                  </Text>
                </View>
                {topics.length > 0 ? (
                  <View>
                    <Text variant="overline" color={theme.accent}>{t('callCard.keyTopics')}</Text>
                    {topics.map((topic, i) => (
                      <Text key={i} variant="body" color={theme.text} style={{ marginTop: 4 }}>
                        • {topic}
                      </Text>
                    ))}
                  </View>
                ) : null}
                {actions.length > 0 ? (
                  <View>
                    <Text variant="overline" color={theme.accent}>{t('callCard.actionItems')}</Text>
                    {actions.map((action, i) => (
                      <Text key={i} variant="body" color={theme.text} style={{ marginTop: 4 }}>
                        • {action}
                      </Text>
                    ))}
                  </View>
                ) : null}
                {message.callFinalOutcome ? (
                  <View>
                    <Text variant="overline" color={theme.accent}>{t('callCard.outcome')}</Text>
                    <Text variant="body" color={theme.text} style={{ marginTop: 6 }}>
                      {message.callFinalOutcome}
                    </Text>
                  </View>
                ) : null}
              </>
            ) : (
              <Text variant="body" color={theme.textMuted}>
                {t('callCard.summaryEmpty')}
              </Text>
            )}

            {onContinueInCall ? (
              <Pressable
                onPress={() => {
                  setShowSummary(false);
                  onContinueInCall();
                }}
                style={styles.continueButton}
              >
                <Ionicons name="call" size={16} color={theme.bg} />
                <Text variant="label" color={theme.bg} style={{ marginLeft: 8 }}>
                  {t('callCard.continue')}
                </Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      </Modal>

      {/* Transcript sheet */}
      <Modal
        visible={showTranscript}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowTranscript(false)}
      >
        <View style={styles.transcriptModal}>
          <View style={styles.transcriptHeader}>
            <Text variant="h2" color={theme.text}>{t('callCard.transcriptTitle')}</Text>
            <Pressable onPress={() => setShowTranscript(false)} hitSlop={12}>
              <Ionicons name="close" size={24} color={theme.text} />
            </Pressable>
          </View>
          <FlatList
            data={transcripts}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{ padding: spacing.lg, gap: spacing.md }}
            renderItem={({ item }) => (
              <View style={[
                styles.transcriptRow,
                item.role === 'user' ? styles.transcriptUser : styles.transcriptAi,
              ]}>
                <Text variant="overline" color={item.role === 'user' ? theme.accent : theme.accentSoft}>
                  {item.role === 'user' ? t('callCard.you') : t('common.appName')}
                </Text>
                <Text variant="body" color={theme.text} style={{ marginTop: 4 }}>
                  {item.content}
                </Text>
              </View>
            )}
          />
        </View>
      </Modal>
    </MotiView>
  );
}

const styles = StyleSheet.create({
  row: { paddingVertical: spacing.sm, paddingHorizontal: spacing.lg },
  rowUser: { flexDirection: 'row', justifyContent: 'flex-end', paddingLeft: spacing.xl },
  rowAssistant: { flexDirection: 'row', justifyContent: 'flex-start', paddingRight: spacing.xl },
  userBubbleWrap: { maxWidth: '78%', alignItems: 'flex-end' },
  userBubble: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radius.xl,
    borderBottomRightRadius: 4,
    borderWidth: 1,
    borderColor: 'rgba(217,180,65,0.28)',
  },
  userBubbleFailed: {
    borderColor: theme.warning,
  },
  retryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.xs,
    paddingRight: 2,
  },
  imageAttachment: {
    width: 220,
    height: 160,
    borderRadius: radius.lg,
    marginBottom: spacing.sm,
  },
  assistantWrap: { maxWidth: '85%' },
  assistantHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xs,
    paddingLeft: 2,
  },
  avatar: {
    width: 22,
    height: 22,
    borderRadius: 11,
    marginRight: spacing.xs,
  },
  streamingDot: { marginLeft: spacing.sm },
  assistantBubble: {
    backgroundColor: theme.bgGlass,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: radius.lg,
    borderTopLeftRadius: 6,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  assistantBubbleError: {
    borderColor: 'rgba(217,180,65,0.4)',
    backgroundColor: 'rgba(217,180,65,0.06)',
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  voicePlayer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(217,180,65,0.10)',
    borderWidth: 1,
    borderColor: 'rgba(217,180,65,0.28)',
    borderRadius: radius.xl,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginBottom: spacing.xs,
    minWidth: 180,
    gap: spacing.sm,
  },
  voiceBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(217,180,65,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  voiceTrack: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    flexDirection: 'row',
    overflow: 'hidden',
  },
  voiceFill: {
    height: 4,
    backgroundColor: theme.accent,
    borderRadius: 2,
  },
  voiceEmpty: {
    height: 4,
    backgroundColor: 'rgba(217,180,65,0.2)',
    borderRadius: 2,
  },
  inlineCitations: {
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: theme.border,
  },
  citationsToggle: { flexDirection: 'row', alignItems: 'center' },
  inlineCitation: { marginTop: spacing.sm },
  actionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: spacing.sm,
    paddingLeft: 2,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: radius.pill,
    backgroundColor: theme.bgGlass,
    borderWidth: 1,
    borderColor: theme.border,
  },
  pillAccent: {
    backgroundColor: 'rgba(217,180,65,0.1)',
    borderColor: 'rgba(217,180,65,0.4)',
  },
  pillActive: {
    backgroundColor: 'rgba(217,180,65,0.15)',
    borderColor: 'rgba(217,180,65,0.45)',
  },
  callCard: {
    backgroundColor: theme.bgGlass,
    borderWidth: 1,
    borderColor: 'rgba(217,180,65,0.3)',
    borderRadius: radius.lg,
    padding: spacing.md,
    width: '85%',
  },
  callCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  callStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
  },
  callActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: theme.border,
  },
  callActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  summaryPending: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.bgGlass,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  continueButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.accent,
    borderRadius: radius.pill,
    paddingVertical: spacing.md,
    marginTop: spacing.sm,
  },
  callCardIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(217,180,65,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  transcriptModal: {
    flex: 1,
    backgroundColor: theme.bg,
  },
  transcriptHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.border,
  },
  transcriptRow: {
    padding: spacing.md,
    borderRadius: radius.md,
  },
  transcriptUser: {
    backgroundColor: 'rgba(217,180,65,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(217,180,65,0.2)',
    alignSelf: 'flex-end',
    maxWidth: '85%',
  },
  transcriptAi: {
    backgroundColor: theme.bgGlass,
    borderWidth: 1,
    borderColor: theme.border,
    alignSelf: 'flex-start',
    maxWidth: '85%',
  },
});
