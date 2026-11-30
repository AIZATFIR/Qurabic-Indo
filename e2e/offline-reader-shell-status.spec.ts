import { expect, test } from '@playwright/test';

test('does not warn that the offline reader shell is missing when its current cache is complete', async ({ page }) => {
  await page.goto('/baca?surah=18', { waitUntil: 'domcontentloaded' });
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await expect.poll(() => page.evaluate(async () => {
    const cacheNames = await caches.keys();
    const shellName = cacheNames.find((name) => name.startsWith('qurabic-reader-shell-'));
    if (!shellName) return false;
    const shell = await caches.open(shellName);
    const reader = await shell.match(new URL('/baca', location.origin));
    if (!reader) return false;
    const html = await reader.text();
    const assets = [...new Set([...html.matchAll(/(?:src|href)=["']([^"']*\/_next\/static\/[^"']+)["']/g)]
      .map((match) => new URL(match[1], location.origin).toString()))];
    return assets.length > 0 && (await Promise.all(assets.map((asset) => shell.match(asset)))).every(Boolean);
  }), { timeout: 20_000 }).toBe(true);

  await page.getByRole('button', { name: 'Pengaturan Tampilan' }).click();
  await expect(page.getByRole('note').filter({ hasText: 'Pembaca offline belum tersimpan lengkap.' })).toHaveCount(0);
});
