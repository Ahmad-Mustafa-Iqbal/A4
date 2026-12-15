import { NextResponse, type NextRequest } from 'next/server';
import { loginSchema } from '@/lib/validation';
import { backendRequest, errorEnvelope, readEnvelope, setAuthCookies } from '@/lib/backend';
import type { AuthTokens } from '@/lib/backend';
import type { ApiUser } from '@/lib/types';

/**
 * BFF login: validates input, calls the backend, stores both JWTs in httpOnly
 * cookies and returns only the safe user profile to the browser.
 */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return errorEnvelope('VALIDATION_ERROR', parsed.error.issues[0]?.message || 'Invalid login details', 400);
  }

  try {
    const res = await backendRequest('/auth/login', { method: 'POST', body: parsed.data });
    const json = await readEnvelope<AuthTokens & { user: ApiUser }>(res);

    if (!res.ok || !json.success || !json.data) {
      return NextResponse.json(
        { success: false, error: json.error ?? { code: 'LOGIN_FAILED', message: 'Unable to sign in' } },
        { status: res.status }
      );
    }

    const out = NextResponse.json({ success: true, data: { user: json.data.user } });
    setAuthCookies(out, {
      accessToken: json.data.accessToken,
      refreshToken: json.data.refreshToken,
    });
    return out;
  } catch {
    return errorEnvelope('API_UNAVAILABLE', 'The DeskFlow API is unreachable. Please try again.', 503);
  }
}
