import { expect, test } from '@playwright/test';

test('Al-Afasy recitation continues from an official audio host when the catalog API is unavailable', async ({ page }) => {
  await page.addInitScript(() => {
    type AudioWindow = Window & { __qurabicAudioSources?: string[] };
    const target = window as AudioWindow;
    target.__qurabicAudioSources = [];
    HTMLMediaElement.prototype.load = () => {};
    HTMLMediaElement.prototype.pause = () => {};
    HTMLMediaElement.prototype.play = function () {
      target.__qurabicAudioSources?.push(this.src);
      queueMicrotask(() => this.dispatchEvent(new Event('playing')));
      return Promise.resolve();
    };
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
  await page.route('**/api/qf/recitations*', (route) => route.fulfill({
    status: 503,
    json: { error: 'Audio catalog unavailable.', code: 'EDGE_RATE_LIMIT_REQUIRED' },
  }));

  await page.goto('/baca?surah=18&ayah=1', { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'Putar Tilawah Ayat 1' }).click();
  await expect(page.getByRole('button', { name: /Jeda Tilawah/ })).toBeVisible({ timeout: 15000 });
  await expect.poll(() => page.evaluate(() => (window as Window & { __qurabicAudioSources?: string[] }).__qurabicAudioSources || []))
    .toContain('https://verses.quran.com/Alafasy/mp3/018001.mp3');
});
