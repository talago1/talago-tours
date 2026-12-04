import { test, expect } from '@playwright/test';

test.describe('Talago Super-App Marketplace Verification', () => {
  test('homepage renders vertical switcher and discovery sections', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('header')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Experiences', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Stays', exact: true })).toBeVisible();
  });

  test('catalog loads with vertical filtering and view modes', async ({ page }) => {
    await page.goto('/tours');
    await expect(page.getByRole('button', { name: /Grid/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /Split View/i })).toBeVisible();
    await page.goto('/tours?vertical=STAY');
    await expect(page).toHaveURL(/vertical=STAY/);
    await expect(page.locator('main').first()).toBeVisible();
  });

  test('legacy /partner/dashboard redirects to isolated /supplier app shell', async ({ page }) => {
    await page.goto('/partner/dashboard');
    await expect(page).toHaveURL(/\/supplier/);
    await expect(page.getByText(/Supplier & Host OS/i)).toBeVisible();
  });

  test('affiliate portal uses isolated Travel Agent OS shell', async ({ page }) => {
    await page.goto('/affiliate');
    await expect(page.getByText(/Travel Agent OS/i)).toBeVisible();
  });

  test('wishlist shared view handles ?ids= gracefully', async ({ page }) => {
    await page.goto('/wishlist?ids=nonexistent-id-check');
    await expect(page.getByText(/Shared Trip Inspiration/i)).toBeVisible();
  });
});
