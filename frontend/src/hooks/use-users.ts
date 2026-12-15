'use client';

import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import type { ApiUser } from '@/lib/types';

export function useUsers(initialData?: ApiUser[]) {
  return useQuery<ApiUser[]>({
    queryKey: ['users'],
    queryFn: () => apiFetch<ApiUser[]>('/users'),
    initialData,
    initialDataUpdatedAt: initialData ? Date.now() : undefined,
    staleTime: initialData ? 15_000 : 0,
  });
}
