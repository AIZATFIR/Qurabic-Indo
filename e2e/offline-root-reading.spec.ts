import { expect, test } from '@playwright/test';

test('offline word study shows a cached sourced Quran root reading', async ({ page }) => {
  await page.goto('/baca?surah=18&ayah=1', { waitUntil: 'domcontentloaded' });
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await expect.poll(() => page.evaluate(async () => {
    const cache = await caches.open('qurabic-reader-shell-v3');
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

test('offline word study keeps the cited Lisān excerpt for root و ج ل', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => localStorage.setItem('qurabic_language', 'en'));
  await page.goto('/baca?surah=8&ayah=2', { waitUntil: 'domcontentloaded' });
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await expect.poll(() => page.evaluate(async () => {
    const cache = await caches.open('qurabic-reader-shell-v3');
    const response = await cache.match(new URL('/api/offline/root-readings', location.origin));
    if (!response) return false;
    const readings = await response.json();
    return readings.some((reading: { rootSlug: string; classicalReading?: { excerptArabic?: string } }) =>
      reading.rootSlug === 'w-j-l' && reading.classicalReading?.excerptArabic === 'الوجل: الفزع والخوف');
  }), { timeout: 25_000 }).toBe(true);

  await page.context().setOffline(true);
  await page.getByRole('button', { name: /Explore word: وَجِلَتْ/ }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('heading', { name: 'A Quran-based root reading' })).toBeVisible();
  await dialog.getByText('Lisān al-ʿArab excerpt', { exact: true }).click();
  await expect(dialog.getByText('الوجل: الفزع والخوف', { exact: true })).toBeVisible();
  await expect(dialog.getByText('Fear; fright.', { exact: true })).toBeVisible();
  await expect(dialog.getByText(/AI-assisted translation.*not reviewed by a scholar/i)).toBeVisible();
  await expect(dialog.locator('a[href="https://lissan.byteflowers.com/root/%D9%88%D8%AC%D9%84"]')).toBeVisible();
  await expect.poll(() => dialog.evaluate((element) => element.scrollWidth <= element.clientWidth + 1)).toBe(true);
  await page.context().setOffline(false);
});

test('offline word study shows a QAC fallback for roots without an al-Quran.fr reading', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('qurabic_language', 'en'));
  await page.goto('/baca?surah=2&ayah=111', { waitUntil: 'domcontentloaded' });
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await expect.poll(() => page.evaluate(async () => {
    const cache = await caches.open('qurabic-reader-shell-v3');
    return Boolean(await cache.match(new URL('/api/offline/root-readings', location.origin)));
  }), { timeout: 25_000 }).toBe(true);

  await page.context().setOffline(true);
  await page.getByRole('button', { name: /Explore word: هَاتُوا/ }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('heading', { name: 'Quranic Arabic Corpus word-form gloss' })).toBeVisible();
  await expect(dialog.getByText(/bring forth/i)).toBeVisible();
  await expect(dialog.getByRole('link', { name: 'Quranic Arabic Corpus' })).toHaveAttribute('href', /q=hAt/);
  await page.context().setOffline(false);
});
