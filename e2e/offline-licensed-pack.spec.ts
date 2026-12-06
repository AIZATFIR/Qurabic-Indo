import { expect, test } from '@playwright/test';
import { OFFLINE_QURAN_DATABASE_VERSION } from '../lib/offline/quran-content-store';

test('reads saved QuranEnc translations when the online reader API is unavailable', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('qurabic_language', 'id'));
  await page.route('**/api/quran-reader/**', (route) => route.fulfill({
    status: 503,
    json: { error: 'Reader API unavailable.' },
  }));
  await page.goto('/baca?surah=1&ayah=1', { waitUntil: 'domcontentloaded' });

  await page.evaluate(async (databaseVersion) => {
    const request = indexedDB.open('qurabic-quran-content', databaseVersion);
    request.onupgradeneeded = () => {
      const database = request.result;
      const content = database.createObjectStore('content', {
        keyPath: ['resourceGroup', 'resourceId', 'recordType', 'recordKey'],
      });
      content.createIndex('by-resource', ['resourceGroup', 'resourceId'], { unique: false });
      content.createIndex('by-chapter', ['resourceGroup', 'resourceId', 'chapterId'], { unique: false });
      content.createIndex('by-resource-word', ['resourceGroup', 'resourceId', 'wordId'], { unique: false });
      const staging = database.createObjectStore('staged-content', { keyPath: ['snapshotId', 'recordType', 'recordKey'] });
      staging.createIndex('by-snapshot', 'snapshotId', { unique: false });
      database.createObjectStore('sync-state', { keyPath: 'resourcesFilter' });
      database.createObjectStore('offline-package', { keyPath: 'id' });
    };
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const transaction = database.transaction(['content', 'offline-package'], 'readwrite');
    const content = transaction.objectStore('content');
    for (let ayah = 1; ayah <= 7; ayah++) {
      const verseKey = `1:${ayah}`;
      const arabic = `آيَةٌ ${ayah}`;
      content.put({
        resourceGroup: 'tanzil_text',
        resourceId: 1,
        recordType: 'verse',
        recordKey: `verse:${verseKey}`,
        chapterId: 1,
        data: { verse_key: verseKey, verse_number: ayah, text_uthmani: arabic },
        updatedAt: '2026-12-01T00:00:00.000Z',
      });
      arabic.split(' ').forEach((word, index) => content.put({
        resourceGroup: 'tanzil_text',
        resourceId: 1,
        recordType: 'word',
        recordKey: `word:${verseKey}:${index + 1}`,
        chapterId: 1,
        data: { verse_key: verseKey, position: index + 1, text_uthmani_tajweed: word },
        updatedAt: '2026-12-01T00:00:00.000Z',
      }));
      content.put({
        resourceGroup: 'quranenc_translations',
        resourceId: 1,
        recordType: 'translation',
        recordKey: `translation:${verseKey}`,
        chapterId: 1,
        data: { verse_key: verseKey, text: `Makna QuranEnc ayat ${ayah}`, footnotes: ayah === 1 ? 'Catatan kaki QuranEnc ayat 1.' : '' },
        updatedAt: '2026-12-01T00:00:00.000Z',
      });
    }
    transaction.objectStore('offline-package').put({
      id: 'quran-content',
      provider: 'tanzil-quranenc',
      resourcesFilter: 'tanzil_text:1;quranenc_translations:1,2',
      savedAt: '2026-12-01T00:00:00.000Z',
      lastSuccessfulSyncAt: '2026-12-01T00:00:00.000Z',
      sources: {
        arabic: { name: 'Tanzil Project', version: '1.1' },
        indonesian: { name: 'QuranEnc', key: 'indonesian_affairs', version: '1.0.1' },
        english: { name: 'QuranEnc', key: 'english_saheeh', version: '1.1.2' },
      },
      isConsistent: true,
    });
    await new Promise<void>((resolve, reject) => {
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
    database.close();
  }, OFFLINE_QURAN_DATABASE_VERSION);

  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('status')).toContainText('dibaca dari paket offline');
  await expect(page.locator('article').first().getByText('آيَةٌ', { exact: true })).toBeVisible();
  await expect(page.locator('article').first()).toContainText('Makna QuranEnc ayat 1');
  await expect(page.locator('article').first()).toContainText('Catatan kaki QuranEnc ayat 1.');
});

test('saves complete Tanzil and QuranEnc packs and reads them after network loss', async ({ page, context }) => {
  test.setTimeout(120_000);
  await page.addInitScript(() => localStorage.setItem('qurabic_language', 'id'));
  await page.route('**/api/content-sync', (route) => route.fulfill({
    status: 503,
    json: { error: 'Offline Quran sync is not configured.', code: 'content_sync_unavailable' },
  }));
  await page.goto('/baca?surah=1&ayah=1', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null, { timeout: 15_000 });
  await page.getByRole('button', { name: 'Pengaturan Tampilan' }).click();
  await page.getByRole('button', { name: 'Simpan semua surah', exact: true }).click();

  const savedNotice = page.getByRole('status').filter({ hasText: 'Teks dan terjemahan lengkap tersimpan.' });
  await expect(savedNotice).toBeVisible({ timeout: 90_000 });
  await expect(savedNotice).toContainText('Noor International Center 1.1.2');
  await expect(savedNotice).not.toContainText('Saheeh International');
  const counts = await page.evaluate(async (databaseVersion) => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('qurabic-quran-content', databaseVersion);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const transaction = database.transaction(['content', 'offline-package'], 'readonly');
    const content = transaction.objectStore('content');
    const index = content.index('by-resource');
    const coreRows = await new Promise<Array<{ recordType: string }>>((resolve, reject) => {
      const request = index.getAll(IDBKeyRange.only(['tanzil_text', 1]));
      request.onsuccess = () => resolve(request.result as Array<{ recordType: string }>);
      request.onerror = () => reject(request.error);
    });
    const indonesian = await new Promise<number>((resolve, reject) => {
      const request = index.count(IDBKeyRange.only(['quranenc_translations', 1]));
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const english = await new Promise<number>((resolve, reject) => {
      const request = index.count(IDBKeyRange.only(['quranenc_translations', 2]));
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const packageState = await new Promise<Record<string, unknown>>((resolve, reject) => {
      const request = transaction.objectStore('offline-package').get('quran-content');
      request.onsuccess = () => resolve(request.result as Record<string, unknown>);
      request.onerror = () => reject(request.error);
    });
    const sources = packageState.sources as {
      arabic: { version: string };
      indonesian: { key: string; version: string; sourceFileSha256: string };
      english: { key: string; version: string; sourceFileSha256: string };
    };
    database.close();
    return {
      verses: coreRows.filter((row) => row.recordType === 'verse').length,
      indonesian,
      english,
      provider: packageState.provider,
      isConsistent: packageState.isConsistent,
      sourceVersions: {
        arabic: sources.arabic.version,
        indonesian: {
          key: sources.indonesian.key,
          version: sources.indonesian.version,
          sourceFileSha256: sources.indonesian.sourceFileSha256,
        },
        english: {
          key: sources.english.key,
          version: sources.english.version,
          sourceFileSha256: sources.english.sourceFileSha256,
        },
      },
    };
  }, OFFLINE_QURAN_DATABASE_VERSION);
  expect(counts).toEqual({
    verses: 6_236,
    indonesian: 6_236,
    english: 6_236,
    provider: 'tanzil-quranenc',
    isConsistent: true,
    sourceVersions: {
      arabic: '1.1',
      indonesian: {
        key: 'indonesian_affairs',
        version: '1.0.1',
        sourceFileSha256: '948f7c94943c55e3924b6a28178111a7eee9baabefb0e97a3a65534be8125103',
      },
      english: {
        key: 'english_saheeh',
        version: '1.1.2',
        sourceFileSha256: '8e3feedb9b6735d60355c53aef9ebc4b86a8b995d118c0387e7e1bd93b67eddb',
      },
    },
  });

  await context.setOffline(true);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('status')).toContainText('dibaca dari paket offline');
  await expect(page.locator('#ayah-1')).toContainText('بِسْمِ');
  await expect(page.locator('#ayah-1')).toContainText('Dengan nama Allah Yang Maha Pengasih');
  await page.getByRole('button', { name: 'Pengaturan Tampilan' }).click();
  await page.getByRole('combobox', { name: 'Bahasa' }).selectOption('en');
  await expect(page.locator('#ayah-1')).toContainText('In the name of Allāh');
});
