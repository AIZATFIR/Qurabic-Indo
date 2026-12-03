import { expect, test } from '@playwright/test';
import { OFFLINE_QURAN_DATABASE_VERSION } from '../lib/offline/quran-content-store';

test('the saved Quran text and translation remain readable after the network is lost', async ({ page, context }) => {
  await page.addInitScript(() => localStorage.setItem('qurabic_language', 'id'));
  await page.goto('/baca?surah=1&ayah=1', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null, { timeout: 15_000 });

  const ayahs = Array.from({ length: 7 }, (_, index) => index + 1);
  await page.evaluate(async ({ ayahNumbers, databaseVersion }) => {
    const request = indexedDB.open('qurabic-quran-content', databaseVersion);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains('content')) {
        const content = database.createObjectStore('content', {
          keyPath: ['resourceGroup', 'resourceId', 'recordType', 'recordKey'],
        });
        content.createIndex('by-resource', ['resourceGroup', 'resourceId'], { unique: false });
        content.createIndex('by-chapter', ['resourceGroup', 'resourceId', 'chapterId'], { unique: false });
        content.createIndex('by-resource-word', ['resourceGroup', 'resourceId', 'wordId'], { unique: false });
      }
      if (!database.objectStoreNames.contains('staged-content')) {
        const staged = database.createObjectStore('staged-content', { keyPath: ['snapshotId', 'recordType', 'recordKey'] });
        staged.createIndex('by-snapshot', 'snapshotId', { unique: false });
      }
      if (!database.objectStoreNames.contains('sync-state')) database.createObjectStore('sync-state', { keyPath: 'resourcesFilter' });
      if (!database.objectStoreNames.contains('offline-package')) database.createObjectStore('offline-package', { keyPath: 'id' });
    };
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const transaction = database.transaction(['content', 'offline-package'], 'readwrite');
    const content = transaction.objectStore('content');
    for (const ayah of ayahNumbers) {
      const verseKey = `1:${ayah}`;
      content.put({
        resourceGroup: 'quran_core',
        resourceId: 1,
        recordType: 'verse',
        recordKey: `verse:${verseKey}`,
        chapterId: 1,
        data: { verse_key: verseKey, verse_number: ayah, text_uthmani: `نَصٌّ مَحْفُوظٌ ${ayah}` },
        updatedAt: '2026-11-30T00:00:00.000Z',
      });
      content.put({
        resourceGroup: 'quran_core',
        resourceId: 1,
        recordType: 'word',
        recordKey: `word:${verseKey}:1`,
        chapterId: 1,
        data: { verse_key: verseKey, position: 1, text_uthmani_tajweed: 'الْقُرْآنُ', location: `${verseKey}:1` },
        updatedAt: '2026-11-30T00:00:00.000Z',
      });
      content.put({
        resourceGroup: 'translations',
        resourceId: 33,
        recordType: 'translation',
        recordKey: `translation:${verseKey}`,
        chapterId: 1,
        data: { verse_key: verseKey, text: `Terjemahan offline uji ayat ${ayah}` },
        updatedAt: '2026-11-30T00:00:00.000Z',
      });
    }
    transaction.objectStore('offline-package').put({
      id: 'quran-content',
      resourcesFilter: 'quran_core:1;translations:20,33;recitations:7',
      savedAt: '2026-11-30T00:00:00.000Z',
      lastSuccessfulSyncAt: '2026-11-30T00:00:00.000Z',
      isConsistent: true,
    });
    await new Promise<void>((resolve, reject) => {
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
    database.close();
  }, { ayahNumbers: ayahs, databaseVersion: OFFLINE_QURAN_DATABASE_VERSION });

  await context.setOffline(true);
  await page.reload({ waitUntil: 'domcontentloaded' });

  await expect(page.getByRole('status')).toContainText('dibaca dari paket offline');
  await expect(page.locator('article').first()).toContainText('الْقُرْآنُ');
  await expect(page.locator('article').first()).toContainText('Terjemahan offline uji ayat 1');
  await expect(page.getByText('Teks surah belum dapat dimuat.')).toHaveCount(0);
});
