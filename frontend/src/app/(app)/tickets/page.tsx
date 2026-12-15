import type { Metadata } from 'next';
import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { TicketsClient } from '@/components/tickets/tickets-client';
import { getSession } from '@/lib/auth';

export const metadata: Metadata = {
  title: 'Tickets',
  description: 'Search, filter and manage support tickets in your DeskFlow workspace.',
};

function TicketsFallback() {
  return (
    <div className="animate-pulse space-y-6" aria-busy="true" aria-label="Loading tickets page">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="h-4 w-28 rounded bg-slate-200 dark:bg-slate-800" />
          <div className="mt-3 h-8 w-40 rounded-lg bg-slate-200 dark:bg-slate-800" />
          <div className="mt-3 h-4 w-96 max-w-full rounded bg-slate-200 dark:bg-slate-800" />
        </div>
        <div className="h-10 w-32 rounded-xl bg-slate-200 dark:bg-slate-800" />
      </div>
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="grid gap-3 border-b border-slate-100 p-4 sm:grid-cols-2 lg:grid-cols-[1fr_180px_180px_auto] dark:border-slate-800">
          <div className="h-[42px] rounded-xl bg-slate-100 dark:bg-slate-800" />
          <div className="h-[42px] rounded-xl bg-slate-100 dark:bg-slate-800" />
          <div className="h-[42px] rounded-xl bg-slate-100 dark:bg-slate-800" />
          <div className="h-[42px] rounded-xl bg-slate-100 dark:bg-slate-800" />
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {[0, 1, 2, 3, 4].map((row) => (
            <div key={row} className="flex items-start gap-4 px-5 py-5">
              <div className="h-9 w-9 rounded-full bg-slate-200 dark:bg-slate-800" />
              <div className="flex-1">
                <div className="h-4 w-2/3 rounded bg-slate-200 dark:bg-slate-800" />
                <div className="mt-2.5 h-3 w-11/12 rounded bg-slate-100 dark:bg-slate-800" />
                <div className="mt-3 flex gap-2">
                  <div className="h-6 w-20 rounded-full bg-slate-200 dark:bg-slate-800" />
                  <div className="h-6 w-16 rounded-full bg-slate-200 dark:bg-slate-800" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * Tickets route shell. The list itself is fetched and cached in the browser by
 * TanStack Query (TicketsClient), so this page only needs the session role.
 */
export default async function TicketsPage() {
  const session = await getSession();
  if (!session) redirect('/login');

  return (
    <Suspense fallback={<TicketsFallback />}>
      <TicketsClient role={session.role} />
    </Suspense>
  );
}
