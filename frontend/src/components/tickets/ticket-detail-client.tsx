'use client';

import { useCallback, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  Clock3,
  Loader2,
  LockKeyhole,
  MessageSquareText,
  RefreshCw,
  Send,
  UserRound,
} from 'lucide-react';
import { errorTextClass } from '@/components/form-styles';
import { LivePill } from '@/components/live-pill';
import { PriorityBadge } from '@/components/tickets/priority-badge';
import { StatusBadge } from '@/components/tickets/status-badge';
import { useToast } from '@/components/toast';
import { useComments } from '@/hooks/use-comments';
import type { LiveEvent } from '@/hooks/use-live-events';
import { useTicket } from '@/hooks/use-ticket';
import { ApiClientError, apiFetch } from '@/lib/api-client';
import {
  cn,
  formatDateTime,
  getInitials,
  ROLE_META,
  STATUS_META,
  TICKET_STATUSES,
} from '@/lib/format';
import type { SessionUser, Ticket, TicketComment, TicketStatus } from '@/lib/types';
import { createCommentSchema } from '@/lib/validation';

function readableError(error: unknown, fallback: string): string {
  if (error instanceof ApiClientError) return error.message || fallback;
  if (error instanceof Error) return error.message || fallback;
  return fallback;
}

const selectClass =
  'block w-full appearance-none rounded-xl border border-slate-300 bg-white py-2.5 pl-3 pr-10 text-sm font-semibold text-slate-800 shadow-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/30 disabled:cursor-wait disabled:opacity-70 dark:border-slate-700 dark:bg-slate-950/50 dark:text-slate-100';

/**
 * Interactive part of the ticket detail page.
 *
 *  - Status changes are optimistic: the badge, select and workflow tracker move
 *    immediately, the cache snapshot is kept, and onError restores it + shows an
 *    inline alert and toast. onSettled always re-syncs with the server.
 *  - Comments are posted to the BFF proxy and appended to the cached list.
 *  - LivePill subscribes to SSE; ticket/comment events invalidate the queries.
 */
export function TicketDetailClient({
  ticket,
  initialComments,
  session,
}: {
  ticket: Ticket;
  initialComments?: TicketComment[];
  session: SessionUser;
}) {
  const toast = useToast();
  const queryClient = useQueryClient();

  const { data: currentTicket } = useTicket(ticket._id, ticket);
  const current = currentTicket ?? ticket;

  const {
    data: comments = [],
    isPending: commentsPending,
    isError: commentsError,
    error: commentsLoadError,
    refetch: refetchComments,
    isFetching: commentsFetching,
  } = useComments(ticket._id, initialComments);

  const canManageStatus = session.role === 'admin' || session.role === 'agent';
  const [mutationError, setMutationError] = useState<string | null>(null);
  const [lastLiveAt, setLastLiveAt] = useState<number | null>(null);

  const statusMutation = useMutation<Ticket, Error, TicketStatus, { previous: Ticket | undefined }>({
    mutationFn: (status) =>
      apiFetch<Ticket>(`/tickets/${ticket._id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }),

    // Optimistic phase: cancel in-flight reads, snapshot the ticket, then write
    // the requested status into the cache so every consumer re-renders at once.
    onMutate: async (nextStatus) => {
      setMutationError(null);
      await queryClient.cancelQueries({ queryKey: ['ticket', ticket._id] });
      const previous = queryClient.getQueryData<Ticket>(['ticket', ticket._id]);
      queryClient.setQueryData<Ticket>(['ticket', ticket._id], (old) =>
        old ? { ...old, status: nextStatus, updatedAt: new Date().toISOString() } : old
      );
      return { previous };
    },

    // Rollback phase: the API said no (e.g. 409 INVALID_STATUS_TRANSITION) —
    // restore the snapshot and explain what happened.
    onError: (error, _attemptedStatus, context) => {
      if (context?.previous) {
        queryClient.setQueryData<Ticket>(['ticket', ticket._id], context.previous);
      }
      const message = readableError(error, 'The status could not be updated. Please try again.');
      setMutationError(message);
      toast.error('Status change rolled back', message);
    },

    onSuccess: (updated) => {
      queryClient.setQueryData<Ticket>(['ticket', ticket._id], updated);
      setMutationError(null);
      toast.success(`Status updated to ${STATUS_META[updated.status].label}`, 'Everyone viewing this ticket sees it live.');
    },

    // Settled phase: always reconcile with the server so the cache cannot drift.
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ['ticket', ticket._id] });
      void queryClient.invalidateQueries({ queryKey: ['tickets'] });
      void queryClient.invalidateQueries({ queryKey: ['stats'] });
    },
  });

  // Comment composer
  const [commentBody, setCommentBody] = useState('');
  const [commentFieldError, setCommentFieldError] = useState<string | null>(null);
  const [commentServerError, setCommentServerError] = useState<string | null>(null);

  const commentMutation = useMutation<TicketComment, Error, string>({
    mutationFn: (body) =>
      apiFetch<TicketComment>(`/tickets/${ticket._id}/comments`, {
        method: 'POST',
        body: JSON.stringify({ body }),
      }),
    onSuccess: (comment) => {
      queryClient.setQueryData<TicketComment[]>(['comments', ticket._id], (old) => {
        const list = old ?? [];
        return list.some((item) => item._id === comment._id) ? list : [...list, comment];
      });
      setCommentBody('');
      setCommentFieldError(null);
      setCommentServerError(null);
      toast.success('Comment posted');
      void queryClient.invalidateQueries({ queryKey: ['tickets'] });
    },
    onError: (error) => {
      const message = readableError(error, 'Your comment could not be posted. Please try again.');
      setCommentServerError(message);
      toast.error('Comment not posted', message);
    },
  });

  function handleCommentSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCommentServerError(null);
    const parsed = createCommentSchema.safeParse({ body: commentBody });
    if (!parsed.success) {
      setCommentFieldError(parsed.error.issues[0]?.message || 'Write a comment before posting.');
      document.getElementById('comment-body')?.focus();
      return;
    }
    setCommentFieldError(null);
    commentMutation.mutate(parsed.data.body);
  }

  // When a live event concerns this ticket, show a subtle "just updated" stamp.
  const handleLiveEvent = useCallback(
    (event: LiveEvent) => {
      if (!event.ticketId || event.ticketId === ticket._id) {
        setLastLiveAt(Date.now());
      }
    },
    [ticket._id]
  );

  const displayedStatus = current.status;
  const currentStatusIndex = TICKET_STATUSES.indexOf(displayedStatus);
  const nextStatus = STATUS_META[displayedStatus]?.next ?? null;
  const requester = ticket.createdBy;
  const assignee = ticket.assignee;

  return (
    <div className="space-y-6">
      {/* Top bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/tickets"
          className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 -ml-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to tickets
        </Link>
        <div className="flex items-center gap-3">
          {lastLiveAt !== null && (
            <span className="text-xs font-medium text-indigo-600 dark:text-indigo-300" data-testid="live-stamp">
              Live update received ·{' '}
              {new Date(lastLiveAt).toLocaleTimeString('en-US', { hour12: false })}
            </span>
          )}
          <LivePill onEvent={handleLiveEvent} />
        </div>
      </div>

      {/* Ticket header */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-sm font-bold text-indigo-600 dark:text-indigo-400">
                #{ticket.ticketNumber}
              </span>
              <StatusBadge status={displayedStatus} data-testid="ticket-status-badge" />
              <PriorityBadge priority={ticket.priority} />
            </div>
            <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
              {ticket.title}
            </h1>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-500 ring-1 ring-inset ring-slate-200 dark:bg-slate-950/50 dark:text-slate-400 dark:ring-slate-800">
            <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
            Opened {formatDateTime(ticket.createdAt)}
          </span>
        </div>

        <p className="mt-5 whitespace-pre-wrap border-t border-slate-100 pt-5 text-sm leading-7 text-slate-700 dark:border-slate-800 dark:text-slate-200">
          {ticket.description}
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-x-7 gap-y-3 border-t border-slate-100 pt-5 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 text-[11px] font-bold text-white">
              {getInitials(requester?.name || 'User')}
            </span>
            <div className="leading-tight">
              <p className="text-xs text-slate-500 dark:text-slate-400">Requester</p>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {requester?.name || 'Unknown'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
              <UserRound className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="leading-tight">
              <p className="text-xs text-slate-500 dark:text-slate-400">Assignee</p>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {assignee?.name || 'Unassigned'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
              <Clock3 className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="leading-tight">
              <p className="text-xs text-slate-500 dark:text-slate-400">Last updated</p>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {formatDateTime(current.updatedAt)}
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-[1.6fr_1fr]">
        {/* Comments */}
        <section
          aria-labelledby="comments-heading"
          className="rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800">
            <div className="flex items-center gap-2.5">
              <MessageSquareText className="h-5 w-5 text-indigo-500" aria-hidden="true" />
              <h2 id="comments-heading" className="text-base font-semibold text-slate-900 dark:text-white">
                Conversation
              </h2>
            </div>
            <div className="flex items-center gap-2">
              {commentsFetching && !commentsPending && (
                <RefreshCw className="h-3.5 w-3.5 animate-spin text-slate-400" aria-label="Refreshing comments" />
              )}
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {comments.length}
              </span>
            </div>
          </div>

          {commentsPending ? (
            <div className="animate-pulse space-y-6 px-5 py-6" aria-busy="true" aria-label="Loading comments">
              {[0, 1, 2].map((row) => (
                <div key={row} className="flex gap-3">
                  <div className="h-9 w-9 shrink-0 rounded-full bg-slate-200 dark:bg-slate-800" />
                  <div className="flex-1">
                    <div className="h-4 w-40 rounded bg-slate-200 dark:bg-slate-800" />
                    <div className="mt-2 h-16 w-full rounded-xl bg-slate-100 dark:bg-slate-800" />
                  </div>
                </div>
              ))}
            </div>
          ) : commentsError ? (
            <div role="alert" className="flex flex-col items-center px-6 py-10 text-center">
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                Comments could not be loaded
              </p>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                {readableError(commentsLoadError, 'Please try again.')}
              </p>
              <button
                type="button"
                onClick={() => void refetchComments()}
                className="mt-4 inline-flex items-center gap-2 rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Retry
              </button>
            </div>
          ) : comments.length === 0 ? (
            <div className="px-6 py-10 text-center">
              <span className="mx-auto grid h-11 w-11 place-items-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
                <MessageSquareText className="h-5 w-5" aria-hidden="true" />
              </span>
              <p className="mt-3 text-sm font-semibold text-slate-900 dark:text-white">No comments yet</p>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Add context, ask a question or share an update below.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {comments.map((comment) => {
                const author = comment.authorId;
                const isOwn = author?._id === session.userId;
                const roleInfo = author?.role ? ROLE_META[author.role] : null;
                return (
                  <li key={comment._id} className="flex gap-3.5 px-5 py-5">
                    <span
                      className={cn(
                        'grid h-9 w-9 shrink-0 place-items-center rounded-full text-xs font-bold text-white shadow-sm',
                        isOwn
                          ? 'bg-gradient-to-br from-indigo-500 to-violet-600'
                          : 'bg-gradient-to-br from-slate-500 to-slate-700'
                      )}
                    >
                      {getInitials(author?.name || 'User')}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="text-sm font-semibold text-slate-900 dark:text-white">
                          {author?.name || 'Unknown user'}
                        </span>
                        {isOwn && (
                          <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                            You
                          </span>
                        )}
                        {roleInfo && (
                          <span className={cn('rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1 ring-inset', roleInfo.badge)}>
                            {roleInfo.label}
                          </span>
                        )}
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          {formatDateTime(comment.createdAt)}
                        </span>
                      </div>
                      <p className="mt-2 whitespace-pre-wrap rounded-xl rounded-tl-sm border border-slate-100 bg-slate-50 px-3.5 py-3 text-sm leading-6 text-slate-700 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-200">
                        {comment.body}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {/* Add comment */}
          <form
            onSubmit={handleCommentSubmit}
            noValidate
            className="border-t border-slate-100 px-5 py-5 dark:border-slate-800"
            aria-label="Post comment form"
          >
            <label htmlFor="comment-body" className="mb-1.5 block text-sm font-medium text-slate-800 dark:text-slate-200">
              Add a comment
            </label>
            <textarea
              id="comment-body"
              name="body"
              rows={3}
              value={commentBody}
              onChange={(event) => {
                setCommentBody(event.target.value);
                if (commentFieldError) setCommentFieldError(null);
              }}
              placeholder="Share an update or ask a follow-up question…"
              maxLength={3000}
              aria-invalid={Boolean(commentFieldError)}
              aria-describedby={commentFieldError ? 'comment-body-error' : 'comment-body-help'}
              className={cn(
                'block w-full resize-y rounded-xl border bg-white px-3.5 py-2.5 text-sm leading-6 text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/30 dark:bg-slate-950/50 dark:text-white',
                commentFieldError
                  ? 'border-rose-400 dark:border-rose-500/70'
                  : 'border-slate-300 dark:border-slate-700'
              )}
            />
            {commentFieldError ? (
              <p id="comment-body-error" className={errorTextClass}>
                {commentFieldError}
              </p>
            ) : (
              <p id="comment-body-help" className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                Visible to everyone who can open this ticket. {commentBody.trim().length}/3000
              </p>
            )}

            {commentServerError && (
              <div
                role="alert"
                className="mt-3 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{commentServerError}</span>
              </div>
            )}

            <div className="mt-3 flex justify-end">
              <button
                type="submit"
                disabled={commentMutation.isPending}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-600/20 transition hover:bg-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 dark:focus-visible:ring-offset-slate-900"
              >
                {commentMutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Posting…
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" aria-hidden="true" />
                    Post comment
                  </>
                )}
              </button>
            </div>
          </form>
        </section>

        {/* Sidebar */}
        <aside className="space-y-4">
          {/* Status control */}
          <section
            aria-labelledby="status-heading"
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-center justify-between gap-3">
              <h2 id="status-heading" className="text-base font-semibold text-slate-900 dark:text-white">
                Status
              </h2>
              <StatusBadge status={displayedStatus} data-testid="sidebar-status-badge" />
            </div>

            {canManageStatus ? (
              <>
                <label
                  htmlFor="ticket-status"
                  className="mt-4 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400"
                >
                  Move this ticket
                </label>
                <div className="relative mt-1.5">
                  <select
                    id="ticket-status"
                    value={displayedStatus}
                    onChange={(event) => statusMutation.mutate(event.target.value as TicketStatus)}
                    disabled={statusMutation.isPending}
                    aria-busy={statusMutation.isPending}
                    aria-describedby="ticket-status-help"
                    className={selectClass}
                  >
                    {TICKET_STATUSES.map((value) => (
                      <option key={value} value={value}>
                        {STATUS_META[value].label}
                      </option>
                    ))}
                  </select>
                  {statusMutation.isPending ? (
                    <Loader2
                      className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-indigo-500"
                      aria-hidden="true"
                    />
                  ) : (
                    <span
                      className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 border-x-[5px] border-t-[6px] border-x-transparent border-t-slate-400"
                      aria-hidden="true"
                    />
                  )}
                </div>

                {mutationError && (
                  <div
                    role="alert"
                    data-testid="status-error"
                    className="mt-3 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <div>
                      <p className="font-semibold">Change rolled back</p>
                      <p className="mt-0.5 leading-5">{mutationError}</p>
                    </div>
                  </div>
                )}

                <p id="ticket-status-help" className="mt-2.5 text-xs leading-5 text-slate-500 dark:text-slate-400">
                  {statusMutation.isPending
                    ? 'Saving optimistically… the change is already visible above.'
                    : 'Changes apply instantly and roll back automatically if the API rejects the transition.'}
                </p>
              </>
            ) : (
              <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm leading-6 text-slate-600 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-300">
                <LockKeyhole className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                <span>
                  Only agents and admins can move a ticket through the workflow. Status changes show
                  up here live — no refresh needed.
                </span>
              </div>
            )}

            <ol className="mt-5 space-y-2 border-t border-slate-100 pt-4 dark:border-slate-800" aria-label="Workflow progress">
              {TICKET_STATUSES.map((value, index) => {
                const done = index < currentStatusIndex;
                const active = index === currentStatusIndex;
                return (
                  <li key={value} className="flex items-center gap-2.5 text-xs">
                    <span
                      className={cn(
                        'h-2 w-2 rounded-full transition-colors',
                        done
                          ? 'bg-emerald-500'
                          : active
                            ? 'bg-indigo-500 ring-4 ring-indigo-500/15'
                            : 'bg-slate-200 dark:bg-slate-700'
                      )}
                      aria-hidden="true"
                    />
                    <span
                      className={cn(
                        'font-medium transition-colors',
                        active
                          ? 'text-slate-900 dark:text-white'
                          : done
                            ? 'text-emerald-700 dark:text-emerald-300'
                            : 'text-slate-400 dark:text-slate-500'
                      )}
                    >
                      {STATUS_META[value].label}
                    </span>
                    {active && (
                      <span className="ml-auto text-[10px] font-semibold uppercase tracking-wide text-indigo-600 dark:text-indigo-300">
                        Current
                      </span>
                    )}
                  </li>
                );
              })}
            </ol>

            {canManageStatus && nextStatus && (
              <p className="mt-4 rounded-xl bg-indigo-50/70 px-3.5 py-2.5 text-xs leading-5 text-indigo-900 ring-1 ring-inset ring-indigo-600/10 dark:bg-indigo-500/10 dark:text-indigo-100 dark:ring-indigo-400/20">
                Valid next step from <span className="font-semibold">{STATUS_META[displayedStatus].label}</span>:{' '}
                <span className="font-semibold">{STATUS_META[nextStatus].label}</span>. Jumping ahead is
                rejected by the API.
              </p>
            )}
          </section>

          {/* Details */}
          <section
            aria-labelledby="details-heading"
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
          >
            <h2 id="details-heading" className="text-base font-semibold text-slate-900 dark:text-white">
              Ticket details
            </h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-slate-500 dark:text-slate-400">Ticket</dt>
                <dd className="font-mono text-xs font-semibold text-slate-900 dark:text-white">
                  #{ticket.ticketNumber}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-slate-500 dark:text-slate-400">Status</dt>
                <dd className="font-medium text-slate-900 dark:text-white">
                  {STATUS_META[displayedStatus].label}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-slate-500 dark:text-slate-400">Priority</dt>
                <dd>
                  <PriorityBadge priority={ticket.priority} />
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-slate-500 dark:text-slate-400">Requester</dt>
                <dd className="max-w-[60%] truncate font-medium text-slate-900 dark:text-white">
                  {requester?.name || 'Unknown'}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-slate-500 dark:text-slate-400">Assignee</dt>
                <dd className="max-w-[60%] truncate font-medium text-slate-900 dark:text-white">
                  {assignee?.name || 'Unassigned'}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-slate-500 dark:text-slate-400">Created</dt>
                <dd className="text-right text-xs font-medium text-slate-700 dark:text-slate-200">
                  {formatDateTime(ticket.createdAt)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-slate-500 dark:text-slate-400">Updated</dt>
                <dd className="text-right text-xs font-medium text-slate-700 dark:text-slate-200">
                  {formatDateTime(current.updatedAt)}
                </dd>
              </div>
            </dl>
            <p className="mt-4 break-all rounded-lg bg-slate-50 px-3 py-2 font-mono text-[11px] text-slate-500 ring-1 ring-inset ring-slate-200 dark:bg-slate-950/50 dark:text-slate-400 dark:ring-slate-800">
              {ticket._id}
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}
