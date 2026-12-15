'use client';

import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import type { TicketComment } from '@/lib/types';

export function useComments(ticketId: string, initialData?: TicketComment[]) {
  return useQuery<TicketComment[]>({
    queryKey: ['comments', ticketId],
    queryFn: () => apiFetch<TicketComment[]>(`/tickets/${ticketId}/comments`),
    initialData,
    initialDataUpdatedAt: initialData ? Date.now() : undefined,
    staleTime: initialData ? 10_000 : 0,
  });
}
