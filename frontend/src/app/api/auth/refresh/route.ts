import { NextResponse, type NextRequest } from 'next/server';
import { REFRESH_COOKIE } from '@/lib/auth';
import { sanitizeNextPath } from '@/lib/redirect';
import { clearAuthCookies, refreshSession, setAuthCookies } from '@/lib/backend';

/**
 * Rotates an expired session. Middleware and server pages redirect here when the
 * short-lived access cookie is missing/expired but a refresh cookie is present.
 * On success we set fresh cookies and bounce back to the originally requested page.
 */
export async function GET(req: NextRequest) {
  const next = sanitizeNextPath(req.nextUrl.searchParams.get('next'));
  const refreshToken = req.cookies.get(REFRESH_COOKIE)?.value;

  if (refreshToken) {
    const tokens = await refreshSession(refreshToken);
    if (tokens) {
      const out = NextResponse.redirect(new URL(next, req.url));
      setAuthCookies(out, tokens);
      return out;
    }
  }

  const loginUrl = new URL('/login', req.url);
  loginUrl.searchParams.set('error', 'session_expired');
  loginUrl.searchParams.set('next', next);
  const out = NextResponse.redirect(loginUrl);
  clearAuthCookies(out);
  return out;
}
