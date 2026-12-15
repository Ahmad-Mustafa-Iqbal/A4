import { NextResponse, type NextRequest } from 'next/server';
import { ACCESS_COOKIE, REFRESH_COOKIE } from '@/lib/auth';
import {
  backendBaseUrl,
  clearAuthCookies,
  errorEnvelope,
  refreshSession,
  setAuthCookies,
  type AuthTokens,
} from '@/lib/backend';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ALLOWED_ROOTS = new Set(['tickets', 'stats', 'users', 'plans']);

async function proxy(req: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;

  if (!path?.length || !ALLOWED_ROOTS.has(path[0])) {
    return errorEnvelope('NOT_FOUND', 'This API route is not available through the BFF proxy.', 404);
  }

  const search = req.nextUrl.search;
  const targetUrl = `${backendBaseUrl()}/api/v1/${path.map(encodeURIComponent).join('/')}${search}`;
  const method = req.method.toUpperCase();
  const hasBody = method !== 'GET' && method !== 'HEAD';
  const rawBody = hasBody ? await req.text() : undefined;

  let accessToken = req.cookies.get(ACCESS_COOKIE)?.value ?? null;
  const refreshToken = req.cookies.get(REFRESH_COOKIE)?.value ?? null;
  let rotatedTokens: AuthTokens | null = null;

  const forward = async (token: string | null) => {
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    if (hasBody) headers['Content-Type'] = 'application/json';
    return fetch(targetUrl, {
      method,
      headers,
      body: hasBody ? rawBody : undefined,
      cache: 'no-store',
    });
  };

  try {
    let upstream = await forward(accessToken);
    let refreshed = false;

    // Access cookie expired or rotated? Refresh once and replay the request transparently.
    if (upstream.status === 401 && refreshToken) {
      rotatedTokens = await refreshSession(refreshToken);
      refreshed = true;
      if (rotatedTokens) {
        accessToken = rotatedTokens.accessToken;
        upstream = await forward(accessToken);
      }
    }

    const text = await upstream.text();
    const out = new NextResponse(text, {
      status: upstream.status,
      headers: {
        'Content-Type': upstream.headers.get('content-type') || 'application/json',
        'Cache-Control': 'no-store',
      },
    });

    if (rotatedTokens) {
      setAuthCookies(out, rotatedTokens);
    } else if (refreshed && upstream.status === 401) {
      clearAuthCookies(out);
    }

    return out;
  } catch {
    return errorEnvelope('API_UNAVAILABLE', 'The DeskFlow API is unreachable. Please try again shortly.', 503);
  }
}

export const GET = proxy;
export const POST = proxy;
export const PATCH = proxy;
export const DELETE = proxy;
export const PUT = proxy;
