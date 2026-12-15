'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, Crown, Headset, LifeBuoy, Loader2, ShieldCheck, UserRound } from 'lucide-react';
import { LivePill } from '@/components/live-pill';
import { useToast } from '@/components/toast';
import { useUsers } from '@/hooks/use-users';
import { ApiClientError, apiFetch } from '@/lib/api-client';
import { cn, formatDate, getInitials, ROLE_META, ROLES } from '@/lib/format';
import type { ApiUser, Role, SessionUser } from '@/lib/types';

const ROLE_SUMMARY: Array<{
  role: Role;
  icon: typeof Crown;
  accent: string;
  description: string;
}> = [
  {
    role: 'admin',
    icon: Crown,
    accent: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-300',
    description: 'Full access, including this page',
  },
  {
    role: 'agent',
    icon: Headset,
    accent: 'bg-teal-50 text-teal-600 dark:bg-teal-500/10 dark:text-teal-300',
    description: 'Works every ticket in the workspace',
  },
  {
    role: 'customer',
    icon: LifeBuoy,
    accent: 'bg-orange-50 text-orange-600 dark:bg-orange-500/10 dark:text-orange-300',
    description: 'Sees only tickets they created',
  },
];

const selectClass =
  'block w-full appearance-none rounded-xl border border-slate-300 bg-white py-2 pl-3 pr-9 text-sm font-semibold text-slate-800 shadow-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/30 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400 dark:border-slate-700 dark:bg-slate-950/50 dark:text-slate-100 dark:disabled:bg-slate-900';

interface RoleChangeVars {
  userId: string;
  role: Role;
}

/**
 * Admin user management. The initial list is server-rendered; role changes go
 * through PATCH /api/v1/users/:id/role via the BFF proxy. Each change is
 * optimistic: the select and summary counts move immediately, and roll back
 * with an inline error if the API rejects the request.
 */
export function AdminUsersClient({
  initialUsers,
  session,
}: {
  initialUsers: ApiUser[];
  session: SessionUser;
}) {
  const toast = useToast();
  const queryClient = useQueryClient();
  const { data: users = [], isFetching } = useUsers(initialUsers);
  const [rowError, setRowError] = useState<{ userId: string; message: string } | null>(null);

  const roleMutation = useMutation<ApiUser, Error, RoleChangeVars, { previous: ApiUser[] | undefined }>({
    mutationFn: ({ userId, role }) =>
      apiFetch<ApiUser>(`/users/${userId}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role }),
      }),
    onMutate: async ({ userId, role }) => {
      setRowError(null);
      await queryClient.cancelQueries({ queryKey: ['users'] });
      const previous = queryClient.getQueryData<ApiUser[]>(['users']);
      queryClient.setQueryData<ApiUser[]>(['users'], (old) =>
        old?.map((user) => (user._id === userId ? { ...user, role } : user))
      );
      return { previous };
    },
    onError: (error, variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData<ApiUser[]>(['users'], context.previous);
      }
      const message =
        error instanceof ApiClientError
          ? error.message
          : 'The role could not be updated. Please try again.';
      setRowError({ userId: variables.userId, message });
      toast.error('Role change rolled back', message);
    },
    onSuccess: (updated, variables) => {
      queryClient.setQueryData<ApiUser[]>(['users'], (old) =>
        old?.map((user) => (user._id === updated._id ? updated : user))
      );
      const roleLabel = ROLE_META[updated.role].label;
      setRowError(null);
      toast.success(
        `${updated.name} is now ${/^[aeiou]/i.test(roleLabel) ? 'an' : 'a'} ${roleLabel}`,
        'Saved to the workspace. It applies when they next sign in or refresh their session.'
      );
      void variables;
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ['users'] });
    },
  });

  const counts = ROLES.reduce<Record<Role, number>>(
    (totals, role) => ({ ...totals, [role]: users.filter((user) => user.role === role).length }),
    { admin: 0, agent: 0, customer: 0 }
  );

  const pendingUserId = roleMutation.isPending ? roleMutation.variables?.userId : null;
  const pendingRole = roleMutation.isPending ? roleMutation.variables?.role : null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Workspace administration</p>
            <LivePill />
            {isFetching && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 dark:text-indigo-400">
                <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                Syncing…
              </span>
            )}
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl dark:text-white">
            Users &amp; roles
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600 dark:text-slate-300">
            Everyone in your workspace and what they can do. Pick a new role to change it right away —
            the API only accepts this from admins.
          </p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200">
          <UsersIcon />
          {users.length} {users.length === 1 ? 'member' : 'members'}
        </span>
      </div>

      {/* Role summary */}
      <section aria-label="Role summary" className="grid gap-4 sm:grid-cols-3">
        {ROLE_SUMMARY.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.role}
              className="flex items-start gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              <span className={cn('grid h-10 w-10 shrink-0 place-items-center rounded-xl', item.accent)}>
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-2xl font-bold leading-none tracking-tight text-slate-950 dark:text-white">
                  {counts[item.role]}
                </p>
                <p className="mt-1.5 text-sm font-semibold text-slate-800 dark:text-slate-200">
                  {ROLE_META[item.role].label}
                  {counts[item.role] === 1 ? '' : 's'}
                </p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{item.description}</p>
              </div>
            </div>
          );
        })}
      </section>

      {/* Users list */}
      <section
        aria-labelledby="users-heading"
        className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <h2 id="users-heading" className="text-base font-semibold text-slate-900 dark:text-white">
            Team members
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">Sorted by newest first</span>
        </div>

        <div className="hidden grid-cols-[1fr_200px_130px] gap-4 border-b border-slate-100 bg-slate-50/70 px-5 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 md:grid dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-400">
          <span>Member</span>
          <span>Role</span>
          <span>Joined</span>
        </div>

        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
          {users.map((user) => {
            const isSelf = user._id === session.userId;
            const isPendingRow = pendingUserId === user._id;
            const displayRole = isPendingRow && pendingRole ? pendingRole : user.role;
            const errorForRow = rowError?.userId === user._id ? rowError.message : null;
            const selectId = `role-${user._id}`;

            return (
              <li
                key={user._id}
                className="grid gap-3 px-5 py-4 transition-colors md:grid-cols-[1fr_200px_130px] md:items-center md:gap-4"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className={cn(
                      'grid h-10 w-10 shrink-0 place-items-center rounded-full text-sm font-bold text-white shadow-sm',
                      user.role === 'admin'
                        ? 'bg-gradient-to-br from-indigo-500 to-violet-600'
                        : user.role === 'agent'
                          ? 'bg-gradient-to-br from-teal-500 to-emerald-600'
                          : 'bg-gradient-to-br from-orange-500 to-amber-500'
                    )}
                  >
                    {getInitials(user.name)}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                        {user.name}
                      </p>
                      {isSelf && (
                        <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                          You
                        </span>
                      )}
                      <span
                        className={cn(
                          'rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ring-1 ring-inset md:hidden',
                          ROLE_META[displayRole].badge
                        )}
                      >
                        {ROLE_META[displayRole].label}
                      </span>
                    </div>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">{user.email}</p>
                  </div>
                </div>

                <div>
                  <label htmlFor={selectId} className="sr-only">
                    Role for {user.name}
                  </label>
                  <div className="relative">
                    <select
                      id={selectId}
                      value={displayRole}
                      disabled={isSelf || isPendingRow}
                      onChange={(event) => {
                        const nextRole = event.target.value as Role;
                        if (nextRole === user.role) return;
                        roleMutation.mutate({ userId: user._id, role: nextRole });
                      }}
                      aria-label={`Role for ${user.name}`}
                      aria-invalid={Boolean(errorForRow)}
                      aria-describedby={errorForRow ? `${selectId}-error` : isSelf ? `${selectId}-self` : undefined}
                      className={cn(
                        selectClass,
                        errorForRow && 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/25 dark:border-rose-500/70'
                      )}
                    >
                      {ROLES.map((role) => (
                        <option key={role} value={role}>
                          {ROLE_META[role].label}
                        </option>
                      ))}
                    </select>
                    {isPendingRow ? (
                      <Loader2
                        className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-indigo-500"
                        aria-hidden="true"
                      />
                    ) : (
                      <span
                        className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 border-x-[4px] border-t-[5px] border-x-transparent border-t-slate-400"
                        aria-hidden="true"
                      />
                    )}
                  </div>
                  {isSelf && (
                    <p id={`${selectId}-self`} className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                      You can’t change your own role.
                    </p>
                  )}
                  {errorForRow && (
                    <p
                      id={`${selectId}-error`}
                      role="alert"
                      className="mt-1 flex items-start gap-1 text-[11px] leading-4 text-rose-600 dark:text-rose-400"
                    >
                      <AlertCircle className="mt-px h-3 w-3 shrink-0" aria-hidden="true" />
                      {errorForRow}
                    </p>
                  )}
                </div>

                <div className="text-xs text-slate-500 dark:text-slate-400">
                  <span className="md:hidden">Joined </span>
                  {user.createdAt ? formatDate(user.createdAt) : '—'}
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <div className="flex items-start gap-2.5 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-xs leading-5 text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-indigo-500" aria-hidden="true" />
        <p>
          Role changes are written to MongoDB immediately through{' '}
          <span className="font-mono text-slate-800 dark:text-slate-200">PATCH /api/v1/users/:id/role</span>{' '}
          and take effect the next time that person signs in or their 15-minute access token refreshes.
          Admins cannot change their own role, so a workspace always keeps at least one admin.
        </p>
      </div>
    </div>
  );
}

function UsersIcon() {
  return <UserRound className="h-4 w-4 text-indigo-500" aria-hidden="true" />;
}
