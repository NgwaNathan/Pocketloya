import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import { Audio } from 'expo-av';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { MotiView } from 'moti';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Screen } from '@/components/Screen';
import { Header } from '@/components/Header';
import { Text } from '@/components/Text';
import { Button } from '@/components/Button';
import { analyzeSceneMock } from '@/services/aiService';
import { useChatStore } from '@/stores/chatStore';
import { theme, spacing, radius } from '@/theme';

export default function SceneScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const recordingRef = useRef<Audio.Recording | null>(null);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordedUri, setRecordedUri] = useState<string | null>(null);
  const [recordSecs, setRecordSecs] = useState(0);
  const [analyzing, setAnalyzing] = useState(false);

  const newSession = useChatStore((s) => s.newSession);
  const appendMessage = useChatStore((s) => s.appendMessage);

  // Request mic permission on mount
  useEffect(() => {
    (async () => {
      const { granted } = await Audio.requestPermissionsAsync();
      setHasPermission(granted);
    })();
  }, []);

  // Timer
  useEffect(() => {
    if (!isRecording) return;
    const interval = setInterval(() => setRecordSecs((s) => s + 1), 1000);
    return () => clearInterval(interval);
  }, [isRecording]);

  const onStartRecording = async () => {
    try {
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });
      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY,
      );
      recordingRef.current = recording;
      setIsRecording(true);
      setRecordSecs(0);
      setRecordedUri(null);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    } catch {
      // Permission denied or device issue
    }
  };

  const onStopRecording = async () => {
    if (!recordingRef.current) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    try {
      await recordingRef.current.stopAndUnloadAsync();
      const uri = recordingRef.current.getURI();
      recordingRef.current = null;
      setIsRecording(false);
      if (uri) setRecordedUri(uri);
    } catch {
      setIsRecording(false);
    }
  };

  const onDiscard = () => {
    setRecordedUri(null);
    setRecordSecs(0);
  };

  const onAnalyze = async () => {
    if (!recordedUri) return;
    setAnalyzing(true);
    const result = await analyzeSceneMock();
    setAnalyzing(false);

    const sessionId = newSession();
    appendMessage(sessionId, {
      id: `m_${Date.now()}_u`,
      role: 'user',
      content: 'Analyze this recorded scene — what does the law say?',
      createdAt: new Date().toISOString(),
    });
    appendMessage(sessionId, {
      id: `m_${Date.now()}_a`,
      role: 'assistant',
      content: result.summary,
      createdAt: new Date().toISOString(),
      citations: result.citations,
    });
    router.replace('/(app)/chat');
  };

  const formattedTime = `${String(Math.floor(recordSecs / 60)).padStart(2, '0')}:${String(recordSecs % 60).padStart(2, '0')}`;

  if (hasPermission === null) {
    return (
      <Screen>
        <Header showBack title={t('scene.recordTitle')} />
        <View style={styles.center}>
          <Text variant="body" color={theme.textMuted}>
            {t('scene.requestingMic')}</Text>
        </View>
      </Screen>
    );
  }

  if (!hasPermission) {
    return (
      <Screen>
        <Header showBack title={t('scene.recordTitle')} />
        <View style={styles.center}>
          <Ionicons name="mic-off-outline" size={48} color={theme.textMuted} />
          <Text variant="h2" color={theme.text} align="center" style={{ marginTop: spacing.lg }}>
            {t('scene.micNeeded')}
          </Text>
          <Text variant="body" color={theme.textMuted} align="center" style={{ marginTop: spacing.sm, paddingHorizontal: spacing.xl }}>
            {t('scene.micNeededBody')}
          </Text>
          <Button
            label={t('scene.grantAccess')}
            onPress={async () => {
              const { granted } = await Audio.requestPermissionsAsync();
              setHasPermission(granted);
            }}
            style={{ marginTop: spacing.xl }}
          />
        </View>
      </Screen>
    );
  }

  return (
    <Screen edges={['top', 'bottom']}>
      <Header showBack title={t('scene.recordTitle')} />

      <View style={styles.content}>
        <View style={styles.infoSection}>
          <Ionicons name="shield-checkmark-outline" size={28} color={theme.accent} />
          <Text variant="h2" color={theme.text} align="center" style={{ marginTop: spacing.md }}>
            {isRecording ? t('scene.recording') : recordedUri ? t('scene.recordingComplete') : t('scene.recordScene')}
          </Text>
          <Text variant="body" color={theme.textMuted} align="center" style={{ marginTop: spacing.xs }}>
            {isRecording
              ? t('scene.capturingAudio')
              : recordedUri
                ? t('scene.reviewRecording')
                : t('scene.recordDescription')}
          </Text>
        </View>

        {/* Waveform / timer area */}
        <View style={styles.timerArea}>
          {isRecording ? (
            <View style={styles.liveIndicator}>
              <PulsingWave />
            </View>
          ) : null}
          <Text
            variant="displayHero"
            color={isRecording ? theme.danger : recordedUri ? theme.accent : theme.textFaint}
            align="center"
          >
            {formattedTime}
          </Text>
          {isRecording ? (
            <View style={styles.recLabel}>
              <RecDot />
              <Text variant="overline" color={theme.danger} style={{ marginLeft: 6 }}>
                {t('scene.rec')}
              </Text>
            </View>
          ) : null}
        </View>

        {/* Controls */}
        <View style={styles.controls}>
          {recordedUri && !isRecording ? (
            <>
              <Pressable
                onPress={onDiscard}
                style={styles.secondaryBtn}
                accessibilityLabel="Discard recording"
                accessibilityRole="button"
              >
                <Ionicons name="trash-outline" size={22} color={theme.textMuted} />
                <Text variant="label" color={theme.textMuted} style={{ marginTop: 4 }}>
                  {t('scene.discard')}
                </Text>
              </Pressable>

              <Pressable
                onPress={onStartRecording}
                style={styles.secondaryBtn}
                accessibilityLabel="Record again"
                accessibilityRole="button"
              >
                <Ionicons name="refresh" size={22} color={theme.textMuted} />
                <Text variant="label" color={theme.textMuted} style={{ marginTop: 4 }}>
                  {t('scene.redo')}
                </Text>
              </Pressable>
            </>
          ) : !isRecording ? (
            <View />
          ) : null}

          <Pressable
            onPress={isRecording ? onStopRecording : recordedUri ? undefined : onStartRecording}
            style={[styles.mainBtn, isRecording && styles.mainBtnRecording]}
            accessibilityLabel={isRecording ? 'Stop recording' : 'Start recording'}
            accessibilityRole="button"
          >
            {isRecording ? (
              <View style={styles.stopSquare} />
            ) : (
              <Ionicons name="mic" size={32} color={isRecording ? '#fff' : theme.bg} />
            )}
          </Pressable>

          {!isRecording && !recordedUri ? <View /> : null}
        </View>

        {/* Analyze button */}
        {recordedUri && !isRecording ? (
          <View style={styles.analyzeWrap}>
            <Button
              label={analyzing ? t('scene.analyzing') : t('scene.analyzeRecording')}
              onPress={onAnalyze}
              loading={analyzing}
            />
          </View>
        ) : null}

        {analyzing ? (
          <MotiView
            from={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            style={styles.analyzingBanner}
          >
            <Text variant="overline" color={theme.accent}>
              {t('scene.analyzingAudio')}
            </Text>
            <Text variant="bodySmall" color={theme.textMuted} align="center" style={{ marginTop: spacing.xs }}>
              {t('scene.analyzing')}
            </Text>
          </MotiView>
        ) : null}
      </View>
    </Screen>
  );
}

function RecDot() {
  const opacity = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.2, duration: 600, useNativeDriver: true, easing: Easing.inOut(Easing.ease) }),
        Animated.timing(opacity, { toValue: 1, duration: 600, useNativeDriver: true, easing: Easing.inOut(Easing.ease) }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);
  return (
    <Animated.View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: theme.danger, opacity }} />
  );
}

function PulsingWave() {
  const scale = useRef(new Animated.Value(0.8)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(scale, { toValue: 1.3, duration: 800, useNativeDriver: true, easing: Easing.inOut(Easing.ease) }),
        Animated.timing(scale, { toValue: 0.8, duration: 800, useNativeDriver: true, easing: Easing.inOut(Easing.ease) }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [scale]);
  return (
    <>
      <Animated.View style={[styles.wave, { transform: [{ scale }], opacity: 0.3 }]} />
      <Animated.View
        style={[
          styles.wave,
          styles.waveInner,
          { transform: [{ scale: scale.interpolate({ inputRange: [0.8, 1.3], outputRange: [1.0, 1.5] }) }], opacity: 0.15 },
        ]}
      />
    </>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    paddingHorizontal: spacing.xl,
  },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  infoSection: {
    alignItems: 'center',
    marginTop: spacing.xl,
  },
  timerArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  liveIndicator: {
    position: 'absolute',
    width: 200,
    height: 200,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wave: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: theme.danger,
  },
  waveInner: {
    width: 260,
    height: 260,
    borderRadius: 130,
  },
  recLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.md,
  },
  controls: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingBottom: spacing.lg,
  },
  mainBtn: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: theme.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mainBtnRecording: {
    backgroundColor: theme.danger,
  },
  stopSquare: {
    width: 28,
    height: 28,
    borderRadius: 4,
    backgroundColor: '#fff',
  },
  secondaryBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 64,
    height: 64,
  },
  analyzeWrap: {
    paddingBottom: spacing.xl,
  },
  analyzingBanner: {
    alignItems: 'center',
    paddingBottom: spacing.xl,
  },
});
