import { useEffect, useRef } from 'react';
import { useRouter, useSegments } from 'expo-router';
import { useShareIntentContext } from 'expo-share-intent';

import { useAuthStore } from '@/stores/authStore';
import { useShareStore } from '@/stores/shareStore';

/**
 * Listens for content shared into the app from the OS share sheet and routes
 * it to the right place:
 *   - plain text / a URL  -> prefilled into the chat composer
 *   - an image            -> attached to a new chat message
 *   - a PDF               -> loaded into the document-analysis screen
 *
 * The payload is parked in the share store and consumed by the destination
 * screen once it mounts. The native layer re-delivers the same share intent on
 * every app "active" transition, so we dedupe on a content signature to handle
 * each share exactly once — re-navigating would remount the chat screen and
 * wipe the content the user just saw. Must be rendered inside
 * <ShareIntentProvider>.
 */
export default function ShareIntentRouter() {
  const { hasShareIntent, shareIntent, resetShareIntent } = useShareIntentContext();
  const router = useRouter();
  const segments = useSegments();
  const user = useAuthStore((s) => s.user);
  const setPending = useShareStore((s) => s.setPending);
  const handledRef = useRef<string | null>(null);

  useEffect(() => {
    if (!hasShareIntent || !shareIntent) return;

    const file = shareIntent.files?.[0];
    const mimeType = file?.mimeType ?? '';
    const text = shareIntent.text || shareIntent.webUrl || '';

    // A stable signature for this exact share, so repeated native deliveries
    // (one per "active" transition) are only acted on once.
    const signature = file ? `file:${file.path}` : `text:${text}`;
    if (signature === 'text:') return;
    if (handledRef.current === signature) return;
    handledRef.current = signature;

    // The share extension hands back a raw filesystem path; RN's upload needs a
    // proper URI scheme. Leave Android content:// / ph:// URIs untouched.
    const toUri = (p: string) =>
      /^(file|ph|content):\/\//.test(p) ? p : `file://${p}`;

    // Already on the chat screen? Don't re-navigate — the mounted screen picks
    // the payload up from the store and we avoid remounting (which loses state).
    const onChat = segments.some((s) => s === 'chat');

    if (file && mimeType === 'application/pdf') {
      setPending({ fileUri: toUri(file.path), fileName: file.fileName, mimeType });
      if (user) router.push('/(app)/documents/analyze');
    } else if (file && mimeType.startsWith('image/')) {
      setPending({ fileUri: toUri(file.path), fileName: file.fileName, mimeType });
      if (user && !onChat) router.push('/(app)/chat');
    } else {
      setPending({ text });
      if (user && !onChat) router.push('/(app)/chat');
    }

    resetShareIntent();
  }, [hasShareIntent, shareIntent, user, router, segments, setPending, resetShareIntent]);

  return null;
}
