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
  await page.route('**/api/mp3quran/reciters', route => route.fulfill({ json: { reciters: [] } }));

  await page.goto('/baca?surah=18&ayah=1', { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'Putar Tilawah Ayat 1', exact: true }).click();
  const player = page.getByLabel('Pemutar audio Al-Qur’an');
  await player.getByRole('button', { name: 'Tampilkan pemutar audio' }).click();
  await player.getByRole('button', { name: 'Pengaturan audio' }).click();
  const qariSelect = page.getByRole('combobox', { name: 'Qari' });
  await expect(qariSelect.locator('option')).toHaveCount(13);
  await expect(qariSelect.locator('option[value="al_luhaidan"]')).toHaveCount(1);
  await qariSelect.selectOption('al_luhaidan');
  await expect(player.getByText('Qari dan imam di Riyadh · rekaman satu surat · MP3Quran', { exact: true })).toBeVisible();
  await expect(player.getByRole('link', { name: 'Kanal resmi qari' })).toHaveAttribute('href', 'https://www.youtube.com/channel/UCXjC4G6_ixHS8bs9Elt4rIQ');
  await expect(player.getByRole('button', { name: 'Simpan rekaman surah Al-Kahf offline' })).toBeDisabled();
  await qariSelect.selectOption('alafasy');
  await expect(player.getByRole('button', { name: 'Simpan ayat 1 offline' })).toBeEnabled();
  await page.getByRole('button', { name: 'Pengaturan audio' }).click();
  await expect(page.getByRole('button', { name: /Jeda Tilawah/ })).toBeVisible({ timeout: 15000 });
  await expect.poll(() => page.evaluate(() => (window as Window & { __qurabicAudioSources?: string[] }).__qurabicAudioSources || []))
    .toContain('https://verses.quran.com/Alafasy/mp3/018001.mp3');
});

test('web keeps its full reciter list when the official catalog loads', async ({ page }) => {
  await page.route('**/api/mp3quran/reciters', route => route.fulfill({ json: { reciters: [] } }));
  await page.route('**/api/qf/recitations*', (route) => route.fulfill({
    json: {
      recitations: [
        { id: 7, reciterName: 'Mishary Rashid Alafasy', style: 'Murattal' },
        { id: 2, reciterName: 'Abdul Basit', style: 'Murattal' },
      ],
    },
  }));

  await page.goto('/baca?surah=18&ayah=1', { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'Putar Tilawah Ayat 1', exact: true }).click();
  const player = page.getByLabel('Pemutar audio Al-Qur’an');
  await player.getByRole('button', { name: 'Tampilkan pemutar audio' }).click();
  await player.getByRole('button', { name: 'Pengaturan audio' }).click();
  const qariSelect = player.getByRole('combobox', { name: 'Qari' });
  await expect(qariSelect.locator('option')).toHaveCount(14);
  await expect(qariSelect.locator('option[value="al_luhaidan"]')).toHaveCount(1);
  await expect(qariSelect.locator('option[value="qf-2"]')).toHaveCount(1);
});

test('a saved full-surah MP3Quran reciter is restored in the reader', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => localStorage.setItem('qurabic_audio_qari', 'mp3quran-231-301'));
  await page.route('**/api/quran-reader/surah*', route => route.fulfill({
    json: { language: 'id', ayahs: [{ ayahNumber: 1, verseKey: '18:1', textArabic: 'ٱلْحَمْدُ لِلَّهِ', textIndo: 'Segala puji bagi Allah.', words: [] }] },
  }));
  await page.route('**/api/qf/recitations*', route => route.abort());
  await page.route('**/api/mp3quran/reciters', route => route.fulfill({
    json: { reciters: [{
      id: 'mp3quran-231-301', name: 'Hazza Al-Balushi', nameEnglish: 'Hazza Al-Balushi', arabicName: '',
      descriptionId: 'Rekaman satu surat · Hafs - Murattal · MP3Quran', descriptionEn: 'Full-surah recording · Hafs - Murattal · MP3Quran',
      everyAyahFolder: '', surahAudioBaseUrl: 'https://server15.mp3quran.net/hazza', isSurahLevel: true, mp3QuranEditionId: 301,
    }] },
  }));

  await page.goto('/baca?surah=18', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('#ayah-1')).toBeVisible();
  await page.getByRole('button', { name: 'Putar Tilawah Ayat 1', exact: true }).click();
  const player = page.getByLabel('Pemutar audio Al-Qur’an');
  await player.getByRole('button', { name: 'Tampilkan pemutar audio' }).click();
  await player.getByRole('button', { name: 'Pengaturan audio' }).click();
  await expect(player.getByRole('combobox', { name: 'Qari' })).toHaveValue('mp3quran-231-301');
});
