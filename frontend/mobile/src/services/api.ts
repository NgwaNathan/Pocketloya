import * as SecureStore from "expo-secure-store";

export const API_BASE =
  process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:8000";
export const WS_BASE = process.env.EXPO_PUBLIC_WS_URL ?? "ws://localhost:8000";

const ACCESS_KEY = "pocketloya_access";
const REFRESH_KEY = "pocketloya_refresh";

export async function saveTokens(access: string, refresh: string) {
  await Promise.all([
    SecureStore.setItemAsync(ACCESS_KEY, access),
    SecureStore.setItemAsync(REFRESH_KEY, refresh),
  ]);
}

export async function clearTokens() {
  await Promise.all([
    SecureStore.deleteItemAsync(ACCESS_KEY),
    SecureStore.deleteItemAsync(REFRESH_KEY),
  ]);
}

export async function getAccessToken(): Promise<string | null> {
  return SecureStore.getItemAsync(ACCESS_KEY);
}

async function tryRefresh(): Promise<string | null> {
  const refresh = await SecureStore.getItemAsync(REFRESH_KEY);
  if (!refresh) return null;
  try {
    const res = await fetch(`${API_BASE}/api/auth/token/refresh/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { access: string };
    await SecureStore.setItemAsync(ACCESS_KEY, data.access);
    return data.access;
  } catch {
    return null;
  }
}

export class ApiError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export async function apiRequest<T = unknown>(
  path: string,
  init: RequestInit = {},
  retry = true,
): Promise<T> {
  const token = await SecureStore.getItemAsync(ACCESS_KEY);
  console.log("token", token);
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(init.headers as Record<string, string> | undefined),
  };
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, { ...init, headers });

  if (res.status === 401 && retry) {
    const fresh = await tryRefresh();
    if (fresh) return apiRequest<T>(path, init, false);
    throw new ApiError(401, "Session expired. Please log in again.");
  }

  if (!res.ok) {
    let msg = `Error ${res.status}`;
    try {
      const body = (await res.json()) as Record<string, unknown>;
      if (typeof body.detail === "string") {
        msg = body.detail;
      } else {
        // DRF field-level validation errors: { field: ["msg", ...], ... }
        const first = Object.values(body).find((v) => v);
        if (Array.isArray(first) && typeof first[0] === "string")
          msg = first[0];
        else if (typeof first === "string") msg = first;
      }
    } catch {}
    throw new ApiError(res.status, msg);
  }

  if (res.status === 204) return undefined as unknown as T;
  return res.json() as Promise<T>;
}

interface PresignedUpload {
  attachment_id: number;
  url: string;
  fields: Record<string, string>;
}

/**
 * Full attachment upload flow:
 * 1. Request a presigned S3 POST from the backend
 * 2. Upload the file directly to S3
 * 3. Confirm the upload with the backend
 * Returns the attachment_id to pass in the WebSocket message.
 */
export async function uploadAttachment(
  uri: string,
  mimeType: string,
  filename: string,
): Promise<number> {
  // Step 1 — get presigned URL (uses apiRequest for auth + token refresh)
  const { uploads } = await apiRequest<{ uploads: PresignedUpload[] }>(
    "/api/chat/attachments/upload-url/",
    {
      method: "POST",
      body: JSON.stringify({ files: [{ content_type: mimeType, filename }] }),
    },
  );
  const upload = uploads[0];

  // Step 2 — upload directly to S3 via presigned POST (no auth header).
  // S3 presigned POST requires all policy fields in exact order, with 'file' last.
  // Do NOT set Content-Type header — let RN compute the multipart boundary.
  const form = new FormData();
  for (const [k, v] of Object.entries(upload.fields)) {
    form.append(k, v);
  }
  form.append("file", {
    uri,
    type: mimeType,
    name: filename,
  } as unknown as Blob);
  const s3Res = await fetch(upload.url, {
    method: "POST",
    body: form,
    headers: { Accept: "application/xml" },
  });
  if (!s3Res.ok && s3Res.status !== 204) {
    const body = await s3Res.text().catch(() => "");
    throw new Error(`S3 upload failed: ${s3Res.status} ${body.slice(0, 200)}`);
  }

  // Step 3 — confirm with backend (uses apiRequest for auth + token refresh)
  await apiRequest("/api/chat/attachments/confirm/", {
    method: "POST",
    body: JSON.stringify({ attachment_ids: [upload.attachment_id] }),
  });

  return upload.attachment_id;
}

export interface CallToken {
  room_name: string;
  server_url: string;
  participant_token: string;
}

export async function initiateCall(sessionId: string): Promise<CallToken> {
  return apiRequest<CallToken>("/api/calls/initiate/", {
    method: "POST",
    body: JSON.stringify({ session_id: sessionId }),
  });
}
