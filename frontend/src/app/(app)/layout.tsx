import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import { AppShell } from '@/components/app-shell';
import { getSession } from '@/lib/auth';

/**
 * Authenticated layout. The session is verified on the server from the
 * httpOnly access cookie; unauthenticated visitors are redirected to /login.
 * Pages underneath are built per request because they depend on cookies.
 */
export default async function AppLayout({ children }: { children: ReactNode }) {
  const session = await getSession();
  if (!session) {
    redirect('/login');
  }

  return <AppShell session={session}>{children}</AppShell>;
}
