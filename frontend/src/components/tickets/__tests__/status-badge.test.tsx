import { render, screen } from '@testing-library/react';
import { PriorityBadge } from '@/components/tickets/priority-badge';
import { StatusBadge } from '@/components/tickets/status-badge';
import type { TicketPriority, TicketStatus } from '@/lib/types';

describe('StatusBadge', () => {
  it.each<[TicketStatus, string]>([
    ['open', 'Open'],
    ['in_progress', 'In Progress'],
    ['resolved', 'Resolved'],
    ['closed', 'Closed'],
  ])('renders the %s status as "%s"', (status, label) => {
    render(<StatusBadge status={status} />);
    const badge = screen.getByText(label);
    expect(badge).toBeInTheDocument();
    expect(badge).toHaveClass('rounded-full');
  });

  it('forwards extra attributes and custom classes to the badge element', () => {
    render(<StatusBadge status="open" className="custom-class" data-testid="badge" />);
    const badge = screen.getByTestId('badge');
    expect(badge).toHaveTextContent('Open');
    expect(badge).toHaveClass('custom-class');
  });
});

describe('PriorityBadge', () => {
  it.each<[TicketPriority, string]>([
    ['low', 'Low'],
    ['medium', 'Medium'],
    ['high', 'High'],
  ])('renders the %s priority as "%s"', (priority, label) => {
    render(<PriorityBadge priority={priority} />);
    expect(screen.getByText(label)).toBeInTheDocument();
  });
});
