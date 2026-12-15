'use client';

import { useCallback, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { Wifi, WifiOff } from 'lucide-react';
import { useLiveEvents, type LiveEvent } from '@/hooks/use-live-events';
import { cn } from '@/lib/format';

interface LivePillProps {
  /**
   * 'queries' invalidates TanStack Query caches (tickets, stats, users, the open
   * ticket and its comments). 'refresh' debounces router.refresh() for pages
   * built from server components (dashboard, admin users).
   */
  mode?: 'queries' | 'refresh';
  onEvent?: (event: LiveEvent) => void;
  className?: string;
}

/**
 * Small "Live" indicator plus the live-update subscriber. When the backend emits
 * ticket/comment events over Socket.IO, the SSE bridge forwards them here and
 * the affected data is re-fetched — no manual refresh needed.
 */
export function LivePill({ mode = 'queries', onEvent, className = '' }: LivePillProps) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const refreshTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onEventRef = useRef(onEvent);

  useEffect(() => {
    onEventRef.current = onEvent;
  }, [onEvent]);

  const handleEvent = useCallback(
    (event: LiveEvent) => {
      if (mode === 'refresh') {
        if (refreshTimer.current) clearTimeout(refreshTimer.current);
        refreshTimer.current = setTimeout(() => router.refresh(), 250);
      } else {
        void queryClient.invalidateQueries({ queryKey: ['tickets'] });
        void queryClient.invalidateQueries({ queryKey: ['stats'] });
        void queryClient.invalidateQueries({ queryKey: ['users'] });
        if (event.ticketId) {
          void queryClient.invalidateQueries({ queryKey: ['ticket', event.ticketId] });
          void queryClient.invalidateQueries({ queryKey: ['comments', event.ticketId] });
        }
      }
      onEventRef.current?.(event);
    },
    [mode, queryClient, router]
  );

  const { connected } = useLiveEvents(handleEvent);

  useEffect(
    () => () => {
      if (refreshTimer.current) clearTimeout(refreshTimer.current);
    },
    []
  );

  return (
    <span
      title={connected ? 'Live updates connected' : 'Reconnecting to live updates…'}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset whitespace-nowrap',
        connected
          ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-400/30'
          : 'bg-slate-100 text-slate-500 ring-slate-500/20 dark:bg-slate-800 dark:text-slate-400 dark:ring-slate-600/40',
        className
      )}
    >
      {connected ? (
        <>
          <span className="relative flex h-2 w-2" aria-hidden="true">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
          </span>
          Live
        </>
      ) : (
        <>
          <WifiOff className="h-3 w-3" aria-hidden="true" />
          Connecting
        </>
      )}
      <span className="sr-only">{connected ? 'updates connected' : 'live updates reconnecting'}</span>
    </span>
  );
}

/** Compact wifi glyph for headers where the full pill would be too wide. */
export function LiveIcon({ connected }: { connected: boolean }) {
  return connected ? (
    <Wifi className="h-4 w-4 text-emerald-500" aria-hidden="true" />
  ) : (
    <WifiOff className="h-4 w-4 text-slate-400" aria-hidden="true" />
  );
}
