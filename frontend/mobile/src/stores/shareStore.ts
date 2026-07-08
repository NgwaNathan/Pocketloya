import { create } from 'zustand';

/**
 * A piece of content shared into PocketLoya from another app via the OS
 * share sheet (iOS Share Extension / Android ACTION_SEND). The native
 * share-intent layer hands us either text/a URL, an image, or a PDF; we
 * stash it here and let the destination screen (chat / document analysis)
 * pick it up when it mounts.
 */
export interface SharePayload {
  text?: string;
  fileUri?: string;
  fileName?: string;
  mimeType?: string;
}

interface ShareState {
  pending: SharePayload | null;
  setPending: (payload: SharePayload) => void;
  /** Read the pending payload and clear it so it is handled exactly once. */
  consume: () => SharePayload | null;
  clear: () => void;
}

export const useShareStore = create<ShareState>((set, get) => ({
  pending: null,
  setPending: (pending) => set({ pending }),
  consume: () => {
    const { pending } = get();
    if (pending) set({ pending: null });
    return pending;
  },
  clear: () => set({ pending: null }),
}));
