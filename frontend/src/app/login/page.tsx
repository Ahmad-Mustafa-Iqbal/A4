import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AuthShell } from '@/components/auth-shell';
import { LoginForm } from '@/components/auth/login-form';

export const metadata: Metadata = {
  title: 'Log in',
  description: 'Sign in to your DeskFlow workspace to manage support tickets in real time.',
};

function LoginFormSkeleton() {
  return (
    <div
      className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-900/5 sm:p-8 dark:border-slate-800 dark:bg-slate-900"
      aria-hidden="true"
    >
      <div className="h-11 w-11 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800" />
      <div className="mt-4 h-7 w-52 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800" />
      <div className="mt-2 h-4 w-64 animate-pulse rounded bg-slate-100 dark:bg-slate-800" />
      <div className="mt-7 space-y-5">
        {[0, 1].map((row) => (
          <div key={row}>
            <div className="mb-1.5 h-4 w-24 animate-pulse rounded bg-slate-100 dark:bg-slate-800" />
            <div className="h-11 w-full animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
          </div>
        ))}
        <div className="h-11 w-full animate-pulse rounded-xl bg-indigo-100 dark:bg-indigo-500/20" />
      </div>
    </div>
  );
}

/**
 * Statically rendered shell. Only the interactive form is a client island, and
 * it reads ?next/?error inside a Suspense boundary so the route stays static.
 */
export default function LoginPage() {
  return (
    <AuthShell
      eyebrow="Welcome back"
      headline="Pick up right where your team left off."
      description="Sign in to see your queue, follow every ticket in real time and keep customers informed without pressing refresh."
      bullets={[
        'Live ticket and comment updates across tabs',
        'Role-aware workspace for admins, agents and customers',
        'Sessions protected with httpOnly cookies',
      ]}
    >
      <Suspense fallback={<LoginFormSkeleton />}>
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
}
