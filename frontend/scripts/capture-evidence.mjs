/**
 * Curated evidence capture for the Lab 4 report.
 * Drives the running production frontend on http://127.0.0.1:3001 (and the
 * backend it proxies to) with a real Chrome instance and writes screenshots
 * into ../docs/screenshots plus raw live-update frames into ../docs/tmp/live-frames.
 *
 * Run from frontend/:  node scripts/capture-evidence.mjs
 */
import { mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const HERE = dirname(fileURLToPath(import.meta.url));
const SHOTS = resolve(HERE, '../../docs/screenshots');
const FRAMES = resolve(HERE, '../../docs/tmp/live-frames');
mkdirSync(SHOTS, { recursive: true });
mkdirSync(FRAMES, { recursive: true });

const BASE = 'http://127.0.0.1:3001';
const PASSWORD = 'Password123!';
const ACCOUNTS = {
  admin: 'admin@acme.com',
  agent: 'agent1@acme.com',
  customer: 'customer1@acme.com',
};

const browser = await chromium.launch({ channel: 'chrome', headless: true });

const shot = async (page, name, { fullPage = false } = {}) => {
  await page.evaluate(() => window.scrollTo(0, 0)).catch(() => {});
  await page.screenshot({
    path: resolve(SHOTS, name),
    fullPage,
    animations: 'disabled',
    caret: 'initial',
  });
  console.log('captured', name);
};

async function login(page, email, password = PASSWORD) {
  await page.goto(`${BASE}/login`, { waitUntil: 'domcontentloaded' });
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: /^log in$/i }).click();
  await page.waitForURL(/\/dashboard$/, { timeout: 20_000 });
  await page.getByRole('heading', { level: 1 }).waitFor();
}

async function newContext(viewport = { width: 1440, height: 1000 }) {
  return browser.newContext({ viewport, deviceScaleFactor: 1 });
}

async function fillAndSubmitNewTicket(page, { title, description, priority = 'medium' }) {
  const dialog = page.getByRole('dialog', { name: /raise a new ticket/i });
  await dialog.waitFor({ state: 'visible' });
  await dialog.getByLabel('Title').fill(title);
  await dialog.getByLabel('Description').fill(description);
  await dialog.locator(`label:has(input[name="priority"][value="${priority}"])`).click();
  await dialog.getByLabel('Description').waitFor();
  await page.waitForTimeout(300);
  await dialog.getByRole('button', { name: /^create ticket$/i }).click();
  await dialog.waitFor({ state: 'hidden', timeout: 20_000 });
}

const ticketRow = (page, title) =>
  page.locator('section[aria-label="Ticket list"] ul li a', { hasText: title });

// ---------------------------------------------------------------------------
// 1. Public pages (landing, pricing, login error, register validation)
// ---------------------------------------------------------------------------
{
  const ctx = await newContext();
  const page = await ctx.newPage();

  await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' });
  await page.getByRole('heading', { level: 1 }).waitFor();
  await shot(page, '01-landing.png', { fullPage: true });

  await page.goto(`${BASE}/pricing`, { waitUntil: 'domcontentloaded' });
  await page.getByRole('heading', { name: /pick the plan/i }).waitFor();
  await shot(page, '02-pricing.png', { fullPage: true });

  // Wrong-password inline API error
  await page.goto(`${BASE}/login`, { waitUntil: 'domcontentloaded' });
  await page.getByLabel('Email address').fill(ACCOUNTS.customer);
  await page.getByLabel('Password').fill('DefinitelyWrong1');
  await page.getByRole('button', { name: /^log in$/i }).click();
  await page.getByRole('alert').filter({ hasText: 'Invalid email or password' }).waitFor();
  await shot(page, '03-login-wrong-password.png');

  // Registration field errors (passwords do not match + short password)
  await page.goto(`${BASE}/register`, { waitUntil: 'domcontentloaded' });
  await page.getByLabel('Company name').fill('Orbit Labs');
  await page.getByLabel('Your full name').fill('Omar Tariq');
  await page.getByLabel('Work email').fill('omar@orbitlabs.example');
  await page.getByLabel('Password', { exact: true }).fill('Secret123');
  await page.getByLabel('Confirm password').fill('Secret124');
  await page.getByRole('button', { name: /create workspace/i }).click();
  await page.getByText('Passwords do not match').waitFor();
  await shot(page, '04-register-validation.png');

  await ctx.close();
}

// ---------------------------------------------------------------------------
// 2. Live updates across two browsers (same Acme tenant)
// ---------------------------------------------------------------------------
const runId = Date.now();
const demoTicket = {
  title: `Checkout fails on saved card after coupon (live demo ${runId})`,
  description:
    'Applying a discount coupon on the payment step leaves the Pay now button spinning forever for saved Visa cards.',
  priority: 'high',
};
let demoTicketUrl = '';

{
  const agentCtx = await newContext();
  const customerCtx = await newContext();
  const agent = await agentCtx.newPage();
  const customer = await customerCtx.newPage();

  await login(agent, ACCOUNTS.agent);
  await login(customer, ACCOUNTS.customer);

  // Both browsers open the shared ticket list (agent) / create flow (customer).
  await agent.goto(`${BASE}/tickets`, { waitUntil: 'domcontentloaded' });
  await agent.getByTitle('Live updates connected').waitFor();
  await agent.locator('section[aria-label="Ticket list"] ul li').first().waitFor();
  await agent.evaluate(() => {
    window.__noReload = true;
  });
  if ((await ticketRow(agent, demoTicket.title).count()) !== 0) {
    throw new Error('Unexpected pre-existing demo ticket');
  }
  await agent.waitForTimeout(400);
  await agent.screenshot({ path: resolve(FRAMES, '01-agent-before.png'), animations: 'disabled' });
  console.log('frame 1: agent queue before');

  // Customer opens the New Ticket modal from the dashboard/queue and submits it.
  await customer.goto(`${BASE}/tickets?new=1`, { waitUntil: 'domcontentloaded' });
  await fillAndSubmitNewTicket(customer, demoTicket);
  await ticketRow(customer, demoTicket.title).waitFor({ timeout: 20_000 });
  await customer.getByText(/Ticket #\d+ created/).waitFor();
  await customer.screenshot({ path: resolve(FRAMES, '02-customer-created.png'), animations: 'disabled' });
  console.log('frame 2: customer created ticket');

  // Agent sees the new ticket arrive via SSE without reloading.
  await ticketRow(agent, demoTicket.title).waitFor({ timeout: 20_000 });
  await agent.waitForTimeout(350);
  if ((await agent.evaluate(() => window.__noReload)) !== true) {
    throw new Error('Agent page reloaded during live update');
  }
  await agent.screenshot({ path: resolve(FRAMES, '03-agent-live.png'), animations: 'disabled' });
  console.log('frame 3: agent queue updated live');

  // Both open the same ticket. Agent moves it Open -> In Progress and comments.
  await ticketRow(agent, demoTicket.title).click();
  await agent.waitForURL(/\/tickets\/[0-9a-f]{24}$/);
  demoTicketUrl = agent.url();
  await agent.getByTestId('ticket-status-badge').waitFor();
  await agent.getByTitle('Live updates connected').waitFor();

  await customer.goto(demoTicketUrl, { waitUntil: 'domcontentloaded' });
  await customer.getByTitle('Live updates connected').waitFor();
  await customer.getByTestId('ticket-status-badge').waitFor();
  await customer.evaluate(() => {
    window.__noReload = true;
  });

  await agent.getByLabel('Move this ticket').selectOption('in_progress');
  await agent.getByTestId('ticket-status-badge').filter({ hasText: 'In Progress' }).waitFor();

  const comment =
    'Thanks for the details — I reproduced the gateway timeout and deployed the fix to staging. Please retry the payment now.';
  await agent.getByLabel('Add a comment').fill(comment);
  await agent.getByRole('button', { name: /^post comment$/i }).click();
  await agent.getByText(comment).waitFor();

  // Customer's already-open page updates: status, comment and live stamp, no reload.
  await customer.getByTestId('ticket-status-badge').filter({ hasText: 'In Progress' }).waitFor({ timeout: 20_000 });
  await customer.getByText(comment).waitFor({ timeout: 20_000 });
  await customer.getByTestId('live-stamp').waitFor();
  if ((await customer.evaluate(() => window.__noReload)) !== true) {
    throw new Error('Customer page reloaded during live update');
  }
  await customer.waitForTimeout(500);
  await customer.screenshot({ path: resolve(FRAMES, '04-customer-live.png'), animations: 'disabled' });
  console.log('frame 4: customer detail updated live');

  // Curated ticket detail screenshots (agent = controls, customer = read-only).
  await agent.waitForTimeout(500);
  await shot(agent, '12-ticket-detail-agent.png');
  await shot(customer, '13-ticket-detail-customer.png');

  await agentCtx.close();
  await customerCtx.close();
}

// ---------------------------------------------------------------------------
// 3. Role-specific dashboards (admin / agent / customer) + tickets lists
// ---------------------------------------------------------------------------
{
  const adminCtx = await newContext();
  const admin = await adminCtx.newPage();
  await login(admin, ACCOUNTS.admin);
  await admin.getByText('Workspace overview').waitFor();
  await admin.getByTitle('Live updates connected').waitFor();
  await admin.waitForTimeout(500);
  await shot(admin, '05-dashboard-admin.png');

  // Admin user management
  await admin.goto(`${BASE}/admin/users`, { waitUntil: 'domcontentloaded' });
  await admin.getByRole('heading', { name: /users & roles/i }).waitFor();
  await admin.getByText('Team members').waitFor();
  await admin.getByTitle('Live updates connected').waitFor();
  await admin.waitForTimeout(600);
  await shot(admin, '14-admin-users.png');

  // Dark mode sample: admin dashboard with theme toggled
  await admin.goto(`${BASE}/dashboard`, { waitUntil: 'domcontentloaded' });
  await admin.getByText('Workspace overview').waitFor();
  await admin.getByRole('button', { name: 'Toggle dark mode' }).first().click();
  await admin.waitForTimeout(500);
  await shot(admin, '17-dark-mode-dashboard-admin.png');
  await admin.getByRole('button', { name: 'Toggle dark mode' }).first().click();

  await adminCtx.close();
}

{
  const agentCtx = await newContext();
  const agent = await agentCtx.newPage();
  await login(agent, ACCOUNTS.agent);
  await agent.getByText('Your support queue').waitFor();
  await agent.getByTitle('Live updates connected').waitFor();
  await agent.waitForTimeout(500);
  await shot(agent, '06-dashboard-agent.png');

  await agent.goto(`${BASE}/tickets`, { waitUntil: 'domcontentloaded' });
  await agent.getByTitle('Live updates connected').waitFor();
  await ticketRow(agent, demoTicket.title).waitFor();
  await agent.waitForTimeout(500);
  await agent.screenshot({ path: resolve(FRAMES, 'agent-tickets.png'), animations: 'disabled' });
  await shot(agent, '08-tickets-agent.png');
  await agentCtx.close();
}

{
  const customerCtx = await newContext();
  const customer = await customerCtx.newPage();
  await login(customer, ACCOUNTS.customer);
  await customer.getByText('Your requests').waitFor();
  await customer.getByTitle('Live updates connected').waitFor();
  await customer.waitForTimeout(500);
  await shot(customer, '07-dashboard-customer.png');

  await customer.goto(`${BASE}/tickets`, { waitUntil: 'domcontentloaded' });
  await customer.getByTitle('Live updates connected').waitFor();
  await ticketRow(customer, demoTicket.title).waitFor();
  await customer.waitForTimeout(500);
  await shot(customer, '09-tickets-customer.png');

  // New Ticket modal: filled state, then inline validation errors.
  await customer.getByRole('button', { name: /^new ticket$/i }).click();
  const dialog = customer.getByRole('dialog', { name: /raise a new ticket/i });
  await dialog.waitFor({ state: 'visible' });
  await dialog.getByLabel('Title').fill('Billing invoice shows the wrong workspace name');
  await dialog.getByLabel('Description').fill(
    'The PDF invoice for March lists our old company name even after updating workspace settings.'
  );
  await dialog.locator('label:has(input[name="priority"][value="low"])').click();
  await customer.waitForTimeout(200);
  await shot(customer, '10-new-ticket-modal.png');

  await dialog.getByLabel('Title').fill('ab');
  await dialog.getByLabel('Description').fill('too short');
  await customer.waitForTimeout(250);
  await dialog.getByRole('button', { name: /^create ticket$/i }).click();
  await dialog.getByText('Title must be at least 3 characters').waitFor();
  await dialog.getByText('Describe the issue in at least 10 characters').waitFor();
  await shot(customer, '11-new-ticket-validation.png');
  await customer.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });

  // 403: customer navigates directly to the admin-only page.
  await customer.goto(`${BASE}/admin/users`, { waitUntil: 'domcontentloaded' });
  await customer.getByRole('heading', { level: 1 }).waitFor();
  await customer.waitForTimeout(400);
  await shot(customer, '15-forbidden-403.png');

  await customerCtx.close();
}

// ---------------------------------------------------------------------------
// 4. Mobile responsive sample (customer, mobile viewport, drawer open)
// ---------------------------------------------------------------------------
{
  const mobileCtx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  });
  const mobile = await mobileCtx.newPage();
  await login(mobile, ACCOUNTS.customer);
  await mobile.getByText('Your requests').waitFor();
  await mobile.getByTitle('Live updates connected').waitFor();
  await mobile.waitForTimeout(500);
  await shot(mobile, '16-mobile-dashboard-customer.png');

  await mobile.goto(`${BASE}/tickets`, { waitUntil: 'domcontentloaded' });
  await mobile.getByTitle('Live updates connected').waitFor();
  await ticketRow(mobile, demoTicket.title).waitFor();
  await mobile.getByRole('button', { name: 'Open navigation menu' }).click();
  await mobile.getByRole('dialog', { name: 'Workspace navigation' }).waitFor();
  await mobile.waitForTimeout(300);
  await shot(mobile, '18-mobile-navigation-drawer.png');
  await mobileCtx.close();
}

await browser.close();
console.log('DONE. Demo ticket URL:', demoTicketUrl);
