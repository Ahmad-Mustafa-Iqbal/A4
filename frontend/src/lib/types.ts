export type Role = 'admin' | 'agent' | 'customer';
export type TicketStatus = 'open' | 'in_progress' | 'resolved' | 'closed';
export type TicketPriority = 'low' | 'medium' | 'high';

export interface SessionUser {
  userId: string;
  tenantId: string;
  role: Role;
  email: string;
  name: string;
}

export interface ApiUser {
  _id: string;
  name: string;
  email: string;
  role: Role;
  createdAt?: string;
  updatedAt?: string;
}

export interface Ticket {
  _id: string;
  ticketNumber: number;
  title: string;
  description: string;
  priority: TicketPriority;
  status: TicketStatus;
  assignee: ApiUser | null;
  createdBy: ApiUser;
  createdAt: string;
  updatedAt: string;
}

export interface TicketComment {
  _id: string;
  ticketId: string;
  authorId: ApiUser;
  body: string;
  createdAt: string;
  updatedAt: string;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedTickets {
  items: Ticket[];
  pagination: Pagination;
}

export interface TicketStats {
  open: number;
  in_progress: number;
  resolved: number;
  closed: number;
  total: number;
}

export interface Plan {
  id: string;
  name: string;
  tagline: string;
  priceMonthly: number;
  currency: string;
  highlighted: boolean;
  badge?: string;
  ctaLabel: string;
  features: string[];
}

export interface ApiErrorPayload {
  code: string;
  message: string;
  correlationId?: string;
  details?: Array<{ path: string; message: string }>;
}
