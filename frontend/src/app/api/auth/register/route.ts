import { NextResponse, type NextRequest } from 'next/server';
import { registerSchema } from '@/lib/validation';
import { backendRequest, errorEnvelope, readEnvelope, setAuthCookies } from '@/lib/backend';
import type { AuthTokens } from '@/lib/backend';
import type { ApiUser } from '@/lib/types';

interface RegisterResponse extends AuthTokens {
  tenant: { id: string; name: string; slug: string };
  user: ApiUser;
}

/** BFF company registration: creates the tenant + admin, then sets httpOnly cookies. */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    const details = parsed.error.issues.map((issue) => ({
      path: issue.path.join('.'),
      message: issue.message,
    }));
    return NextResponse.json(
      { success: false, error: { code: 'VALIDATION_ERROR', message: 'Please check the form.', details } },
      { status: 400 }
    );
  }

  const { companyName, adminName, email, password } = parsed.data;

  try {
    const res = await backendRequest('/auth/register', {
      method: 'POST',
      body: { companyName, adminName, email, password },
    });
    const json = await readEnvelope<RegisterResponse>(res);

    if (!res.ok || !json.success || !json.data) {
      return NextResponse.json(
        { success: false, error: json.error ?? { code: 'REGISTER_FAILED', message: 'Unable to create workspace' } },
        { status: res.status }
      );
    }

    const out = NextResponse.json(
      { success: true, data: { user: json.data.user, tenant: json.data.tenant } },
      { status: 201 }
    );
    setAuthCookies(out, {
      accessToken: json.data.accessToken,
      refreshToken: json.data.refreshToken,
    });
    return out;
  } catch {
    return errorEnvelope('API_UNAVAILABLE', 'The DeskFlow API is unreachable. Please try again.', 503);
  }
}
