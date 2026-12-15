import { NextResponse, type NextRequest } from 'next/server';
import { REFRESH_COOKIE } from '@/lib/auth';
import { backendRequest, clearAuthCookies } from '@/lib/backend';

/** Revokes the refresh token with the backend, then clears both httpOnly cookies. */
export async function POST(req: NextRequest) {
  const refreshToken = req.cookies.get(REFRESH_COOKIE)?.value;

  if (refreshToken) {
    try {
      await backendRequest('/auth/logout', { method: 'POST', body: { refreshToken } });
    } catch {
      // Even when the API is unreachable, the local cookies are still cleared.
    }
  }

  const out = NextResponse.json({ success: true, data: { loggedOut: true } });
  clearAuthCookies(out);
  return out;
}
