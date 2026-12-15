'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowUpRight,
  FilterX,
  Inbox,
  Plus,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import { EmptyState } from '@/components/empty-state';
import { LivePill } from '@/components/live-pill';
import { Pagination } from '@/components/pagination';
import { NewTicketModal } from '@/components/tickets/new-ticket-modal';
import { PriorityBadge } from '@/components/tickets/priority-badge';
import { StatusBadge } from '@/components/tickets/status-badge';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { useTickets } from '@/hooks/use-tickets';
import { cn, formatDateTime, getInitials, PRIORITY_META, STATUS_META, TICKET_PRIORITIES, TICKET_STATUSES } from '@/lib/format';
import type { Role, TicketPriority, TicketStatus } from '@/lib/types';

const PAGE_SIZE = 5;

const selectClass =
  'block w-full appearance-none rounded-xl border border-slate-300 bg-white py-2.5 pl-3 pr-9 text-sm font-medium text-slate-800 shadow-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/30 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100';

function isStatus(value: string | null): value is TicketStatus {
  return value !== null && (TICKET_STATUSES as string[]).includes(value);
}

function isPriority(value: string | null): value is TicketPriority {
  return value !== null && (TICKET_PRIORITIES as string[]).includes(value);
}

function RowsSkeleton() {
  return (
    <ul className="divide-y divide-slate-100 dark:divide-slate-800" aria-hidden="true">
      {Array.from({ length: PAGE_SIZE }).map((_, index) => (
        <li key={index} className="animate-pulse px-5 py-5">
          <div className="flex items-start gap-4">
            <div className="h-9 w-9 shrink-0 rounded-full bg-slate-200 dark:bg-slate-800" />
            <div className="flex-1">
              <div className="h-4 w-2/3 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="mt-2.5 h-3 w-11/12 rounded bg-slate-100 dark:bg-slate-800" />
              <div className="mt-3 flex gap-2">
                <div className="h-6 w-20 rounded-full bg-slate-200 dark:bg-slate-800" />
                <div className="h-6 w-16 rounded-full bg-slate-200 dark:bg-slate-800" />
              </div>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}

/**
 * Client-side ticket list: filters, debounced search and pagination are owned
 * by TanStack Query. Previous rows stay visible while the next page loads, and
 * live Socket.IO events arriving through LivePill invalidate the cache so new
 * tickets show up without a refresh.
 */
export function TicketsClient({ role }: { role: Role }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();

  const initialStatus = isStatus(searchParams.get('status')) ? (searchParams.get('status') as TicketStatus) : '';
  const initialPriority = isPriority(searchParams.get('priority'))
    ? (searchParams.get('priority') as TicketPriority)
    : '';
  const initialPageParam = Number.parseInt(searchParams.get('page') ?? '1', 10);

  const [status, setStatus] = useState<TicketStatus | ''>(initialStatus);
  const [priority, setPriority] = useState<TicketPriority | ''>(initialPriority);
  const [page, setPage] = useState(Number.isFinite(initialPageParam) && initialPageParam > 0 ? initialPageParam : 1);
  const [searchText, setSearchText] = useState('');
  const debouncedSearch = useDebouncedValue(searchText, 350);
  const [modalOpen, setModalOpen] = useState(searchParams.get('new') === '1');

  // Reset to the first page whenever the debounced search term changes.
  const previousSearch = useRef(debouncedSearch);
  useEffect(() => {
    if (previousSearch.current !== debouncedSearch) {
      previousSearch.current = debouncedSearch;
      setPage(1);
    }
  }, [debouncedSearch]);

  // Support deep links such as /tickets?new=1 from the dashboard.
  useEffect(() => {
    if (searchParams.get('new') === '1') setModalOpen(true);
  }, [searchParams]);

  const filters = useMemo(
    () => ({
      status: status || undefined,
      priority: priority || undefined,
      search: debouncedSearch.trim() || undefined,
      page,
      limit: PAGE_SIZE,
    }),
    [status, priority, debouncedSearch, page]
  );

  const { data, isPending, isError, error, refetch, isFetching, isPlaceholderData } = useTickets(filters);

  const hasActiveFilters = Boolean(status || priority || searchText.trim());
  const searchSettling = searchText.trim() !== debouncedSearch.trim();

  const clearFilters = useCallback(() => {
    setStatus('');
    setPriority('');
    setSearchText('');
    setPage(1);
  }, []);

  const closeModal = useCallback(() => {
    setModalOpen(false);
    if (searchParams.get('new') === '1') {
      router.replace('/tickets', { scroll: false });
    }
  }, [router, searchParams]);

  const handleCreated = useCallback(() => {
    // Clear filters so the newly created ticket (newest first) is guaranteed
    // to be visible on page 1, then refetch the list from page 1.
    setStatus('');
    setPriority('');
    setSearchText('');
    setPage(1);
    setModalOpen(false);
    if (searchParams.get('new') === '1') {
      router.replace('/tickets', { scroll: false });
    }
    void queryClient.invalidateQueries({ queryKey: ['tickets'] });
  }, [queryClient, router, searchParams]);

  const pageInfo = data?.pagination;
  const tickets = data?.items ?? [];

  return (
    <div className="space-y-6">
      {/* Page heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Shared queue</p>
            <LivePill />
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl dark:text-white">
            Tickets
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600 dark:text-slate-300">
            {role === 'customer'
              ? 'Every request you have raised, with its latest status. New comments and status changes appear here live.'
              : 'Search, filter and open any request in your workspace. New tickets and updates appear here live.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-600/20 transition hover:bg-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          New ticket
        </button>
      </div>

      {/* Filters + list */}
      <section
        aria-label="Ticket list"
        className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="grid gap-3 border-b border-slate-100 p-4 sm:grid-cols-2 lg:grid-cols-[1fr_180px_180px_auto] lg:items-end dark:border-slate-800">
          <div>
            <label htmlFor="ticket-search" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Search
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="ticket-search"
                type="search"
                value={searchText}
                onChange={(event) => setSearchText(event.target.value)}
                placeholder="Search title or description…"
                className="block w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-9 pr-9 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/30 dark:border-slate-700 dark:bg-slate-950/50 dark:text-white"
              />
              {searchText && (
                <button
                  type="button"
                  onClick={() => setSearchText('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="ticket-status-filter" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Status
            </label>
            <select
              id="ticket-status-filter"
              value={status}
              onChange={(event) => {
                const value = isStatus(event.target.value) ? event.target.value : '';
                setStatus(value);
                setPage(1);
              }}
              className={selectClass}
            >
              <option value="">All statuses</option>
              {TICKET_STATUSES.map((value) => (
                <option key={value} value={value}>
                  {STATUS_META[value].label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="ticket-priority-filter" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Priority
            </label>
            <select
              id="ticket-priority-filter"
              value={priority}
              onChange={(event) => {
                const value = isPriority(event.target.value) ? event.target.value : '';
                setPriority(value);
                setPage(1);
              }}
              className={selectClass}
            >
              <option value="">All priorities</option>
              {TICKET_PRIORITIES.map((value) => (
                <option key={value} value={value}>
                  {PRIORITY_META[value].label}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={clearFilters}
            disabled={!hasActiveFilters}
            className="inline-flex h-[42px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <FilterX className="h-4 w-4" aria-hidden="true" />
            Clear
          </button>
        </div>

        {/* Result summary */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          <span aria-live="polite">
            {isPending ? (
              'Loading tickets…'
            ) : isError ? (
              'Could not load tickets'
            ) : (
              <>
                <span className="font-semibold text-slate-700 dark:text-slate-200">{pageInfo?.total ?? 0}</span>{' '}
                {(pageInfo?.total ?? 0) === 1 ? 'ticket' : 'tickets'}
                {hasActiveFilters ? ' match your filters' : ' in this workspace'}
                {searchSettling ? ' · searching…' : ''}
              </>
            )}
          </span>
          {isFetching && !isPending && (
            <span className="inline-flex items-center gap-1.5 font-medium text-indigo-600 dark:text-indigo-400">
              <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              Updating…
            </span>
          )}
        </div>

        {isPending ? (
          <RowsSkeleton />
        ) : isError ? (
          <div role="alert" className="flex flex-col items-center px-6 py-14 text-center">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-300">
              <AlertTriangle className="h-6 w-6" aria-hidden="true" />
            </span>
            <h2 className="mt-4 text-base font-semibold text-slate-900 dark:text-white">
              We couldn’t load your tickets
            </h2>
            <p className="mt-1.5 max-w-sm text-sm leading-6 text-slate-600 dark:text-slate-300">
              {error instanceof Error ? error.message : 'Please try again in a moment.'}
            </p>
            <button
              type="button"
              onClick={() => void refetch()}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Try again
            </button>
          </div>
        ) : tickets.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={Inbox}
              title={hasActiveFilters ? 'No tickets match these filters' : 'No tickets yet'}
              description={
                hasActiveFilters
                  ? 'Try a different search term or clear the filters to see the whole queue.'
                  : role === 'customer'
                    ? 'Raise your first request and follow its progress right here.'
                    : 'When a customer raises a request it will appear here instantly.'
              }
              action={
                hasActiveFilters ? (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
                  >
                    <FilterX className="h-4 w-4" aria-hidden="true" />
                    Clear filters
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setModalOpen(true)}
                    className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    New ticket
                  </button>
                )
              }
            />
          </div>
        ) : (
          <ul
            className={cn(
              'divide-y divide-slate-100 transition-opacity dark:divide-slate-800',
              isPlaceholderData && 'opacity-60'
            )}
          >
            {tickets.map((ticket) => (
              <li key={ticket._id}>
                <Link
                  href={`/tickets/${ticket._id}`}
                  className="group flex flex-col gap-3 px-5 py-4 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500 sm:flex-row sm:items-start dark:hover:bg-slate-800/50"
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 text-xs font-bold text-white shadow-sm">
                    {getInitials(ticket.createdBy?.name || 'User')}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                        #{ticket.ticketNumber}
                      </span>
                      <h2 className="text-sm font-semibold text-slate-900 group-hover:text-indigo-700 dark:text-white dark:group-hover:text-indigo-300">
                        {ticket.title}
                      </h2>
                    </div>
                    <p className="mt-1 line-clamp-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
                      {ticket.description}
                    </p>
                    <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                      {ticket.createdBy?.name || 'Unknown requester'}
                      {ticket.assignee ? ` · assigned to ${ticket.assignee.name}` : ' · unassigned'} · updated{' '}
                      {formatDateTime(ticket.updatedAt)}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-col sm:items-end">
                    <div className="flex items-center gap-2">
                      <PriorityBadge priority={ticket.priority} />
                      <StatusBadge status={ticket.status} />
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-400 transition group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
                      Open ticket
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}

        {!isPending && !isError && pageInfo && (
          <Pagination
            page={pageInfo.page}
            totalPages={pageInfo.totalPages}
            total={pageInfo.total}
            limit={pageInfo.limit}
            onPageChange={(nextPage) => setPage(nextPage)}
            disabled={isFetching}
          />
        )}
      </section>

      <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">
        Filters are sent to the API as query parameters (<span className="font-mono">status</span>,{' '}
        <span className="font-mono">priority</span>, <span className="font-mono">search</span>,{' '}
        <span className="font-mono">page</span>, <span className="font-mono">limit</span>) — pagination and
        search run in the database, not in the browser.
      </p>

      <NewTicketModal open={modalOpen} onClose={closeModal} onCreated={handleCreated} />
    </div>
  );
}
