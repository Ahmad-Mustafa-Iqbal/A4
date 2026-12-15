'use client';

import { useEffect, useRef, useState, useTransition, type FormEvent, type KeyboardEvent } from 'react';
import { useActionState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { AlertCircle, Loader2, Plus, X } from 'lucide-react';
import { createTicketAction } from '@/app/actions/tickets';
import { errorTextClass, inputClass, labelClass, primaryButtonClass } from '@/components/form-styles';
import { useToast } from '@/components/toast';
import { cn } from '@/lib/format';
import type { Ticket, TicketPriority } from '@/lib/types';

import { createTicketSchema, toFieldErrors, type FieldErrors } from '@/lib/validation';

const PRIORITY_OPTIONS: Array<{ value: TicketPriority; label: string; hint: string }> = [
  { value: 'low', label: 'Low', hint: 'Not urgent — handle when there is time.' },
  { value: 'medium', label: 'Medium', hint: 'Normal priority for day-to-day issues.' },
  { value: 'high', label: 'High', hint: 'Blocking work or affecting many users.' },
];

/**
 * Modal dialog wrapper: closes on Escape or backdrop click, locks page scroll
 * and moves focus into the dialog. The form itself mounts fresh on every open so
 * a previous Server Action result never leaks into the next attempt.
 */
export function NewTicketModal({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (ticket: Ticket) => void;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const titleId = 'new-ticket-title';

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusTimer = setTimeout(() => {
      document.getElementById('ticket-title')?.focus();
    }, 30);

    function handleKeyDown(event: globalThis.KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      clearTimeout(focusTimer);
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center p-0 sm:items-center sm:p-6">
      <button
        type="button"
        aria-label="Close new ticket dialog"
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-slate-950/50 backdrop-blur-sm"
      />
      <div
        ref={dialogRef}
        id="new-ticket-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-2xl sm:rounded-3xl dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-6 py-5 dark:border-slate-800">
          <div>
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-inset ring-indigo-600/10 dark:bg-indigo-500/10 dark:text-indigo-300 dark:ring-indigo-400/20">
              <Plus className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 id={titleId} className="mt-3 text-lg font-bold text-slate-950 dark:text-white">
              Raise a new ticket
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              Give your team enough detail to start working on it right away.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <NewTicketForm onClose={onClose} onCreated={onCreated} />
      </div>
    </div>
  );
}

function NewTicketForm({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (ticket: Ticket) => void;
}) {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [state, formAction, actionPending] = useActionState(createTicketAction, null);
  const [isNavigating, startTransition] = useTransition();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<TicketPriority>('medium');
  const [clientErrors, setClientErrors] = useState<FieldErrors>({});
  const [clientMessage, setClientMessage] = useState<string | null>(null);
  const handledState = useRef<typeof state>(null);

  const pending = actionPending || isNavigating;
  const serverErrors = state && !state.ok ? state.fieldErrors ?? {} : {};
  const errors: FieldErrors = { ...serverErrors, ...clientErrors };
  const formMessage =
    clientMessage || (state && !state.ok && Object.keys(serverErrors).length === 0 ? state.message : null);

  // React to the Server Action result exactly once.
  useEffect(() => {
    if (!state || handledState.current === state) return;
    handledState.current = state;

    if (state.ok) {
      toast.success(`Ticket #${state.ticket.ticketNumber} created`, 'Your request is now in the queue.');
      // Prime the cache with the created ticket result and refresh the lists.
      void queryClient.invalidateQueries({ queryKey: ['tickets'] });
      void queryClient.invalidateQueries({ queryKey: ['stats'] });
      startTransition(() => {
        onCreated(state.ticket);
      });
    } else {
      toast.error('Ticket not created', state.message);
      if (state.fieldErrors) {
        const firstField = Object.keys(state.fieldErrors)[0];
        if (firstField) document.getElementById(`ticket-${firstField}`)?.focus();
      }
    }
  }, [state, onCreated, queryClient, toast]);

  function validateField(field: 'title' | 'description' | 'priority') {
    const value = { title, description, priority }[field];
    const result = createTicketSchema.shape[field].safeParse(value);
    setClientErrors((current) => {
      const next = { ...current };
      if (result.success) delete next[field];
      else next[field] = result.error.issues[0]?.message || 'Invalid value';
      return next;
    });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    // Client-side validation gives instant inline feedback. If it passes, the
    // form's action (Server Action) runs normally and validates again on the server.
    const parsed = createTicketSchema.safeParse({ title, description, priority });
    if (!parsed.success) {
      event.preventDefault();
      const fieldErrors = toFieldErrors(parsed.error);
      setClientErrors(fieldErrors);
      setClientMessage('Please fix the highlighted fields before submitting.');
      const firstField = Object.keys(fieldErrors)[0];
      if (firstField) document.getElementById(`ticket-${firstField}`)?.focus();
      return;
    }
    setClientErrors({});
    setClientMessage(null);
  }

  function handleDialogKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key !== 'Tab') return;
    const dialog = document.getElementById('new-ticket-dialog');
    if (!dialog) return;
    const focusable = dialog.querySelectorAll<HTMLElement>(
      'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), a[href]'
    );
    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  return (
    <form
      action={formAction}
      onSubmit={handleSubmit}
      onKeyDown={handleDialogKeyDown}
      noValidate
      className="scrollbar-thin flex-1 space-y-5 overflow-y-auto px-6 py-5"
      aria-label="New ticket form"
    >
      {formMessage && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{formMessage}</span>
        </div>
      )}

      <div>
        <label htmlFor="ticket-title" className={labelClass}>
          Title
        </label>
        <input
          id="ticket-title"
          name="title"
          type="text"
          placeholder="Short summary of the issue"
          value={title}
          onChange={(event) => {
            setTitle(event.target.value);
            if (clientErrors.title) validateField('title');
          }}
          onBlur={() => validateField('title')}
          maxLength={200}
          aria-invalid={Boolean(errors.title)}
          aria-describedby={errors.title ? 'ticket-title-error' : undefined}
          className={inputClass(Boolean(errors.title))}
        />
        {errors.title && (
          <p id="ticket-title-error" className={errorTextClass}>
            {errors.title}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="ticket-description" className={labelClass}>
          Description
        </label>
        <textarea
          id="ticket-description"
          name="description"
          rows={5}
          placeholder="What happened? Include steps to reproduce, what you expected, and anything you already tried."
          value={description}
          onChange={(event) => {
            setDescription(event.target.value);
            if (clientErrors.description) validateField('description');
          }}
          onBlur={() => validateField('description')}
          maxLength={5000}
          aria-invalid={Boolean(errors.description)}
          aria-describedby={errors.description ? 'ticket-description-error' : 'ticket-description-help'}
          className={inputClass(Boolean(errors.description), 'resize-y leading-6')}
        />
        {errors.description ? (
          <p id="ticket-description-error" className={errorTextClass}>
            {errors.description}
          </p>
        ) : (
          <p id="ticket-description-help" className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
            At least 10 characters. {description.trim().length}/5000
          </p>
        )}
      </div>

      <fieldset>
        <legend className={labelClass}>Priority</legend>
        <div className="grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Priority">
          {PRIORITY_OPTIONS.map((option) => {
            const selected = priority === option.value;
            return (
              <label
                key={option.value}
                className={cn(
                  'relative flex cursor-pointer flex-col rounded-xl border p-3 text-sm transition focus-within:ring-2 focus-within:ring-indigo-500',
                  selected
                    ? 'border-indigo-500 bg-indigo-50/70 text-indigo-900 ring-1 ring-indigo-500 dark:border-indigo-400 dark:bg-indigo-500/15 dark:text-indigo-100'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-950/40 dark:text-slate-200 dark:hover:border-slate-600'
                )}
              >
                <input
                  type="radio"
                  name="priority"
                  value={option.value}
                  checked={selected}
                  onChange={() => setPriority(option.value)}
                  className="sr-only"
                />
                <span className="font-semibold">{option.label}</span>
                <span className="mt-0.5 text-xs leading-5 text-slate-500 dark:text-slate-400">{option.hint}</span>
              </label>
            );
          })}
        </div>
        {errors.priority && <p className={errorTextClass}>{errors.priority}</p>}
      </fieldset>

      <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end dark:border-slate-800">
        <button
          type="button"
          onClick={onClose}
          disabled={pending}
          className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
        >
          Cancel
        </button>
        <button type="submit" disabled={pending} className={cn(primaryButtonClass, 'w-auto sm:min-w-40')}>
          {pending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Creating ticket…
            </>
          ) : (
            <>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Create ticket
            </>
          )}
        </button>
      </div>
    </form>
  );
}
