import { create } from 'zustand';
import type { User, CountryCode } from '@/types';
import { API_BASE, apiRequest, saveTokens, clearTokens, getAccessToken } from '@/services/api';
import { unregisterDeviceToken } from '@/services/pushNotifications';

interface BackendUser {
  id: number;
  phone_number: string;
  name: string;
  referral_code: string;
  language_preference: 'en' | 'fr';
  citation_preference: boolean;
  notifications_enabled?: boolean;
  voice_autoplay?: boolean;
  country_code: string;
  country_name: string;
  lex_balance?: number;
}

function mapBackendUser(u: BackendUser, opts: { isFirstTime?: boolean } = {}): User {
  return {
    id: String(u.id),
    phone: u.phone_number,
    name: u.name || undefined,
    country: u.country_code as CountryCode,
    language: u.language_preference,
    referralCode: u.referral_code,
    credits: u.lex_balance ?? 0,
    purchasedCredits: 0,
    points: 0,
    citationPreference: u.citation_preference ?? true,
    notificationsEnabled: u.notifications_enabled ?? true,
    voiceAutoplay: u.voice_autoplay ?? false,
    isFirstTime: opts.isFirstTime ?? false,
    hasLawyerProfile: false,
    joinedAt: new Date().toISOString(),
  };
}

interface AuthState {
  user: User | null;
  pendingPhone?: string;
  pendingCountry?: CountryCode;
  hasOnboarded: boolean;

  setOnboarded: () => void;
  startLogin: (country: CountryCode, phone: string) => void;
  /** POST /api/auth/otp/request/ */
  requestOtp: (countryId: number, phone: string) => Promise<void>;
  /** POST /api/auth/otp/verify/ — returns new_user flag */
  verifyOtp: (
    countryId: number,
    phone: string,
    code: string,
    referralCode?: string,
  ) => Promise<{ newUser: boolean }>;
  /** Restore session from stored JWT on app start */
  loadStoredAuth: () => Promise<void>;
  /** Re-fetch the profile to sync server-owned fields (e.g. lex balance) */
  refreshProfile: () => Promise<void>;
  /** PATCH /api/auth/profile/ */
  patchProfile: (data: {
    name?: string;
    language_preference?: string;
    citation_preference?: boolean;
    notifications_enabled?: boolean;
    voice_autoplay?: boolean;
  }) => Promise<void>;
  setReferralEntered: () => void;
  completeFirstTime: () => void;
  updateUser: (patch: Partial<User>) => void;
  logout: () => Promise<void>;
  /** DELETE /api/auth/profile/ — permanently delete the account, then sign out */
  deleteAccount: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  hasOnboarded: false,

  setOnboarded: () => set({ hasOnboarded: true }),

  startLogin: (country, phone) => set({ pendingCountry: country, pendingPhone: phone }),

  requestOtp: async (countryId, phone) => {
    // Public endpoint — use plain fetch (no JWT)
    const res = await fetch(`${API_BASE}/api/auth/otp/request/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ country_id: countryId, phone_number: phone }),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error(body.detail ?? `OTP request failed (${res.status})`);
    }
  },

  verifyOtp: async (countryId, phone, code, referralCode) => {
    // Public endpoint — use plain fetch (no JWT)
    const res = await fetch(`${API_BASE}/api/auth/otp/verify/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        country_id: countryId,
        phone_number: phone,
        code,
        referral_code: referralCode ?? '',
      }),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error(body.detail ?? `OTP verify failed (${res.status})`);
    }
    const data = (await res.json()) as {
      access: string;
      refresh: string;
      new_user: boolean;
      user: BackendUser;
    };
    await saveTokens(data.access, data.refresh);
    const user = mapBackendUser(data.user, { isFirstTime: data.new_user });
    set({ user, pendingPhone: undefined, pendingCountry: undefined });
    return { newUser: data.new_user };
  },

  loadStoredAuth: async () => {
    const token = await getAccessToken();
    if (!token) return;
    try {
      const u = await apiRequest<BackendUser>('/api/auth/profile/');
      set({ user: mapBackendUser(u), hasOnboarded: true });
    } catch {
      // Token invalid/expired; stay logged out
    }
  },

  refreshProfile: async () => {
    try {
      const u = await apiRequest<BackendUser>('/api/auth/profile/');
      // Keep client-only fields, refresh server-owned ones (incl. lex balance).
      set((s) => ({
        user: s.user
          ? {
              ...s.user,
              name: u.name || s.user.name,
              referralCode: u.referral_code,
              credits: u.lex_balance ?? s.user.credits,
              citationPreference: u.citation_preference ?? s.user.citationPreference,
              notificationsEnabled: u.notifications_enabled ?? s.user.notificationsEnabled,
              voiceAutoplay: u.voice_autoplay ?? s.user.voiceAutoplay,
            }
          : mapBackendUser(u),
      }));
    } catch {
      // Offline / token issue — keep current state.
    }
  },

  patchProfile: async (data) => {
    const u = await apiRequest<BackendUser>('/api/auth/profile/', {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
    set((s) => ({ user: s.user ? { ...mapBackendUser(u), credits: s.user.credits, points: s.user.points, purchasedCredits: s.user.purchasedCredits } : null }));
  },

  setReferralEntered: () =>
    set((s) => ({ user: s.user ? { ...s.user, credits: s.user.credits + 5 } : s.user })),

  completeFirstTime: () =>
    set((s) => ({ user: s.user ? { ...s.user, isFirstTime: false } : s.user })),

  updateUser: (patch) =>
    set((s) => ({ user: s.user ? { ...s.user, ...patch } : s.user })),

  logout: async () => {
    // Deactivate this device's push token while we're still authenticated.
    await unregisterDeviceToken();
    await clearTokens();
    set({ user: null, hasOnboarded: false });
  },

  deleteAccount: async () => {
    // Server purges personal data (incl. device tokens) and anonymises the account.
    await apiRequest('/api/auth/profile/', { method: 'DELETE' });
    await clearTokens();
    set({ user: null, hasOnboarded: false });
  },
}));
