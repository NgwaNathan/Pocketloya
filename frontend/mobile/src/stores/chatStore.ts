import { create } from 'zustand';
import type { ChatMessage, ChatSession, Citation } from '@/types';
import { apiRequest } from '@/services/api';

interface ChatState {
  sessions: Record<string, ChatSession>;
  order: string[]; // newest first
  activeSessionId: string | null;
  /** Maps local session ID → backend UUID */
  sessionBackendId: Record<string, string>;

  newSession: () => string;
  setActiveSession: (id: string | null) => void;
  /**
   * Ensures a backend session exists for `localId`.
   * Creates one via POST /api/chat/sessions/ if not already done.
   * Returns the backend UUID.
   */
  ensureBackendSession: (localId: string) => Promise<string>;
  appendMessage: (sessionId: string, msg: ChatMessage) => void;
  patchMessage: (sessionId: string, msgId: string, patch: Partial<ChatMessage>) => void;
  setCitations: (sessionId: string, msgId: string, citations: Citation[]) => void;
  reportCitationWrong: (sessionId: string, msgId: string, citationId: string) => void;
  toggleLike: (sessionId: string, msgId: string, kind: 'like' | 'dislike') => void;
  setCaseId: (sessionId: string, caseId: string) => void;
  setSessionTitle: (sessionId: string, title: string) => void;
  /** Load session list from backend and merge into store */
  loadBackendSessions: () => Promise<void>;
  /** Load full message history for a session from backend */
  loadSessionHistory: (localId: string) => Promise<void>;
}

const now = () => new Date().toISOString();

export const useChatStore = create<ChatState>((set, get) => ({
  sessions: {},
  order: [],
  activeSessionId: null,
  sessionBackendId: {},

  newSession: () => {
    const id = `c_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    set((s) => ({
      sessions: {
        ...s.sessions,
        [id]: { id, title: 'New conversation', messages: [], createdAt: now(), updatedAt: now() },
      },
      order: [id, ...s.order],
      activeSessionId: id,
    }));
    return id;
  },

  ensureBackendSession: async (localId) => {
    const existing = get().sessionBackendId[localId];
    if (existing) return existing;
    const data = await apiRequest<{ id: string }>('/api/chat/sessions/', { method: 'POST' });
    set((s) => ({ sessionBackendId: { ...s.sessionBackendId, [localId]: data.id } }));
    return data.id;
  },

  setActiveSession: (id) => set({ activeSessionId: id }),

  appendMessage: (sessionId, msg) =>
    set((s) => {
      const session = s.sessions[sessionId];
      if (!session) return s;
      const messages = [...session.messages, msg];
      let title = session.title;
      if (title === 'New conversation' && msg.role === 'user') {
        title = msg.content.slice(0, 60) + (msg.content.length > 60 ? '…' : '');
      }
      return {
        sessions: {
          ...s.sessions,
          [sessionId]: { ...session, messages, title, updatedAt: now() },
        },
      };
    }),

  patchMessage: (sessionId, msgId, patch) =>
    set((s) => {
      const session = s.sessions[sessionId];
      if (!session) return s;
      const messages = session.messages.map((m) => (m.id === msgId ? { ...m, ...patch } : m));
      return {
        sessions: {
          ...s.sessions,
          [sessionId]: { ...session, messages, updatedAt: now() },
        },
      };
    }),

  setCitations: (sessionId, msgId, citations) =>
    set((s) => {
      const session = s.sessions[sessionId];
      if (!session) return s;
      const messages = session.messages.map((m) => (m.id === msgId ? { ...m, citations } : m));
      return { sessions: { ...s.sessions, [sessionId]: { ...session, messages } } };
    }),

  reportCitationWrong: (sessionId, msgId, citationId) =>
    set((s) => {
      const session = s.sessions[sessionId];
      if (!session) return s;
      const messages = session.messages.map((m) => {
        if (m.id !== msgId || !m.citations) return m;
        return {
          ...m,
          citations: m.citations.map((c) =>
            c.id === citationId ? { ...c, reportedWrong: true } : c,
          ),
        };
      });
      return { sessions: { ...s.sessions, [sessionId]: { ...session, messages } } };
    }),

  toggleLike: (sessionId, msgId, kind) => {
    const session = get().sessions[sessionId];
    if (!session) return;
    const msg = session.messages.find((m) => m.id === msgId);
    if (!msg) return;

    const isRemoving = kind === 'like' ? msg.liked : msg.disliked;

    // Optimistic local update
    set((s) => {
      const sess = s.sessions[sessionId];
      if (!sess) return s;
      const messages = sess.messages.map((m) => {
        if (m.id !== msgId) return m;
        if (kind === 'like') return { ...m, liked: !m.liked, disliked: false };
        return { ...m, disliked: !m.disliked, liked: false };
      });
      return { sessions: { ...s.sessions, [sessionId]: { ...sess, messages } } };
    });

    // Sync to backend. Reactions must target the backend DB id — a freshly
    // streamed message carries it in `backendId`, while history messages use it
    // as their `id`. Local placeholder ids (e.g. "m_123_a") aren't real DB ids,
    // so skip the network call for those to avoid a 404.
    const remoteId = msg.backendId ?? msg.id;
    if (/^\d+$/.test(remoteId)) {
      if (isRemoving) {
        apiRequest(`/api/chat/messages/${remoteId}/react/`, { method: 'DELETE' }).catch(() => {});
      } else {
        apiRequest(`/api/chat/messages/${remoteId}/react/`, {
          method: 'POST',
          body: JSON.stringify({ reaction: kind }),
        }).catch(() => {});
      }
    }
  },

  setCaseId: (sessionId, caseId) =>
    set((s) => {
      const session = s.sessions[sessionId];
      if (!session) return s;
      return { sessions: { ...s.sessions, [sessionId]: { ...session, caseId } } };
    }),

  setSessionTitle: (sessionId, title) =>
    set((s) => {
      const session = s.sessions[sessionId];
      if (!session) return s;
      return { sessions: { ...s.sessions, [sessionId]: { ...session, title } } };
    }),

  loadBackendSessions: async () => {
    const data = await apiRequest<Array<{ id: string; summary: string | null; created_at: string; updated_at: string; last_message?: string; message_count?: number }>>(
      '/api/chat/sessions/',
    );
    set((s) => {
      const existingBackendUuids = new Set(Object.values(s.sessionBackendId));
      const newSessions = { ...s.sessions };
      const newBackendId = { ...s.sessionBackendId };

      for (const bs of data) {
        if (existingBackendUuids.has(bs.id)) continue;
        newSessions[bs.id] = {
          id: bs.id,
          title: bs.summary || 'Conversation',
          messages: [],
          createdAt: bs.created_at,
          updatedAt: bs.updated_at,
          lastMessagePreview: bs.last_message || undefined,
          messageCount: bs.message_count,
        };
        newBackendId[bs.id] = bs.id;
      }

      const newOrder = Object.keys(newSessions).sort(
        (a, b) => new Date(newSessions[b].updatedAt).getTime() - new Date(newSessions[a].updatedAt).getTime(),
      );
      return { sessions: newSessions, sessionBackendId: newBackendId, order: newOrder };
    });
  },

  loadSessionHistory: async (localId) => {
    const backendId = get().sessionBackendId[localId];
    if (!backendId) return;

    const data = await apiRequest<{
      session_id: string;
      summary: string | null;
      messages: Array<{
        id: number | string;
        role?: string;
        content: string;
        created_at: string;
        type?: 'chat' | 'call';
        status?: 'in_progress' | 'summarizing' | 'completed';
        ended_at?: string | null;
        duration_seconds?: number | null;
        summary?: string;
        key_topics?: string[];
        action_items?: string[];
        final_outcome?: string;
        attachments?: Array<{
          id: number;
          filename: string;
          mime_type: string;
          attachment_type: string;
          file_url: string | null;
          status: string;
        }>;
        transcripts?: Array<{
          id: number;
          role: 'user' | 'ai';
          content: string;
          created_at: string;
        }>;
      }>;
    }>(`/api/chat/sessions/${backendId}/history/`);

    const messages: ChatMessage[] = data.messages.map((m) => {
      if (m.type === 'call') {
        return {
          id: String(m.id),
          role: 'assistant' as const,
          content: '',
          createdAt: m.created_at,
          type: 'call' as const,
          callStatus: m.status ?? 'completed',
          callEndedAt: m.ended_at ?? null,
          callDurationSeconds: m.duration_seconds ?? null,
          callSummary: m.summary ?? '',
          callKeyTopics: m.key_topics ?? [],
          callActionItems: m.action_items ?? [],
          callFinalOutcome: m.final_outcome ?? '',
          callTranscripts: (m.transcripts ?? []).map((t) => ({
            id: String(t.id),
            role: t.role,
            content: t.content,
            createdAt: t.created_at,
          })),
        };
      }
      const imageAtt = (m.attachments ?? []).find((a) => a.attachment_type === 'image');
      const audioAtt = (m.attachments ?? []).find((a) => a.attachment_type === 'audio');
      return {
        id: String(m.id),
        role: (m.role ?? 'user') as 'user' | 'assistant',
        content: m.content,
        createdAt: m.created_at,
        type: 'chat' as const,
        imageUri: imageAtt?.file_url ?? undefined,
        audioUri: audioAtt?.file_url ?? undefined,
      };
    });

    set((s) => {
      const session = s.sessions[localId];
      if (!session) return s;
      return {
        sessions: {
          ...s.sessions,
          [localId]: { ...session, messages, title: data.summary || session.title },
        },
      };
    });
  },
}));
