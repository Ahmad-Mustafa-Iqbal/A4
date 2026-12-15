import { cookies } from 'next/headers';
import { jwtVerify } from 'jose/jwt/verify';
import type { Role, SessionUser } from './types';

export const ACCESS_COOKIE = 'df_access';
export const REFRESH_COOKIE = 'df_refresh';

export const ACCESS_MAX_AGE_SECONDS = 15 * 60;
export const REFRESH_MAX_AGE_SECONDS = 7 * 24 * 60 * 60;

function accessSecret(): Uint8Array {
  const value =
    process.env.JWT_ACCESS_SECRET ||
    process.env.JWT_ACCESS_TOKEN_SECRET ||
    'deskflow_access_secret_change_in_prod';
  return new TextEncoder().encode(value);
}

/**
 * Verifies the short-lived access JWT issued by the backend. Runs in middleware
 * (Edge) and in server components/route handlers; the browser never sees the token.
 */
export async function verifyAccessToken(token: string | undefined | null): Promise<SessionUser | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, accessSecret(), { algorithms: ['HS256'] });
    if (!payload.userId || !payload.tenantId || !payload.role) return null;
    return {
      userId: String(payload.userId),
      tenantId: String(payload.tenantId),
      role: payload.role as Role,
      email: String(payload.email ?? ''),
      name: String(payload.name ?? ''),
    };
  } catch {
    return null;
  }
}

/** Reads and verifies the access cookie on the server. */
export async function getSession(): Promise<SessionUser | null> {
  const store = await cookies();
  return verifyAccessToken(store.get(ACCESS_COOKIE)?.value);
}

export function authCookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge,
  };
}
