import Link from 'next/link';
import type { ReactNode } from 'react';
import { ArrowLeft, CheckCircle2, Radio, ShieldCheck, Sparkles } from 'lucide-react';
import { Logo } from './logo';
import { ThemeToggle } from './theme-toggle';

export function AuthShell({
  eyebrow,
  headline,
  description,
  bullets,
  children,
}: {
  eyebrow: string;
  headline: string;
  description: string;
  bullets: string[];
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <header className="border-b border-slate-200/70 bg-white/80 backdrop-blur-xl dark:border-slate-800/80 dark:bg-slate-950/80">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Logo />
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to home
            </Link>
          </div>
        </div>
      </header>

      <main
        id="main-content"
        className="mx-auto grid w-full max-w-6xl items-center gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[1fr_1.05fr] lg:gap-16 lg:px-8 lg:py-16"
      >
        <section className="relative hidden overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 p-9 text-white shadow-xl shadow-indigo-600/20 lg:block">
          <div
            className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-white/15 blur-2xl"
            aria-hidden="true"
          />
          <div className="relative">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-semibold backdrop-blur">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              {eyebrow}
            </span>
            <h1 className="mt-6 text-3xl font-bold leading-tight tracking-tight sm:text-4xl">{headline}</h1>
            <p className="mt-4 max-w-md text-sm leading-6 text-indigo-100 sm:text-base">{description}</p>

            <ul className="mt-8 space-y-3.5">
              {bullets.map((bullet) => (
                <li key={bullet} className="flex items-start gap-3 text-sm text-indigo-50">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" aria-hidden="true" />
                  {bullet}
                </li>
              ))}
            </ul>

            <div className="mt-10 grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur">
                <Radio className="h-5 w-5 text-emerald-300" aria-hidden="true" />
                <p className="mt-2 text-sm font-semibold">Live updates</p>
                <p className="mt-0.5 text-xs leading-5 text-indigo-100">
                  Tickets and comments stream in without refreshing.
                </p>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur">
                <ShieldCheck className="h-5 w-5 text-sky-200" aria-hidden="true" />
                <p className="mt-2 text-sm font-semibold">Secure sessions</p>
                <p className="mt-0.5 text-xs leading-5 text-indigo-100">
                  Tokens stay server-side in httpOnly cookies.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="w-full max-w-md justify-self-center lg:justify-self-end">{children}</section>
      </main>
    </div>
  );
}
