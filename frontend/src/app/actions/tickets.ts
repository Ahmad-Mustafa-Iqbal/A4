'use server';

import { revalidatePath } from 'next/cache';
import { cookies } from 'next/headers';
import { createTicketSchema, toFieldErrors, type FieldErrors } from '@/lib/validation';
import { ACCESS_COOKIE } from '@/lib/auth';
import { backendRequest, readEnvelope } from '@/lib/backend';
import type { Ticket } from '@/lib/types';

export type CreateTicketState =
  | { ok: true; ticket: Ticket }
  | { ok: false; message: string; fieldErrors?: FieldErrors }
  | null;

/**
 * Server Action for ticket creation. The form is validated on the client for
 * fast feedback, then validated again here, and only the server holds the
 * httpOnly access cookie used to call POST /api/v1/tickets.
 */
export async function createTicketAction(
  _previousState: CreateTicketState,
  formData: FormData
): Promise<CreateTicketState> {
  const raw = {
    title: String(formData.get('title') ?? ''),
    description: String(formData.get('description') ?? ''),
    priority: String(formData.get('priority') ?? 'medium'),
  };

  const parsed = createTicketSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      message: 'Please fix the highlighted fields and try again.',
      fieldErrors: toFieldErrors(parsed.error),
    };
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(ACCESS_COOKIE)?.value;
  if (!token) {
    return { ok: false, message: 'Your session has expired. Please log in again to create a ticket.' };
  }

  try {
    const res = await backendRequest('/tickets', {
      method: 'POST',
      token,
      body: parsed.data,
    });
    const json = await readEnvelope<Ticket>(res);

    if (!res.ok || !json.success || !json.data) {
      return {
        ok: false,
        message: json.error?.message || 'The ticket could not be created. Please try again.',
      };
    }

    // Refresh server-rendered pages that show ticket counts/lists.
    revalidatePath('/tickets');
    revalidatePath('/dashboard');

    return { ok: true, ticket: json.data };
  } catch {
    return {
      ok: false,
      message: 'The DeskFlow API is unreachable right now. Your ticket was not created — please retry.',
    };
  }
}
