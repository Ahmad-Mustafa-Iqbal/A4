import { expect, type Page } from '@playwright/test';

export const PASSWORD = 'Password123!';
export const ACME = {
  admin: 'admin@acme.com',
  agent: 'agent1@acme.com',
  customer: 'customer1@acme.com',
  customer2: 'customer2@acme.com',
};

/** Signs in through the real login form and waits for the dashboard. */
export async function login(page: Page, email: string, password: string = PASSWORD) {
  await page.goto('/login');
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: /^log in$/i }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
}

/** Fills and submits the New Ticket modal on /tickets (the dialog must be open). */
export async function submitNewTicket(
  page: Page,
  { title, description, priority = 'medium' }: { title: string; description: string; priority?: 'low' | 'medium' | 'high' }
) {
  const dialog = page.getByRole('dialog', { name: /raise a new ticket/i });
  await expect(dialog).toBeVisible();

  await dialog.getByLabel('Title').fill(title);
  await dialog.getByLabel('Description').fill(description);
  await dialog.locator(`label:has(input[name="priority"][value="${priority}"])`).click();
  await expect(dialog.locator(`input[name="priority"][value="${priority}"]`)).toBeChecked();

  await dialog.getByRole('button', { name: /^create ticket$/i }).click();
  await expect(dialog).toBeHidden({ timeout: 20_000 });
  await expect(page.getByText(/Ticket #\d+ created/)).toBeVisible();
}

export function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** A ticket row link in the tickets list (not the dashboard's recent list). */
export function ticketRow(page: Page, title: string) {
  return page.locator('section[aria-label="Ticket list"] ul li a', {
    hasText: title,
  });
}

/** Full name of a seeded user for assertions on the admin page. */
export const SEEDED_NAMES = {
  admin: 'Amina Admin',
  agent: 'Adeel Agent',
  customer: 'Cara Customer',
};
