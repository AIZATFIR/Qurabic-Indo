import { expect, test } from '@playwright/test';

test('offline word study shows a cached sourced Quran root reading', async ({ page }) => {
  await page.goto('/baca?surah=18&ayah=1', { waitUntil: 'domcontentloaded' });
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await expect.poll(() => page.evaluate(async () => {
    const cache = await caches.open('qurabic-reader-shell-v2');
    return Boolean(await cache.match(new URL('/api/offline/root-readings', location.origin)));
  }), { timeout: 25_000 }).toBe(true);

  await page.context().setOffline(true);
  const firstWord = page.locator('[role="button"][aria-label^="Bedah kata:"]').first();
  await firstWord.waitFor({ state: 'visible', timeout: 15_000 });
  await firstWord.click();

  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('heading', { name: 'Pembacaan akar dalam Al-Qur’an' })).toBeVisible();
  await expect(dialog.getByText(/AI membantu draf dan kritik/)).toBeVisible();
  await expect(dialog.getByText(/To praise:/)).toBeVisible();
  await page.context().setOffline(false);
});
