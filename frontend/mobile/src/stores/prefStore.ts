import { create } from 'zustand';
import type { AppLanguage } from '@/i18n';

export interface LawyerVoice {
  id: string;
  name: string;
  language: AppLanguage;
  accent?: string;
  sampleText?: string;
  rate: number;
  pitch: number;
}

interface PrefState {
  language: AppLanguage;
  showCitations: boolean;
  notificationsEnabled: boolean;
  voiceAutoPlay: boolean;
  appMode: 'user' | 'lawyer';
  selectedVoiceId: string | null;
  voiceRate: number;
  voicePitch: number;
  setLanguage: (l: AppLanguage) => void;
  toggleCitations: () => void;
  setShowCitations: (value: boolean) => void;
  toggleNotifications: () => void;
  setNotificationsEnabled: (value: boolean) => void;
  toggleVoiceAutoPlay: () => void;
  setVoiceAutoPlay: (value: boolean) => void;
  setAppMode: (m: 'user' | 'lawyer') => void;
  setSelectedVoice: (voiceId: string, rate: number, pitch: number) => void;
  /** Set just the preferred backend voice id (null = default/system). */
  setSelectedVoiceId: (voiceId: string | null) => void;
  setVoiceRate: (rate: number) => void;
  setVoicePitch: (pitch: number) => void;
}

export const usePrefStore = create<PrefState>((set) => ({
  language: 'en',
  showCitations: false,
  notificationsEnabled: true,
  voiceAutoPlay: false,
  appMode: 'user',
  selectedVoiceId: null,
  voiceRate: 0.95,
  voicePitch: 1.0,
  setLanguage: (language) => set({ language }),
  toggleCitations: () => set((s) => ({ showCitations: !s.showCitations })),
  setShowCitations: (showCitations) => set({ showCitations }),
  toggleNotifications: () => set((s) => ({ notificationsEnabled: !s.notificationsEnabled })),
  setNotificationsEnabled: (notificationsEnabled) => set({ notificationsEnabled }),
  toggleVoiceAutoPlay: () => set((s) => ({ voiceAutoPlay: !s.voiceAutoPlay })),
  setVoiceAutoPlay: (voiceAutoPlay) => set({ voiceAutoPlay }),
  setAppMode: (appMode) => set({ appMode }),
  setSelectedVoice: (selectedVoiceId, voiceRate, voicePitch) =>
    set({ selectedVoiceId, voiceRate, voicePitch }),
  setSelectedVoiceId: (selectedVoiceId) => set({ selectedVoiceId }),
  setVoiceRate: (voiceRate) => set({ voiceRate }),
  setVoicePitch: (voicePitch) => set({ voicePitch }),
}));
