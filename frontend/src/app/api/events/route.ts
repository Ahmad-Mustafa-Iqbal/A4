import { type NextRequest, NextResponse } from 'next/server';
import { io as createSocketClient, type Socket } from 'socket.io-client';
import { ACCESS_COOKIE, REFRESH_COOKIE, verifyAccessToken } from '@/lib/auth';
import { backendBaseUrl, refreshSession, setAuthCookies, type AuthTokens } from '@/lib/backend';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/**
 * Server-Sent Events bridge. The browser opens an EventSource on this same-origin
 * route; the Next.js server connects to the backend Socket.IO server using the
 * httpOnly access cookie and streams only the relevant event metadata (type and
 * ticket id) to the client. On the client, TanStack Query invalidates and refetches.
 */
export async function GET(req: NextRequest) {
  let accessToken = req.cookies.get(ACCESS_COOKIE)?.value ?? null;
  const refreshToken = req.cookies.get(REFRESH_COOKIE)?.value ?? null;
  let session = await verifyAccessToken(accessToken);
  let rotatedTokens: AuthTokens | null = null;

  if (!session && refreshToken) {
    rotatedTokens = await refreshSession(refreshToken);
    if (rotatedTokens) {
      accessToken = rotatedTokens.accessToken;
      session = await verifyAccessToken(accessToken);
    }
  }

  if (!session || !accessToken) {
    return NextResponse.json(
      { success: false, error: { code: 'UNAUTHORIZED', message: 'Live updates require a valid session.' } },
      { status: 401 }
    );
  }

  const encoder = new TextEncoder();
  let socket: Socket | null = null;
  let heartbeat: ReturnType<typeof setInterval> | null = null;
  let closed = false;

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const send = (event: string, data: unknown) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
        } catch {
          // Stream already closed by the runtime.
        }
      };

      const cleanup = () => {
        if (closed) return;
        closed = true;
        if (heartbeat) clearInterval(heartbeat);
        socket?.disconnect();
        try {
          controller.close();
        } catch {
          // Already closed.
        }
      };

      send('ready', { connected: true });

      socket = createSocketClient(backendBaseUrl(), {
        auth: { token: accessToken },
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
        timeout: 5000,
      });

      socket.on('connect', () => send('status', { connected: true }));
      socket.on('disconnect', () => send('status', { connected: false }));
      socket.on('connect_error', () => send('status', { connected: false }));

      const events = ['ticket:created', 'ticket:updated', 'comment:added'] as const;
      for (const eventName of events) {
        socket.on(eventName, (payload: any) => {
          const ticketId =
            payload?.ticket?._id ??
            payload?.comment?.ticketId ??
            payload?.ticketId ??
            payload?.ticket?.id ??
            null;
          send('ticket', {
            type: eventName,
            ticketId: ticketId ? String(ticketId) : null,
            at: Date.now(),
          });
        });
      }

      heartbeat = setInterval(() => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(': ping\n\n'));
        } catch {
          cleanup();
        }
      }, 20000);

      req.signal.addEventListener('abort', cleanup);
    },
    cancel() {
      closed = true;
      if (heartbeat) clearInterval(heartbeat);
      socket?.disconnect();
    },
  });

  const response = new NextResponse(stream, {
    status: 200,
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  });

  if (rotatedTokens) {
    setAuthCookies(response, rotatedTokens);
  }

  return response;
}
