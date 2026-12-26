import { mockApi } from './fixtures/api';
import { expect, test } from './fixtures/base-test';

test.use({ locale: 'fr-FR', viewport: { width: 390, height: 844 } });

test('never shows a raw key while the texts of the saved language are still loading', async ({ page }) => {
  await mockApi(page);

  let release = (): void => undefined;
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route('**/i18n/en.json', async (route) => {
    await held;
    await route.continue();
  });

  const asked = page.waitForRequest('**/i18n/en.json');
  await page.goto('/');
  await asked;
  await expect(page.getByRole('radio', { name: '1J' })).toBeVisible();
  await expect(page).toHaveTitle('Portefeuille | Cairn');

  release();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page).toHaveTitle('Portfolio | Cairn');
  await expect(page.getByRole('radio', { name: '1D' })).toBeVisible();
  await expect(page.getByText('chart.range.')).toHaveCount(0);
});
