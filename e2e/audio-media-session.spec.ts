import { expect, test } from '@playwright/test';

test('media notification updates its qari name when the official catalog arrives during playback', async ({ page }) => {
  let releaseCatalog!: () => void;
  const catalogGate = new Promise<void>((resolve) => { releaseCatalog = resolve; });

  await page.addInitScript(() => {
    localStorage.setItem('qurabic_language', 'id');
    localStorage.setItem('qurabic_audio_qari', 'qf-7');

    type MetadataSnapshot = { title: string; artist: string; album: string };
    type TestWindow = Window & { __qurabicMediaArtists?: string[] };
    class TestMediaMetadata {
      title: string;
      artist: string;
      album: string;
      constructor(value: MetadataSnapshot) {
        this.title = value.title;
        this.artist = value.artist;
        this.album = value.album;
      }
    }
    Object.defineProperty(window, 'MediaMetadata', { configurable: true, value: TestMediaMetadata });
    const target = window as TestWindow;
    target.__qurabicMediaArtists = [];
    const mediaSession: MediaSession = {
      metadata: null,
      playbackState: 'none',
      setActionHandler: () => {},
      setPositionState: () => {},
    } as unknown as MediaSession;
    let currentMetadata: MediaMetadata | null = null;
    Object.defineProperty(mediaSession, 'metadata', {
      configurable: true,
      get: () => currentMetadata,
      set: (metadata: MediaMetadata | null) => {
        currentMetadata = metadata;
        if (metadata) target.__qurabicMediaArtists?.push(metadata.artist || '');
      },
    });
    Object.defineProperty(navigator, 'mediaSession', { configurable: true, value: mediaSession });

    HTMLMediaElement.prototype.load = () => {};
    HTMLMediaElement.prototype.play = function () {
      queueMicrotask(() => this.dispatchEvent(new Event('playing')));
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
        words: [{ id: 1, position: 1, arabic: 'ٱلْحَمْدُ', transliteration: 'al-ḥamdu', meaningIndo: 'segala puji', charType: 'word', location: '18:1:1' }],
      }],
    },
  }));

  await page.route('**/api/qf/recitations*', async (route) => {
    const params = new URL(route.request().url()).searchParams;
    if (params.has('language')) {
      await catalogGate;
      await route.fulfill({ json: { recitations: [{ id: 7, reciterName: 'Imam Test', style: 'Murattal', name: 'Test Imam' }] } });
      return;
    }
    await route.fulfill({ json: { files: [{ verseKey: '18:1', url: 'https://audio.qurancdn.com/test.mp3' }] } });
  });

  await page.goto('/baca?surah=18&ayah=1&play=1', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('button', { name: /Jeda Tilawah/ })).toBeVisible({ timeout: 15000 });
  await expect.poll(() => page.evaluate(() => (window as Window & { __qurabicMediaArtists?: string[] }).__qurabicMediaArtists || []))
    .toContain('Syaikh Mishary Rashid Al-Afasy');

  releaseCatalog();

  await expect.poll(() => page.evaluate(() => (window as Window & { __qurabicMediaArtists?: string[] }).__qurabicMediaArtists || []))
    .toContain('Imam Test');
  await expect(page.getByRole('button', { name: /Jeda Tilawah/ })).toBeVisible();
});
