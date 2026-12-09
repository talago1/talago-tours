import { test } from '@playwright/test';
import fs from 'fs';
import path from 'path';

const REF_DIR = path.join(process.cwd(), 'docs', 'design-system', 'reference');

test('capture reference traveler screenshots into docs/design-system/reference/', async ({ page, request }) => {
  test.setTimeout(120_000);
  fs.mkdirSync(REF_DIR, { recursive: true });
  await page.setViewportSize({ width: 1440, height: 900 });

  // 1. Home
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: path.join(REF_DIR, 'home.png'), fullPage: false });

  // 2. Search / Catalog
  await page.goto('/experiences', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: path.join(REF_DIR, 'search.png'), fullPage: false });

  // 3. Listing & 4. Booking (Checkout)
  const toursRes = await request.get('/api/public/tours?limit=1');
  const toursJson = await toursRes.json().catch(() => ({}));
  const firstTour = Array.isArray(toursJson?.tours) ? toursJson.tours[0] : null;

  if (firstTour?.slug) {
    await page.goto(`/experiences/${firstTour.slug}`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1500);
    await page.screenshot({ path: path.join(REF_DIR, 'listing.png'), fullPage: false });
  }

  if (firstTour?.id) {
    const tomorrow = new Date(Date.now() + 86_400_000 * 3).toISOString().slice(0, 10);
    await page.goto(`/checkout/${firstTour.id}?date=${tomorrow}&adults=2`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1500);
    await page.screenshot({ path: path.join(REF_DIR, 'booking.png'), fullPage: false });
  }

  // 5. Confirmation (mocked test booking payload so reference screenshot renders full confirmation UI)
  await page.route('**/api/public/bookings?token=ref-preview-token', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        bookingReference: 'TLG-REF-001',
        customerEmail: 'traveler@example.com',
        customerPhone: '+201000000000',
        status: 'CONFIRMED',
      }),
    });
  });
  await page.goto('/checkout/success?token=ref-preview-token', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1200);
  await page.screenshot({ path: path.join(REF_DIR, 'confirmation.png'), fullPage: false });

  // 6. Account
  await page.goto('/account', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1200);
  await page.screenshot({ path: path.join(REF_DIR, 'account.png'), fullPage: false });
});
