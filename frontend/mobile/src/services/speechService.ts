/**
 * TTS service using expo-speech. Speaks AI responses aloud in the
 * user's current language (en or fr) with customizable voice.
 */
import * as Speech from 'expo-speech';

const LANG_MAP: Record<string, string> = {
  en: 'en-US',
  fr: 'fr-FR',
};

export interface SpeakOptions {
  language: string;
  voiceId?: string | null;
  rate?: number;
  pitch?: number;
  onDone?: () => void;
}

export function speakText(text: string, options: SpeakOptions) {
  stopSpeech();
  Speech.speak(text, {
    language: LANG_MAP[options.language] ?? 'en-US',
    voice: options.voiceId ?? undefined,
    rate: options.rate ?? 0.95,
    pitch: options.pitch ?? 1.0,
    onDone: options.onDone,
    onStopped: options.onDone,
    onError: options.onDone,
  });
}

export function stopSpeech() {
  Speech.stop();
}

export interface AvailableVoice {
  identifier: string;
  name: string;
  language: string;
  quality: string;
}

export async function getAvailableVoices(): Promise<AvailableVoice[]> {
  const voices = await Speech.getAvailableVoicesAsync();
  return voices.map((v) => ({
    identifier: v.identifier,
    name: v.name,
    language: v.language,
    quality: v.quality ?? 'Default',
  }));
}
