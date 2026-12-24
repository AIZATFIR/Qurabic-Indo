import { expect, test } from '@playwright/test';
import { mockQuranFoundationAudio } from './helpers/mock-qf-audio';

function silentWav(durationSeconds = 10): Buffer {
  const sampleRate = 8000;
  const sampleCount = sampleRate * durationSeconds;
  const wav = Buffer.alloc(44 + sampleCount, 128);
  wav.write('RIFF', 0);
  wav.writeUInt32LE(36 + sampleCount, 4);
  wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(sampleRate, 24);
  wav.writeUInt32LE(sampleRate, 28);
  wav.writeUInt16LE(1, 32);
  wav.writeUInt16LE(8, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(sampleCount, 40);
  return wav;
}

async function mockVerseAudio(page: import('@playwright/test').Page, ayah: number) {
  const verse = String(ayah).padStart(3, '0');
  await page.route(`**/verses.quran.com/Alafasy/mp3/018${verse}.mp3`, route => route.fulfill({
    status: 200,
    headers: { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'audio/wav' },
    body: silentWav(),
  }));
}

async function waitForReader(page: import('@playwright/test').Page) {
  await expect(page.locator('#ayah-1')).toBeVisible();
}

async function observeAudioPlayback(page: import('@playwright/test').Page) {
  await page.evaluate(() => {
    const audioWindow = window as typeof window & { __audioPlaySources?: string[]; __audioPauseCount?: number };
    audioWindow.__audioPlaySources = [];
    audioWindow.__audioPauseCount = 0;
    const originalPlay = HTMLMediaElement.prototype.play;
    const originalPause = HTMLMediaElement.prototype.pause;
    HTMLMediaElement.prototype.play = function () {
      if (this instanceof HTMLAudioElement) audioWindow.__audioPlaySources?.push(this.currentSrc || this.src);
      return originalPlay.call(this);
    };
    HTMLMediaElement.prototype.pause = function () {
      if (this instanceof HTMLAudioElement) audioWindow.__audioPauseCount = (audioWindow.__audioPauseCount || 0) + 1;
      return originalPause.call(this);
    };
  });
}

test('tafsir load failure offers a retry and recovers without reopening the verse', async ({ page }) => {
  await mockQuranFoundationAudio(page);
  let requests = 0;
  await page.route('**/api/tafsir*', route => {
    requests += 1;
    return requests === 1
      ? route.fulfill({ status: 503, json: { error: 'Tafsir unavailable' } })
      : route.fulfill({ status: 200, json: { data: { text: 'Tafsir text from the configured source.', sourceTitle: 'Pinned archive' } } });
  });
  await page.goto('/baca?surah=18', { waitUntil: 'domcontentloaded' });
  await waitForReader(page);
  await page.getByRole('button', { name: 'Tafsir', exact: true }).first().click();

  await expect(page.getByRole('alert').getByText('Tafsir gagal dimuat. Periksa koneksi lalu coba lagi.')).toBeVisible();
  await page.getByRole('button', { name: 'Coba lagi', exact: true }).click();
  await expect(page.getByText('Tafsir text from the configured source.')).toBeVisible();
  expect(requests).toBe(2);
});

test('word meanings can be hidden and restored from reading settings', async ({ page }) => {
  await mockQuranFoundationAudio(page);
  await page.goto('/baca?surah=18', { waitUntil: 'domcontentloaded' });
  await waitForReader(page);
  await page.getByRole('button', { name: 'Pengaturan Tampilan' }).click();

  const meanings = page.locator('[data-inline-meaning]');
  const toggle = page.getByRole('button', { name: 'Arti Per Kata' });
  await expect(meanings.first()).toBeVisible();
  await toggle.click();
  await expect(meanings).toHaveCount(0);
  await toggle.click();
  await expect(meanings.first()).toBeVisible();
});

test('focus mode keeps the reader visible without interrupting hidden playback', async ({ page }) => {
  await mockQuranFoundationAudio(page);
  await mockVerseAudio(page, 1);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/baca?surah=18', { waitUntil: 'domcontentloaded' });
  await waitForReader(page);
  await observeAudioPlayback(page);
  await page.getByRole('button', { name: 'Putar Tilawah Ayat 1', exact: true }).click();
  await expect.poll(() => page.evaluate(() => (window as typeof window & { __audioPlaySources?: string[] }).__audioPlaySources?.length || 0)).toBeGreaterThan(0);
  const playbackBeforeFocus = await page.evaluate(() => (window as typeof window & { __audioPauseCount?: number }).__audioPauseCount || 0);
  await page.getByRole('button', { name: 'Masuk mode fokus' }).click();

  await expect(page.locator('[data-reader-focus="true"]')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Lompat Ayat' })).toHaveCount(0);
  await expect(page.locator('#ayah-1')).toBeVisible();
  const player = page.getByLabel('Pemutar audio Al-Qur’an');
  await expect(player).toHaveAttribute('data-player-mode', 'hidden');
  await expect(page.getByRole('button', { name: 'Tampilkan pemutar audio' })).toBeVisible();
  expect(await page.evaluate(() => (window as typeof window & { __audioPauseCount?: number }).__audioPauseCount || 0)).toBe(playbackBeforeFocus);
  const headerFits = await page.locator('#reader-headbar > div').evaluate(element => element.scrollWidth <= element.clientWidth);
  expect(headerFits).toBe(true);
  await page.getByRole('button', { name: 'Keluar dari mode fokus' }).click();
  await expect(page.getByRole('button', { name: 'Lompat Ayat' })).toBeVisible();
});

test('Bookpaper changes the central Quran reading surface visibly', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await mockQuranFoundationAudio(page);
  await page.route('**/api/quran-reader/surah*', route => route.fulfill({
    json: {
      language: 'id',
      ayahs: [{ ayahNumber: 1, verseKey: '18:1', textArabic: 'ٱلْحَمْدُ لِلَّهِ', textIndo: 'Segala puji bagi Allah.', words: [] }],
    },
  }));
  await page.goto('/baca?surah=18', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('#ayah-1')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Pengaturan Tampilan' })).toBeVisible();
  await page.getByRole('button', { name: 'Pengaturan Tampilan' }).click();
  await page.locator('button[title="Bookpaper klasik"]').click();
  await expect.poll(() => page.locator('body').evaluate(element => getComputedStyle(element).backgroundColor))
    .toBe('rgb(250, 245, 237)');

  const colors = await page.evaluate(() => ({
    page: getComputedStyle(document.body).backgroundColor,
    reading: getComputedStyle(document.querySelector('[data-ui="quran-reading-surface"]')!).backgroundColor,
  }));
  expect(colors).toEqual({ page: 'rgb(250, 245, 237)', reading: 'rgb(244, 227, 195)' });
});

test('reader does not create horizontal page overflow on narrow phones', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto('/baca?surah=18', { waitUntil: 'domcontentloaded' });
  await waitForReader(page);

  for (const width of [320, 360]) {
    await page.setViewportSize({ width, height: 740 });
    const dimensions = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      document: document.documentElement.scrollWidth,
      headerContent: document.querySelector('#reader-headbar > div')?.scrollWidth ?? 0,
      headerViewport: document.querySelector('#reader-headbar > div')?.clientWidth ?? 0,
    }));
    expect(dimensions.document, `horizontal overflow at ${width}px`).toBeLessThanOrEqual(dimensions.viewport);
    expect(dimensions.headerContent, `header controls overflow at ${width}px`).toBeLessThanOrEqual(dimensions.headerViewport);
  }

  await page.setViewportSize({ width: 320, height: 740 });
  await page.getByRole('button', { name: 'Pengaturan Tampilan' }).click();
  await page.getByRole('button', { name: 'Masuk mode fokus' }).click();
  await expect(page.locator('[data-reader-focus="true"]')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Keluar dari mode fokus' })).toBeVisible();
  const focusDimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    document: document.documentElement.scrollWidth,
  }));
  expect(focusDimensions.document, 'horizontal overflow in narrow focus mode').toBeLessThanOrEqual(focusDimensions.viewport);
});

test('audio player can shrink to a small control and hide without stopping', async ({ page }) => {
  await mockQuranFoundationAudio(page);
  await mockVerseAudio(page, 1);
  await page.goto('/baca?surah=18', { waitUntil: 'domcontentloaded' });
  await waitForReader(page);
  await observeAudioPlayback(page);
  await page.getByRole('button', { name: 'Putar Tilawah Ayat 1', exact: true }).click();
  const player = page.getByLabel('Pemutar audio Al-Qur’an');
  await expect(player).toHaveAttribute('data-player-mode', 'hidden');
  await page.getByRole('button', { name: 'Tampilkan pemutar audio' }).click();
  await expect(player).toHaveAttribute('data-player-mode', 'compact');
  expect(await player.evaluate(element => element.getBoundingClientRect().width)).toBeLessThanOrEqual(280);
  await expect(page.getByRole('button', { name: 'Ayat sebelumnya' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Ayat selanjutnya' })).toBeVisible();

  await page.getByRole('button', { name: 'Pengaturan audio' }).click();
  await expect(player).toHaveAttribute('data-player-mode', 'expanded');
  await page.getByRole('button', { name: 'Ringkas pemutar' }).click();
  await expect(player).toHaveAttribute('data-player-mode', 'compact');
  const pauseCountBeforeHide = await page.evaluate(() => (window as typeof window & { __audioPauseCount?: number }).__audioPauseCount || 0);

  await page.getByRole('button', { name: 'Sembunyikan pemutar' }).click();
  await expect(player).toHaveAttribute('data-player-mode', 'hidden');
  expect(await page.evaluate(() => (window as typeof window & { __audioPauseCount?: number }).__audioPauseCount || 0)).toBe(pauseCountBeforeHide);
  await expect(page.getByRole('button', { name: 'Tampilkan pemutar audio' })).toBeVisible();
  await page.getByRole('button', { name: 'Tampilkan pemutar audio' }).click();
  await expect(page.getByRole('button', { name: 'Jeda', exact: true })).toBeVisible();
});

test('ayah repeat offers a chosen total play count', async ({ page }) => {
  await mockQuranFoundationAudio(page);
  await mockVerseAudio(page, 1);
  await page.goto('/baca?surah=18', { waitUntil: 'domcontentloaded' });
  await waitForReader(page);
  await page.getByRole('button', { name: 'Putar Tilawah Ayat 1', exact: true }).click();
  const player = page.getByLabel('Pemutar audio Al-Qur’an');
  await player.getByRole('button', { name: 'Tampilkan pemutar audio' }).click();
  await player.getByRole('button', { name: 'Pengaturan audio' }).click();
  const repeatMode = player.getByRole('combobox', { name: 'Ulangi' });
  await repeatMode.selectOption('ayah');
  const repeatCount = player.getByRole('combobox', { name: 'Jumlah pengulangan ayat' });
  await expect(repeatCount).toBeVisible();
  await repeatCount.selectOption('5');
  await expect(repeatCount).toHaveValue('5');
});

test('ayah repeat plays the selected verse twice before advancing', async ({ page }) => {
  await mockQuranFoundationAudio(page);
  await page.route('**/verses.quran.com/Alafasy/mp3/018001.mp3', route => route.fulfill({
    status: 200,
    headers: { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'audio/wav' },
    body: silentWav(4),
  }));
  await page.goto('/baca?surah=18', { waitUntil: 'domcontentloaded' });
  await waitForReader(page);
  await observeAudioPlayback(page);
  await page.getByRole('button', { name: 'Putar Tilawah Ayat 1', exact: true }).click();
  const player = page.getByLabel('Pemutar audio Al-Qur’an');
  await page.getByRole('button', { name: 'Tampilkan pemutar audio' }).click();
  const pause = player.getByRole('button', { name: 'Jeda', exact: true });
  await expect(pause).toBeVisible();
  await pause.click();
  const resume = player.getByRole('button', { name: 'Putar', exact: true });
  await expect(resume).toBeVisible();
  await player.getByRole('button', { name: 'Pengaturan audio' }).click();
  await player.getByRole('combobox', { name: 'Ulangi' }).selectOption('ayah');
  await player.getByRole('combobox', { name: 'Jumlah pengulangan ayat' }).selectOption('2');

  const previousSources = await page.evaluate(() => (window as typeof window & { __audioPlaySources?: string[] }).__audioPlaySources || []);
  const verseSource = previousSources.at(-1);
  expect(verseSource).toBeTruthy();
  await resume.click();
  await expect.poll(async () => page.evaluate(({ source, previousLength }) => {
    const played = (window as typeof window & { __audioPlaySources?: string[] }).__audioPlaySources || [];
    return played.slice(previousLength).filter(item => item === source).length;
  }, { source: verseSource, previousLength: previousSources.length }), { timeout: 10000 }).toBeGreaterThanOrEqual(2);
});

test('audio jumps align the beginning of the verse below the sticky header', async ({ page }) => {
  await mockQuranFoundationAudio(page);
  await mockVerseAudio(page, 2);
  await page.goto('/baca?surah=18', { waitUntil: 'domcontentloaded' });
  await waitForReader(page);
  await page.getByRole('button', { name: 'Putar Tilawah Ayat 2', exact: true }).click();
  const verse = page.locator('#ayah-2');
  await expect(verse).toBeVisible();
  await expect.poll(async () => {
    const [verseTop, headerBottom] = await Promise.all([
      verse.evaluate(element => element.getBoundingClientRect().top),
      page.locator('#reader-headbar').evaluate(element => element.getBoundingClientRect().bottom),
    ]);
    return verseTop - headerBottom;
  }).toBeGreaterThanOrEqual(-2);
  await expect.poll(async () => {
    const [verseTop, headerBottom] = await Promise.all([
      verse.evaluate(element => element.getBoundingClientRect().top),
      page.locator('#reader-headbar').evaluate(element => element.getBoundingClientRect().bottom),
    ]);
    return verseTop - headerBottom;
  }).toBeLessThanOrEqual(16);
});

test('verse audio can be saved to persistent app storage', async ({ page }) => {
  await mockQuranFoundationAudio(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await mockVerseAudio(page, 1);
  await page.goto('/baca?surah=18', { waitUntil: 'domcontentloaded' });
  await waitForReader(page);
  await page.getByRole('button', { name: 'Putar Tilawah Ayat 1', exact: true }).click();
  const player = page.getByLabel('Pemutar audio Al-Qur’an');
  await player.getByRole('button', { name: 'Tampilkan pemutar audio' }).click();
  await player.getByRole('button', { name: 'Pengaturan audio' }).click();
  await player.getByRole('checkbox').uncheck();
  await player.getByRole('button', { name: 'Simpan ayat 1 offline' }).click();
  await expect(player.locator('p[role="status"]').filter({ hasText: 'tersimpan' })).toBeVisible();
  const cached = await page.evaluate(async () => {
    const keys = await caches.keys();
    const cache = await caches.open(keys.find(key => key === 'qurabic-audio-cache-v1')!);
    return Boolean(await cache.match('https://verses.quran.com/Alafasy/mp3/018001.mp3'));
  });
  expect(cached).toBe(true);

  await player.getByRole('button', { name: 'Jeda', exact: true }).click();
  await page.unroute('**/verses.quran.com/Alafasy/mp3/018001.mp3');
  await page.context().setOffline(true);
  await page.getByRole('button', { name: 'Putar Tilawah Ayat 1', exact: true }).click();
  await expect(page.getByLabel('Pemutar audio Al-Qur’an').getByRole('button', { name: 'Jeda', exact: true })).toBeVisible({ timeout: 5000 });
  await page.context().setOffline(false);
});

test('short surahs can be saved one verse at a time before playback', async ({ page }) => {
  await mockQuranFoundationAudio(page);
  await page.route('**/api/quran-reader/surah*', route => route.fulfill({
    json: {
      language: 'id',
      ayahs: Array.from({ length: 4 }, (_, index) => ({
        ayahNumber: index + 1,
        verseKey: `112:${index + 1}`,
        textArabic: `نَصّ اختبار الآية ${index + 1}`,
        textIndo: `Ayat uji ${index + 1}`,
        words: [],
      })),
    },
  }));
  await page.route('**/verses.quran.com/Alafasy/mp3/112*.mp3', route => route.fulfill({
    status: 200,
    headers: { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'audio/wav' },
    body: silentWav(),
  }));
  await page.goto('/baca?surah=112', { waitUntil: 'domcontentloaded' });
  await waitForReader(page);
  await page.getByRole('button', { name: 'Putar Tilawah Ayat 1', exact: true }).click();
  const player = page.getByLabel('Pemutar audio Al-Qur’an');
  await player.getByRole('button', { name: 'Tampilkan pemutar audio' }).click();
  await player.getByRole('button', { name: 'Pengaturan audio' }).click();
  await player.getByRole('button', { name: 'Simpan seluruh surah · 4 ayat' }).click();
  await expect(player.locator('p[role="status"]').filter({ hasText: 'tersimpan' })).toBeVisible();
  const count = await page.evaluate(async () => {
    const cache = await caches.open('qurabic-audio-cache-v1');
    return (await cache.keys()).filter(request => /11200[1-4]\.mp3$/.test(request.url)).length;
  });
  expect(count).toBe(4);
});

test('reader offers nine paper colours with an accessible selected state', async ({ page }) => {
  await page.goto('/baca?surah=18', { waitUntil: 'domcontentloaded' });
  await waitForReader(page);
  await page.getByRole('button', { name: 'Pengaturan Tampilan' }).click();
  const swatches = page.getByRole('button', { name: /^Warna kertas:/ });
  await expect(swatches).toHaveCount(9);
  await swatches.nth(1).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'linen');
  await page.getByRole('button', { name: /^Warna kertas: Bookpaper klasik$/ }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'bookpaper');
  await expect(page.locator('body')).toHaveCSS('background-image', /repeating-linear-gradient/);
  const readingPaper = page.locator('[data-ui="quran-reading-surface"]');
  await expect(readingPaper).toHaveCSS('background-color', 'rgb(244, 227, 195)');
  await expect(readingPaper).toHaveCSS('background-image', /repeating-linear-gradient/);
});

test('the reciter picker keeps web reciters available if the official catalog is offline', async ({ page }) => {
  await page.route('**/api/qf/recitations*', route => route.abort());
  await page.route('**/api/mp3quran/reciters', route => route.fulfill({ json: { reciters: [] } }));
  await page.goto('/baca?surah=18', { waitUntil: 'domcontentloaded' });
  await waitForReader(page);
  await page.getByRole('button', { name: 'Putar Tilawah Ayat 1', exact: true }).click();
  const player = page.getByLabel('Pemutar audio Al-Qur’an');
  await player.getByRole('button', { name: 'Tampilkan pemutar audio' }).click();
  await player.getByRole('button', { name: 'Pengaturan audio' }).click();
  const reciterPicker = player.getByRole('combobox', { name: 'Qari' });
  await expect(reciterPicker.locator('option[value="al_luhaidan"]')).toContainText('Al-Luhaidan');
  await expect(reciterPicker.locator('option[value="yasser_dossary"]')).toContainText('Yasser Al-Dossary');
});

test('MP3Quran supplies full-surah reciters when the Quran Foundation catalog is offline', async ({ page }) => {
  await page.route('**/api/qf/recitations*', route => route.abort());
  let catalogRequestedUrl = '';
  await page.route('**/api/mp3quran/reciters', route => {
    catalogRequestedUrl = route.request().url();
    return route.fulfill({
    json: { reciters: [{
      id: 'mp3quran-231-301', name: 'Hazza Al-Balushi', nameEnglish: 'Hazza Al-Balushi', arabicName: '',
      descriptionId: 'Rekaman satu surat · lompat ayat · Hafs - Murattal · MP3Quran', descriptionEn: 'Full-surah recording · verse navigation · Hafs - Murattal · MP3Quran',
      everyAyahFolder: '', surahAudioBaseUrl: 'https://server15.mp3quran.net/hazza', isSurahLevel: true, mp3QuranEditionId: 301, mp3QuranTimingReadId: 301,
    }] },
    });
  });
  await mockVerseAudio(page, 1);
  let fullSurahRequested = false;
  await page.route('https://server15.mp3quran.net/hazza/018.mp3', route => {
    fullSurahRequested = true;
    return route.fulfill({ status: 200, headers: { 'Content-Type': 'audio/wav' }, body: silentWav() });
  });
  await page.goto('/baca?surah=18', { waitUntil: 'domcontentloaded' });
  await waitForReader(page);
  await page.getByRole('button', { name: 'Putar Tilawah Ayat 1', exact: true }).click();
  const player = page.getByLabel('Pemutar audio Al-Qur’an');
  await player.getByRole('button', { name: 'Tampilkan pemutar audio' }).click();
  await player.getByRole('button', { name: 'Pengaturan audio' }).click();
  const reciterPicker = player.getByRole('combobox', { name: 'Qari' });
  await expect(reciterPicker.locator('option[value="mp3quran-231-301"]')).toContainText('Hazza Al-Balushi');
  await expect.poll(() => catalogRequestedUrl).toMatch(/\/api\/mp3quran\/reciters$/);
  await expect(reciterPicker.locator('option[value="mp3quran-231-302"]')).toHaveCount(0);
  await reciterPicker.selectOption('mp3quran-231-301');
  await expect.poll(() => fullSurahRequested).toBe(true);
  await expect(player.getByRole('checkbox', { name: 'Lanjut otomatis ke ayat berikutnya' })).toBeDisabled();
  await expect(player.getByRole('checkbox', { name: 'Lanjut otomatis ke ayat berikutnya' })).not.toBeChecked();
  await expect(player.getByRole('button', { name: 'Ayat sebelumnya' })).toBeDisabled();
  await expect(player.getByRole('button', { name: 'Ayat selanjutnya' })).toBeDisabled();
  await expect(player.getByRole('combobox', { name: 'Ulangi' }).locator('option[value="ayah"]')).toBeDisabled();
});
