import { expect, test } from '@playwright/test';

test('Al-Afasy plays from its direct CDN when the Quran Foundation verse route is unavailable', async ({ page }) => {
  let verseRouteRequests = 0;
  const audioRequests: string[] = [];

  await page.route('**/api/qf/recitations**', route => {
    const url = new URL(route.request().url());
    if (url.searchParams.has('recitation')) {
      verseRouteRequests += 1;
      return route.fulfill({ status: 503, body: '{}' });
    }
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ recitations: [{ id: 7, reciterName: 'Mishary Rashid Alafasy', style: 'Murattal' }] }),
    });
  });
  page.on('request', request => {
    if (/^https:\/\/(verses\.quran\.com|audio\.qurancdn\.com|everyayah\.com)\//.test(request.url())) {
      audioRequests.push(request.url());
    }
  });

  await page.goto('/baca?surah=18&ayah=1', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => localStorage.getItem('qurabic_audio_qari') === 'qf-7');
  await page.getByRole('button', { name: 'Putar Tilawah', exact: true }).click();

  await expect.poll(() => audioRequests.some(url => url.includes('/Alafasy/mp3/018001.mp3'))).toBe(true);
  expect(verseRouteRequests).toBe(0);
});
