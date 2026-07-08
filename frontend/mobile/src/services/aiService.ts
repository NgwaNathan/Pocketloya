import type { Citation } from '@/types';
import { getAccessToken, WS_BASE } from '@/services/api';

export type AssistantTone = 'layman' | 'lawyer';

export function generateIdempotencyKey(): string {
  const hex = () => Math.floor(Math.random() * 0x10000).toString(16).padStart(4, '0');
  return `${hex()}${hex()}-${hex()}-${hex()}-${hex()}-${hex()}${hex()}${hex()}`;
}

const MAX_RETRIES = 2;
const RETRY_DELAY_MS = 1500;

interface StreamArgs {
  prompt: string;
  sessionId: string;
  language: 'en' | 'fr';
  tone: AssistantTone;
  attachmentIds?: number[];
  /** Reuse a prior key (on retry) so the backend dedupes / resumes billing. */
  idempotencyKey?: string;
  onToken: (token: string) => void;
  onComplete: (finalText: string, citations: Citation[], messageId?: string) => void;
  onError?: (err: Error) => void;
  signal?: AbortSignal;
}

/**
 * Streams an AI response over WebSocket using the real backend.
 * Every message is sent with an idempotency_key so the backend can
 * deduplicate retries and resume billing stages.
 */
export function streamAssistantResponse({
  prompt,
  sessionId,
  attachmentIds,
  idempotencyKey: providedKey,
  onToken,
  onComplete,
  onError,
  signal,
}: StreamArgs): { cancel: () => void } {
  let ws: WebSocket | null = null;
  let cancelled = false;
  let acc = '';
  let citations: Citation[] = [];
  // The backend DB id of the saved assistant message (arrives on sources/done).
  // Reactions must target this, not the client-generated placeholder id.
  let messageId: string | undefined;
  const idempotencyKey = providedKey ?? generateIdempotencyKey();

  const cancel = () => {
    cancelled = true;
    ws?.close();
    onError?.(new Error('cancelled'));
  };

  const attempt = (retry: number) => {
    if (cancelled) return;

    (async () => {
      const token = await getAccessToken();
      if (cancelled) return;

      const url = `${WS_BASE}/ws/ask/${token ? `?token=${token}` : ''}`;
      // Bind handlers to this attempt's own socket so a retried socket can't
      // have its events fire against a reassigned reference.
      const socket = new WebSocket(url);
      ws = socket;

      const detach = () => {
        socket.onopen = null;
        socket.onmessage = null;
        socket.onerror = null;
        socket.onclose = null;
      };

      const retryOrFail = (message: string) => {
        if (cancelled) return;
        detach();
        try { socket.close(); } catch {}
        if (retry < MAX_RETRIES) {
          acc = '';
          citations = [];
          messageId = undefined;
          setTimeout(() => attempt(retry + 1), RETRY_DELAY_MS);
        } else {
          onError?.(new Error(message));
        }
      };

      const sendPrompt = () => {
        if (cancelled) { socket.close(); return; }
        // Guard against the RN race where `open` fires before readyState
        // settles to OPEN, which makes send() throw INVALID_STATE_ERR.
        if (socket.readyState !== WebSocket.OPEN) {
          retryOrFail('WebSocket not ready');
          return;
        }
        try {
          socket.send(JSON.stringify({
            content: prompt,
            session_id: sessionId,
            idempotency_key: idempotencyKey,
            ...(attachmentIds?.length ? { attachment_ids: attachmentIds } : {}),
          }));
        } catch {
          retryOrFail('WebSocket send failed');
        }
      };

      socket.onopen = sendPrompt;

      socket.onmessage = (event) => {
        if (cancelled) return;
        let msg: {
          type: string;
          content?: string;
          sources?: BackendSource[];
          message?: string;
          message_id?: string | number;
        };
        try {
          msg = JSON.parse(event.data as string);
        } catch {
          return;
        }

        switch (msg.type) {
          case 'token':
            if (msg.content) {
              acc += msg.content;
              onToken(msg.content);
            }
            break;
          case 'sources':
            citations = (msg.sources ?? []).map(mapSource);
            if (msg.message_id != null) messageId = String(msg.message_id);
            break;
          case 'done':
            if (msg.message_id != null) messageId = String(msg.message_id);
            detach();
            socket.close();
            onComplete(acc, citations, messageId);
            break;
          case 'insufficient_lex':
            // Not retryable — user is out of LEX. Surface the backend message.
            detach();
            socket.close();
            onError?.(new Error(msg.message ?? 'You are out of LEX.'));
            break;
          case 'error':
            detach();
            socket.close();
            if (retry < MAX_RETRIES && !cancelled) {
              acc = '';
              citations = [];
              messageId = undefined;
              setTimeout(() => attempt(retry + 1), RETRY_DELAY_MS);
            } else {
              onError?.(new Error(msg.message ?? 'Stream error'));
            }
            break;
        }
      };

      socket.onerror = () => {
        retryOrFail('WebSocket error');
      };

      socket.onclose = () => {
        if (cancelled) return;
        // Normal close after done/error already detached this handler.
        // Unexpected close (no data received) triggers retry.
        if (!acc && retry < MAX_RETRIES) {
          setTimeout(() => attempt(retry + 1), RETRY_DELAY_MS);
        } else if (acc) {
          onComplete(acc, citations, messageId);
        }
      };
    })();
  };

  signal?.addEventListener('abort', cancel);
  attempt(0);
  return { cancel };
}

interface BackendSource {
  citation_label: string;
  source_document: string;
  section_number?: string | null;
  article_number?: string | null;
  score?: number;
  text?: string;
}

function mapSource(s: BackendSource, i: number): Citation {
  const label = s.citation_label?.trim() || undefined;

  // citation_label already embeds the document name + the full hierarchy, e.g.
  // "Penal Code, Part 1, Chapter 2, Section 5". Derive the reference portion
  // (everything after the document name) so the UI can show the complete tag
  // instead of just the article number.
  let reference: string | undefined;
  if (label && s.source_document && label.startsWith(s.source_document)) {
    reference = label.slice(s.source_document.length).replace(/^[\s,;.—-]+/, '').trim() || undefined;
  }
  if (!reference) {
    const bits = [
      s.section_number ? `Section ${s.section_number}` : null,
      s.article_number ? `Article ${s.article_number}` : null,
    ].filter(Boolean) as string[];
    reference = bits.join(', ') || s.article_number || s.section_number || undefined;
  }

  return {
    id: label ?? String(i),
    title: s.source_document || label || `Source ${i + 1}`,
    source: s.source_document,
    label,
    reference,
    article: s.article_number ?? s.section_number ?? undefined,
    excerpt: s.text ?? '',
  };
}

// ── Voice transcription (mock — no backend endpoint yet) ──────────────────────

export async function transcribeMockAudio(): Promise<string> {
  await new Promise((r) => setTimeout(r, 800));
  return 'A police officer stopped me on the road and is asking to search my phone. What are my rights?';
}

// ── Case summary (mock — backend generates this server-side via LLM) ──────────

export async function generateCaseSummaryMock(
  messages: { role: string; content: string }[],
): Promise<{ title: string; summary: string; category: string }> {
  await new Promise((r) => setTimeout(r, 1200));
  const userMsgs = messages.filter((m) => m.role === 'user').map((m) => m.content);
  const firstQ = userMsgs[0] ?? '';

  const title =
    firstQ.length > 60 ? firstQ.slice(0, 57) + '...' : firstQ || 'Legal consultation';

  const summary =
    userMsgs.length > 1 ? userMsgs.slice(0, 4).join('\n\n') : firstQ || 'No details provided.';

  const lower = userMsgs.join(' ').toLowerCase();
  let category = 'General';
  if (/landlord|rent|evict|tenant|lease|bail/.test(lower)) category = 'Real Estate';
  else if (/police|arrest|detain|checkpoint|custody/.test(lower)) category = 'Criminal Law';
  else if (/contract|agreement|clause|sign/.test(lower)) category = 'Contract Law';
  else if (/employ|fired|salary|boss|work/.test(lower)) category = 'Labor Law';
  else if (/family|divorce|child|custody|marriage/.test(lower)) category = 'Family Law';
  else if (/business|company|register|commerce/.test(lower)) category = 'Business Law';

  return { title, summary, category };
}

// ── Document Generation (mock) ────────────────────────────────────────────────

export async function generateDocumentMock(
  templateName: string,
  sections: Record<string, string>,
  language: 'en' | 'fr',
): Promise<string> {
  await new Promise((r) => setTimeout(r, 2000));

  const sectionEntries = Object.entries(sections)
    .filter(([, v]) => v.trim())
    .map(([key, val]) => `## ${key.charAt(0).toUpperCase() + key.slice(1)}\n\n${val}`)
    .join('\n\n---\n\n');

  const header =
    language === 'fr'
      ? `# ${templateName}\n\n*Document généré par PocketLoya AI — conforme au droit camerounais.*\n\n**Date:** ${new Date().toLocaleDateString('fr-FR')}\n\n---\n\n`
      : `# ${templateName}\n\n*Document generated by PocketLoya AI — compliant with Cameroonian law.*\n\n**Date:** ${new Date().toLocaleDateString()}\n\n---\n\n`;

  const footer =
    language === 'fr'
      ? '\n\n---\n\n*Ce document a été généré par intelligence artificielle et doit être revu par un avocat agréé avant signature.*\n\n**Signature du partie 1:** ________________________\n\n**Signature du partie 2:** ________________________'
      : '\n\n---\n\n*This document was generated by AI and should be reviewed by a licensed lawyer before signing.*\n\n**Party 1 Signature:** ________________________\n\n**Party 2 Signature:** ________________________';

  return header + sectionEntries + footer;
}

// ── Document Analysis (mock) ──────────────────────────────────────────────────

import type { AnalysisIssue, DocumentAnalysis } from '@/types';

export async function analyzeDocumentMock(
  fileName: string,
  fileUri: string,
): Promise<DocumentAnalysis> {
  await new Promise((r) => setTimeout(r, 2500));

  const issues: AnalysisIssue[] = [
    {
      id: 'i1',
      severity: 'critical',
      title: 'Missing termination clause',
      description:
        'The document does not specify conditions under which either party may terminate. Under Cameroonian law, contracts without clear termination terms may default to the Civil Code provisions.',
      legalBasis: 'Civil Code Art. 1134',
    },
    {
      id: 'i2',
      severity: 'warning',
      title: 'Ambiguous payment terms',
      description:
        'The payment schedule uses vague language ("as soon as possible"). Specify exact dates or triggers for payment.',
      legalBasis: 'OHADA Uniform Act on Commercial Law',
    },
    {
      id: 'i3',
      severity: 'info',
      title: 'Witness signature recommended',
      description:
        'While not legally required for all contracts, having witnesses adds enforceability before Cameroonian courts.',
    },
    {
      id: 'i4',
      severity: 'warning',
      title: 'No dispute resolution mechanism',
      description:
        'The document does not specify how disputes will be resolved (mediation, arbitration, or court jurisdiction).',
      legalBasis: 'OHADA Arbitration Act',
    },
  ];

  return {
    id: `analysis_${Date.now()}`,
    fileName,
    fileUri,
    status: 'done',
    summary:
      'This appears to be a commercial agreement. We found 1 critical issue and 2 warnings that should be addressed before signing.',
    issues,
    legalCompliance:
      'Partially compliant. The document follows the general structure expected under OHADA commercial law but is missing key protective clauses.',
    recommendations: [
      'Add a clear termination clause with notice periods',
      'Specify exact payment dates instead of vague terms',
      'Include a dispute resolution clause',
      'Have both parties sign in the presence of witnesses',
      'Consider having a licensed lawyer review before signing',
    ],
    createdAt: new Date().toISOString(),
  };
}

export async function analyzeSceneMock(): Promise<{ summary: string; citations: Citation[] }> {
  await new Promise((r) => setTimeout(r, 1500));
  return {
    summary:
      'The footage shows a stop at what appears to be a routine checkpoint. Under Cameroonian law, officers may verify identity but cannot search personal items (phone, bag) without your consent or a warrant — except in limited cases of in flagrante delicto.',
    citations: [],
  };
}
