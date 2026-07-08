import { create } from 'zustand';
import type { Case, CaseStatus, CaseUrgency } from '@/types';
import { apiRequest } from '@/services/api';

interface CaseState {
  cases: Record<string, Case>;
  order: string[];
  /**
   * Create a case on the backend.
   * `backendSessionId` is the backend UUID from chatStore.ensureBackendSession().
   * Returns the new case's local/backend ID.
   */
  createCase: (input: {
    backendSessionId: string;
    urgency: CaseUrgency;
    budgetXaf?: number;
    caseDetails?: boolean;
    fromChatId?: string;
  }) => Promise<string>;
  setStatus: (id: string, status: CaseStatus) => void;
}

interface BackendCase {
  id: string;
  description: string;
  urgency: string;
  budget: string;
  status: string;
  case_details: boolean;
  session_id: string | null;
  created_at: string;
  updated_at: string;
}

function mapBackendCase(c: BackendCase, fromChatId?: string): Case {
  return {
    id: c.id,
    title: c.description.split('\n')[0]?.slice(0, 80) || 'Legal case',
    summary: c.description,
    category: 'General',
    urgency: c.urgency as CaseUrgency,
    status: c.status as CaseStatus,
    budgetXaf: c.budget ? Math.round(parseFloat(c.budget)) : undefined,
    createdAt: c.created_at,
    fromChatId,
    shareChatWithLawyer: c.case_details,
    interestedLawyerIds: [],
  };
}

export const useCaseStore = create<CaseState>((set) => ({
  cases: {},
  order: [],

  createCase: async ({ backendSessionId, urgency, budgetXaf, caseDetails, fromChatId }) => {
    const data = await apiRequest<BackendCase>('/api/cases/', {
      method: 'POST',
      body: JSON.stringify({
        session_id: backendSessionId,
        urgency,
        budget: budgetXaf ?? 0,
        case_details: caseDetails ?? false,
      }),
    });
    const newCase = mapBackendCase(data, fromChatId);
    set((s) => ({
      cases: { ...s.cases, [newCase.id]: newCase },
      order: [newCase.id, ...s.order],
    }));
    return newCase.id;
  },

  setStatus: (id, status) =>
    set((s) => {
      const c = s.cases[id];
      if (!c) return s;
      return { cases: { ...s.cases, [id]: { ...c, status } } };
    }),
}));
