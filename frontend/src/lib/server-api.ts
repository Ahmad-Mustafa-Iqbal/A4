import 'server-only';
import { cookies } from 'next/headers';
import { ACCESS_COOKIE } from './auth';
import { backendRequest, readEnvelope } from './backend';
import type { ApiErrorPayload } from './types';

export type ServerApiResult<T> =
  | { ok: true; status: number; data: T }
  | { ok: false; status: number; error: ApiErrorPayload };

export async function getServerAccessToken(): Promise<string | null> {
  const store = await cookies();
  return store.get(ACCESS_COOKIE)?.value ?? null;
}

/** Authenticated server-component GET. Returns a typed result instead of throwing. */
export async function serverGet<T>(path: string): Promise<ServerApiResult<T>> {
  const token = await getServerAccessToken();
  if (!token) {
    return {
      ok: false,
      status: 401,
      error: { code: 'UNAUTHORIZED', message: 'Authentication required' },
    };
  }

  try {
    const res = await backendRequest(path, { token });
    const json = await readEnvelope<T>(res);
    if (res.ok && json.success && json.data !== undefined) {
      return { ok: true, status: res.status, data: json.data };
    }
    return {
      ok: false,
      status: res.status,
      error: json.error ?? { code: 'API_ERROR', message: 'The API request failed.' },
    };
  } catch {
    return {
      ok: false,
      status: 503,
      error: {
        code: 'API_UNAVAILABLE',
        message: 'The DeskFlow API is currently unreachable. Please try again shortly.',
      },
    };
  }
}
