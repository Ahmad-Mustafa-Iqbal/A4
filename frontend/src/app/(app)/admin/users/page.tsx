import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Forbidden403 } from '@/components/forbidden-403';
import { AdminUsersClient } from '@/components/admin/admin-users-client';
import { getSession } from '@/lib/auth';
import { serverGet } from '@/lib/server-api';
import type { ApiUser } from '@/lib/types';

export const metadata: Metadata = {
  title: 'Users & roles',
};

/**
 * Admin-only user management page. The role check happens here on the server
 * (in addition to middleware and the backend's requireRole('admin')), so a
 * non-admin gets a 403 panel even if they navigate directly to /admin/users.
 * The user list is fetched on the server and hydrated into TanStack Query.
 */
export default async function AdminUsersPage() {
  const session = await getSession();
  if (!session) redirect('/login');

  const refreshUrl = `/api/auth/refresh?next=${encodeURIComponent('/admin/users')}`;

  if (session.role !== 'admin') {
    return (
      <Forbidden403
        title="Admin access required"
        message="Only workspace admins can view and manage team members. Your role does not include user management."
      />
    );
  }

  const result = await serverGet<ApiUser[]>('/users');

  if (result.status === 401) {
    redirect(refreshUrl);
  }
  if (result.status === 403) {
    return (
      <Forbidden403
        title="Admin access required"
        message="The DeskFlow API rejected this request because your account is not a workspace admin."
      />
    );
  }
  if (!result.ok) {
    throw new Error(`Unable to load users: ${result.error.message}`);
  }

  return <AdminUsersClient initialUsers={result.data} session={session} />;
}
