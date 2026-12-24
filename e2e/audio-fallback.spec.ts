import { expect, test } from '@playwright/test';

test('recitation starts directly from the play gesture while offline-cache lookup is slow', async ({ page }) => {
  await page.addInitScript(() => {
    type AudioWindow = Window & { __playDelay?: number; __playClickAt?: number };
    const state = window as AudioWindow;
    localStorage.setItem('qurabic_language', 'id');
    document.addEventListener('click', (event) => {
      if ((event.target as Element | null)?.closest('button')?.textContent?.includes('Putar Tilawah')) {
        state.__playClickAt = performance.now();
      }
    }, true);
    const originalCacheOpen = CacheStorage.prototype.open;
    CacheStorage.prototype.open = function (name: string) {
      return new Promise((resolve, reject) => {
        setTimeout(() => originalCacheOpen.call(this, name).then(resolve, reject), 800);
      });
    };
    HTMLMediaElement.prototype.load = () => {};
    HTMLMediaElement.prototype.play = function () {
      state.__playDelay = performance.now() - (state.__playClickAt ?? performance.now());
      queueMicrotask(() => this.dispatchEvent(new Event('playing')));
      return Promise.resolve();
    };
  });
  await page.route('**/api/quran-reader/surah*', (route) => route.fulfill({
    json: { language: 'id', ayahs: [{ ayahNumber: 1, verseKey: '18:1', textArabic: 'ٱلْحَمْدُ لِلَّهِ', textIndo: 'Segala puji bagi Allah.', words: [] }] },
  }));
  await page.route('**/api/qf/recitations*', (route) => route.fulfill({ json: { recitations: [{ id: 7, reciterName: 'Mishary Rashid Al-Afasy', style: 'Murattal' }] } }));
  await page.goto('/baca?surah=18&ayah=1', { waitUntil: 'domcontentloaded' });
  await page.locator('#ayah-1').waitFor();
  await page.getByRole('button', { name: 'Putar Tilawah', exact: true }).click();
  await expect.poll(() => page.evaluate(() => (window as Window & { __playDelay?: number }).__playDelay)).toBeLessThan(100);
  await expect(page.getByRole('button', { name: 'Jeda Tilawah', exact: true })).toBeVisible();
});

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
        if (url.includes('audio.qurancdn.com')) this.dispatchEvent(new Event('playing'));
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
    .toContain('https://verses.quran.com/Alafasy/mp3/018001.mp3');
  await expect.poll(() => page.evaluate(() => (window as Window & { __audioAttempts?: string[] }).__audioAttempts || []))
    .toContain('https://audio.qurancdn.com/Alafasy/mp3/018001.mp3');
  await expect(page.getByRole('button', { name: /Jeda Tilawah/ })).toBeVisible();
});
