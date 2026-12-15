import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';

/** Returns the verified session derived from the httpOnly cookie (never the raw token). */
export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json(
      { success: false, error: { code: 'UNAUTHORIZED', message: 'No active session' } },
      { status: 401 }
    );
  }
  return NextResponse.json({ success: true, data: { user: session } });
}
