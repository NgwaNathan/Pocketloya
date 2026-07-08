/**
 * Firebase Cloud Messaging integration.
 *
 * Requests notification permission, registers the device's FCM token with the
 * backend (POST /api/auth/device-token/), and keeps it in sync. The backend
 * uses these tokens to deliver the daily "Did You Know" pushes; the daily
 * fan-out only targets users with notifications_enabled=true.
 */
import { Platform } from 'react-native';
import messaging, { FirebaseMessagingTypes } from '@react-native-firebase/messaging';
import { apiRequest } from './api';

type DevicePlatform = 'ios' | 'android';

const platform = (): DevicePlatform => (Platform.OS === 'ios' ? 'ios' : 'android');

function isGranted(status: FirebaseMessagingTypes.AuthorizationStatus): boolean {
  return (
    status === messaging.AuthorizationStatus.AUTHORIZED ||
    status === messaging.AuthorizationStatus.PROVISIONAL
  );
}

/** Whether the OS has already granted notification permission. */
export async function hasNotificationPermission(): Promise<boolean> {
  try {
    return isGranted(await messaging().hasPermission());
  } catch {
    return false;
  }
}

/** Prompt the OS for notification permission. Returns true if granted. */
export async function requestNotificationPermission(): Promise<boolean> {
  try {
    return isGranted(await messaging().requestPermission());
  } catch {
    return false;
  }
}

async function postToken(token: string): Promise<void> {
  await apiRequest('/api/auth/device-token/', {
    method: 'POST',
    body: JSON.stringify({ token, platform: platform() }),
  });
}

/**
 * Ensure permission, fetch the FCM token, and register it with the backend.
 * Returns the token, or null if permission was denied or registration failed.
 * Safe to call repeatedly — the backend upserts by token.
 */
export async function registerDeviceToken(): Promise<string | null> {
  try {
    const granted = (await hasNotificationPermission()) || (await requestNotificationPermission());
    if (!granted) return null;

    // iOS: the device must be registered with APNs before a token is available.
    if (Platform.OS === 'ios' && !messaging().isDeviceRegisteredForRemoteMessages) {
      await messaging().registerDeviceForRemoteMessages();
    }

    const token = await messaging().getToken();
    if (!token) return null;

    await postToken(token);
    return token;
  } catch (e) {
    // Non-fatal: e.g. APNs not configured yet in dev, offline, or no Firebase config.
    console.warn('registerDeviceToken failed', e);
    return null;
  }
}

/** Deactivate this device's token on the backend (call on logout / when disabling). */
export async function unregisterDeviceToken(): Promise<void> {
  try {
    const token = await messaging().getToken();
    if (!token) return;
    await apiRequest('/api/auth/device-token/', {
      method: 'DELETE',
      body: JSON.stringify({ token, platform: platform() }),
    });
  } catch (e) {
    console.warn('unregisterDeviceToken failed', e);
  }
}

/**
 * Wire up token-refresh + foreground message listeners. Returns an unsubscribe
 * function. FCM rotates tokens, so re-registering on refresh keeps the backend
 * current.
 */
export function setupPushHandlers(): () => void {
  const unsubRefresh = messaging().onTokenRefresh((token) => {
    postToken(token).catch((e) => console.warn('token refresh register failed', e));
  });

  const unsubMessage = messaging().onMessage((msg: FirebaseMessagingTypes.RemoteMessage) => {
    // The OS does NOT auto-display notifications received in the foreground.
    // We log here; to render an in-app banner, add notifee/expo-notifications.
    console.log('FCM foreground message:', msg.notification?.title, msg.notification?.body);
  });

  return () => {
    unsubRefresh();
    unsubMessage();
  };
}
