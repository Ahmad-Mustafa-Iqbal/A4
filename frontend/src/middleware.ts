import { NextResponse, type NextRequest } from 'next/server';
import { ACCESS_COOKIE, REFRESH_COOKIE, verifyAccessToken } from '@/lib/auth';

const PROTECTED_PREFIXES = ['/dashboard', '/tickets', '/admin', '/forbidden'];
const GUEST_PAGES = ['/login', '/register'];

function isProtected(pathname: string): boolean {
  return PROTECTED_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

/**
 * Edge middleware:
 *  1. Requires a valid access-token cookie (or a refresh cookie) for app routes.
 *  2. Sends expired-access requests through /api/auth/refresh, which rotates tokens.
 *  3. Rewrites non-admin visits to /admin/* to the 403 page.
 *  4. Keeps signed-in users away from /login and /register.
 * The server pages repeat the role check, so hiding UI is never the only defence.
 */
export async function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const accessToken = req.cookies.get(ACCESS_COOKIE)?.value;
  const refreshToken = req.cookies.get(REFRESH_COOKIE)?.value;
  const session = await verifyAccessToken(accessToken);

  if (isProtected(pathname) && !session) {
    if (refreshToken) {
      const url = req.nextUrl.clone();
      url.pathname = '/api/auth/refresh';
      url.search = `?next=${encodeURIComponent(pathname + search)}`;
      return NextResponse.redirect(url);
    }
    const url = req.nextUrl.clone();
    url.pathname = '/login';
    url.search = `?next=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(url);
  }

  if (session && pathname.startsWith('/admin') && session.role !== 'admin') {
    const url = req.nextUrl.clone();
    url.pathname = '/forbidden';
    url.search = '';
    return NextResponse.rewrite(url);
  }

  if (session && GUEST_PAGES.includes(pathname)) {
    const url = req.nextUrl.clone();
    url.pathname = '/dashboard';
    url.search = '';
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/dashboard/:path*', '/tickets/:path*', '/admin/:path*', '/forbidden', '/login', '/register'],
};
