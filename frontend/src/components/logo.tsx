import Link from 'next/link';
import { Layers } from 'lucide-react';
import { cn } from '@/lib/format';

export function Logo({ href = '/', compact = false }: { href?: string; compact?: boolean }) {
  return (
    <Link
      href={href}
      className={cn(
        'group inline-flex items-center gap-2.5 rounded-lg font-semibold tracking-tight',
        'text-slate-900 dark:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950'
      )}
      aria-label="DeskFlow home"
    >
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500 text-white shadow-sm shadow-indigo-500/30 transition-transform group-hover:-rotate-3">
        <Layers className="h-5 w-5" aria-hidden="true" />
      </span>
      {!compact && (
        <span className="text-lg font-bold">
          Desk<span className="text-indigo-600 dark:text-indigo-400">Flow</span>
        </span>
      )}
    </Link>
  );
}
