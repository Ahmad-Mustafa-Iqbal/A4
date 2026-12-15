import 'server-only';
import { NextResponse } from 'next/server';
import {
  ACCESS_COOKIE,
  ACCESS_MAX_AGE_SECONDS,
  REFRESH_COOKIE,
  REFRESH_MAX_AGE_SECONDS,
  authCookieOptions,
} from './auth';
import type { ApiErrorPayload } from './types';

export interface BackendEnvelope<T = unknown> {
  success: boolean;
  data?: T;
  error?: ApiErrorPayload;
  message?: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export function backendBaseUrl(): string {
  return (process.env.BACKEND_URL || 'http://127.0.0.1:3000').replace(/\/+$/, '');
}

/** Server-to-server request to the DeskFlow API. Tokens never leave the Next.js server. */
export async function backendRequest(
  path: string,
  options: { method?: string; token?: string | null; body?: unknown } = {}
): Promise<Response> {
  const { method = 'GET', token, body } = options;
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  return fetch(`${backendBaseUrl()}/api/v1${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: 'no-store',
  });
}

export async function readEnvelope<T = unknown>(res: Response): Promise<BackendEnvelope<T>> {
  try {
    return (await res.json()) as BackendEnvelope<T>;
  } catch {
    return {
      success: false,
      error: {
        code: 'INVALID_API_RESPONSE',
        message: 'The DeskFlow API returned an unreadable response.',
      },
    };
  }
}

export function errorEnvelope(code: string, message: string, status = 500): NextResponse {
  return NextResponse.json({ success: false, error: { code, message } }, { status });
}

export function setAuthCookies(response: NextResponse, tokens: AuthTokens): void {
  response.cookies.set(ACCESS_COOKIE, tokens.accessToken, authCookieOptions(ACCESS_MAX_AGE_SECONDS));
  response.cookies.set(REFRESH_COOKIE, tokens.refreshToken, authCookieOptions(REFRESH_MAX_AGE_SECONDS));
}

export function clearAuthCookies(response: NextResponse): void {
  response.cookies.set(ACCESS_COOKIE, '', authCookieOptions(0));
  response.cookies.set(REFRESH_COOKIE, '', authCookieOptions(0));
}

/** Rotate the refresh token pair. The backend revokes the presented refresh token on success. */
export async function refreshSession(refreshToken: string): Promise<AuthTokens | null> {
  try {
    const res = await backendRequest('/auth/refresh', {
      method: 'POST',
      body: { refreshToken },
    });
    const json = await readEnvelope<{ accessToken: string; refreshToken: string }>(res);
    if (!res.ok || !json.success || !json.data?.accessToken || !json.data?.refreshToken) {
      return null;
    }
    return { accessToken: json.data.accessToken, refreshToken: json.data.refreshToken };
  } catch {
    return null;
  }
}
