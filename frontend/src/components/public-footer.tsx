import Link from 'next/link';
import { Logo } from './logo';

export function PublicFooter() {
  return (
    <footer className="border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
      <div className="mx-auto flex w-full max-w-6xl flex-col items-start justify-between gap-6 px-4 py-10 sm:flex-row sm:items-center sm:px-6 lg:px-8">
        <div>
          <Logo />
          <p className="mt-2 max-w-sm text-sm text-slate-500 dark:text-slate-400">
            Multi-tenant support-ticket software for teams that want calm, fast customer support.
          </p>
        </div>
        <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
          <Link href="/" className="text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white">
            Home
          </Link>
          <Link href="/pricing" className="text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white">
            Pricing
          </Link>
          <Link href="/login" className="text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white">
            Log in
          </Link>
          <Link href="/register" className="text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white">
            Create account
          </Link>
        </nav>
      </div>
      <div className="border-t border-slate-100 py-5 text-center text-xs text-slate-500 dark:border-slate-900 dark:text-slate-500">
        © {new Date().getFullYear()} DeskFlow. Built for the Advanced Web Technologies lab.
      </div>
    </footer>
  );
}
