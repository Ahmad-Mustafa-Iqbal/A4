import { cn } from '@/lib/format';

export const inputClass = (hasError: boolean, extra = '') =>
  cn(
    'block w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400',
    'focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/30',
    'dark:bg-slate-950/60 dark:text-white dark:placeholder:text-slate-500',
    hasError
      ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/25 dark:border-rose-500/70'
      : 'border-slate-300 dark:border-slate-700',
    extra
  );

export const primaryButtonClass =
  'inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-600/20 transition hover:bg-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 dark:focus-visible:ring-offset-slate-950';

export const labelClass = 'mb-1.5 block text-sm font-medium text-slate-800 dark:text-slate-200';

export const errorTextClass = 'mt-1.5 text-sm text-rose-600 dark:text-rose-400';
