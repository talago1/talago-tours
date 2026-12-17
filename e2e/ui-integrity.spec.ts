import { test, expect } from '@playwright/test';

const ROUTES = ['/', '/experiences', '/stays', '/destinations'];

for (const vp of [
  { name: 'desktop', width: 1280, height: 800 },
  { name: 'mobile', width: 375, height: 812 },
]) {
  test.describe(`UI Integrity (${vp.name})`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    for (const route of ROUTES) {
      test(`${route} renders without console errors, overflow, or badge/wishlist overlap`, async ({ page }) => {
        const errors: string[] = [];
        page.on('pageerror', (e) => errors.push(e.message));
        page.on('console', (msg) => {
          if (msg.type() === 'error') errors.push(msg.text());
        });

        await page.goto(route, { waitUntil: 'domcontentloaded' });
        await page.waitForTimeout(800);

        const overflow = await page.evaluate(() => {
          return document.documentElement.scrollWidth > window.innerWidth + 2;
        });
        expect(overflow, `Horizontal overflow detected on ${route} (${vp.name})`).toBe(false);

        // Verify no wishlist heart button overlaps its card's top badge row
        const overlaps = await page.evaluate(() => {
          const results: string[] = [];
          const cards = Array.from(document.querySelectorAll('article'));
          for (const card of cards.slice(0, 6)) {
            const heart = card.querySelector('button[aria-label*="wishlist"]');
            const topRow = card.querySelector('a > div.relative.z-10');
            if (!heart || !topRow) continue;
            const hr = heart.getBoundingClientRect();
            const children = Array.from(topRow.children) as HTMLElement[];
            for (const badge of children) {
              const br = badge.getBoundingClientRect();
              if (br.width === 0 || br.height === 0) continue;
              const intersects = !(
                hr.right <= br.left + 2 ||
                hr.left >= br.right - 2 ||
                hr.bottom <= br.top + 2 ||
                hr.top >= br.bottom - 2
              );
              if (intersects) {
                results.push(`Heart overlaps badge "${badge.textContent?.trim()}"`);
              }
            }
          }
          return results;
        });

        expect(overlaps, `Badge/Wishlist overlap on ${route} (${vp.name})`).toEqual([]);
        expect(errors.filter((e) => !e.includes('favicon')), `Console errors on ${route}`).toEqual([]);
      });
    }
  });
}
