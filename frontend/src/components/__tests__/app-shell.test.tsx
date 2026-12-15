import { render, screen, within } from '@testing-library/react';
import { AppShell } from '@/components/app-shell';
import type { Role, SessionUser } from '@/lib/types';

const replace = jest.fn();
const refresh = jest.fn();
let currentPathname = '/dashboard';

jest.mock('next/navigation', () => ({
  usePathname: () => currentPathname,
  useRouter: () => ({ replace, refresh, push: jest.fn(), prefetch: jest.fn(), back: jest.fn() }),
}));

function sessionFor(role: Role): SessionUser {
  return {
    userId: '64b7f0c2a1b2c3d4e5f60720',
    tenantId: '64b7f0c2a1b2c3d4e5f60710',
    role,
    email: `${role}@acme.com`,
    name: role === 'admin' ? 'Amina Admin' : role === 'agent' ? 'Adeel Agent' : 'Cara Customer',
  };
}

function renderShell(role: Role) {
  return render(
    <AppShell session={sessionFor(role)}>
      <h1>Page content</h1>
    </AppShell>
  );
}

beforeEach(() => {
  currentPathname = '/dashboard';
  replace.mockReset();
  refresh.mockReset();
});

describe('AppShell role-based navigation', () => {
  it('shows the Users link, role badge and admin hint for admins', () => {
    renderShell('admin');
    const nav = screen.getByRole('navigation', { name: 'Workspace navigation' });

    const usersLink = within(nav).getByRole('link', { name: 'Users' });
    expect(usersLink).toHaveAttribute('href', '/admin/users');
    expect(within(nav).getByRole('link', { name: 'Dashboard' })).toHaveAttribute('aria-current', 'page');
    expect(within(nav).getByRole('link', { name: 'Tickets' })).toHaveAttribute('href', '/tickets');
    expect(screen.getByText('Admin')).toBeInTheDocument();
    expect(screen.queryByText(/User management is available/)).not.toBeInTheDocument();
  });

  it('hides the admin Users link from agents and explains why', () => {
    renderShell('agent');
    const nav = screen.getByRole('navigation', { name: 'Workspace navigation' });

    expect(within(nav).queryByRole('link', { name: 'Users' })).not.toBeInTheDocument();
    expect(within(nav).getByRole('link', { name: 'Tickets' })).toBeInTheDocument();
    expect(screen.getByText('Agent')).toBeInTheDocument();
    expect(screen.getByText('User management is available to workspace admins.')).toBeInTheDocument();
  });

  it('hides the Users link from customers and shows their private-scope hint', () => {
    renderShell('customer');
    const nav = screen.getByRole('navigation', { name: 'Workspace navigation' });

    expect(within(nav).queryByRole('link', { name: 'Users' })).not.toBeInTheDocument();
    expect(screen.getByText('Customer')).toBeInTheDocument();
    expect(screen.getByText('Your workspace shows only tickets you created.')).toBeInTheDocument();
    // The page content passed in is still rendered inside the shared shell.
    expect(screen.getByRole('heading', { name: 'Page content' })).toBeInTheDocument();
  });
});
