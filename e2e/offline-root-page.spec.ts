import { expect, test } from '@playwright/test';

test('a visited root study stays open with its sourced family when reloaded offline', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('qurabic_language', 'en'));
  await page.goto('/baca?surah=18&ayah=1', { waitUntil: 'domcontentloaded' });
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });

  await page.goto('/akar/S-b-r', { waitUntil: 'domcontentloaded' });
  const laneFamily = page.getByTestId('lane-root-family');
  await expect(laneFamily).toBeVisible();
  await expect(laneFamily).toContainText('42');
  await expect(page.locator('#concordance a[href^="/baca?surah="]').first()).toBeVisible();
  const rootDetailStatus = await page.evaluate(async () => {
    const response = await fetch('/api/root-detail?root=S-b-r&v=5');
    return response.status;
  });
  expect(rootDetailStatus).toBe(200);
  await expect.poll(() => page.evaluate(async () => {
    const cache = await caches.open('qurabic-offline-content-v1');
    return Boolean(
      await cache.match(new URL('/akar/S-b-r', location.origin))
      && await cache.match(new URL('/data/occurrences/S-b-r.json', location.origin))
      && await cache.match(new URL('/api/root-detail?root=S-b-r&v=5', location.origin)),
    );
  }), { timeout: 10_000 }).toBe(true);

  await page.context().setOffline(true);
  await page.reload({ waitUntil: 'domcontentloaded' });

  await expect(page).toHaveURL(/\/akar\/S-b-r(?:\?.*)?$/);
  await expect(page.getByTestId('lane-root-family')).toBeVisible();
  await expect(page.getByTestId('lane-root-family')).toContainText('42');
  await expect(page.locator('#concordance a[href^="/baca?surah="]').first()).toBeVisible();
  await expect.poll(() => page.evaluate(async () => {
    const response = await fetch('/api/root-detail?root=S-b-r&v=5');
    if (!response.ok) return false;
    const payload = await response.json() as { root?: { id?: string } };
    return payload.root?.id === 'S-b-r';
  })).toBe(true);
  await page.context().setOffline(false);
});
