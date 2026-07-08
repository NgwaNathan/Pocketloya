import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Pressable,
  StyleSheet,
  TextInput,
  View,
  Easing,
} from 'react-native';
import { Image } from 'expo-image';
import { Audio } from 'expo-av';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { theme, radius, spacing, variants } from '@/theme';
import { Text } from './Text';

export interface VoiceRecording {
  uri: string;
  durationMs: number;
}

interface Props {
  value: string;
  onChangeText: (s: string) => void;
  onSend: (text: string, imageUri?: string) => void;
  onVoiceStart: () => void;
  onVoiceEnd: () => Promise<VoiceRecording | null>;
  onVoiceSend: (recording: VoiceRecording) => void;
  onAttachImage: () => void;
  // Scene functionality commented out for now
  // onScene: () => void;
  onCall: () => void;
  attachedImageUri?: string;
  onClearAttachment: () => void;
  isRecording?: boolean;
  placeholder?: string;
  disabled?: boolean;
}

export function ChatInputBar({
  value,
  onChangeText,
  onSend,
  onVoiceStart,
  onVoiceEnd,
  onVoiceSend,
  onAttachImage,
  // onScene,
  onCall,
  attachedImageUri,
  onClearAttachment,
  isRecording,
  placeholder,
  disabled,
}: Props) {
  const canSend = value.trim().length > 0 || !!attachedImageUri;

  const [preview, setPreview] = useState<VoiceRecording | null>(null);

  const handleMicTap = async () => {
    if (disabled) return;
    if (isRecording) {
      const rec = await onVoiceEnd();
      if (rec) setPreview(rec);
    } else {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
      onVoiceStart();
    }
  };

  const handleSendVoice = () => {
    if (preview) {
      onVoiceSend(preview);
      setPreview(null);
    }
  };

  const handleCancelVoice = () => {
    setPreview(null);
  };

  // Voice preview mode
  if (preview) {
    return (
      <View style={styles.container}>
        <VoicePreview
          uri={preview.uri}
          durationMs={preview.durationMs}
          onSend={handleSendVoice}
          onCancel={handleCancelVoice}
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {attachedImageUri ? (
        <View style={styles.attachmentPreview}>
          <Image source={{ uri: attachedImageUri }} style={styles.previewImg} contentFit="cover" />
          <Pressable onPress={onClearAttachment} style={styles.removeBtn} accessibilityLabel="Remove attachment" accessibilityRole="button">
            <Ionicons name="close" size={14} color={theme.text} />
          </Pressable>
        </View>
      ) : null}

      {isRecording ? (
        <RecordingIndicator />
      ) : null}

      <View style={styles.quickActions}>
        <Pressable
          onPress={onAttachImage}
          style={styles.quickBtn}
          accessibilityLabel="Attach photo"
          accessibilityRole="button"
        >
          <Ionicons name="image-outline" size={16} color={theme.accent} />
          <Text variant="caption" color={theme.textMuted} style={{ marginLeft: 5 }}>
            Photo
          </Text>
        </Pressable>
        {/* Scene functionality commented out for now
        <Pressable
          onPress={onScene}
          style={styles.quickBtn}
          accessibilityLabel="Record scene"
          accessibilityRole="button"
        >
          <Ionicons name="radio-outline" size={16} color={theme.accent} />
          <Text variant="caption" color={theme.textMuted} style={{ marginLeft: 5 }}>
            Scene
          </Text>
        </Pressable>
        */}
        <Pressable
          onPress={onCall}
          style={styles.quickBtn}
          accessibilityLabel="Call PocketLoya"
          accessibilityRole="button"
        >
          <Ionicons name="call-outline" size={16} color={theme.accent} />
          <Text variant="caption" color={theme.textMuted} style={{ marginLeft: 5 }}>
            Call
          </Text>
        </Pressable>
      </View>

      <View style={styles.bar}>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={theme.textFaint}
          style={styles.input}
          multiline
          editable={!disabled && !isRecording}
          maxLength={2000}
          accessibilityLabel={placeholder || 'Type your message'}
        />

        {canSend ? (
          <Pressable
            onPress={() => {
              if (disabled) return;
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
              onSend(value, attachedImageUri);
            }}
            style={styles.sendBtn}
            accessibilityLabel="Send message"
            accessibilityRole="button"
          >
            <Ionicons name="arrow-up" size={20} color={theme.bg} />
          </Pressable>
        ) : (
          <Pressable
            onPress={handleMicTap}
            style={[styles.iconBtn, isRecording && styles.iconBtnRecording]}
            accessibilityLabel={isRecording ? 'Stop recording' : 'Start voice recording'}
            accessibilityRole="button"
          >
            <Ionicons name={isRecording ? 'stop' : 'mic'} size={20} color={isRecording ? theme.danger : theme.accent} />
          </Pressable>
        )}
      </View>
    </View>
  );
}

function VoicePreview({
  uri,
  durationMs,
  onSend,
  onCancel,
}: {
  uri: string;
  durationMs: number;
  onSend: () => void;
  onCancel: () => void;
}) {
  const soundRef = useRef<Audio.Sound | null>(null);
  const [playing, setPlaying] = useState(false);
  const [positionMs, setPositionMs] = useState(0);

  useEffect(() => {
    let mounted = true;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const onStatus = (status: any) => {
      if (!status.isLoaded) return;
      setPositionMs(status.positionMillis);
      if (status.didJustFinish) {
        setPlaying(false);
        setPositionMs(0);
      }
    };
    Audio.Sound.createAsync({ uri }, { shouldPlay: false }, onStatus)
      .then(({ sound }) => {
        if (!mounted) { sound.unloadAsync().catch(() => {}); return; }
        soundRef.current = sound;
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
    <View style={styles.voicePreviewWrap}>
      <Pressable onPress={onCancel} style={styles.voiceCancelBtn} hitSlop={10}>
        <Ionicons name="trash-outline" size={20} color={theme.danger} />
      </Pressable>

      <Pressable onPress={toggle} style={styles.voicePlayBtn} hitSlop={8}>
        <Ionicons name={playing ? 'pause' : 'play'} size={18} color={theme.accent} />
      </Pressable>

      <View style={styles.voiceTrack}>
        <View style={[styles.voiceFill, { flex: progress }]} />
        <View style={[styles.voiceEmpty, { flex: 1 - progress }]} />
      </View>

      <Text variant="caption" color={theme.textMuted} style={{ minWidth: 34, textAlign: 'right' }}>
        {fmt(durationMs)}
      </Text>

      <Pressable onPress={onSend} style={styles.voiceSendBtn} hitSlop={10}>
        <Ionicons name="arrow-up" size={20} color={theme.bg} />
      </Pressable>
    </View>
  );
}

function RecordingIndicator() {
  const { t } = useTranslation();
  const scale = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(scale, { toValue: 1.6, duration: 700, useNativeDriver: true, easing: Easing.inOut(Easing.ease) }),
        Animated.timing(scale, { toValue: 1, duration: 700, useNativeDriver: true, easing: Easing.inOut(Easing.ease) }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [scale]);
  return (
    <View style={styles.recBar}>
      <Animated.View style={[styles.recDot, { transform: [{ scale }] }]} />
      <Text variant="bodySmall" color={theme.text} style={{ marginLeft: spacing.sm }}>
        {t('chat.actions.voiceListening')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
    backgroundColor: theme.bg,
    borderTopWidth: 1,
    borderTopColor: theme.border,
  },
  attachmentPreview: {
    flexDirection: 'row',
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.sm,
  },
  previewImg: { width: 64, height: 64, borderRadius: radius.md },
  removeBtn: {
    position: 'absolute',
    top: -8,
    left: 52,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: theme.bgElevated,
    borderWidth: 1,
    borderColor: theme.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickActions: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: spacing.sm,
    paddingHorizontal: 2,
  },
  quickBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    height: 34,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(217,180,65,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(217,180,65,0.25)',
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: theme.bgGlass,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: radius.xxl,
    paddingHorizontal: 6,
    paddingVertical: 6,
    minHeight: 52,
  },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: theme.bgGlassStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtnRecording: { backgroundColor: 'rgba(209,72,72,0.15)' },
  input: {
    flex: 1,
    color: theme.text,
    fontSize: variants.body.fontSize,
    fontFamily: variants.body.fontFamily,
    marginHorizontal: spacing.sm,
    paddingVertical: 8,
    paddingHorizontal: spacing.sm,
    maxHeight: 120,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: theme.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(209,72,72,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(209,72,72,0.3)',
    borderRadius: radius.pill,
    paddingHorizontal: spacing.lg,
    paddingVertical: 8,
    marginBottom: spacing.sm,
    alignSelf: 'center',
  },
  recDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: theme.danger,
  },
  voicePreviewWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.bgGlass,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: radius.xxl,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
    minHeight: 52,
  },
  voiceCancelBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(209,72,72,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  voicePlayBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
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
  voiceSendBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: theme.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
