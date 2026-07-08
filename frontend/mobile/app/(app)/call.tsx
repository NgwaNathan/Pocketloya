import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Animated,
  Easing,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { Audio } from "expo-av";
import {
  LiveKitRoom,
  registerGlobals,
  AudioSession,
  useConnectionState,
  useLocalParticipant,
  useRemoteParticipants,
  useVoiceAssistant,
} from "@livekit/react-native";
import { ConnectionState, LocalAudioTrack } from "livekit-client";
import {
  KrispNoiseFilter,
  isKrispNoiseFilterSupported,
} from "@livekit/react-native-krisp-noise-filter";

import { Screen } from "@/components/Screen";
import { HeroBackground } from "@/components/HeroBackground";
import { Text } from "@/components/Text";
import { ScalesMark } from "@/components/Brand";
import { theme, spacing } from "@/theme";
import { initiateCall, ApiError } from "@/services/api";
import { startRingtone, playCallEnd } from "@/services/soundService";
import { useAuthStore } from "@/stores/authStore";
import { useChatStore } from "@/stores/chatStore";

// Must be called once before using LiveKit
registerGlobals();

/** Configure LiveKit audio for speaker (call) mode. */
async function setupCallAudio(speaker: boolean) {
  await AudioSession.configureAudio({
    ios: { defaultOutput: speaker ? "speaker" : "earpiece" },
    android: {
      preferredOutputList: speaker
        ? ["speaker", "bluetooth", "headset", "earpiece"]
        : ["earpiece", "bluetooth", "headset", "speaker"],
      audioTypeOptions: {
        manageAudioFocus: true,
        audioMode: "inCommunication",
        audioStreamType: "voiceCall",
      },
    },
  });
  await AudioSession.startAudioSession();
}

export default function CallScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const logout = useAuthStore((s) => s.logout);
  const activeSessionId = useChatStore((s) => s.activeSessionId);
  const ensureBackendSession = useChatStore((s) => s.ensureBackendSession);
  const loadSessionHistory = useChatStore((s) => s.loadSessionHistory);

  const [serverUrl, setServerUrl] = useState<string | undefined>();
  const [token, setToken] = useState<string | undefined>();
  const [error, setError] = useState<string | null>(null);
  const [agentJoined, setAgentJoined] = useState(false);

  // Start ringing immediately using expo-av (works before LiveKit audio session)
  const stopRingRef = useRef<(() => void) | null>(null);
  useEffect(() => {
    // Set up expo-av for normal playback so the ringtone plays on the speaker
    Audio.setAudioModeAsync({
      allowsRecordingIOS: false,
      playsInSilentModeIOS: true,
      staysActiveInBackground: false,
    }).then(() => {
      startRingtone().then((stop) => {
        stopRingRef.current = stop;
      });
    });

    return () => {
      stopRingRef.current?.();
      stopRingRef.current = null;
    };
  }, []);

  // When agent joins, stop ringtone and switch to LiveKit communication audio
  useEffect(() => {
    if (agentJoined) {
      stopRingRef.current?.();
      stopRingRef.current = null;
      setupCallAudio(true).catch(() => {});
    }
  }, [agentJoined]);

  // Clean up LiveKit audio session on unmount
  useEffect(() => {
    return () => {
      AudioSession.stopAudioSession().catch(() => {});
    };
  }, []);

  // Initiate the call on mount
  useEffect(() => {
    let cancelled = false;

    (async () => {
      if (!activeSessionId) {
        setError("No active session");
        return;
      }
      try {
        const backendSessionId = await ensureBackendSession(activeSessionId);
        const callToken = await initiateCall(backendSessionId);
        if (cancelled) return;
        setServerUrl(callToken.server_url);
        setToken(callToken.participant_token);
      } catch (err) {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 401) {
          logout();
          return;
        }
        // Fleet at capacity — show a friendly "busy" prompt and bail out.
        if (err instanceof ApiError && err.status === 503) {
          setError(t("call.busyMessage"));
          Alert.alert(t("call.busyTitle"), t("call.busyMessage"), [
            { text: t("common.ok"), onPress: () => router.back() },
          ]);
          return;
        }
        // A non-ApiError here means the request never reached the backend
        // (network failure) — show the friendly connection message. Genuine
        // backend errors (ApiError) keep their curated detail.
        if (!(err instanceof ApiError)) {
          console.warn("initiateCall network error:", err);
          setError(t("call.connectionErrorMessage"));
          Alert.alert(t("call.connectionErrorTitle"), t("call.connectionErrorMessage"), [
            { text: t("common.ok"), onPress: () => router.back() },
          ]);
          return;
        }
        const msg = err instanceof Error ? err.message : "Failed to start call";
        setError(msg);
        Alert.alert(t("common.error"), msg);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [activeSessionId, ensureBackendSession, logout, t]);

  const handleDisconnect = useCallback(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(
      () => {},
    );
    playCallEnd();
    // Reload session history so the call record appears in chat
    if (activeSessionId) {
      loadSessionHistory(activeSessionId).catch(() => {});
    }
    router.back();
  }, [router, activeSessionId, loadSessionHistory]);

  if (error) {
    return (
      <Screen edges={["top", "bottom"]}>
        <HeroBackground />
        <View style={styles.content}>
          <Text variant="h2" color={theme.text} align="center">
            {t("common.error")}
          </Text>
          <Text
            variant="body"
            color={theme.textMuted}
            align="center"
            style={{ marginTop: spacing.md }}
          >
            {error}
          </Text>
          <Pressable
            onPress={() => router.back()}
            style={[styles.endBtn, { marginTop: spacing.huge }]}
          >
            <Ionicons name="arrow-back" size={28} color="#fff" />
          </Pressable>
        </View>
      </Screen>
    );
  }

  return (
    <LiveKitRoom
      serverUrl={serverUrl}
      token={token}
      connect={!!serverUrl && !!token}
      audio={true}
      video={false}
      onDisconnected={handleDisconnect}
      onError={(err) => {
        // LiveKit room errors are almost always connectivity ("could not
        // establish pc connection", ping timeout, etc). Surface a friendly
        // message; keep the raw text in the console for debugging.
        console.warn("LiveKit call error:", err.message);
        setError(t("call.connectionErrorMessage"));
        Alert.alert(t("call.connectionErrorTitle"), t("call.connectionErrorMessage"), [
          { text: t("common.ok"), onPress: () => router.back() },
        ]);
      }}
    >
      <CallUI
        onHangUp={handleDisconnect}
        onAgentJoined={() => setAgentJoined(true)}
      />
    </LiveKitRoom>
  );
}

function CallUI({
  onHangUp,
  onAgentJoined,
}: {
  onHangUp: () => void;
  onAgentJoined: () => void;
}) {
  const { t } = useTranslation();
  const connectionState = useConnectionState();
  const { localParticipant, microphoneTrack } = useLocalParticipant();
  const remoteParticipants = useRemoteParticipants();

  // Krisp noise filter — removes background noise from the user's mic so the
  // agent (and transcription) hear clean speech. No-ops gracefully if the
  // native module/platform doesn't support it.
  const krisp = useMemo(() => KrispNoiseFilter(), []);
  useEffect(() => {
    const localAudioTrack = microphoneTrack?.audioTrack;
    if (
      !isKrispNoiseFilterSupported ||
      !localAudioTrack ||
      !(localAudioTrack instanceof LocalAudioTrack)
    ) {
      return;
    }
    localAudioTrack
      .setProcessor(krisp)
      .catch((e) => console.warn("krisp setProcessor failed", e));
  }, [microphoneTrack, krisp]);
  const voiceAssistant = useVoiceAssistant();

  const [secs, setSecs] = useState(0);
  const [muted, setMuted] = useState(false);
  const [speakerOn, setSpeakerOn] = useState(true);

  const isConnected = connectionState === ConnectionState.Connected;
  const agentJoined = remoteParticipants.length > 0;

  // Notify parent when agent joins so it can stop ringtone & set up call audio
  const notifiedRef = useRef(false);
  useEffect(() => {
    if (agentJoined && !notifiedRef.current) {
      notifiedRef.current = true;
      onAgentJoined();
    }
  }, [agentJoined, onAgentJoined]);

  // Call timer — only starts when agent has joined
  useEffect(() => {
    if (!isConnected || !agentJoined) return;
    const interval = setInterval(() => setSecs((s) => s + 1), 1000);
    return () => clearInterval(interval);
  }, [isConnected, agentJoined]);

  // Pulsing animation
  const pulse = useRef(new Animated.Value(0.6)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1.4,
          duration: 1100,
          useNativeDriver: true,
          easing: Easing.inOut(Easing.ease),
        }),
        Animated.timing(pulse, {
          toValue: 0.6,
          duration: 1100,
          useNativeDriver: true,
          easing: Easing.inOut(Easing.ease),
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  const formatted = `${String(Math.floor(secs / 60)).padStart(2, "0")}:${String(secs % 60).padStart(2, "0")}`;

  const toggleMute = async () => {
    if (!localParticipant) return;
    const newMuted = !muted;
    await localParticipant.setMicrophoneEnabled(!newMuted);
    setMuted(newMuted);
  };

  // Route the live call audio to speaker or earpiece. `configureAudio` only
  // applies before the room connects, so for runtime toggling we must use
  // `selectAudioOutput` (the OS-level output override) instead. Output ids differ
  // per platform: iOS exposes only 'default' (earpiece) / 'force_speaker'.
  const applyAudioOutput = useCallback(async (speaker: boolean): Promise<boolean> => {
    const id = Platform.OS === "ios"
      ? speaker ? "force_speaker" : "default"
      : speaker ? "speaker" : "earpiece";
    try {
      await AudioSession.selectAudioOutput(id);
      return true;
    } catch {
      // Audio session not started yet (e.g. still ringing) — caller may retry.
      return false;
    }
  }, []);

  // Force the chosen route once the agent joins (the audio session is live by
  // then). The parent starts the session on the same event, so retry briefly
  // until selectAudioOutput succeeds.
  const speakerOnRef = useRef(speakerOn);
  speakerOnRef.current = speakerOn;
  useEffect(() => {
    if (!agentJoined) return;
    let cancelled = false;
    let tries = 0;
    const tick = async () => {
      if (cancelled) return;
      const ok = await applyAudioOutput(speakerOnRef.current);
      if (!ok && tries++ < 6 && !cancelled) setTimeout(tick, 400);
    };
    tick();
    return () => {
      cancelled = true;
    };
  }, [agentJoined, applyAudioOutput]);

  const toggleSpeaker = async () => {
    const newSpeaker = !speakerOn;
    setSpeakerOn(newSpeaker);
    Haptics.selectionAsync().catch(() => {});
    await applyAudioOutput(newSpeaker);
  };

  const agentState = voiceAssistant.state;

  // Three phases: connecting → ringing (waiting for agent) → live
  const isRinging = isConnected && !agentJoined;

  const statusLabel = (() => {
    if (!isConnected) return t("call.connecting");
    if (isRinging) return t("call.ringing");
    return t("call.live");
  })();

  const statusText = (() => {
    if (!isConnected) return t("call.connectingSecurely");
    if (isRinging) return t("call.ringingText");
    switch (agentState) {
      case "listening":
        return t("call.listening");
      case "thinking":
        return t("call.thinking", { defaultValue: "Thinking..." });
      case "speaking":
        return t("call.speaking", { defaultValue: "Speaking..." });
      default:
        return t("call.live");
    }
  })();

  return (
    <Screen edges={["top", "bottom"]}>
      <HeroBackground />
      <View style={styles.content}>
        <Text
          variant="overline"
          color={isRinging ? theme.textMuted : theme.accent}
          align="center"
        >
          {statusLabel}
        </Text>
        <Text
          variant="h1"
          color={theme.text}
          align="center"
          style={{ marginTop: spacing.sm }}
        >
          {t("chat.callTitle")}
        </Text>
        <Text
          variant="body"
          color={theme.textMuted}
          align="center"
          style={{ marginTop: spacing.xs }}
        >
          {t("chat.callSubtitle")}
        </Text>

        <View style={styles.orbWrap}>
          <Animated.View
            style={[styles.orbAura, { transform: [{ scale: pulse }] }]}
          />
          <Animated.View
            style={[
              styles.orbAura,
              {
                transform: [
                  {
                    scale: pulse.interpolate({
                      inputRange: [0.6, 1.4],
                      outputRange: [1.2, 1.8],
                    }),
                  },
                ],
                opacity: 0.3,
              },
            ]}
          />
          <View style={styles.orb}>
            <ScalesMark size={86} />
          </View>
        </View>

        <Text variant="displayLarge" color={theme.text} align="center">
          {agentJoined ? formatted : "-- : --"}
        </Text>
        <Text
          variant="body"
          color={theme.textMuted}
          align="center"
          style={{ marginTop: spacing.sm }}
        >
          {statusText}
        </Text>

        <View style={styles.controls}>
          <ControlBtn
            icon={muted ? "mic-off" : "mic"}
            label={
              muted
                ? t("call.unmute", { defaultValue: "Unmute" })
                : t("call.mute")
            }
            onPress={toggleMute}
            active={muted}
          />
          <Pressable onPress={onHangUp} style={styles.endBtn}>
            <Ionicons
              name="call"
              size={28}
              color="#fff"
              style={{ transform: [{ rotate: "135deg" }] }}
            />
          </Pressable>
          <ControlBtn
            icon={speakerOn ? "volume-high" : "volume-low"}
            label={t("call.speaker")}
            onPress={toggleSpeaker}
            active={speakerOn}
          />
        </View>
      </View>
    </Screen>
  );
}

function ControlBtn({
  icon,
  label,
  onPress,
  active,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress?: () => void;
  active?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.ctrlBtn,
        active && styles.ctrlBtnActive,
        pressed && { opacity: 0.7 },
      ]}
    >
      <Ionicons
        name={icon}
        size={22}
        color={active ? theme.accent : theme.text}
      />
      <Text
        variant="caption"
        color={active ? theme.accent : theme.textMuted}
        style={{ marginTop: 4 }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.huge,
    alignItems: "center",
  },
  orbWrap: {
    width: 220,
    height: 220,
    marginVertical: spacing.massive,
    alignItems: "center",
    justifyContent: "center",
  },
  orbAura: {
    position: "absolute",
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: "rgba(217,180,65,0.15)",
  },
  orb: {
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: "rgba(217,180,65,0.12)",
    borderWidth: 1,
    borderColor: "rgba(217,180,65,0.4)",
    alignItems: "center",
    justifyContent: "center",
  },
  controls: {
    flexDirection: "row",
    justifyContent: "space-around",
    width: "100%",
    marginTop: spacing.huge,
    paddingHorizontal: spacing.lg,
  },
  ctrlBtn: {
    alignItems: "center",
    justifyContent: "center",
    width: 64,
    height: 64,
  },
  ctrlBtnActive: {
    backgroundColor: "rgba(217,180,65,0.12)",
    borderRadius: 32,
  },
  endBtn: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: theme.danger,
    alignItems: "center",
    justifyContent: "center",
  },
});
