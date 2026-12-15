import type { ApiErrorPayload } from './types';

export class ApiClientError extends Error {
  status: number;
  code: string;
  details?: ApiErrorPayload['details'];

  constructor(message: string, status: number, code = 'API_ERROR', details?: ApiErrorPayload['details']) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

/**
 * Browser-side fetch wrapper. All requests go to the same-origin BFF proxy
 * (/api/backend/...), which attaches the httpOnly access cookie server-side.
 * No access or refresh token is ever readable by client JavaScript.
 */
export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...(init.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
  };
  if (init.headers) {
    Object.assign(headers, init.headers as Record<string, string>);
  }

  let res: Response;
  try {
    res = await fetch(`/api/backend${path}`, {
      ...init,
      headers,
      credentials: 'same-origin',
    });
  } catch {
    throw new ApiClientError('Unable to reach DeskFlow. Check your connection and try again.', 0, 'NETWORK_ERROR');
  }

  const json = (await res.json().catch(() => null)) as
    | { success: true; data: T }
    | { success: false; error?: ApiErrorPayload }
    | null;

  if (!res.ok || !json || !json.success) {
    const error = json && !json.success ? json.error : undefined;
    const message = error?.message || `Request failed with status ${res.status}`;
    if (res.status === 401 && typeof window !== 'undefined') {
      const next = encodeURIComponent(window.location.pathname + window.location.search);
      window.location.assign(`/login?error=session_expired&next=${next}`);
    }
    throw new ApiClientError(message, res.status, error?.code, error?.details);
  }

  return json.data;
}
