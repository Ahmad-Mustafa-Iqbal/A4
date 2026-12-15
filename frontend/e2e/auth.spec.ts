import { expect, test } from '@playwright/test';

test.describe('Authentication', () => {
  test('wrong password shows an inline error on the login form', async ({ page }) => {
    await page.goto('/login');

    await page.getByLabel('Email address').fill('customer1@acme.com');
    await page.getByLabel('Password').fill('DefinitelyWrong1');
    await page.getByRole('button', { name: /^log in$/i }).click();

    // Server-side (BFF) error is rendered inline (Next also adds its own empty
    // route-announcer alert, so match the message text).
    const alert = page.getByRole('alert').filter({ hasText: 'Invalid email or password' });
    await expect(alert).toBeVisible();
    await expect(page).toHaveURL(/\/login$/);

    // Still on the form, with the entered email preserved for a retry.
    await expect(page.getByLabel('Email address')).toHaveValue('customer1@acme.com');

    // No session cookie was issued, so the protected area still redirects.
    await page.goto('/tickets');
    await expect(page).toHaveURL(/\/login\?next=%2Ftickets/);
    await expect(page.getByRole('heading', { name: 'Log in to DeskFlow' })).toBeVisible();
  });

  test('login form shows client-side validation errors before calling the API', async ({ page }) => {
    await page.goto('/login');

    await page.getByLabel('Email address').fill('not-an-email');
    await page.getByLabel('Password').fill('Password123!');
    await page.getByRole('button', { name: /^log in$/i }).click();

    await expect(page.getByText('Enter a valid email address')).toBeVisible();
    await expect(page.getByLabel('Email address')).toHaveAttribute('aria-invalid', 'true');
    await expect(page).toHaveURL(/\/login$/);
  });

  test('registration validates fields inline and rejects mismatched passwords', async ({ page }) => {
    await page.goto('/register');
    await expect(page.getByRole('heading', { name: 'Create your workspace' })).toBeVisible();

    await page.getByLabel('Company name').fill('Orbit Labs');
    await page.getByLabel('Your full name').fill('Omar Tariq');
    await page.getByLabel('Work email').fill('omar@orbitlabs.example');
    await page.getByLabel('Password', { exact: true }).fill('Secret123');
    await page.getByLabel('Confirm password').fill('Secret124');
    await page.getByRole('button', { name: /create workspace/i }).click();

    await expect(page.getByText('Passwords do not match')).toBeVisible();
    await expect(page).toHaveURL(/\/register$/);
  });

  test('signed-in users are redirected away from the login page', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Email address').fill('agent1@acme.com');
    await page.getByLabel('Password').fill('Password123!');
    await page.getByRole('button', { name: /^log in$/i }).click();
    await expect(page).toHaveURL(/\/dashboard$/);

    await page.goto('/login');
    await expect(page).toHaveURL(/\/dashboard$/);
  });
});
