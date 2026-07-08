import React, { useEffect } from 'react';
import { Platform } from 'react-native';
import { Stack } from 'expo-router';
import { theme } from '@/theme';
import { reconcilePendingPurchases } from '@/services/iap';

export default function AppLayout() {
  useEffect(() => {
    // iOS: finish + credit any IAP transaction left unverified by an interrupted
    // purchase (app killed between StoreKit purchase and backend verification).
    if (Platform.OS === 'ios') {
      reconcilePendingPurchases().catch(() => {});
    }
  }, []);

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: theme.bg },
        animation: 'fade_from_bottom',
      }}
    />
  );
}
