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

    await page.evaluate(() => window.scrollTo(0, 380));
    await expect(page.locator('html')).not.toHaveAttribute('data-tab-bar-minimized');
  });
});
