'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { AlertCircle, ArrowRight, Loader2, LockKeyhole } from 'lucide-react';
import { loginSchema, toFieldErrors, type FieldErrors } from '@/lib/validation';
import { sanitizeNextPath } from '@/lib/redirect';
import { useToast } from '@/components/toast';
import { errorTextClass, inputClass, labelClass, primaryButtonClass } from '@/components/form-styles';

const DEMO_ACCOUNTS = [
  { label: 'Customer', email: 'customer1@acme.com' },
  { label: 'Agent', email: 'agent1@acme.com' },
  { label: 'Admin', email: 'admin@acme.com' },
];

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const toast = useToast();

  const nextPath = sanitizeNextPath(searchParams.get('next'));
  const sessionExpired = searchParams.get('error') === 'session_expired';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function validateField(field: 'email' | 'password', value: string) {
    const result = loginSchema.shape[field].safeParse(value);
    setErrors((current) => {
      const next = { ...current };
      if (result.success) delete next[field];
      else next[field] = result.error.issues[0]?.message || 'Invalid value';
      return next;
    });
    return result.success;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setServerError(null);

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      const fieldErrors = toFieldErrors(parsed.error);
      setErrors(fieldErrors);
      const firstField = Object.keys(fieldErrors)[0];
      if (firstField) document.getElementById(`login-${firstField}`)?.focus();
      return;
    }

    setErrors({});
    setSubmitting(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(parsed.data),
      });
      const json = await res.json().catch(() => null);

      if (!res.ok || !json?.success) {
        const message = json?.error?.message || 'Unable to sign in. Please try again.';
        setServerError(message);
        if (Array.isArray(json?.error?.details)) {
          const mapped: FieldErrors = {};
          for (const detail of json.error.details) {
            if (detail?.path && detail?.message) mapped[String(detail.path)] = String(detail.message);
          }
          if (Object.keys(mapped).length > 0) setErrors(mapped);
        }
        return;
      }

      const firstName = String(json.data?.user?.name || 'there').split(' ')[0];
      toast.success(`Welcome back, ${firstName}!`, 'Your workspace is ready.');
      router.replace(nextPath);
      router.refresh();
    } catch {
      setServerError('Unable to reach DeskFlow. Check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  }

  function fillDemo(demoEmail: string) {
    setEmail(demoEmail);
    setPassword('Password123!');
    setErrors({});
    setServerError(null);
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-900/5 sm:p-8 dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/30">
      <div className="mb-6">
        <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 ring-1 ring-inset ring-indigo-600/10 dark:bg-indigo-500/10 dark:text-indigo-300 dark:ring-indigo-400/20">
          <LockKeyhole className="h-5 w-5" aria-hidden="true" />
        </span>
        <h2 className="mt-4 text-2xl font-bold tracking-tight text-slate-950 dark:text-white">Log in to DeskFlow</h2>
        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
          New to DeskFlow?{' '}
          <Link
            href="/register"
            className="font-semibold text-indigo-600 underline-offset-4 hover:underline dark:text-indigo-400"
          >
            Create a workspace
          </Link>
        </p>
      </div>

      {sessionExpired && !serverError && (
        <div
          role="status"
          className="mb-5 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-sm text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Your session has expired. Please log in again to continue.</span>
        </div>
      )}

      {serverError && (
        <div
          role="alert"
          className="mb-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{serverError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-5" aria-label="Log in form">
        <div>
          <label htmlFor="login-email" className={labelClass}>
            Email address
          </label>
          <input
            id="login-email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder="you@company.com"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              if (errors.email) validateField('email', event.target.value);
            }}
            onBlur={(event) => validateField('email', event.target.value)}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? 'login-email-error' : undefined}
            className={inputClass(Boolean(errors.email))}
          />
          {errors.email && (
            <p id="login-email-error" className={errorTextClass}>
              {errors.email}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="login-password" className={labelClass}>
            Password
          </label>
          <input
            id="login-password"
            name="password"
            type="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
              if (errors.password) validateField('password', event.target.value);
            }}
            onBlur={(event) => validateField('password', event.target.value)}
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? 'login-password-error' : undefined}
            className={inputClass(Boolean(errors.password))}
          />
          {errors.password && (
            <p id="login-password-error" className={errorTextClass}>
              {errors.password}
            </p>
          )}
        </div>

        <button type="submit" disabled={submitting} className={primaryButtonClass}>
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Signing in…
            </>
          ) : (
            <>
              Log in
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </>
          )}
        </button>
      </form>

      <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950/50">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
          Demo accounts · Acme tenant
        </p>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {DEMO_ACCOUNTS.map((account) => (
            <button
              key={account.email}
              type="button"
              onClick={() => fillDemo(account.email)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-indigo-300 hover:text-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-indigo-500/50 dark:hover:text-indigo-300"
            >
              {account.label}
            </button>
          ))}
        </div>
        <p className="mt-2 text-[11px] leading-5 text-slate-500 dark:text-slate-400">
          Fills <span className="font-mono">@acme.com</span> credentials · password{' '}
          <span className="font-mono">Password123!</span>
        </p>
      </div>
    </div>
  );
}
