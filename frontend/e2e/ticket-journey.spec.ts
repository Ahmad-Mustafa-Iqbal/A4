import { expect, test } from '@playwright/test';
import { ACME, login, submitNewTicket, ticketRow } from './helpers';

test.describe('Ticket journey', () => {
  test('customer logs in, creates a ticket through the modal and sees it in the list', async ({ page }) => {
    await login(page, ACME.customer);

    // Dashboard is server-rendered and greets the signed-in user (seeded customer
    // name is "Acme Customer 1", so the greeting starts with "Welcome back, Acme").
    await expect(page.getByRole('heading', { name: /welcome back, acme/i })).toBeVisible();
    await expect(page.getByText('Your access')).toBeVisible();

    // "New ticket" on the dashboard deep-links to /tickets?new=1 and opens the modal.
    await page.getByRole('link', { name: /^new ticket$/i }).click();
    await expect(page).toHaveURL(/\/tickets\?new=1$/);
    const dialog = page.getByRole('dialog', { name: /raise a new ticket/i });
    await expect(dialog).toBeVisible();

    const title = `Checkout button greyed out ${Date.now()}`;
    const description =
      'On the payment step the Place order button stays disabled even after choosing a saved card.';
    await submitNewTicket(page, { title, description, priority: 'high' });

    // Filters were reset and the list refetched, so the new ticket is on page 1.
    const row = ticketRow(page, title);
    await expect(row).toBeVisible();
    await expect(row).toContainText('High');
    await expect(row).toContainText('Open');

    // Open the ticket: server-rendered detail page matches the created ticket.
    await row.click();
    await expect(page).toHaveURL(/\/tickets\/[0-9a-f]{24}$/);
    await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();
    await expect(page.getByTestId('ticket-status-badge')).toHaveText('Open');
    await expect(page.getByText(description)).toBeVisible();
    await expect(page.getByText('No comments yet')).toBeVisible();

    // Customers get a read-only status panel (no select).
    await expect(page.getByLabel('Move this ticket')).toHaveCount(0);
  });

  test('ticket modal validates fields inline before submitting', async ({ page }) => {
    await login(page, ACME.customer);
    await page.goto('/tickets');
    await page.getByRole('button', { name: /^new ticket$/i }).click();

    const dialog = page.getByRole('dialog', { name: /raise a new ticket/i });
    await expect(dialog).toBeVisible();
    await dialog.getByLabel('Title').fill('ab');
    await dialog.getByLabel('Description').fill('too short');
    await dialog.getByRole('button', { name: /^create ticket$/i }).click();

    await expect(dialog.getByText('Title must be at least 3 characters')).toBeVisible();
    await expect(dialog.getByText('Describe the issue in at least 10 characters')).toBeVisible();
    await expect(dialog).toBeVisible();

    // Escape closes the dialog without creating anything.
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });

  test('ticket list supports search, status filter, clearing and pagination', async ({ page }) => {
    await login(page, ACME.agent);
    await page.goto('/tickets');
    await expect(ticketRow(page, '').first()).toBeVisible();

    // Filter by status through the labelled select.
    await page.getByLabel('Status', { exact: true }).selectOption('resolved');
    await expect(page).toHaveURL(/\/tickets$/);
    const rows = page.locator('section[aria-label="Ticket list"] ul li');
    await expect(rows.first()).toContainText('Resolved');
    await expect(page.getByText(/match your filters/)).toBeVisible();

    // Search narrows the results and shows the empty state for nonsense queries.
    await page.getByLabel('Search').fill('zzzz-no-ticket-matches-this');
    await expect(page.getByText('No tickets match these filters')).toBeVisible({ timeout: 10_000 });

    // Clear filters brings the full list back with pagination.
    await page.getByRole('button', { name: /^clear$/i }).click();
    await expect(page.getByLabel('Search')).toHaveValue('');
    const nextButton = page.getByRole('button', { name: 'Next page' });
    await expect(nextButton).toBeVisible();
    const firstBefore = await ticketRow(page, '').first().innerText();
    await nextButton.click();
    await expect(ticketRow(page, '').first()).not.toHaveText(firstBefore);
  });
});
