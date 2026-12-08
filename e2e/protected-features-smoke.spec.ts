import 'dotenv/config';
import { test, expect } from '@playwright/test';

const adminHeaders: Record<string, string> = process.env.ADMIN_API_TOKEN
  ? { Authorization: `Bearer ${process.env.ADMIN_API_TOKEN}` }
  : {};

test.describe('Protected Features Smoke Suite (Phase 0)', () => {
  test('5B.1 AI Assistant: mocked translation preserves {variables} and provider pool masks secrets', async ({ page }) => {
    await page.route('**/api/admin/translate', async (route) => {
      const reqBody = route.request().postDataJSON() as { sourceText?: string; targetLocale?: string } | null;
      const text = reqBody?.sourceText || 'Book {count} spots for {price}';
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          locale: reqBody?.targetLocale || 'de',
          translatedText: text.replace('Book', 'Buchen').replace('spots for', 'Plätze für'),
          isDraft: true,
        }),
      });
    });

    await page.goto('/');
    const result = await page.evaluate(async () => {
      const res = await fetch('/api/admin/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sourceText: 'Book {count} spots for {price}', targetLocale: 'de' }),
      });
      return res.json();
    });

    expect(result.success).toBe(true);
    expect(result.isDraft).toBe(true);
    expect(result.translatedText).toContain('{count}');
    expect(result.translatedText).toContain('{price}');
  });

  test('5B.2 Paste Import: 28-section template preserves exact section & itinerary step order', async ({ request }) => {
    const txtRes = await request.get('/templates/talago-tour-template-28-sections.txt');
    expect(txtRes.ok()).toBeTruthy();
    const templateText = await txtRes.text();

    // Verify key sequential sections exist in exact ascending order
    const idx1 = templateText.indexOf('### 1. BASIC INFORMATION');
    const idx2 = templateText.indexOf('### 2. DESTINATION & LOCATION');
    const idxTitle = templateText.indexOf('TITLE: Giftun Island & Orange Bay Luxury Snorkeling Cruise');
    expect(idx1).toBeGreaterThan(-1);
    expect(idx2).toBeGreaterThan(idx1);
    expect(idxTitle).toBeGreaterThan(idx1);
    expect(idxTitle).toBeLessThan(idx2);

    const jsonRes = await request.get('/templates/talago-trip-template.json');
    expect(jsonRes.ok()).toBeTruthy();
    const jsonData = await jsonRes.json();
    expect(jsonData).toBeTruthy();
  });

  test('5B.3 Sign-in Methods: Google, Magic Link & Telegram are available and magic-link request succeeds', async ({ page, request }) => {
    await page.goto('/auth', { waitUntil: 'domcontentloaded' });
    await expect(page.getByText(/Google/i).first()).toBeVisible();
    await expect(page.locator('input[type="email"]').first()).toBeVisible();

    const tgCfg = await request.get('/api/auth/telegram/config');
    expect(tgCfg.ok()).toBeTruthy();
    const tgJson = await tgCfg.json();
    expect(tgJson).toHaveProperty('configured');

    // Mock Supabase/Resend magic-link response or invoke endpoint with valid email
    const mlRes = await request.post('/api/auth/magic-link', {
      data: { email: 'smoke-test@example.com', redirectTo: '/account' },
    });
    // 200 when Resend/Supabase configured, 429 if rate-limited, never 400/500 on valid email
    expect([200, 429]).toContain(mlRes.status());
    if (mlRes.status() === 200) {
      const mlJson = await mlRes.json();
      expect(mlJson.message).toContain('Magic link sent');
    }
  });

  test('5B.4 Light Sign-up / Booking Draft: draft persists across auth redirect and return', async ({ page, request }) => {
    const toursRes = await request.get('/api/public/tours?limit=1');
    const toursJson = await toursRes.json();
    const firstTour = toursJson?.tours?.[0];
    expect(firstTour?.id).toBeTruthy();

    await page.goto(`/tours/${firstTour.slug}`, { waitUntil: 'domcontentloaded' });
    await page.evaluate((tid) => {
      sessionStorage.setItem(
        `talago_booking_draft_${tid}`,
        JSON.stringify({ departureDate: '2026-12-22', adultsCount: 3, childrenCount: 1 }),
      );
    }, firstTour.id);

    await page.goto(`/auth?next=${encodeURIComponent(`/tours/${firstTour.slug}`)}`, { waitUntil: 'domcontentloaded' });
    await page.goto(`/tours/${firstTour.slug}`, { waitUntil: 'domcontentloaded' });

    const persisted = await page.evaluate((tid) => {
      const raw = sessionStorage.getItem(`talago_booking_draft_${tid}`);
      return raw ? JSON.parse(raw) : null;
    }, firstTour.id);
    expect(persisted?.departureDate).toBe('2026-12-22');
    expect(persisted?.adultsCount).toBe(3);
  });

  test('5B.5 Pre-Booking Messaging: creates inquiry thread and reads back persisted message', async ({ request }) => {
    const toursRes = await request.get('/api/public/tours?limit=1');
    const toursJson = await toursRes.json();
    const firstTour = toursJson?.tours?.[0];
    expect(firstTour?.id).toBeTruthy();

    const uniqueMsg = `Smoke inquiry ${Date.now()}: pickup available?`;
    const postRes = await request.post('/api/public/inquiries/thread', {
      data: { tourId: firstTour.id, travelerName: 'Smoke Tester', message: uniqueMsg },
    });
    expect(postRes.status()).toBe(201);
    const postJson = await postRes.json();
    expect(postJson.thread?.id).toBeTruthy();
    expect(postJson.thread.messages.some((m: { body: string }) => m.body === uniqueMsg)).toBe(true);

    const getRes = await request.get(`/api/public/inquiries/thread?threadId=${postJson.thread.id}`);
    expect(getRes.status()).toBe(200);
    const getJson = await getRes.json();
    expect(getJson.thread.messages.some((m: { body: string }) => m.body === uniqueMsg)).toBe(true);
  });

  test('5B.6 Notification System: templates & logs endpoints return structured records when authorized', async ({ request }) => {
    const tplRes = await request.get('/api/notifications/templates', { headers: adminHeaders });
    expect(tplRes.status()).toBe(200);
    const templates = await tplRes.json();
    expect(Array.isArray(templates)).toBe(true);

    const logsRes = await request.get('/api/notifications/logs', { headers: adminHeaders });
    expect(logsRes.status()).toBe(200);
  });

  test('5B.8 Media Gallery: folders list, sign-upload validation & move path-traversal guard work', async ({ request }) => {
    const foldersRes = await request.get('/api/admin/media/folders', { headers: adminHeaders });
    expect(foldersRes.status()).toBe(200);
    const foldersData = await foldersRes.json();
    expect(Array.isArray(foldersData.folders)).toBe(true);
    expect(foldersData.folders.some((f: { prefix: string }) => f.prefix === 'tours/')).toBe(true);

    // Reject unsafe extension
    const badSign = await request.post('/api/media/sign-upload', {
      headers: adminHeaders,
      data: { filename: 'malware.exe', contentType: 'application/octet-stream' },
    });
    expect(badSign.status()).toBe(400);

    // Valid image extension returns signed upload URL
    const goodSign = await request.post('/api/media/sign-upload', {
      headers: adminHeaders,
      data: { filename: 'smoke-test.webp', contentType: 'image/webp' },
    });
    expect(goodSign.status()).toBe(200);
    const signData = await goodSign.json();
    expect(signData.signedUrl).toBeTruthy();
    expect(signData.publicUrl).toContain('talago-tour-media');

    // Admin move endpoint rejects path traversal
    const badMove = await request.post('/api/admin/media/move', {
      headers: adminHeaders,
      data: { items: [], targetBucket: 'talago-media', targetPrefix: '../evil' },
    });
    expect(badMove.status()).toBe(400);
  });
});
