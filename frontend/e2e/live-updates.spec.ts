import { expect, test } from '@playwright/test';
import { ACME, login, submitNewTicket, ticketRow } from './helpers';

test.describe('Live updates across two browsers (same tenant)', () => {
  test('new ticket, status change and comment appear in the other browser without a refresh', async ({
    browser,
  }) => {
    const customerContext = await browser.newContext();
    const agentContext = await browser.newContext();
    const customer = await customerContext.newPage();
    const agent = await agentContext.newPage();

    try {
      // Two independent sessions (separate cookie jars) in the Acme tenant.
      await login(customer, ACME.customer);
      await login(agent, ACME.agent);

      // Agent watches the ticket list. A window flag detects any full reload.
      await agent.goto('/tickets');
      await expect(agent.getByTitle('Live updates connected')).toBeVisible();
      await agent.evaluate(() => {
        (window as unknown as { __noReload?: boolean }).__noReload = true;
      });

      // 1) Customer creates a ticket from the UI.
      const title = `Live update check ${Date.now()}`;
      const description = 'Created in the customer browser while the agent watches the ticket list.';
      await customer.goto('/tickets?new=1');
      await submitNewTicket(customer, { title, description, priority: 'high' });
      await expect(ticketRow(customer, title)).toBeVisible();

      // ...it appears in the agent's list through SSE + TanStack Query invalidation.
      await expect(ticketRow(agent, title)).toBeVisible({ timeout: 20_000 });
      expect(await agent.evaluate(() => (window as unknown as { __noReload?: boolean }).__noReload)).toBe(true);

      // 2) Both open the same ticket detail page.
      await ticketRow(agent, title).click();
      await expect(agent).toHaveURL(/\/tickets\/[0-9a-f]{24}$/);
      const ticketUrl = agent.url();

      await customer.goto(ticketUrl);
      await expect(customer.getByTitle('Live updates connected')).toBeVisible();
      await expect(agent.getByTitle('Live updates connected')).toBeVisible();
      await customer.evaluate(() => {
        (window as unknown as { __noReload?: boolean }).__noReload = true;
      });

      // 3) Agent moves the ticket Open → In Progress.
      await agent.getByLabel('Move this ticket').selectOption('in_progress');
      await expect(agent.getByTestId('ticket-status-badge')).toHaveText('In Progress');

      // Customer's already-open page updates live, with no reload.
      await expect(customer.getByTestId('ticket-status-badge')).toHaveText('In Progress', {
        timeout: 20_000,
      });
      await expect(customer.getByTestId('sidebar-status-badge')).toHaveText('In Progress');
      await expect(customer.getByTestId('live-stamp')).toBeVisible();
      expect(
        await customer.evaluate(() => (window as unknown as { __noReload?: boolean }).__noReload)
      ).toBe(true);

      // 4) Agent posts a comment; the customer sees it appear live.
      const comment = `Looking into this now — reproduced on staging ${Date.now()}`;
      await agent.getByLabel('Add a comment').fill(comment);
      await agent.getByRole('button', { name: /^post comment$/i }).click();
      await expect(agent.getByText(comment)).toBeVisible();

      await expect(customer.getByText(comment)).toBeVisible({ timeout: 20_000 });
      await expect(customer.getByText('1', { exact: true })).toBeVisible();
      expect(
        await customer.evaluate(() => (window as unknown as { __noReload?: boolean }).__noReload)
      ).toBe(true);
    } finally {
      await customerContext.close();
      await agentContext.close();
    }
  });

  test('tenant isolation: a Globex user never receives Acme live events', async ({ browser }) => {
    const acmeContext = await browser.newContext();
    const globexContext = await browser.newContext();
    const acme = await acmeContext.newPage();
    const globex = await globexContext.newPage();

    try {
      await login(acme, ACME.customer);
      await login(globex, 'customer1@globex.com');

      await globex.goto('/tickets');
      await expect(globex.getByTitle('Live updates connected')).toBeVisible();

      // Acme customer creates a ticket.
      const title = `Tenant isolation check ${Date.now()}`;
      await acme.goto('/tickets?new=1');
      await submitNewTicket(acme, {
        title,
        description: 'This ticket belongs to Acme and must never appear in the Globex workspace.',
        priority: 'medium',
      });
      await expect(ticketRow(acme, title)).toBeVisible();

      // Globex stays unaware: no row, no leaked data.
      await globex.waitForTimeout(1500);
      await expect(ticketRow(globex, title)).toHaveCount(0);
      await expect(globex.getByText(title)).toHaveCount(0);
    } finally {
      await acmeContext.close();
      await globexContext.close();
    }
  });
});
