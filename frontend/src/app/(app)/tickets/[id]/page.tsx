import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { Forbidden403 } from '@/components/forbidden-403';
import { TicketDetailClient } from '@/components/tickets/ticket-detail-client';
import { getSession } from '@/lib/auth';
import { serverGet } from '@/lib/server-api';
import type { Ticket, TicketComment } from '@/lib/types';

export const metadata: Metadata = {
  title: 'Ticket details',
};

const OBJECT_ID = /^[0-9a-fA-F]{24}$/;

/**
 * Server-rendered ticket detail page.
 *  - invalid ObjectId → notFound()
 *  - expired access cookie → refresh route, then back here
 *  - ticket of another customer/tenant → 404 from API → notFound()
 *  - forbidden → 403 panel
 * The initial ticket + comments are fetched on the server; the client component
 * then owns optimistic status updates, comments and live updates.
 */
export default async function TicketDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!OBJECT_ID.test(id)) notFound();

  const session = await getSession();
  if (!session) redirect('/login');

  const refreshUrl = `/api/auth/refresh?next=${encodeURIComponent(`/tickets/${id}`)}`;

  const [ticketResult, commentsResult] = await Promise.all([
    serverGet<Ticket>(`/tickets/${id}`),
    serverGet<TicketComment[]>(`/tickets/${id}/comments`),
  ]);

  if (ticketResult.status === 401 || commentsResult.status === 401) {
    redirect(refreshUrl);
  }

  if (ticketResult.status === 403 || commentsResult.status === 403) {
    return (
      <Forbidden403
        title="This ticket isn’t available to your account"
        message="Customers can only open tickets they created themselves. If you need access, ask an admin in your workspace."
      />
    );
  }

  if (ticketResult.status === 404 || commentsResult.status === 404) {
    notFound();
  }

  if (!ticketResult.ok) {
    throw new Error(`Unable to load ticket: ${ticketResult.error.message}`);
  }

  return (
    <TicketDetailClient
      ticket={ticketResult.data}
      initialComments={commentsResult.ok ? commentsResult.data : undefined}
      session={session}
    />
  );
}
