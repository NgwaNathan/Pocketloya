/**
 * Backend-driven voice picker + "Make PoketLoya sound like you" cloning studio.
 *
 * Voices come from the `voices` backend app: public/system voices (with a
 * descriptive label like "Wise, Mature, Balanced") plus the user's own cloned
 * voices. Previews play the voice's S3 sample directly. Cloning records the
 * user reading a short law passage in their language, uploads it to S3 via a
 * presigned URL, and the backend clones it via ElevenLabs.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Ionicons } from '@expo/vector-icons';
import { Audio } from 'expo-av';
import * as Haptics from 'expo-haptics';
import { Text } from './Text';
import { Card } from './Card';
import { usePrefStore } from '@/stores/prefStore';
import { supportedLanguages } from '@/i18n';
import {
  deleteVoice,
  fetchCloneScript,
  fetchVoices,
  renameVoice,
  setPreferredVoice,
  uploadAndCloneVoice,
  type BackendVoice,
  type CloneScript,
} from '@/services/voiceService';
import { theme, spacing, radius } from '@/theme';

// Force MPEG4/AAC (.m4a → audio/mp4) on both platforms; the backend accepts it.
const M4A_RECORDING_OPTIONS: Audio.RecordingOptions = {
  isMeteringEnabled: false,
  android: {
    extension: '.m4a',
    outputFormat: 2,
    audioEncoder: 3,
    sampleRate: 44100,
    numberOfChannels: 1,
    bitRate: 64000,
  },
  ios: {
    extension: '.m4a',
    outputFormat: 1633772320,
    audioQuality: 96,
    sampleRate: 44100,
    numberOfChannels: 1,
    bitRate: 64000,
    linearPCMBitDepth: 16,
    linearPCMIsBigEndian: false,
    linearPCMIsFloat: false,
  },
  web: { mimeType: 'audio/webm', bitsPerSecond: 64000 },
};

export function VoiceSettings() {
  const { t } = useTranslation();
  const language = usePrefStore((s) => s.language);
  const selectedVoiceId = usePrefStore((s) => s.selectedVoiceId);
  const setSelectedVoiceId = usePrefStore((s) => s.setSelectedVoiceId);

  const [voices, setVoices] = useState<BackendVoice[]>([]);
  const [cloneScript, setCloneScript] = useState<CloneScript | null>(null);
  const [loading, setLoading] = useState(true);
  const [playingId, setPlayingId] = useState<string | null>(null);

  const [isRecording, setIsRecording] = useState(false);
  const [recordedUri, setRecordedUri] = useState<string | null>(null);
  const [newName, setNewName] = useState('');
  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');

  const soundRef = useRef<Audio.Sound | null>(null);
  const recordingRef = useRef<Audio.Recording | null>(null);

  const systemVoices = voices.filter((v) => v.is_public);
  const myVoices = voices.filter((v) => !v.is_public);
  const selected = voices.find((v) => v.id === selectedVoiceId) ?? null;
  const langLabel = supportedLanguages.find((l) => l.code === language)?.nativeLabel ?? language;

  // Only show voices that speak the user's current language, so playback
  // matches the language they read the app in. Also load the country/language
  // specific passage the user reads aloud to clone their voice.
  const load = useCallback(async () => {
    setLoading(true);
    const [voiceList, script] = await Promise.allSettled([
      fetchVoices(language),
      fetchCloneScript(language),
    ]);
    if (voiceList.status === 'fulfilled') setVoices(voiceList.value);
    if (script.status === 'fulfilled') setCloneScript(script.value);
    setLoading(false);
  }, [language]);

  useEffect(() => {
    load();
    return () => {
      soundRef.current?.unloadAsync().catch(() => {});
    };
  }, [load]);

  const stopPlayback = useCallback(async () => {
    if (soundRef.current) {
      await soundRef.current.unloadAsync().catch(() => {});
      soundRef.current = null;
    }
    setPlayingId(null);
  }, []);

  const playSample = useCallback(
    async (voice: BackendVoice) => {
      await stopPlayback();
      if (!voice.sample_url) {
        Alert.alert(t('lawyerVoice.noSample'));
        return;
      }
      try {
        setPlayingId(voice.id);
        const { sound } = await Audio.Sound.createAsync(
          { uri: voice.sample_url },
          { shouldPlay: true },
        );
        soundRef.current = sound;
        sound.setOnPlaybackStatusUpdate((status) => {
          if (status.isLoaded && status.didJustFinish) {
            stopPlayback();
          }
        });
      } catch {
        setPlayingId(null);
        Alert.alert(t('lawyerVoice.playError'));
      }
    },
    [stopPlayback, t],
  );

  // Play back the freshly recorded clip so the user can confirm it before cloning.
  const playRecording = useCallback(async () => {
    if (!recordedUri) return;
    if (playingId === 'recording') {
      await stopPlayback();
      return;
    }
    await stopPlayback();
    try {
      setPlayingId('recording');
      const { sound } = await Audio.Sound.createAsync(
        { uri: recordedUri },
        { shouldPlay: true },
      );
      soundRef.current = sound;
      sound.setOnPlaybackStatusUpdate((status) => {
        if (status.isLoaded && status.didJustFinish) {
          stopPlayback();
        }
      });
    } catch {
      setPlayingId(null);
      Alert.alert(t('lawyerVoice.playError'));
    }
  }, [recordedUri, playingId, stopPlayback, t]);

  const onSelect = useCallback(
    async (voiceId: string | null) => {
      setSelectedVoiceId(voiceId);
      Haptics.selectionAsync().catch(() => {});
      try {
        await setPreferredVoice(voiceId);
      } catch {
        // non-fatal — local pref still applies
      }
    },
    [setSelectedVoiceId],
  );

  const startRecording = useCallback(async () => {
    try {
      const { granted } = await Audio.requestPermissionsAsync();
      if (!granted) {
        Alert.alert(t('lawyerVoice.micDenied'));
        return;
      }
      await stopPlayback();
      await Audio.setAudioModeAsync({ allowsRecordingIOS: true, playsInSilentModeIOS: true });
      const { recording } = await Audio.Recording.createAsync(M4A_RECORDING_OPTIONS);
      recordingRef.current = recording;
      setRecordedUri(null);
      setIsRecording(true);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    } catch {
      Alert.alert(t('lawyerVoice.recordError'));
    }
  }, [stopPlayback, t]);

  const stopRecording = useCallback(async () => {
    const rec = recordingRef.current;
    if (!rec) return;
    recordingRef.current = null;
    setIsRecording(false);
    try {
      await rec.stopAndUnloadAsync();
      await Audio.setAudioModeAsync({ allowsRecordingIOS: false });
      setRecordedUri(rec.getURI());
    } catch {
      Alert.alert(t('lawyerVoice.recordError'));
    }
  }, [t]);

  const onCreateVoice = useCallback(async () => {
    if (!recordedUri || !newName.trim()) return;
    setCreating(true);
    try {
      await uploadAndCloneVoice(recordedUri, newName.trim(), language);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setRecordedUri(null);
      setNewName('');
      await load();
      Alert.alert(t('lawyerVoice.cloneDoneTitle'), t('lawyerVoice.cloneDoneBody'));
    } catch (e) {
      Alert.alert(t('lawyerVoice.cloneFailTitle'), e instanceof Error ? e.message : t('lawyerVoice.cloneFailBody'));
    } finally {
      setCreating(false);
    }
  }, [recordedUri, newName, language, load, t]);

  const onRename = useCallback(
    async (voice: BackendVoice) => {
      if (!editName.trim() || editName.trim() === voice.name) {
        setEditingId(null);
        return;
      }
      try {
        await renameVoice(voice.id, { name: editName.trim() });
        setEditingId(null);
        await load();
      } catch {
        Alert.alert(t('lawyerVoice.renameError'));
      }
    },
    [editName, load, t],
  );

  const onDelete = useCallback(
    (voice: BackendVoice) => {
      Alert.alert(t('lawyerVoice.deleteTitle'), t('lawyerVoice.deleteBody', { name: voice.name }), [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('common.delete'),
          style: 'destructive',
          onPress: async () => {
            if (selectedVoiceId === voice.id) onSelect(null);
            try {
              await deleteVoice(voice.id);
              await load();
            } catch {
              Alert.alert(t('lawyerVoice.deleteError'));
            }
          },
        },
      ]);
    },
    [load, onSelect, selectedVoiceId, t],
  );

  const renderChip = (voice: BackendVoice) => {
    const active = selectedVoiceId === voice.id;
    return (
      <Pressable
        key={voice.id}
        onPress={() => onSelect(voice.id)}
        style={[styles.voiceChip, active && styles.voiceChipActive]}
      >
        <Text variant="bodySmall" color={active ? theme.bg : theme.text} numberOfLines={1}>
          {voice.name}
        </Text>
      </Pressable>
    );
  };

  return (
    <>
      <Text variant="bodySmall" color={theme.textMuted} style={{ marginBottom: spacing.md }}>
        {t('lawyerVoice.subtitle')}
      </Text>

      {/* Selector */}
      <Text variant="caption" color={theme.textMuted} style={{ marginBottom: 4 }}>
        {t('lawyerVoice.selectVoice')}
      </Text>
      {loading ? (
        <ActivityIndicator color={theme.accent} style={{ marginVertical: spacing.md }} />
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: spacing.sm }}>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {myVoices.map(renderChip)}
            {systemVoices.map(renderChip)}
          </View>
        </ScrollView>
      )}

      {/* Selected voice label */}
      {selected?.label ? (
        <View style={styles.labelRow}>
          <Ionicons name="pricetag-outline" size={13} color={theme.accent} />
          <Text variant="caption" color={theme.textMuted} style={{ marginLeft: 6, flex: 1 }}>
            {selected.label}
          </Text>
        </View>
      ) : null}

      {/* Preview button */}
      <Pressable
        onPress={() => (selected ? playSample(selected) : null)}
        disabled={!selected}
        style={[styles.previewBtn, !selected && { opacity: 0.5 }]}
      >
        <Ionicons name={playingId ? 'stop' : 'volume-high'} size={16} color={theme.bg} />
        <Text variant="label" color={theme.bg} style={{ marginLeft: 6 }}>
          {playingId ? t('lawyerVoice.stop') : t('lawyerVoice.preview')}
        </Text>
      </Pressable>

      {/* Make PoketLoya sound like you */}
      <Card variant="glass" padding={spacing.lg} style={{ marginTop: spacing.lg }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: spacing.sm }}>
          <Ionicons name="mic-circle" size={22} color={theme.accent} />
          <Text variant="h3" color={theme.text} style={{ marginLeft: 8, flex: 1 }}>
            {t('lawyerVoice.cloneTitle')}
          </Text>
        </View>
        <Text variant="bodySmall" color={theme.textMuted}>
          {t('lawyerVoice.cloneSubtitle')}
        </Text>

        {/* Per-language recording status */}
        {cloneScript ? (
          <View style={[styles.statusRow, cloneScript.has_recording ? styles.statusDone : styles.statusTodo]}>
            <Ionicons
              name={cloneScript.has_recording ? 'checkmark-circle' : 'information-circle'}
              size={14}
              color={cloneScript.has_recording ? theme.success : theme.accent}
            />
            <Text variant="caption" color={theme.textMuted} style={{ marginLeft: 6, flex: 1 }}>
              {cloneScript.has_recording
                ? t('lawyerVoice.recordedForLanguage', { language: langLabel })
                : t('lawyerVoice.notRecordedForLanguage', { language: langLabel })}
            </Text>
          </View>
        ) : null}

        <View style={styles.scriptBox}>
          <Text variant="caption" color={theme.accent} style={{ marginBottom: 4 }}>
            {t('lawyerVoice.readAloud')}
          </Text>
          <Text variant="body" color={theme.text}>
            {cloneScript?.text || t('lawyerVoice.cloneScript')}
          </Text>
        </View>

        {/* Record / stop */}
        <Pressable
          onPress={isRecording ? stopRecording : startRecording}
          style={[styles.recordBtn, isRecording && styles.recordBtnActive]}
        >
          <Ionicons name={isRecording ? 'stop-circle' : 'mic'} size={18} color={isRecording ? theme.danger : theme.bg} />
          <Text variant="label" color={isRecording ? theme.danger : theme.bg} style={{ marginLeft: 6 }}>
            {isRecording ? t('lawyerVoice.stopRecording') : recordedUri ? t('lawyerVoice.recordAgain') : t('lawyerVoice.record')}
          </Text>
        </Pressable>

        {recordedUri ? (
          <>
            {/* Play back the recording to confirm before cloning */}
            <Pressable onPress={playRecording} style={styles.playRecordingBtn}>
              <Ionicons
                name={playingId === 'recording' ? 'pause' : 'play'}
                size={16}
                color={theme.accent}
              />
              <Text variant="label" color={theme.accent} style={{ marginLeft: 6 }}>
                {playingId === 'recording' ? t('lawyerVoice.stop') : t('lawyerVoice.playRecording')}
              </Text>
            </Pressable>
            <TextInput
              value={newName}
              onChangeText={setNewName}
              placeholder={t('lawyerVoice.namePlaceholder')}
              placeholderTextColor={theme.textFaint}
              style={styles.nameInput}
            />
            <Pressable
              onPress={onCreateVoice}
              disabled={creating || !newName.trim()}
              style={[styles.createBtn, (creating || !newName.trim()) && { opacity: 0.5 }]}
            >
              {creating ? (
                <ActivityIndicator size="small" color={theme.bg} />
              ) : (
                <Ionicons name="sparkles" size={16} color={theme.bg} />
              )}
              <Text variant="label" color={theme.bg} style={{ marginLeft: 6 }}>
                {creating ? t('lawyerVoice.cloning') : t('lawyerVoice.createVoice')}
              </Text>
            </Pressable>
          </>
        ) : null}

        {/* My voices — rename / delete */}
        {myVoices.length > 0 ? (
          <View style={{ marginTop: spacing.md }}>
            <Text variant="caption" color={theme.textMuted} style={{ marginBottom: 6 }}>
              {t('lawyerVoice.myVoices')}
            </Text>
            {myVoices.map((v) => (
              <View key={v.id} style={styles.myVoiceRow}>
                {editingId === v.id ? (
                  <TextInput
                    value={editName}
                    onChangeText={setEditName}
                    onBlur={() => onRename(v)}
                    onSubmitEditing={() => onRename(v)}
                    autoFocus
                    style={[styles.nameInput, { flex: 1, marginTop: 0 }]}
                  />
                ) : (
                  <Pressable style={{ flex: 1 }} onPress={() => playSample(v)}>
                    <Text variant="bodyLarge" color={theme.text}>{v.name}</Text>
                    {v.label ? (
                      <Text variant="caption" color={theme.textFaint}>{v.label}</Text>
                    ) : null}
                  </Pressable>
                )}
                <Pressable
                  hitSlop={8}
                  onPress={() => {
                    setEditingId(v.id);
                    setEditName(v.name);
                  }}
                  style={styles.iconAction}
                >
                  <Ionicons name="create-outline" size={18} color={theme.accent} />
                </Pressable>
                <Pressable hitSlop={8} onPress={() => onDelete(v)} style={styles.iconAction}>
                  <Ionicons name="trash-outline" size={18} color={theme.danger} />
                </Pressable>
              </View>
            ))}
          </View>
        ) : null}
      </Card>
    </>
  );
}

const styles = StyleSheet.create({
  voiceChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: theme.bgGlass,
    borderWidth: 1,
    borderColor: theme.border,
  },
  voiceChipActive: { backgroundColor: theme.accent, borderColor: theme.accent },
  labelRow: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.sm },
  previewBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: theme.accent,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radius.pill,
    marginTop: spacing.xs,
  },
  playRecordingBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(217,180,65,0.10)',
    borderWidth: 1,
    borderColor: 'rgba(217,180,65,0.30)',
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radius.pill,
    marginTop: spacing.sm,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  statusDone: {
    backgroundColor: 'rgba(64,180,96,0.08)',
    borderColor: 'rgba(64,180,96,0.25)',
  },
  statusTodo: {
    backgroundColor: 'rgba(217,180,65,0.08)',
    borderColor: 'rgba(217,180,65,0.25)',
  },
  scriptBox: {
    backgroundColor: theme.bgGlassStrong,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: theme.border,
    padding: spacing.md,
    marginTop: spacing.md,
    marginBottom: spacing.md,
  },
  recordBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.accent,
    paddingVertical: 12,
    borderRadius: radius.pill,
  },
  recordBtnActive: {
    backgroundColor: 'rgba(209,72,72,0.12)',
    borderWidth: 1,
    borderColor: theme.danger,
  },
  nameInput: {
    color: theme.text,
    fontSize: 15,
    fontFamily: 'Poppins-Regular',
    backgroundColor: theme.bgGlass,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    marginTop: spacing.sm,
  },
  createBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.accent,
    paddingVertical: 12,
    borderRadius: radius.pill,
    marginTop: spacing.sm,
  },
  myVoiceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: theme.border,
  },
  iconAction: { padding: 6, marginLeft: 4 },
});
