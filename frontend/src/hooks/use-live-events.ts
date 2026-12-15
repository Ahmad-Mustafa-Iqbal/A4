'use client';

import { useEffect, useRef, useState } from 'react';

export interface LiveEvent {
  type: 'ticket:created' | 'ticket:updated' | 'comment:added';
  ticketId: string | null;
  at: number;
}

/**
 * Subscribes to the same-origin SSE bridge (/api/events). The server holds the
 * authenticated Socket.IO connection; this hook only receives event metadata.
 * EventSource reconnects automatically if the stream drops.
 */
export function useLiveEvents(onEvent: (event: LiveEvent) => void): { connected: boolean } {
  const handlerRef = useRef(onEvent);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    handlerRef.current = onEvent;
  }, [onEvent]);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof EventSource === 'undefined') {
      return;
    }

    const source = new EventSource('/api/events');

    const handleReady = () => setConnected(true);
    const handleStatus = (event: MessageEvent) => {
      try {
        const data = JSON.parse(event.data) as { connected?: boolean };
        setConnected(Boolean(data.connected));
      } catch {
        // Ignore malformed status frames.
      }
    };
    const handleTicket = (event: MessageEvent) => {
      try {
        const payload = JSON.parse(event.data) as LiveEvent;
        if (payload?.type) handlerRef.current(payload);
      } catch {
        // Ignore malformed event frames.
      }
    };

    source.addEventListener('ready', handleReady);
    source.addEventListener('status', handleStatus as EventListener);
    source.addEventListener('ticket', handleTicket as EventListener);
    source.onerror = () => setConnected(false);

    return () => {
      source.removeEventListener('ready', handleReady);
      source.removeEventListener('status', handleStatus as EventListener);
      source.removeEventListener('ticket', handleTicket as EventListener);
      source.close();
    };
  }, []);

  return { connected };
}
