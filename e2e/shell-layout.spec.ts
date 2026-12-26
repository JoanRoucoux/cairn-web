import { mockApi } from './fixtures/api';
import { expect, test } from './fixtures/base-test';
import { PortfolioPageObject } from './pages/portfolio-page';

test.describe('shell layout', () => {
  test.beforeEach(async ({ page }) => {
    await mockApi(page);
  });

  for (const width of [1440, 1920]) {
    test(`aligns the app bar row and the content column at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await new PortfolioPageObject(page).goto();

      const row = await page.getByTestId('app-bar-row').boundingBox();
      const column = await page.getByTestId('content-column').boundingBox();

      expect(row).not.toBeNull();
      expect(column).not.toBeNull();
      expect(row!.x).toBeCloseTo(column!.x, 0);
      expect(row!.width).toBeCloseTo(column!.width, 0);
    });
  }
});

test.describe('shell on an iPhone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test('shows the compact title and minimizes the tab bar on scroll, then expands on scroll up', async ({ page }) => {
    await mockApi(page);
    await page.goto('/holdings');

    const compact = page.locator('[data-app-bar-title]');
    await expect(page.getByTestId('large-title')).toBeVisible();
    await expect(compact).toHaveCSS('opacity', '0');
    await expect(page.locator('html')).not.toHaveAttribute('data-tab-bar-minimized');

    await page.evaluate(() => window.scrollTo(0, 400));
    await page.evaluate(() => window.scrollTo(0, 520));
    await expect(compact).toHaveCSS('opacity', '1');
    await expect(page.locator('html')).toHaveAttribute('data-tab-bar-minimized');

    const circle = (await page.locator('[data-tab-bar-round]').boundingBox())!;
    const activeIcon = page.locator('nav[ui-tab-bar] a[aria-current="page"] [data-tab-icon-active] svg');
    await expect
      .poll(async () => {
        const icon = (await activeIcon.boundingBox())!;
        return Math.abs(icon.x + icon.width / 2 - (circle.x + circle.width / 2));
      })
      .toBeLessThanOrEqual(1);

    await page.evaluate(() => window.scrollTo(0, 380));
    await expect(page.locator('html')).not.toHaveAttribute('data-tab-bar-minimized');
  });

  test('keeps the tab bar whole on the profile, which is none of its destinations', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 500 });
    await mockApi(page);
    await page.goto('/profile');
    await expect(page.getByTestId('identity')).toBeVisible();

    await page.evaluate(() => window.scrollTo(0, 100));
    await page.evaluate(() => window.scrollTo(0, 200));
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(48);
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));

    await expect(page.locator('html')).not.toHaveAttribute('data-tab-bar-minimized');
    await expect(page.locator('nav[ui-tab-bar] a').first()).toHaveCSS('opacity', '1');
  });
});
