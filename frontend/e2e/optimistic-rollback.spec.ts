import { expect, test } from '@playwright/test';
import { ACME, login, submitNewTicket, ticketRow } from './helpers';

test.describe('Optimistic status update with rollback', () => {
  test('invalid transition shows optimistically, is rejected with 409 and rolls back inline', async ({ page }) => {
    await login(page, ACME.agent);

    // Create a fresh Open ticket so the starting state is deterministic.
    const title = `Optimistic rollback demo ${Date.now()}`;
    await page.goto('/tickets?new=1');
    await submitNewTicket(page, {
      title,
      description: 'A fresh ticket used to demonstrate optimistic updates and rollback on an invalid transition.',
      priority: 'medium',
    });
    await ticketRow(page, title).click();
    await expect(page).toHaveURL(/\/tickets\/[0-9a-f]{24}$/);
    await expect(page.getByTestId('ticket-status-badge')).toHaveText('Open');
    await expect(page.getByTitle('Live updates connected')).toBeVisible();

    // Slow the status PATCH down so the optimistic UI stays on screen long enough
    // to observe (and screenshot) before the API answers.
    await page.route('**/api/backend/tickets/*', async (route) => {
      if (route.request().method() === 'PATCH') {
        await new Promise((resolve) => setTimeout(resolve, 2500));
      }
      await route.continue();
    });

    const select = page.getByLabel('Move this ticket');
    const badge = page.getByTestId('ticket-status-badge');

    // Open → Closed is not a valid workflow transition (must go via In Progress / Resolved).
    await select.selectOption('closed');

    // Optimistic phase: the UI already shows Closed while the request is in flight.
    await expect(badge).toHaveText('Closed');
    await expect(page.getByTestId('sidebar-status-badge')).toHaveText('Closed');
    await expect(page.getByText(/Saving optimistically/)).toBeVisible();
    await page.screenshot({ path: '../docs/tmp/optimistic-pending.png', fullPage: true });

    // Rejected by the API with 409 INVALID_STATUS_TRANSITION → rolled back.
    const alert = page.getByTestId('status-error');
    await expect(alert).toBeVisible({ timeout: 15_000 });
    await expect(alert).toContainText('Change rolled back');
    await expect(alert).toContainText("Cannot transition ticket status from 'open' to 'closed'");
    await expect(badge).toHaveText('Open');
    await expect(select).toHaveValue('open');
    await page.screenshot({ path: '../docs/tmp/optimistic-rolled-back.png', fullPage: true });

    // A valid transition succeeds and keeps the new status.
    await select.selectOption('in_progress');
    await expect(badge).toHaveText('In Progress');
    await expect(page.getByTestId('status-error')).toHaveCount(0);
    await expect(select).toHaveValue('in_progress');
    await expect(page.getByTestId('sidebar-status-badge')).toHaveText('In Progress');
  });
});
