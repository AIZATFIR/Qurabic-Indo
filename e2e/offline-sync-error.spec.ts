import { expect, test } from '@playwright/test';

test('offline download explains when server setup prevents syncing', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('qurabic_language', 'en'));
  await page.route('**/api/content-sync', (route) => route.fulfill({
    status: 503,
    json: {
      error: 'Sinkronisasi belum diaktifkan karena pembatas laju edge belum disetel.',
      code: 'EDGE_RATE_LIMIT_REQUIRED',
    },
  }));
  await page.goto('/baca?surah=18', { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'Reading settings' }).click();
  await page.getByRole('button', { name: 'Save all surahs' }).click();

  const syncAlert = page.locator('p[role="alert"]');
  await expect(syncAlert).toContainText('Offline sync is not enabled on the app server.');
  await expect(syncAlert).not.toContainText('The pack could not be downloaded.');
});
