import { expect, test } from '@playwright/test';

test('manual offline download uses verified static sources when the Quran sync rate gate is unavailable', async ({ page, context }) => {
  test.setTimeout(120_000);
  let licensedFallbackRequests = 0;
  await page.addInitScript(() => localStorage.setItem('qurabic_language', 'en'));
  await page.route('**/data/offline/manifest.json', (route) => {
    licensedFallbackRequests += 1;
    return route.continue();
  });
  await page.route('**/api/content-sync', (route) => route.fulfill({
    status: 503,
    json: {
      error: 'Sinkronisasi belum diaktifkan karena pembatas laju edge belum disetel.',
      code: 'EDGE_RATE_LIMIT_REQUIRED',
    },
  }));
  await page.goto('/baca?surah=1&ayah=1', { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: /Pengaturan Tampilan|Reading settings/ }).click();
  await page.getByRole('button', { name: /Simpan semua surah|Save all surahs/ }).click();

  await expect.poll(() => licensedFallbackRequests, { timeout: 10_000 }).toBe(1);
  const savedNotice = page.getByRole('status').filter({ hasText: /Teks dan terjemahan lengkap tersimpan\.|The complete text and translations are saved\./ });
  await expect(savedNotice).toBeVisible({ timeout: 90_000 });

  await context.setOffline(true);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('status').filter({ hasText: /Teks Arab dan terjemahan dibaca dari paket offline\.|Arabic text and translation are from the offline pack\./ }))
    .toBeVisible({ timeout: 15_000 });
  await expect(page.locator('#ayah-1')).toContainText('بِسْمِ');
  await expect(page.locator('#ayah-1')).toContainText(/In the name of Allāh|Dengan nama Allah Yang Maha Pengasih/);
});

test('offline download retries rate limits before reporting when the source stays limited', async ({ page }) => {
  let attempts = 0;
  await page.route('**/api/content-sync', (route) => {
    attempts += 1;
    return route.fulfill({ status: 429, headers: { 'Retry-After': '0' }, json: { error: 'Rate limited.' } });
  });
  await page.goto('/baca?surah=18', { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'Pengaturan Tampilan' }).click();
  await page.getByRole('button', { name: 'Simpan semua surah' }).click();

  await expect.poll(() => attempts).toBe(3);
  await expect(page.locator('p[role="alert"]')).toContainText('Server sedang membatasi unduhan');
});

test('offline download explains when it is waiting to retry a rate limit', async ({ page }) => {
  let attempts = 0;
  await page.route('**/api/content-sync', (route) => {
    attempts += 1;
    if (attempts === 1) {
      return route.fulfill({ status: 429, headers: { 'Retry-After': '2' }, json: { error: 'Rate limited.' } });
    }
    return route.fulfill({
      status: 503,
      json: { error: 'Offline sync is not enabled.', code: 'EDGE_RATE_LIMIT_REQUIRED' },
    });
  });
  await page.goto('/baca?surah=18', { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'Pengaturan Tampilan' }).click();
  await page.getByRole('button', { name: 'Simpan semua surah' }).click();

  const waitingStatus = page.getByRole('status').filter({ hasText: 'Menunggu batas permintaan' });
  await expect(waitingStatus).toBeVisible({ timeout: 5000 });
  await expect.poll(() => attempts).toBe(2);
});
