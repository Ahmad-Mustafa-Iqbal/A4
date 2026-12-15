import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { useTickets, buildTicketsQuery } from '@/hooks/use-tickets';
import { apiFetch } from '@/lib/api-client';
import type { PaginatedTickets } from '@/lib/types';

jest.mock('@/lib/api-client', () => ({
  apiFetch: jest.fn(),
}));

const apiFetchMock = apiFetch as jest.MockedFunction<typeof apiFetch>;

const pageOne: PaginatedTickets = {
  items: [
    {
      _id: '64b7f0c2a1b2c3d4e5f60718',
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
    },
  ],
  pagination: { page: 1, limit: 5, total: 6, totalPages: 2 },
};

const pageTwo: PaginatedTickets = {
  items: [{ ...pageOne.items[0], _id: '64b7f0c2a1b2c3d4e5f60720', ticketNumber: 21, title: 'Old ticket' }],
  pagination: { page: 2, limit: 5, total: 6, totalPages: 2 },
};

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  };
}

beforeEach(() => {
  apiFetchMock.mockReset();
});

describe('buildTicketsQuery', () => {
  it('serializes only active filters together with pagination', () => {
    expect(
      buildTicketsQuery({ status: 'open', priority: 'high', search: '  login ', page: 2, limit: 5 })
    ).toBe('status=open&priority=high&search=login&page=2&limit=5');

    expect(buildTicketsQuery({ search: '   ', page: 1 })).toBe('page=1&limit=5');
  });
});

describe('useTickets', () => {
  it('fetches the filtered, paginated ticket list through the BFF proxy', async () => {
    apiFetchMock.mockResolvedValueOnce(pageOne);
    const { result } = renderHook(
      () => useTickets({ status: 'open', priority: 'high', page: 1, limit: 5 }),
      { wrapper: createWrapper() }
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(apiFetchMock).toHaveBeenCalledTimes(1);
    expect(apiFetchMock).toHaveBeenCalledWith('/tickets?status=open&priority=high&page=1&limit=5');
    expect(result.current.data).toEqual(pageOne);
    expect(result.current.data?.pagination.totalPages).toBe(2);
  });

  it('refetches with a new query key when the page or filters change', async () => {
    apiFetchMock.mockResolvedValueOnce(pageOne).mockResolvedValueOnce(pageTwo);
    const { result, rerender } = renderHook(({ page }: { page: number }) => useTickets({ page, limit: 5 }), {
      initialProps: { page: 1 },
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    rerender({ page: 2 });

    await waitFor(() => expect(result.current.data).toEqual(pageTwo));
    expect(apiFetchMock).toHaveBeenLastCalledWith('/tickets?page=2&limit=5');
  });
});
