'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertCircle, ArrowRight, Building2, Loader2 } from 'lucide-react';
import { registerSchema, toFieldErrors, type FieldErrors } from '@/lib/validation';
import { useToast } from '@/components/toast';
import { errorTextClass, inputClass, labelClass, primaryButtonClass } from '@/components/form-styles';

type RegisterField = 'companyName' | 'adminName' | 'email' | 'password' | 'confirmPassword';

const TEXT_FIELDS: Array<{
  name: RegisterField;
  label: string;
  type: string;
  autoComplete: string;
  placeholder: string;
  help?: string;
}> = [
  {
    name: 'companyName',
    label: 'Company name',
    type: 'text',
    autoComplete: 'organization',
    placeholder: 'Acme Inc.',
  },
  {
    name: 'adminName',
    label: 'Your full name',
    type: 'text',
    autoComplete: 'name',
    placeholder: 'Ayesha Khan',
  },
  {
    name: 'email',
    label: 'Work email',
    type: 'email',
    autoComplete: 'email',
    placeholder: 'you@company.com',
  },
  {
    name: 'password',
    label: 'Password',
    type: 'password',
    autoComplete: 'new-password',
    placeholder: 'Create a strong password',
    help: 'At least 8 characters, including a letter and a number.',
  },
  {
    name: 'confirmPassword',
    label: 'Confirm password',
    type: 'password',
    autoComplete: 'new-password',
    placeholder: 'Repeat your password',
  },
];

function validateSingle(field: RegisterField, values: Record<RegisterField, string>): string | null {
  const result = registerSchema.safeParse(values);
  if (result.success) return null;
  const issue = result.error.issues.find((item) => item.path[0] === field);
  return issue?.message ?? null;
}

export function RegisterForm() {
  const router = useRouter();
  const toast = useToast();

  const [values, setValues] = useState<Record<RegisterField, string>>({
    companyName: '',
    adminName: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function updateField(field: RegisterField, value: string) {
    const nextValues = { ...values, [field]: value };
    setValues(nextValues);

    setErrors((current) => {
      const next = { ...current };
      if (next[field]) {
        const message = validateSingle(field, nextValues);
        if (message) next[field] = message;
        else delete next[field];
      }
      // Re-check confirmation when either password field changes.
      if ((field === 'password' || field === 'confirmPassword') && next.confirmPassword) {
        const confirmMessage = validateSingle('confirmPassword', nextValues);
        if (confirmMessage) next.confirmPassword = confirmMessage;
        else delete next.confirmPassword;
      }
      return next;
    });
  }

  function validateOnBlur(field: RegisterField) {
    const message = validateSingle(field, values);
    setErrors((current) => {
      const next = { ...current };
      if (message) next[field] = message;
      else delete next[field];
      return next;
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setServerError(null);

    const parsed = registerSchema.safeParse(values);
    if (!parsed.success) {
      const fieldErrors = toFieldErrors(parsed.error);
      setErrors(fieldErrors);
      const firstField = Object.keys(fieldErrors)[0];
      if (firstField) document.getElementById(`register-${firstField}`)?.focus();
      return;
    }

    setErrors({});
    setSubmitting(true);

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({
          companyName: parsed.data.companyName,
          adminName: parsed.data.adminName,
          email: parsed.data.email,
          password: parsed.data.password,
        }),
      });
      const json = await res.json().catch(() => null);

      if (!res.ok || !json?.success) {
        setServerError(json?.error?.message || 'Unable to create your workspace. Please try again.');
        if (Array.isArray(json?.error?.details)) {
          const mapped: FieldErrors = {};
          for (const detail of json.error.details) {
            const path = String(detail?.path || '');
            if (path && detail?.message) mapped[path] = String(detail.message);
          }
          if (Object.keys(mapped).length > 0) setErrors(mapped);
        }
        return;
      }

      toast.success('Workspace created!', `${parsed.data.companyName} is ready — you are signed in as admin.`);
      router.replace('/dashboard');
      router.refresh();
    } catch {
      setServerError('Unable to reach DeskFlow. Check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-900/5 sm:p-8 dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/30">
      <div className="mb-6">
        <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 ring-1 ring-inset ring-indigo-600/10 dark:bg-indigo-500/10 dark:text-indigo-300 dark:ring-indigo-400/20">
          <Building2 className="h-5 w-5" aria-hidden="true" />
        </span>
        <h2 className="mt-4 text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
          Create your workspace
        </h2>
        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
          Already have an account?{' '}
          <Link
            href="/login"
            className="font-semibold text-indigo-600 underline-offset-4 hover:underline dark:text-indigo-400"
          >
            Log in
          </Link>
        </p>
      </div>

      {serverError && (
        <div
          role="alert"
          className="mb-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{serverError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4" aria-label="Create company account">
        {TEXT_FIELDS.map((field) => {
          const error = errors[field.name];
          const inputId = `register-${field.name}`;
          const errorId = `${inputId}-error`;
          const helpId = `${inputId}-help`;
          const describedBy = [error ? errorId : null, field.help ? helpId : null].filter(Boolean).join(' ');

          return (
            <div key={field.name}>
              <label htmlFor={inputId} className={labelClass}>
                {field.label}
              </label>
              <input
                id={inputId}
                name={field.name}
                type={field.type}
                autoComplete={field.autoComplete}
                placeholder={field.placeholder}
                value={values[field.name]}
                onChange={(event) => updateField(field.name, event.target.value)}
                onBlur={() => validateOnBlur(field.name)}
                aria-invalid={Boolean(error)}
                aria-describedby={describedBy || undefined}
                className={inputClass(Boolean(error))}
              />
              {field.help && (
                <p id={helpId} className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                  {field.help}
                </p>
              )}
              {error && (
                <p id={errorId} className={errorTextClass}>
                  {error}
                </p>
              )}
            </div>
          );
        })}

        <button type="submit" disabled={submitting} className={`${primaryButtonClass} !mt-6`}>
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Creating workspace…
            </>
          ) : (
            <>
              Create workspace
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </>
          )}
        </button>
      </form>

      <p className="mt-4 text-center text-xs leading-5 text-slate-500 dark:text-slate-400">
        You will be the workspace admin. Add agents and customers from the Users page afterwards.
      </p>
    </div>
  );
}
