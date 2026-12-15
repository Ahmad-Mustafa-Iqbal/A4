import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { TicketDetailClient } from '@/components/tickets/ticket-detail-client';
import { ToastProvider } from '@/components/toast';
import { ApiClientError, apiFetch } from '@/lib/api-client';
import type { Role, SessionUser, Ticket } from '@/lib/types';

jest.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: jest.fn(), replace: jest.fn(), push: jest.fn(), prefetch: jest.fn() }),
  usePathname: () => '/tickets',
  useSearchParams: () => new URLSearchParams(),
}));

jest.mock('@/lib/api-client', () => {
  const actual = jest.requireActual('@/lib/api-client');
  return { ...actual, apiFetch: jest.fn() };
});

const apiFetchMock = apiFetch as jest.MockedFunction<typeof apiFetch>;

const TICKET_ID = '64b7f0c2a1b2c3d4e5f60718';

const baseTicket: Ticket = {
  _id: TICKET_ID,
  ticketNumber: 26,
  title: 'Checkout page stuck on loading spinner',
  description: 'The checkout page never finishes loading when the cart has more than three items.',
  priority: 'high',
  status: 'open',
  assignee: null,
  createdBy: {
    _id: '64b7f0c2a1b2c3d4e5f60719',
    name: 'Cara Customer',
    email: 'customer1@acme.com',
    role: 'customer',
  },
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
};

function sessionFor(role: Role): SessionUser {
  return {
    userId: '64b7f0c2a1b2c3d4e5f60720',
    tenantId: '64b7f0c2a1b2c3d4e5f60710',
    role,
    email: `${role}1@acme.com`,
    name: role === 'agent' ? 'Adeel Agent' : 'Cara Customer',
  };
}

function renderDetail(role: Role = 'agent') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  queryClient.setQueryData(['ticket', TICKET_ID], baseTicket);

  return render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <TicketDetailClient ticket={baseTicket} initialComments={[]} session={sessionFor(role)} />
      </ToastProvider>
    </QueryClientProvider>
  );
}

beforeEach(() => {
  apiFetchMock.mockReset();
});

describe('TicketDetailClient optimistic status updates', () => {
  it('shows the new status immediately, then rolls back on 409 with an inline error', async () => {
    let rejectPatch: (reason?: unknown) => void = () => undefined;
    apiFetchMock.mockImplementation((path, init) => {
      if (path === `/tickets/${TICKET_ID}` && init?.method === 'PATCH') {
        return new Promise<Ticket>((_resolve, reject) => {
          rejectPatch = reject;
        });
      }
      // Refetches triggered by onSettled invalidation return the server state.
      return Promise.resolve(baseTicket);
    });

    const user = userEvent.setup();
    renderDetail('agent');

    const select = screen.getByLabelText('Move this ticket') as HTMLSelectElement;
    expect(select.value).toBe('open');

    await user.selectOptions(select, 'resolved');

    // Optimistic phase — cache updated before the API answered.
    await waitFor(() => expect(select.value).toBe('resolved'));
    expect(screen.getByTestId('ticket-status-badge')).toHaveTextContent('Resolved');
    expect(screen.getByTestId('sidebar-status-badge')).toHaveTextContent('Resolved');
    expect(screen.getByText(/Saving optimistically/)).toBeInTheDocument();
    expect(apiFetchMock).toHaveBeenCalledWith(
      `/tickets/${TICKET_ID}`,
      expect.objectContaining({ method: 'PATCH', body: JSON.stringify({ status: 'resolved' }) })
    );

    // Server rejects the jump open → resolved with 409 INVALID_STATUS_TRANSITION.
    await act(async () => {
      rejectPatch(
        new ApiClientError(
          "Cannot transition ticket status from 'open' to 'resolved'",
          409,
          'INVALID_STATUS_TRANSITION'
        )
      );
    });

    // Rollback phase — snapshot restored, error shown inline.
    await waitFor(() => expect(select.value).toBe('open'));
    expect(screen.getByTestId('ticket-status-badge')).toHaveTextContent('Open');
    expect(screen.getByTestId('sidebar-status-badge')).toHaveTextContent('Open');

    const alert = await screen.findByTestId('status-error');
    expect(alert).toHaveTextContent('Change rolled back');
    expect(alert).toHaveTextContent("Cannot transition ticket status from 'open' to 'resolved'");
    await waitFor(() => expect(select).not.toBeDisabled());
  });

  it('keeps the optimistic status and confirms it when the API accepts the transition', async () => {
    let resolvePatch: (ticket: Ticket) => void = () => undefined;
    apiFetchMock.mockImplementation((path, init) => {
      if (path === `/tickets/${TICKET_ID}` && init?.method === 'PATCH') {
        return new Promise<Ticket>((resolve) => {
          resolvePatch = resolve;
        });
      }
      return Promise.resolve({ ...baseTicket, status: 'in_progress' });
    });

    const user = userEvent.setup();
    renderDetail('agent');

    const select = screen.getByLabelText('Move this ticket') as HTMLSelectElement;
    await user.selectOptions(select, 'in_progress');

    // Visible before the server replies.
    await waitFor(() => expect(select.value).toBe('in_progress'));
    expect(screen.getByTestId('ticket-status-badge')).toHaveTextContent('In Progress');

    await act(async () => {
      resolvePatch({ ...baseTicket, status: 'in_progress', updatedAt: '2026-12-01T11:00:00.000Z' });
    });

    await waitFor(() => expect(select).not.toBeDisabled());
    expect(select.value).toBe('in_progress');
    expect(screen.getByTestId('ticket-status-badge')).toHaveTextContent('In Progress');
    expect(screen.queryByTestId('status-error')).not.toBeInTheDocument();
    expect(await screen.findByText('Status updated to In Progress')).toBeInTheDocument();
  });

  it('gives customers a read-only status panel instead of a select', () => {
    renderDetail('customer');

    expect(screen.queryByLabelText('Move this ticket')).not.toBeInTheDocument();
    expect(
      screen.getByText(/Only agents and admins can move a ticket through the workflow/)
    ).toBeInTheDocument();
    expect(screen.getByTestId('ticket-status-badge')).toHaveTextContent('Open');
  });
});
