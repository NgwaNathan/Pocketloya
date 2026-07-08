/**
 * Backend voice integration.
 * Voices live in the `voices` Django app — public (system) voices plus the
 * user's own cloned voices. Each voice exposes a presigned `sample_url` that
 * can be played directly from S3.
 *
 *   GET    /api/voices/                — list public + own voices
 *   POST   /api/voices/upload-url/     — presigned S3 POST for a sample
 *   POST   /api/voices/confirm/        — confirm upload + clone via ElevenLabs
 *   PATCH  /api/voices/<id>/           — rename / edit one of your voices
 *   DELETE /api/voices/<id>/           — delete one of your voices
 *   POST   /api/voices/preferred/      — set / clear preferred voice
 */
import { apiRequest } from './api';

export type VoiceLanguage = 'en' | 'fr';

export interface BackendVoice {
  id: string;
  name: string;
  label: string;
  language: VoiceLanguage;
  is_public: boolean;
  status: 'pending' | 'ready' | 'failed';
  sample_url: string | null;
  created_at: string;
}

interface VoiceUploadUrl {
  voice_id: string;
  url: string;
  fields: Record<string, string>;
}

export interface CloneScript {
  language: VoiceLanguage;
  /** ISO country code the script is scoped to, or null for the default. */
  country: string | null;
  /** Passage the user reads aloud to clone their voice. */
  text: string;
  /** Whether the user already has a cloned voice in this language. */
  has_recording: boolean;
}

/**
 * Fetch the "read this aloud" passage for the given language. The backend
 * resolves it by the user's country + language, and reports whether the user
 * still needs to record a voice for that language.
 */
export function fetchCloneScript(language?: VoiceLanguage): Promise<CloneScript> {
  const qs = language ? `?language=${encodeURIComponent(language)}` : '';
  return apiRequest<CloneScript>(`/api/voices/clone-script/${qs}`);
}

/**
 * List voices. Pass a language to only get voices that speak it (system
 * voices for that language + the user's own voices in that language), so
 * playback matches the user's current app language.
 */
export function fetchVoices(language?: VoiceLanguage): Promise<BackendVoice[]> {
  const qs = language ? `?language=${encodeURIComponent(language)}` : '';
  return apiRequest<BackendVoice[]>(`/api/voices/${qs}`);
}

export function renameVoice(
  voiceId: string,
  data: { name?: string; label?: string },
): Promise<BackendVoice> {
  return apiRequest<BackendVoice>(`/api/voices/${voiceId}/`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export function deleteVoice(voiceId: string): Promise<void> {
  return apiRequest<void>(`/api/voices/${voiceId}/`, { method: 'DELETE' });
}

export function setPreferredVoice(voiceId: string | null): Promise<{ preferred_voice: string | null }> {
  return apiRequest<{ preferred_voice: string | null }>('/api/voices/preferred/', {
    method: 'POST',
    body: JSON.stringify({ voice_id: voiceId }),
  });
}

/**
 * Full clone flow for an in-app recording:
 *   1. ask the backend for a presigned S3 POST
 *   2. upload the recorded audio straight to S3
 *   3. confirm — the backend clones the sample via ElevenLabs
 * Returns the ready BackendVoice. Recordings are m4a (audio/mp4).
 */
export async function uploadAndCloneVoice(
  uri: string,
  name: string,
  language: VoiceLanguage = 'en',
  contentType = 'audio/mp4',
  filename = 'voice_sample.m4a',
): Promise<BackendVoice> {
  // Step 1 — presigned upload (authenticated)
  const presigned = await apiRequest<VoiceUploadUrl>('/api/voices/upload-url/', {
    method: 'POST',
    body: JSON.stringify({ name, filename, content_type: contentType, language }),
  });

  // Step 2 — upload directly to S3 via presigned POST (no auth header).
  // Do NOT set Content-Type — let RN compute the multipart boundary.
  const form = new FormData();
  for (const [k, v] of Object.entries(presigned.fields)) {
    form.append(k, v);
  }
  form.append('file', { uri, type: contentType, name: filename } as unknown as Blob);
  const s3Res = await fetch(presigned.url, {
    method: 'POST',
    body: form,
    headers: { Accept: 'application/xml' },
  });
  if (!s3Res.ok && s3Res.status !== 204) {
    const body = await s3Res.text().catch(() => '');
    throw new Error(`S3 upload failed: ${s3Res.status} ${body.slice(0, 200)}`);
  }

  // Step 3 — confirm + clone
  return apiRequest<BackendVoice>('/api/voices/confirm/', {
    method: 'POST',
    body: JSON.stringify({ voice_id: presigned.voice_id }),
  });
}
