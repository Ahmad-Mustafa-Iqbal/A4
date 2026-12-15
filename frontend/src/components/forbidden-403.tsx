import Link from 'next/link';
import { ArrowLeft, ShieldAlert, Ticket as TicketIcon } from 'lucide-react';

export function Forbidden403({
  title = 'Access denied',
  message = 'You do not have permission to view this page.',
}: {
  title?: string;
  message?: string;
}) {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center text-center">
      <div className="relative">
        <span className="text-[7.5rem] font-black leading-none tracking-tighter text-slate-200 sm:text-[9rem] dark:text-slate-800">
          403
        </span>
        <span className="absolute inset-0 grid place-items-center">
          <span className="grid h-16 w-16 place-items-center rounded-2xl bg-rose-50 text-rose-600 ring-1 ring-inset ring-rose-600/20 shadow-sm dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-400/30">
            <ShieldAlert className="h-8 w-8" aria-hidden="true" />
          </span>
        </span>
      </div>
      <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl dark:text-white">
        {title}
      </h1>
      <p className="mt-3 max-w-md text-sm leading-6 text-slate-600 dark:text-slate-300">{message}</p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Link
          href="/dashboard"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-600/20 transition hover:bg-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to dashboard
        </Link>
        <Link
          href="/tickets"
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
        >
          <TicketIcon className="h-4 w-4" aria-hidden="true" />
          Go to tickets
        </Link>
      </div>
    </div>
  );
}
