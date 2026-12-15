import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import {
  ArrowRight,
  CircleDot,
  CircleCheckBig,
  Inbox,
  Plus,
  ShieldCheck,
  Timer,
  UsersRound,
} from 'lucide-react';
import { EmptyState } from '@/components/empty-state';
import { LivePill } from '@/components/live-pill';
import { PriorityBadge } from '@/components/tickets/priority-badge';
import { StatusBadge } from '@/components/tickets/status-badge';
import { getSession } from '@/lib/auth';
import { cn, formatDateTime, getInitials, ROLE_META } from '@/lib/format';
import { serverGet } from '@/lib/server-api';
import type { PaginatedTickets, TicketStats } from '@/lib/types';

export const metadata: Metadata = {
  title: 'Dashboard',
};

const ROLE_COPY = {
  admin: {
    heading: 'Workspace overview',
    blurb: 'You can see every ticket in the workspace and manage team roles.',
  },
  agent: {
    heading: 'Your support queue',
    blurb: 'Here is the latest activity across the shared queue so you can pick up what needs attention.',
  },
  customer: {
    heading: 'Your requests',
    blurb: 'Follow the progress of tickets you created. Updates arrive here live as agents work on them.',
  },
} as const;

const STAT_CARDS = [
  {
    key: 'open',
    label: 'Open',
    icon: CircleDot,
    href: '/tickets?status=open',
    accent: 'bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-300',
    bar: 'bg-sky-500',
  },
  {
    key: 'in_progress',
    label: 'In Progress',
    icon: Timer,
    href: '/tickets?status=in_progress',
    accent: 'bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-300',
    bar: 'bg-amber-500',
  },
  {
    key: 'resolved',
    label: 'Resolved',
    icon: CircleCheckBig,
    href: '/tickets?status=resolved',
    accent: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-300',
    bar: 'bg-emerald-500',
  },
  {
    key: 'closed',
    label: 'Closed',
    icon: Inbox,
    href: '/tickets?status=closed',
    accent: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
    bar: 'bg-slate-400',
  },
] as const;

/**
 * Server-rendered dashboard. Stats and the five most recent tickets are fetched
 * on the server with the httpOnly access cookie (no client waterfall). A small
 * LivePill client island re-runs this server render when events arrive.
 */
export default async function DashboardPage() {
  const session = await getSession();
  if (!session) redirect('/login');

  const [statsResult, ticketsResult] = await Promise.all([
    serverGet<TicketStats>('/stats'),
    serverGet<PaginatedTickets>('/tickets?limit=5&page=1'),
  ]);

  if (statsResult.status === 401 || ticketsResult.status === 401) {
    redirect(`/api/auth/refresh?next=${encodeURIComponent('/dashboard')}`);
  }
  if (!statsResult.ok) {
    throw new Error(`Unable to load workspace stats: ${statsResult.error.message}`);
  }
  if (!ticketsResult.ok) {
    throw new Error(`Unable to load recent tickets: ${ticketsResult.error.message}`);
  }

  const stats = statsResult.data;
  const recent = ticketsResult.data.items;
  const roleMeta = ROLE_META[session.role];
  const copy = ROLE_COPY[session.role];
  const maxCount = Math.max(stats.total, 1);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{copy.heading}</p>
            <LivePill mode="refresh" />
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl dark:text-white">
            Welcome back, {session.name.split(' ')[0]}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600 dark:text-slate-300">{copy.blurb}</p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {session.role === 'admin' && (
            <Link
              href="/admin/users"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 shadow-sm transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              <UsersRound className="h-4 w-4" aria-hidden="true" />
              Manage users
            </Link>
          )}
          <Link
            href="/tickets?new=1"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-600/20 transition hover:bg-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            New ticket
          </Link>
        </div>
      </div>

      {/* Stat cards */}
      <section aria-labelledby="stats-heading">
        <h2 id="stats-heading" className="sr-only">
          Ticket statistics
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {STAT_CARDS.map((card) => {
            const Icon = card.icon;
            const value = stats[card.key];
            const percent = Math.round((value / maxCount) * 100);
            return (
              <Link
                key={card.key}
                href={card.href}
                className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-500/40"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className={cn('grid h-10 w-10 place-items-center rounded-xl', card.accent)}>
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="text-xs font-medium text-slate-400 dark:text-slate-500">
                    {percent}% of total
                  </span>
                </div>
                <p className="mt-4 text-3xl font-bold tracking-tight text-slate-950 dark:text-white">
                  {value}
                </p>
                <div className="mt-1 flex items-center justify-between gap-2">
                  <p className="text-sm font-medium text-slate-600 dark:text-slate-300">{card.label}</p>
                  <ArrowRight
                    className="h-4 w-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-indigo-500 dark:text-slate-600"
                    aria-hidden="true"
                  />
                </div>
                <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className={cn('h-full rounded-full transition-all', card.bar)}
                    style={{ width: `${Math.max(percent, value > 0 ? 6 : 0)}%` }}
                  />
                </div>
              </Link>
            );
          })}
        </div>
        <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
          <span className="font-semibold text-slate-700 dark:text-slate-200">{stats.total}</span> tickets
          in this workspace ·{' '}
          {session.role === 'customer'
            ? 'counts include only tickets you created'
            : 'counts include every ticket in your company’s workspace'}
        </p>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.55fr_1fr]">
        {/* Recent tickets */}
        <section
          aria-labelledby="recent-heading"
          className="rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800">
            <div>
              <h2 id="recent-heading" className="text-base font-semibold text-slate-900 dark:text-white">
                Recent tickets
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                The 5 newest requests, rendered on the server
              </p>
            </div>
            <Link
              href="/tickets"
              className="inline-flex items-center gap-1 text-sm font-semibold text-indigo-600 underline-offset-4 hover:underline dark:text-indigo-400"
            >
              View all
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          {recent.length === 0 ? (
            <div className="p-5">
              <EmptyState
                icon={Inbox}
                title="No tickets yet"
                description="When someone raises a request it will show up here instantly — even while this page is open."
                action={
                  <Link
                    href="/tickets?new=1"
                    className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-600/20 transition hover:bg-indigo-500"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Create the first ticket
                  </Link>
                }
              />
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {recent.map((ticket) => (
                <li key={ticket._id}>
                  <Link
                    href={`/tickets/${ticket._id}`}
                    className="flex flex-col gap-3 px-5 py-4 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500 sm:flex-row sm:items-center dark:hover:bg-slate-800/50"
                  >
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-slate-100 text-xs font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {getInitials(ticket.createdBy?.name || 'User')}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                          #{ticket.ticketNumber}
                        </span>
                        <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                          {ticket.title}
                        </p>
                      </div>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {ticket.createdBy?.name || 'Unknown requester'} · updated{' '}
                        {formatDateTime(ticket.updatedAt)}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <PriorityBadge priority={ticket.priority} />
                      <StatusBadge status={ticket.status} />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Role panel */}
        <aside className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">Your access</h2>
              <span
                className={cn(
                  'rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ring-1 ring-inset',
                  roleMeta.badge
                )}
              >
                {roleMeta.label}
              </span>
            </div>
            <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
              {session.role === 'admin' &&
                'As an admin you can view all tickets, update statuses, and change team roles from the Users page.'}
              {session.role === 'agent' &&
                'As an agent you can work every ticket in your workspace, reply to customers and move statuses forward.'}
              {session.role === 'customer' &&
                'As a customer you only see tickets you created. You can add comments and follow every status change.'}
            </p>
            <dl className="mt-4 space-y-2.5 border-t border-slate-100 pt-4 text-sm dark:border-slate-800">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-slate-500 dark:text-slate-400">Workspace</dt>
                <dd className="font-medium text-slate-900 dark:text-white">{session.name}&apos;s company</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-slate-500 dark:text-slate-400">Signed in as</dt>
                <dd className="max-w-[60%] truncate font-medium text-slate-900 dark:text-white">
                  {session.email}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-slate-500 dark:text-slate-400">Session storage</dt>
                <dd className="font-medium text-slate-900 dark:text-white">httpOnly cookie</dd>
              </div>
            </dl>
          </div>

          <div className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50 to-violet-50 p-5 dark:border-indigo-500/30 dark:from-indigo-500/10 dark:to-violet-500/10">
            <div className="flex items-center gap-2 text-indigo-700 dark:text-indigo-300">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              <h2 className="text-sm font-semibold">Status workflow</h2>
            </div>
            <p className="mt-2 text-sm leading-6 text-indigo-900/80 dark:text-indigo-100/80">
              Tickets move <span className="font-semibold">Open → In Progress → Resolved → Closed</span>.
              Any other jump is rejected by the API, so the board never shows an impossible state.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <StatusBadge status="open" />
              <ArrowRight className="h-3.5 w-3.5 text-indigo-400" aria-hidden="true" />
              <StatusBadge status="in_progress" />
              <ArrowRight className="h-3.5 w-3.5 text-indigo-400" aria-hidden="true" />
              <StatusBadge status="resolved" />
              <ArrowRight className="h-3.5 w-3.5 text-indigo-400" aria-hidden="true" />
              <StatusBadge status="closed" />
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
