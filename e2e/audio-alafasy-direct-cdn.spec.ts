import { expect, test } from '@playwright/test';

test('Al-Afasy plays from its direct CDN when the Quran Foundation verse route is unavailable', async ({ page }) => {
  let verseRouteRequests = 0;
  const audioRequests: string[] = [];
  const audioStatuses: number[] = [];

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
  await page.addInitScript(() => localStorage.setItem('qurabic_audio_qari', 'qf-7'));
  page.on('request', request => {
    if (/^https:\/\/(verses\.quran\.com|audio\.qurancdn\.com|everyayah\.com|cdn\.equran\.id)\//.test(request.url())) {
      audioRequests.push(request.url());
    }
  });
  page.on('response', response => {
    if (/^https:\/\/(verses\.quran\.com|audio\.qurancdn\.com|everyayah\.com|cdn\.equran\.id)\//.test(response.url())) {
      audioStatuses.push(response.status());
    }
  });

  await page.goto('/baca?surah=18&ayah=1', { waitUntil: 'domcontentloaded' });
  await page.locator('#ayah-1').waitFor();
  await page.getByRole('button', { name: 'Putar Tilawah', exact: true }).click();

  await expect.poll(() => audioRequests.some(url => url.includes('/Alafasy/mp3/018001.mp3'))).toBe(true);
  await expect.poll(() => audioStatuses.includes(200)).toBe(true);
  await expect(page.getByRole('button', { name: 'Jeda', exact: true })).toBeVisible();
  expect(audioRequests.every(url => !url.includes('cdn.equran.id'))).toBe(true);
  expect(verseRouteRequests).toBe(0);
});
