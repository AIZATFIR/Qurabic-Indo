import { expect, test } from '@playwright/test';

test('falls back to a human recitation mirror when Quran Foundation audio lookup fails', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('qurabic_language', 'id');
    localStorage.setItem('qurabic_audio_qari', 'qf-7');
    type AudioWindow = Window & { __audioAttempts?: string[] };
    (window as AudioWindow).__audioAttempts = [];
    HTMLMediaElement.prototype.load = () => {};
    HTMLMediaElement.prototype.play = function () {
      const url = this.src;
      (window as AudioWindow).__audioAttempts?.push(url);
      queueMicrotask(() => {
        if (url.includes('everyayah.com')) this.dispatchEvent(new Event('playing'));
        else this.dispatchEvent(new Event('error'));
      });
      return Promise.resolve();
    };
    HTMLMediaElement.prototype.pause = () => {};
  });

  await page.route('**/api/quran-reader/surah*', (route) => route.fulfill({
    json: {
      language: 'id',
      ayahs: [{
        ayahNumber: 1,
        verseKey: '18:1',
        textArabic: 'ٱلْحَمْدُ لِلَّهِ',
        textIndo: 'Segala puji bagi Allah.',
        words: [],
      }],
    },
  }));
  await page.route('**/api/qf/recitations*', async (route) => {
    const params = new URL(route.request().url()).searchParams;
    if (params.has('language')) {
      await route.fulfill({ json: { recitations: [{ id: 7, reciterName: 'Mishary Rashid Al-Afasy', style: 'Murattal' }] } });
      return;
    }
    await route.fulfill({ status: 503, json: { error: 'catalog unavailable' } });
  });

  await page.goto('/baca?surah=18&ayah=1&play=1', { waitUntil: 'domcontentloaded' });
  await expect.poll(() => page.evaluate(() => (window as Window & { __audioAttempts?: string[] }).__audioAttempts || []))
    .toContain('https://everyayah.com/data/Alafasy_128kbps/018001.mp3');
  await expect(page.getByRole('button', { name: /Jeda Tilawah/ })).toBeVisible();
});
