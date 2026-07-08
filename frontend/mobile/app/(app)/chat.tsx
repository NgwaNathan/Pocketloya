import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Linking,
  Platform,
  StyleSheet,
  Share,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { Audio } from "expo-av";
import * as Clipboard from "expo-clipboard";
import * as ImagePicker from "expo-image-picker";
import * as Haptics from "expo-haptics";
import { captureRef } from "react-native-view-shot";
import * as Sharing from "expo-sharing";

import { Screen } from "@/components/Screen";
import { ChatHeader } from "@/components/ChatHeader";
import { ChatInputBar } from "@/components/ChatInputBar";
import { MessageBubble } from "@/components/MessageBubble";
import { SuggestedPrompts } from "@/components/SuggestedPrompts";
import { CitationsSheet, CitationsSheetRef } from "@/components/CitationsSheet";
import { ShareCard } from "@/components/ShareCard";
import { Text } from "@/components/Text";

import { useAuthStore } from "@/stores/authStore";
import { useChatStore } from "@/stores/chatStore";
import { usePrefStore } from "@/stores/prefStore";
import { useShareStore } from "@/stores/shareStore";
import { streamAssistantResponse, generateIdempotencyKey } from "@/services/aiService";
import { uploadAttachment, ApiError } from "@/services/api";
import { fetchStarters } from "@/services/startersService";
import { COUNTRIES } from "@/data/mockData";
import { speakText, stopSpeech } from "@/services/speechService";
import {
  playRecordStart,
  playRecordStop,
  playSendSound,
} from "@/services/soundService";
import { theme, spacing } from "@/theme";
import type { ChatMessage } from "@/types";

// Explicit m4a recording options — expo-av HIGH_QUALITY preset produces .caf on iOS
// which OpenAI Whisper doesn't accept. Force MPEG4/AAC on both platforms.
const M4A_RECORDING_OPTIONS: Audio.RecordingOptions = {
  isMeteringEnabled: false,
  android: {
    extension: ".m4a",
    outputFormat: 2, // AndroidOutputFormat.MPEG_4
    audioEncoder: 3, // AndroidAudioEncoder.AAC
    sampleRate: 44100,
    numberOfChannels: 1,
    bitRate: 64000,
  },
  ios: {
    extension: ".m4a",
    outputFormat: 1633772320, // kAudioFormatMPEG4AAC = 'aac ' as UInt32
    audioQuality: 96, // IOSAudioQuality.HIGH
    sampleRate: 44100,
    numberOfChannels: 1,
    bitRate: 64000,
    linearPCMBitDepth: 16,
    linearPCMIsBigEndian: false,
    linearPCMIsFloat: false,
  },
  web: { mimeType: "audio/webm", bitsPerSecond: 64000 },
};

export default function ChatScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const updateUser = useAuthStore((s) => s.updateUser);
  const logout = useAuthStore((s) => s.logout);
  const showCitations = usePrefStore((s) => s.showCitations);
  const language = usePrefStore((s) => s.language);
  const appMode = usePrefStore((s) => s.appMode);

  const sessions = useChatStore((s) => s.sessions);
  const order = useChatStore((s) => s.order);
  const activeSessionId = useChatStore((s) => s.activeSessionId);
  const newSession = useChatStore((s) => s.newSession);
  const setActiveSession = useChatStore((s) => s.setActiveSession);
  const ensureBackendSession = useChatStore((s) => s.ensureBackendSession);
  const appendMessage = useChatStore((s) => s.appendMessage);
  const patchMessage = useChatStore((s) => s.patchMessage);
  const setCitations = useChatStore((s) => s.setCitations);
  const reportCitationWrong = useChatStore((s) => s.reportCitationWrong);
  const toggleLike = useChatStore((s) => s.toggleLike);

  const [input, setInput] = useState("");
  const [attachedImage, setAttachedImage] = useState<
    { uri: string; mimeType: string; filename: string } | undefined
  >();
  const [isRecording, setIsRecording] = useState(false);
  const recordingRef = useRef<Audio.Recording | null>(null);
  const [streamingMsgId, setStreamingMsgId] = useState<string | null>(null);
  const [audioPlayingId, setAudioPlayingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [shareCardData, setShareCardData] = useState<{
    q: string;
    a: string;
  } | null>(null);

  const flatRef = useRef<FlatList>(null);
  const citationsRef = useRef<CitationsSheetRef>(null);
  const shareCardRef = useRef<View>(null);
  const cancelStreamRef = useRef<{ cancel: () => void } | null>(null);

  // Auto-create a session on first mount
  useEffect(() => {
    if (!activeSessionId) newSession();
  }, [activeSessionId, newSession]);

  // Sync the Lex balance shown in the header with the server on entry.
  useEffect(() => {
    useAuthStore.getState().refreshProfile();
  }, []);

  const session = activeSessionId ? sessions[activeSessionId] : null;
  const messages = session?.messages ?? [];

  // Pick up text or an image shared into the app from the OS share sheet and
  // drop it into the composer so the user can review before sending.
  const pendingShare = useShareStore((s) => s.pending);
  const consumeShare = useShareStore((s) => s.consume);
  useEffect(() => {
    if (!pendingShare) return;
    if (pendingShare.text) {
      setInput((prev) => (prev ? `${prev}\n${pendingShare.text}` : pendingShare.text!));
      consumeShare();
    } else if (pendingShare.fileUri && pendingShare.mimeType?.startsWith("image/")) {
      setAttachedImage({
        uri: pendingShare.fileUri,
        mimeType: pendingShare.mimeType,
        filename: pendingShare.fileName || "shared-image.jpg",
      });
      consumeShare();
    }
  }, [pendingShare, consumeShare]);

  // Ref to latest onSend so the deep link handler always calls the current version
  const onSendRef = useRef<(text: string, imageUri?: string) => void>(() => {});

  const promptKey =
    appMode === "lawyer" ? "chat.suggestedLawyer" : "chat.suggested";
  const placeholderKey =
    appMode === "lawyer" ? "chat.placeholderLawyer" : "chat.placeholder";
  const staticSuggested =
    (t(promptKey, { returnObjects: true }) as string[]) || [];

  // Personalised conversation starters from the backend (ranked by the user's
  // profile + language). Falls back to the static prompts on error/empty.
  const {
    data: backendStarters,
    isError: startersError,
    isSuccess: startersLoaded,
  } = useQuery({
    queryKey: ["starters", language],
    queryFn: () => fetchStarters(language),
    enabled: appMode !== "lawyer",
    staleTime: 5 * 60_000,
  });
  // The user's country (for the flag/name pill on the new-chat home screen).
  const userCountry = useMemo(
    () =>
      COUNTRIES.find(
        (c) => c.dialCode === user?.country || c.code === user?.country,
      ) ?? COUNTRIES[0],
    [user?.country],
  );

  const suggested = useMemo(() => {
    if (appMode === "lawyer") return staticSuggested;
    if (backendStarters && backendStarters.length > 0) {
      return backendStarters.slice(0, 3).map((s) => s.text);
    }
    // Only fall back to the bundled prompts once the backend call has actually
    // failed or come back empty — while it's still loading we show nothing
    // rather than flashing the static prompts and then swapping them out.
    if (startersError || startersLoaded) return staticSuggested;
    return [];
  }, [appMode, backendStarters, startersError, startersLoaded, staticSuggested]);

  // Core streaming routine shared by the initial send and by retry. The user
  // message already exists; we (re)use its idempotency key so the backend can
  // deduplicate / resume billing when the same request is retried.
  const runStream = useCallback(
    async (params: {
      localSessionId: string;
      userMsgId: string;
      assistantId: string;
      text: string;
      idempotencyKey: string;
      attachmentIds?: number[];
    }) => {
      const { localSessionId, userMsgId, assistantId, text, idempotencyKey, attachmentIds } =
        params;

      const fail = (err: unknown) => {
        patchMessage(localSessionId, assistantId, { streaming: false, error: true });
        patchMessage(localSessionId, userMsgId, { failed: true });
        setStreamingMsgId(null);
        if (err instanceof ApiError && err.status === 401) logout();
      };

      // Get or create the backend session UUID before opening the WebSocket
      let backendSessionId: string;
      try {
        backendSessionId = await ensureBackendSession(localSessionId);
      } catch (err) {
        fail(err);
        return;
      }

      cancelStreamRef.current?.cancel?.();
      let acc = "";
      let settled = false;
      cancelStreamRef.current = streamAssistantResponse({
        prompt: text,
        sessionId: backendSessionId,
        language,
        tone: appMode === "lawyer" ? "lawyer" : "layman",
        attachmentIds,
        idempotencyKey,
        onToken: (tok) => {
          acc += tok;
          patchMessage(localSessionId, assistantId, { content: acc });
        },
        onComplete: (final, citations, messageId) => {
          settled = true;
          patchMessage(localSessionId, assistantId, {
            content: final,
            streaming: false,
            error: false,
            citations,
            ...(messageId ? { backendId: messageId } : {}),
          });
          patchMessage(localSessionId, userMsgId, { failed: false });
          setStreamingMsgId(null);
        },
        // Ignore errors from a superseded/cancelled stream that already settled.
        onError: () => {
          if (settled) return;
          fail(new Error("stream"));
        },
      });
    },
    [appMode, ensureBackendSession, language, logout, patchMessage],
  );

  const onSend = useCallback(
    async (
      text: string,
      imageUri?: string,
      audioAttachment?: { uri: string; mimeType: string; filename: string },
    ) => {
      const pendingAttachment = attachedImage ?? audioAttachment;
      if (!session || (!text.trim() && !pendingAttachment)) return;
      if (!user) return;
      // TODO: Uncomment this when we implement billing
      // if (user.credits < 1) {
      //   router.push('/(app)/store');
      //   return;
      // }

      const idempotencyKey = generateIdempotencyKey();
      const userId = `m_${Date.now()}_u`;
      const userMsg: ChatMessage = {
        id: userId,
        role: "user",
        content: text.trim(),
        createdAt: new Date().toISOString(),
        idempotencyKey,
        imageUri: pendingAttachment?.mimeType?.startsWith("image/")
          ? pendingAttachment.uri
          : (imageUri ?? undefined),
        audioUri: pendingAttachment?.mimeType?.startsWith("audio/")
          ? pendingAttachment.uri
          : undefined,
      };
      appendMessage(session.id, userMsg);
      playSendSound();
      if (!audioAttachment) setInput("");
      setAttachedImage(undefined);
      updateUser({ credits: user.credits - 1 });

      const assistantId = `m_${Date.now()}_a`;
      appendMessage(session.id, {
        id: assistantId,
        role: "assistant",
        content: "",
        createdAt: new Date().toISOString(),
        streaming: true,
      });
      setStreamingMsgId(assistantId);

      // Upload the attachment first so a later retry can reuse the same S3
      // object instead of re-uploading.
      let attachmentIds: number[] | undefined;
      if (pendingAttachment) {
        try {
          const id = await uploadAttachment(
            pendingAttachment.uri,
            pendingAttachment.mimeType,
            pendingAttachment.filename,
          );
          attachmentIds = [id];
          patchMessage(session.id, userId, { attachmentIds });
        } catch (err) {
          patchMessage(session.id, assistantId, { streaming: false, error: true });
          patchMessage(session.id, userId, { failed: true });
          setStreamingMsgId(null);
          if (err instanceof ApiError && err.status === 401) logout();
          return;
        }
      }

      await runStream({
        localSessionId: session.id,
        userMsgId: userId,
        assistantId,
        text,
        idempotencyKey,
        attachmentIds,
      });
    },
    [
      appendMessage,
      attachedImage,
      logout,
      patchMessage,
      runStream,
      session,
      updateUser,
      user,
    ],
  );

  // Retry a user message whose send failed. Reuses the original idempotency key
  // and any already-uploaded attachments, and reuses the errored assistant
  // bubble that follows it (rather than stacking a new one).
  const onRetry = useCallback(
    (userMsg: ChatMessage) => {
      if (!session || streamingMsgId) return;
      const msgs = session.messages;
      const idx = msgs.findIndex((m) => m.id === userMsg.id);
      const next = idx >= 0 ? msgs[idx + 1] : undefined;

      patchMessage(session.id, userMsg.id, { failed: false });

      let assistantId: string;
      if (next && next.role === "assistant") {
        assistantId = next.id;
        patchMessage(session.id, assistantId, {
          content: "",
          streaming: true,
          error: false,
          citations: undefined,
        });
      } else {
        assistantId = `m_${Date.now()}_a`;
        appendMessage(session.id, {
          id: assistantId,
          role: "assistant",
          content: "",
          createdAt: new Date().toISOString(),
          streaming: true,
        });
      }
      setStreamingMsgId(assistantId);

      void runStream({
        localSessionId: session.id,
        userMsgId: userMsg.id,
        assistantId,
        text: userMsg.content,
        idempotencyKey: userMsg.idempotencyKey ?? generateIdempotencyKey(),
        attachmentIds: userMsg.attachmentIds,
      });
    },
    [appendMessage, patchMessage, runStream, session, streamingMsgId],
  );

  // Keep ref in sync so deep link handler uses latest onSend
  onSendRef.current = onSend;

  // Handle Siri deep link: pocketloya://ask?q=...
  useEffect(() => {
    const handleUrl = (event: { url: string }) => {
      try {
        const url = new URL(event.url);
        if (url.host === "ask" && url.searchParams.get("q")) {
          const question = url.searchParams.get("q")!;
          setTimeout(() => onSendRef.current(question), 300);
        }
      } catch {
        // Invalid URL, ignore
      }
    };

    // Check if app was cold-started via deep link
    Linking.getInitialURL().then((url) => {
      if (url) handleUrl({ url });
    });

    // Listen for deep links while app is running
    const sub = Linking.addEventListener("url", handleUrl);
    return () => sub.remove();
  }, []);

  const onVoiceStart = async () => {
    const { granted } = await Audio.requestPermissionsAsync();
    if (!granted) {
      Alert.alert(
        "Permission needed",
        "Allow PocketLoya to access your microphone to send voice messages.",
      );
      return;
    }
    try {
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });
      playRecordStart();
      const { recording } = await Audio.Recording.createAsync(
        M4A_RECORDING_OPTIONS,
      );
      recordingRef.current = recording;
      setIsRecording(true);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      Alert.alert("Could not start recording", msg);
    }
  };

  const onVoiceEnd = async (): Promise<{
    uri: string;
    durationMs: number;
  } | null> => {
    if (!isRecording || !recordingRef.current) return null;
    setIsRecording(false);
    playRecordStop();
    const rec = recordingRef.current;
    recordingRef.current = null;
    try {
      const status = await rec.stopAndUnloadAsync();
      await Audio.setAudioModeAsync({ allowsRecordingIOS: false });
      const uri = rec.getURI();
      if (!uri) return null;
      return { uri, durationMs: status.durationMillis ?? 0 };
    } catch {
      Alert.alert("Error", "Could not process voice recording.");
      return null;
    }
  };

  const onVoiceSend = (recording: { uri: string; durationMs: number }) => {
    onSend("", undefined, {
      uri: recording.uri,
      mimeType: "audio/mp4",
      filename: `voice_${Date.now()}.m4a`,
    });
  };

  const onAttachImage = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert(
        "Permission needed",
        "Allow PocketLoya to access your photos to attach an image.",
      );
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.7,
    });
    if (!res.canceled && res.assets[0]) {
      const asset = res.assets[0];
      const mimeType = asset.mimeType ?? "image/jpeg";
      const filename = asset.fileName ?? `photo_${Date.now()}.jpg`;
      setAttachedImage({ uri: asset.uri, mimeType, filename });
    }
  };

  // Scene functionality commented out for now
  // const onScene = () => router.push("/(app)/scene");
  const onCall = () => router.push("/(app)/call");

  const onCopyMessage = async (msg: ChatMessage) => {
    await Clipboard.setStringAsync(msg.content);
    setCopiedId(msg.id);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => {},
    );
    setTimeout(() => setCopiedId(null), 1400);
  };

  const selectedVoiceId = usePrefStore((s) => s.selectedVoiceId);
  const voiceRate = usePrefStore((s) => s.voiceRate);
  const voicePitch = usePrefStore((s) => s.voicePitch);

  const onAudioPlay = (msg: ChatMessage) => {
    if (audioPlayingId === msg.id) {
      stopSpeech();
      setAudioPlayingId(null);
      return;
    }

    stopSpeech();
    setAudioPlayingId(msg.id);

    speakText(msg.content, {
      language,
      voiceId: selectedVoiceId,
      rate: voiceRate,
      pitch: voicePitch,
      onDone: () => setAudioPlayingId((cur) => (cur === msg.id ? null : cur)),
    });
  };

  const onShareCard = async (msg: ChatMessage) => {
    const userMsg = findPriorUserMessage(messages, msg.id);
    if (!userMsg) return;
    setShareCardData({ q: userMsg.content, a: msg.content });
    // Wait one frame for ShareCard to mount, then capture.
    requestAnimationFrame(async () => {
      try {
        const uri = await captureRef(shareCardRef, {
          format: "png",
          quality: 0.95,
        });
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(uri, {
            mimeType: "image/png",
            dialogTitle: t("share.dialogTitle"),
          });
        }
      } catch (e) {
        Alert.alert(t("share.captureError"), t("common.retry"));
      } finally {
        setShareCardData(null);
      }
    });
  };

  const onShareConversation = async () => {
    if (!session) return;
    const text = session.messages
      .map(
        (m) =>
          `${m.role === "user" ? t("share.you") : "PocketLoya"}: ${m.content}`,
      )
      .join("\n\n");
    await Share.share({ message: text + "\n\n" + t("share.sharedFrom") });
  };

  const onCreateCase = (msg: ChatMessage) => {
    if (!session) return;
    router.push({
      pathname: "/(app)/cases/create",
      params: { chatId: session.id },
    });
  };

  const onPressCitations = (msg: ChatMessage) => {
    citationsRef.current?.open(msg.citations ?? []);
  };

  const onReportCitationWrong = (citationId: string) => {
    if (!session) return;
    // Find the assistant message with this citation
    const msg = session.messages.find((m) =>
      m.citations?.some((c) => c.id === citationId),
    );
    if (!msg) return;
    reportCitationWrong(session.id, msg.id, citationId);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => {},
    );
    if (user) updateUser({ points: user.points + 50 });
  };

  const handleNewChat = () => {
    cancelStreamRef.current?.cancel?.();
    newSession();
  };

  const handleHistory = () => {
    router.push("/(app)/history");
  };

  const handleMenu = () => {
    router.push("/(app)/menu");
  };

  return (
    <Screen edges={["top", "bottom"]}>
      <ChatHeader
        credits={user?.credits ?? 0}
        isPremium={(user?.purchasedCredits ?? 0) > 0}
        appMode={appMode}
        onMenu={handleMenu}
        onNewChat={handleNewChat}
        onHistory={handleHistory}
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 0}
        style={{ flex: 1 }}
      >
        {messages.length === 0 ? (
          <SuggestedPrompts
            title={t("chat.suggestedTitle")}
            greeting={
              appMode === "lawyer"
                ? t("chat.counselReady")
                : user?.name
                  ? t("chat.greetingName", { name: user.name })
                  : t("chat.greeting")
            }
            greetingSub={
              appMode === "lawyer"
                ? t("chat.lawyerGreetingSub")
                : t("chat.userGreetingSub")
            }
            prompts={suggested}
            onSelect={(p) => onSend(p)}
            countryFlag={userCountry?.flag}
            countryName={userCountry?.name}
          />
        ) : (
          <FlatList
            ref={flatRef}
            data={messages}
            keyExtractor={(m) => m.id}
            renderItem={({ item }) => (
              <MessageBubble
                message={item}
                showCitationsInline={showCitations}
                onPressCitations={() => onPressCitations(item)}
                onRetry={() => onRetry(item)}
                onCopy={() => onCopyMessage(item)}
                onShare={onShareConversation}
                onShareCard={() => onShareCard(item)}
                onAudio={() => onAudioPlay(item)}
                onLike={() =>
                  session && toggleLike(session.id, item.id, "like")
                }
                onDislike={() =>
                  session && toggleLike(session.id, item.id, "dislike")
                }
                onCreateCase={() => onCreateCase(item)}
                onContinueInCall={onCall}
                audioPlaying={audioPlayingId === item.id}
                copied={copiedId === item.id}
              />
            )}
            ListFooterComponent={
              <View
                style={{ height: spacing.xl, paddingHorizontal: spacing.lg }}
              >
                {user && user.credits <= 3 ? (
                  <Text variant="caption" color={theme.warning} align="center">
                    {t("chat.lowCredits")}
                  </Text>
                ) : null}
              </View>
            }
            onContentSizeChange={() =>
              flatRef.current?.scrollToEnd({ animated: true })
            }
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingBottom: spacing.lg }}
          />
        )}

        <ChatInputBar
          value={input}
          onChangeText={setInput}
          onSend={onSend}
          onVoiceStart={onVoiceStart}
          onVoiceEnd={onVoiceEnd}
          onVoiceSend={onVoiceSend}
          onAttachImage={onAttachImage}
          onCall={onCall}
          attachedImageUri={attachedImage?.uri}
          onClearAttachment={() => setAttachedImage(undefined)}
          isRecording={isRecording}
          placeholder={t(placeholderKey)}
          disabled={!!streamingMsgId}
        />
      </KeyboardAvoidingView>

      <CitationsSheet
        ref={citationsRef}
        onReportWrong={onReportCitationWrong}
      />

      {/* Off-screen share-card for capture */}
      {shareCardData ? (
        <View pointerEvents="none" style={styles.offscreen}>
          <ShareCard
            ref={shareCardRef}
            question={shareCardData.q}
            answer={shareCardData.a}
          />
        </View>
      ) : null}
    </Screen>
  );
}

function findPriorUserMessage(
  messages: ChatMessage[],
  assistantId: string,
): ChatMessage | undefined {
  const idx = messages.findIndex((m) => m.id === assistantId);
  if (idx === -1) return undefined;
  for (let i = idx - 1; i >= 0; i--) {
    if (messages[i].role === "user") return messages[i];
  }
  return undefined;
}

const styles = StyleSheet.create({
  offscreen: {
    position: "absolute",
    left: -10000,
    top: -10000,
  },
});
