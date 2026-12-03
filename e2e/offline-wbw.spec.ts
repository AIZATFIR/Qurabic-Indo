import { expect, test } from '@playwright/test';
import { OFFLINE_QURAN_DATABASE_VERSION } from '../lib/offline/quran-content-store';

test('offline Quran Foundation packs keep word meanings available in the reader', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('qurabic_language', 'en'));
  await page.goto('/baca?surah=1&ayah=1', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('button', { name: 'Explore words' })).toBeVisible();

  await page.evaluate(async (databaseVersion) => {
    const request = indexedDB.open('qurabic-quran-content', databaseVersion);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains('content')) {
        const content = database.createObjectStore('content', { keyPath: ['resourceGroup', 'resourceId', 'recordType', 'recordKey'] });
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
    for (let ayah = 1; ayah <= 7; ayah += 1) {
      const verseKey = `1:${ayah}`;
      const wordId = 100 + ayah;
      content.put({
        resourceGroup: 'quran_core', resourceId: 1, recordType: 'verse', recordKey: String(ayah), chapterId: 1,
        data: { id: ayah, verse_key: verseKey, verse_number: ayah, text_uthmani: `آيَةٌ ${ayah}` }, updatedAt: new Date().toISOString(),
      });
      content.put({
        resourceGroup: 'quran_core', resourceId: 1, recordType: 'word', recordKey: String(wordId), chapterId: 1,
        data: { id: wordId, verse_key: verseKey, position: 1, text_uthmani_tajweed: 'آيَةٌ', char_type_name: 'word', location: `${verseKey}:1` }, updatedAt: new Date().toISOString(),
      });
      content.put({
        resourceGroup: 'translations', resourceId: 20, recordType: 'translation', recordKey: String(ayah), chapterId: 1,
        data: { verse_key: verseKey, text: `Verse translation ${ayah}` }, updatedAt: new Date().toISOString(),
      });
      content.put({
        resourceGroup: 'word_by_word_translations', resourceId: 59, recordType: 'word_translation', recordKey: String(ayah),
        wordId, data: { word_id: wordId, text: `meaning ${ayah}` }, updatedAt: new Date().toISOString(),
      });
    }
    transaction.objectStore('offline-package').put({
      id: 'quran-content',
      resourcesFilter: 'quran_core:1;translations:20,33;recitations:7;word_by_word_translations:59,100',
      savedAt: new Date().toISOString(), lastSuccessfulSyncAt: new Date().toISOString(), isConsistent: true,
    });
    await new Promise<void>((resolve, reject) => {
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
    database.close();
  }, OFFLINE_QURAN_DATABASE_VERSION);

  const storedGlossCount = await page.evaluate((databaseVersion) => new Promise<number>((resolve, reject) => {
    const request = indexedDB.open('qurabic-quran-content', databaseVersion);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const database = request.result;
      const transaction = database.transaction('content', 'readonly');
      const query = transaction.objectStore('content').index('by-resource-word')
        .count(IDBKeyRange.bound(['word_by_word_translations', 59, 101], ['word_by_word_translations', 59, 107]));
      query.onsuccess = () => { database.close(); resolve(query.result); };
      query.onerror = () => { database.close(); reject(query.error); };
    };
  }), OFFLINE_QURAN_DATABASE_VERSION);
  expect(storedGlossCount).toBe(7);

  await page.route('**/api/quran-reader/surah*', (route) => route.abort());
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'Explore words' }).click();
  await page.getByRole('button', { name: 'Reading settings' }).click();
  const wordMeaningsToggle = page.getByRole('button', { name: 'Word meanings' });
  await expect(wordMeaningsToggle).toBeVisible({ timeout: 15_000 });
  await expect(page.locator('[data-inline-meaning]').first()).toHaveText('meaning 1');
  await wordMeaningsToggle.click();
  await expect(page.locator('[data-inline-meaning]')).toHaveCount(0);
  await wordMeaningsToggle.click();
  await expect(page.locator('[data-inline-meaning]').first()).toHaveText('meaning 1');
});
