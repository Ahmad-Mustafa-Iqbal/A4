import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AdminUsersClient } from '@/components/admin/admin-users-client';
import { ToastProvider } from '@/components/toast';
import { ApiClientError, apiFetch } from '@/lib/api-client';
import type { ApiUser, SessionUser } from '@/lib/types';

jest.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: jest.fn(), replace: jest.fn(), push: jest.fn(), prefetch: jest.fn() }),
}));

jest.mock('@/lib/api-client', () => {
  const actual = jest.requireActual('@/lib/api-client');
  return { ...actual, apiFetch: jest.fn() };
});

const apiFetchMock = apiFetch as jest.MockedFunction<typeof apiFetch>;

const adminUser: ApiUser = {
  _id: '64b7f0c2a1b2c3d4e5f60720',
  name: 'Amina Admin',
  email: 'admin@acme.com',
  role: 'admin',
  createdAt: '2026-11-01T09:00:00.000Z',
};
const agentUser: ApiUser = {
  _id: '64b7f0c2a1b2c3d4e5f60721',
  name: 'Adeel Agent',
  email: 'agent1@acme.com',
  role: 'agent',
  createdAt: '2026-11-05T09:00:00.000Z',
};
const customerUser: ApiUser = {
  _id: '64b7f0c2a1b2c3d4e5f60722',
  name: 'Cara Customer',
  email: 'customer1@acme.com',
  role: 'customer',
  createdAt: '2026-11-10T09:00:00.000Z',
};

const adminSession: SessionUser = {
  userId: adminUser._id,
  tenantId: '64b7f0c2a1b2c3d4e5f60710',
  role: 'admin',
  email: adminUser.email,
  name: adminUser.name,
};

function renderAdminUsers() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  queryClient.setQueryData(['users'], [adminUser, agentUser, customerUser]);

  return render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <AdminUsersClient initialUsers={[adminUser, agentUser, customerUser]} session={adminSession} />
      </ToastProvider>
    </QueryClientProvider>
  );
}

beforeEach(() => {
  apiFetchMock.mockReset();
});

describe('AdminUsersClient role management', () => {
  it('renders every member and disables only the signed-in admin’s own role select', () => {
    renderAdminUsers();

    const self = screen.getByLabelText('Role for Amina Admin') as HTMLSelectElement;
    const agent = screen.getByLabelText('Role for Adeel Agent') as HTMLSelectElement;
    const customer = screen.getByLabelText('Role for Cara Customer') as HTMLSelectElement;

    expect(self).toBeDisabled();
    expect(self.value).toBe('admin');
    expect(screen.getByText('You can’t change your own role.')).toBeInTheDocument();

    expect(agent).toBeEnabled();
    expect(agent.value).toBe('agent');
    expect(customer).toBeEnabled();
    expect(customer.value).toBe('customer');

    const row = customer.closest('li') as HTMLElement;
    expect(within(row).getByText('Cara Customer')).toBeInTheDocument();
    expect(within(row).getByText('customer1@acme.com')).toBeInTheDocument();
  });

  it('sends PATCH /users/:id/role and keeps the new role when the API accepts it', async () => {
    apiFetchMock.mockImplementation((path, init) => {
      if (init?.method === 'PATCH') return Promise.resolve({ ...customerUser, role: 'agent' });
      if (path === '/users') return Promise.resolve([adminUser, agentUser, { ...customerUser, role: 'agent' }]);
      return Promise.reject(new Error(`Unexpected request: ${path}`));
    });
    const user = userEvent.setup();
    renderAdminUsers();

    const select = screen.getByLabelText('Role for Cara Customer') as HTMLSelectElement;
    await user.selectOptions(select, 'agent');

    await waitFor(() =>
      expect(apiFetchMock).toHaveBeenCalledWith(`/users/${customerUser._id}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role: 'agent' }),
      })
    );
    await waitFor(() => expect(select).not.toBeDisabled());
    expect(select.value).toBe('agent');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(await screen.findByText('Cara Customer is now an Agent')).toBeInTheDocument();
  });

  it('rolls the select back and shows an inline error when the API rejects the change', async () => {
    let rejectPatch: (reason?: unknown) => void = () => undefined;
    apiFetchMock.mockImplementation((path, init) => {
      if (init?.method === 'PATCH') {
        return new Promise<ApiUser>((_resolve, reject) => {
          rejectPatch = reject;
        });
      }
      if (path === '/users') return Promise.resolve([adminUser, agentUser, customerUser]);
      return Promise.reject(new Error(`Unexpected request: ${path}`));
    });

    const user = userEvent.setup();
    renderAdminUsers();

    const select = screen.getByLabelText('Role for Cara Customer') as HTMLSelectElement;
    await user.selectOptions(select, 'admin');

    // Optimistic: the select already shows the requested role while pending.
    await waitFor(() => expect(select.value).toBe('admin'));
    expect(select).toBeDisabled();

    await act(async () => {
      rejectPatch(
        new ApiClientError("Role 'customer' is not authorized for this action", 403, 'FORBIDDEN')
      );
    });

    await waitFor(() => expect(select.value).toBe('customer'));
    expect(select).toBeEnabled();
    // The row shows an inline error and the toast announces the rollback.
    expect(await screen.findByText('You')).toBeDefined();
    const alerts = await screen.findAllByRole('alert');
    expect(alerts.some((node) => node.textContent?.includes("Role 'customer' is not authorized"))).toBe(true);
    const row = select.closest('li') as HTMLElement;
    expect(within(row).getByRole('alert')).toHaveTextContent(
      "Role 'customer' is not authorized for this action"
    );
    expect(select).toHaveAttribute('aria-invalid', 'true');
  });
});
