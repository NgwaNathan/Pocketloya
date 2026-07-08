import { getShareExtensionKey } from 'expo-share-intent';

/**
 * The iOS Share Extension reopens the app with a deep link of the form
 * `pocketloya://dataUrl=pocketloyaShareKey#<type>`. Without intercepting it,
 * expo-router tries to match that raw URL as a route and renders
 * "Unmatched Route". Here we swallow it and send the app to its entry point —
 * ShareIntentProvider reads the real payload from the App Group and
 * ShareIntentRouter forwards it to chat / document analysis.
 *
 * The Siri shortcut opens the app with `pocketloya://ask?q=<question>`, which
 * has no matching route either. We send it to the chat screen; the chat screen
 * reads the raw URL via Linking and auto-sends the question.
 */
export function redirectSystemPath({ path }: { path: string; initial: boolean }) {
  try {
    if (path.includes(`dataUrl=${getShareExtensionKey()}`)) {
      return '/';
    }
    if (path.includes('ask?q=') || path.includes('://ask') || path.startsWith('ask')) {
      return '/(app)/chat';
    }
    return path;
  } catch {
    return '/';
  }
}
