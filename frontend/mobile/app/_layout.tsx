import '@/polyfills'; // must be first — installs the global `Event` shim livekit-client needs
import 'react-native-gesture-handler';
import 'react-native-reanimated';
import React, { useEffect } from 'react';
import { useFonts } from 'expo-font';
import { Stack, useRouter, useSegments, useNavigationContainerRef } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StatusBar } from 'expo-status-bar';
import { I18nextProvider } from 'react-i18next';
import { View, StyleSheet, Platform } from 'react-native';
import { ShareIntentProvider } from 'expo-share-intent';

import i18nInstance from '@/i18n';
import { theme } from '@/theme';
import { useAuthStore } from '@/stores/authStore';
import { usePrefStore } from '@/stores/prefStore';
import { registerDeviceToken, setupPushHandlers } from '@/services/pushNotifications';
import ShareIntentRouter from '@/components/ShareIntentRouter';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, refetchOnWindowFocus: false, staleTime: 30_000 },
  },
});

function NavigationGate() {
  const segments = useSegments();
  const router = useRouter();
  const navRef = useNavigationContainerRef();
  const user = useAuthStore((s) => s.user);
  const hasOnboarded = useAuthStore((s) => s.hasOnboarded);
  const loadStoredAuth = useAuthStore((s) => s.loadStoredAuth);
  const setLanguage = usePrefStore((s) => s.setLanguage);
  const setShowCitations = usePrefStore((s) => s.setShowCitations);
  const setNotificationsEnabled = usePrefStore((s) => s.setNotificationsEnabled);
  const setVoiceAutoPlay = usePrefStore((s) => s.setVoiceAutoPlay);

  // On first mount, restore JWT session from SecureStore so returning users
  // skip the auth flow without re-entering their OTP.
  useEffect(() => {
    void loadStoredAuth();
  }, []);

  // Follow the authenticated user's saved language preference. This drives
  // i18n, copy, and the language-scoped voice list so everything matches the
  // language the user chose — even across app restarts and devices.
  useEffect(() => {
    if (user?.language) {
      setLanguage(user.language);
    }
  }, [user?.language, setLanguage]);

  // Follow the user's saved "show citations" preference.
  useEffect(() => {
    if (user) {
      setShowCitations(user.citationPreference);
    }
  }, [user?.citationPreference, setShowCitations]);

  // Follow the user's saved notification + voice auto-play preferences.
  useEffect(() => {
    if (user) {
      setNotificationsEnabled(user.notificationsEnabled);
    }
  }, [user?.notificationsEnabled, setNotificationsEnabled]);

  useEffect(() => {
    if (user) {
      setVoiceAutoPlay(user.voiceAutoplay);
    }
  }, [user?.voiceAutoplay, setVoiceAutoPlay]);

  // Register this device for push (daily "Did You Know") once the user is
  // authenticated and has notifications enabled, and keep the token in sync.
  useEffect(() => {
    if (!user?.id || !user.notificationsEnabled) return;
    let active = true;
    let unsubscribe: (() => void) | undefined;
    (async () => {
      await registerDeviceToken();
      if (active) unsubscribe = setupPushHandlers();
    })();
    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [user?.id, user?.notificationsEnabled]);

  useEffect(() => {
    if (!navRef.isReady()) return;

    const inAuth = segments[0] === '(auth)';
    const inApp = segments[0] === '(app)';
    const inIntro = segments[0] === '(intro)';

    // Not onboarded -> intro
    if (!hasOnboarded && !inIntro) {
      router.replace('/(intro)/splash');
      return;
    }
    // Onboarded but no user -> auth
    if (hasOnboarded && !user && !inAuth) {
      router.replace('/(auth)/login');
      return;
    }
    // User logged in but in auth or intro -> app
    if (user && (inAuth || inIntro)) {
      if (user.isFirstTime) {
        router.replace('/(auth)/welcome');
      } else {
        router.replace('/(app)/chat');
      }
    }
  }, [segments, user, hasOnboarded, router]);

  return null;
}

export default function RootLayout() {
  // Use system fonts initially for fast first paint. We attempt to load
  // PlayfairDisplay + Inter from Google's font CDN; if it fails, the app keeps
  // working with the platform serif/sans fallbacks defined in typography.ts.
  const [fontsLoaded] = useFonts({
    'CormorantGaramond-Regular': 'https://fonts.gstatic.com/s/cormorantgaramond/v16/co3bmX5slCNuHLi8bLeY9MK7whWMhyjornFLsS6V7w.ttf',
    'CormorantGaramond-SemiBold': 'https://fonts.gstatic.com/s/cormorantgaramond/v16/co3YmX5slCNuHLi8bLeY9MK7whWMhyjQAllvuQWJ5heb_w.ttf',
    'CormorantGaramond-Bold': 'https://fonts.gstatic.com/s/cormorantgaramond/v16/co3YmX5slCNuHLi8bLeY9MK7whWMhyjQWlhvuQWJ5heb_w.ttf',
    'Poppins-Regular': 'https://fonts.gstatic.com/s/poppins/v21/pxiEyp8kv8JHgFVrJJfecg.ttf',
    'Poppins-Medium': 'https://fonts.gstatic.com/s/poppins/v21/pxiByp8kv8JHgFVrLGT9Z1xlEA.ttf',
    'Poppins-SemiBold': 'https://fonts.gstatic.com/s/poppins/v21/pxiByp8kv8JHgFVrLEj6Z1xlEA.ttf',
    'Poppins-Bold': 'https://fonts.gstatic.com/s/poppins/v21/pxiByp8kv8JHgFVrLCz7Z1xlEA.ttf',
  });

  // Sync language store -> i18next on mount and on changes.
  const language = usePrefStore((s) => s.language);
  useEffect(() => {
    if (i18nInstance.language !== language) {
      i18nInstance.changeLanguage(language);
    }
  }, [language]);

  return (
    <View style={styles.root}>
      <ShareIntentProvider options={{ debug: __DEV__, resetOnBackground: false }}>
        <I18nextProvider i18n={i18nInstance}>
          <QueryClientProvider client={queryClient}>
            <SafeAreaProvider>
              <GestureHandlerRootView style={{ flex: 1 }}>
                <BottomSheetModalProvider>
                  <StatusBar style="light" />
                  <NavigationGate />
                  <ShareIntentRouter />
                  <Stack
                    screenOptions={{
                      headerShown: false,
                      contentStyle: { backgroundColor: theme.bg },
                      animation: Platform.OS === 'ios' ? 'default' : 'fade',
                    }}
                  />
                </BottomSheetModalProvider>
              </GestureHandlerRootView>
            </SafeAreaProvider>
          </QueryClientProvider>
        </I18nextProvider>
      </ShareIntentProvider>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.bg },
});
