'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import type { PaginatedTickets } from '@/lib/types';

export interface TicketFilters {
  status?: string;
  priority?: string;
  search?: string;
  page: number;
  limit?: number;
}

/** Builds the query string sent through the BFF proxy to GET /api/v1/tickets. */
export function buildTicketsQuery(filters: TicketFilters): string {
  const params = new URLSearchParams();
  if (filters.status) params.set('status', filters.status);
  if (filters.priority) params.set('priority', filters.priority);
  if (filters.search?.trim()) params.set('search', filters.search.trim());
  params.set('page', String(filters.page));
  params.set('limit', String(filters.limit ?? 5));
  return params.toString();
}

/**
 * Server-state hook for the tickets list. Filters and page are part of the
 * query key, so changing any of them fetches the matching page. Previous rows
 * stay visible while the next page loads.
 */
export function useTickets(filters: TicketFilters) {
  const query = buildTicketsQuery(filters);

  return useQuery<PaginatedTickets>({
    queryKey: ['tickets', query],
    queryFn: () => apiFetch<PaginatedTickets>(`/tickets?${query}`),
    placeholderData: keepPreviousData,
  });
}
