'use client';

import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import type { Ticket } from '@/lib/types';

export function useTicket(ticketId: string, initialData?: Ticket) {
  return useQuery<Ticket>({
    queryKey: ['ticket', ticketId],
    queryFn: () => apiFetch<Ticket>(`/tickets/${ticketId}`),
    initialData,
    initialDataUpdatedAt: initialData ? Date.now() : undefined,
    staleTime: initialData ? 10_000 : 0,
  });
}
