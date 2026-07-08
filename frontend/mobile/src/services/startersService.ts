/**
 * Conversation starters — personalised legal prompts the backend suggests for
 * a new chat, ranked by the user's profile (life situations, interests,
 * occupation) and language. Replaces the static suggested-prompt list.
 *
 *   GET /api/starters/?language=en   — up to 4 starters for the user
 */
import { apiRequest } from './api';

export interface ConversationStarter {
  id: number;
  text: string;
}

export function fetchStarters(language?: string): Promise<ConversationStarter[]> {
  const qs = language ? `?language=${encodeURIComponent(language)}` : '';
  return apiRequest<ConversationStarter[]>(`/api/starters/${qs}`);
}
