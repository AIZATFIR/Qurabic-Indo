import { buildTanzilTextRows, parseTanzilUthmaniText } from './tanzil-quran-text';
import { parseQuranEncSnapshot } from './quranenc-snapshot';
import { isLicensedOfflinePackCurrent, parseLicensedQuranManifest } from './licensed-quran-manifest';
import { SURAH_LIST } from '@/lib/data/surah-list';
import {
  clearStagedContentResources,
  commitStagedContentResource,
  completeLicensedOfflineQuranPack,
  getOfflineQuranPackage,
  markOfflineQuranPackInconsistent,
  stageContentResourceBatch,
} from './quran-content-store';
import type { OfflineQuranPackage, ContentResourceGroup, StoredContentRow } from './quran-content-store';
import type { OfflineSyncProgress, OfflineSyncResult } from './quran-content-sync';

const PACKAGE_RESOURCES_FILTER = 'tanzil_text:1;quranenc_translations:1,2';
const TANZIL_SOURCE = {
  name: 'Tanzil Project',
  version: '1.1',
  copyright: 'Tanzil Quran Text · Copyright (C) 2007–2021 Tanzil Project · CC BY 3.0',
  url: 'https://tanzil.net/docs/Text_License',
} as const;
const QURANENC_SOURCES = {
  indonesian: {
    key: 'indonesian_affairs',
    url: 'https://quranenc.com/id/browse/indonesian_affairs',
  },
  english: {
    key: 'english_saheeh',
    url: 'https://quranenc.com/en/browse/english_saheeh',
  },
} as const;

interface QuranEncAsset {
  source?: Record<string, unknown>;
  translations?: unknown;
}

function throwIfAborted(signal?: AbortSignal): void {
  if (signal?.aborted) throw new DOMException('Offline Quran download cancelled', 'AbortError');
}

async function fetchAsset(url: string, signal?: AbortSignal): Promise<Response> {
  throwIfAborted(signal);
  const response = await fetch(url, { cache: 'no-cache', signal });
  if (!response.ok) throw new Error('A licensed Quran source could not be loaded. Connect to the internet and try again.');
  return response;
}

async function stageRows(
  snapshotId: string,
  resourceGroup: ContentResourceGroup,
  resourceId: number,
  rows: StoredContentRow[],
  signal?: AbortSignal,
): Promise<void> {
  const batchSize = 500;
  for (let offset = 0; offset < rows.length; offset += batchSize) {
    throwIfAborted(signal);
    const batch = rows.slice(offset, offset + batchSize).map((row) => ({
      id: row.recordKey,
      record_type: row.recordType,
      ...row.data,
    }));
    await stageContentResourceBatch(snapshotId, resourceGroup, resourceId, batch);
  }
}

function parseQuranEncAsset(value: unknown, expectedKey: 'indonesian_affairs' | 'english_saheeh', resourceId: 1 | 2) {
  const snapshot = value as QuranEncAsset;
  return parseQuranEncSnapshot(snapshot, expectedKey, resourceId);
}

/** Save the complete Tanzil Quran text and licensed QuranEnc translations as one offline package. */
export async function syncLicensedOfflineQuranPack(
  onProgress?: (progress: OfflineSyncProgress) => void,
  signal?: AbortSignal,
  force = true,
): Promise<OfflineSyncResult> {
  if (typeof window === 'undefined' || typeof indexedDB === 'undefined') {
    throw new Error('Offline Quran storage is unavailable on this device.');
  }
  if (!navigator.onLine) throw new Error('Connect to the internet to save or update the offline Quran pack.');

  const previousPackage = await getOfflineQuranPackage();
  const manifestResponse = await fetchAsset('/data/offline/manifest.json', signal);
  const manifest = parseLicensedQuranManifest(await manifestResponse.json());
  if (!manifest) throw new Error('The offline content version manifest is invalid.');
  if (!force && previousPackage && isLicensedOfflinePackCurrent(previousPackage, manifest)) {
    return { status: 'current', lastSuccessfulSyncAt: previousPackage.lastSuccessfulSyncAt };
  }
  const snapshotIds = {
    text: `licensed:tanzil:${Date.now()}`,
    indonesian: `licensed:quranenc:id:${Date.now()}`,
    english: `licensed:quranenc:en:${Date.now()}`,
  };
  let commitStarted = false;
  await clearStagedContentResources();
  try {
    onProgress?.({ phase: 'snapshot', resourceGroup: 'tanzil_text' });
    const tanzilResponse = await fetchAsset('/data/offline/tanzil-uthmani-v1.1.txt', signal);
    const tanzilText = await tanzilResponse.text();
    const tanzilHash = await hashText(tanzilText);
    if (manifest.arabic.version !== TANZIL_SOURCE.version || manifest.arabic.sourceFileSha256 !== tanzilHash) {
      throw new Error('Tanzil text does not match its published source manifest.');
    }
    const tanzilVerses = parseTanzilUthmaniText(tanzilText);
    const indonesianResponse = await fetchAsset('/data/offline/quranenc-indonesian-kemenag-v1.json', signal);
    const indonesian = parseQuranEncAsset(await indonesianResponse.json(), 'indonesian_affairs', 1);
    const englishResponse = await fetchAsset('/data/offline/quranenc-english-saheeh-v1.json', signal);
    const english = parseQuranEncAsset(await englishResponse.json(), 'english_saheeh', 2);
    if (!snapshotMatchesManifest(indonesian.source, manifest.indonesian)
      || !snapshotMatchesManifest(english.source, manifest.english)) {
      throw new Error('QuranEnc translations do not match their published source manifest.');
    }
    throwIfAborted(signal);

    for (const surah of SURAH_LIST) {
      throwIfAborted(signal);
      const chapterVerses = tanzilVerses.filter((verse) => verse.surah === surah.number);
      await stageRows(snapshotIds.text, 'tanzil_text', 1, buildTanzilTextRows(chapterVerses), signal);
      if (surah.number % 8 === 0 || surah.number === SURAH_LIST.length) {
        onProgress?.({ phase: 'snapshot', resourceGroup: `tanzil_text:${surah.number}` });
      }
    }
    onProgress?.({ phase: 'snapshot', resourceGroup: 'quranenc_translations' });
    await stageRows(snapshotIds.indonesian, 'quranenc_translations', 1, indonesian.rows, signal);
    await stageRows(snapshotIds.english, 'quranenc_translations', 2, english.rows, signal);
    throwIfAborted(signal);

    commitStarted = true;
    await markOfflineQuranPackInconsistent();
    await commitStagedContentResource(snapshotIds.text, 'tanzil_text', 1);
    await commitStagedContentResource(snapshotIds.indonesian, 'quranenc_translations', 1);
    await commitStagedContentResource(snapshotIds.english, 'quranenc_translations', 2);

    const now = new Date().toISOString();
    await completeLicensedOfflineQuranPack({
      id: 'quran-content',
      provider: 'tanzil-quranenc',
      resourcesFilter: PACKAGE_RESOURCES_FILTER,
      savedAt: previousPackage?.savedAt || now,
      lastSuccessfulSyncAt: now,
      isConsistent: true,
      sources: {
        arabic: { ...TANZIL_SOURCE, sourceFileSha256: tanzilHash },
        indonesian: { ...indonesian.source, name: indonesian.source.title, url: QURANENC_SOURCES.indonesian.url },
        english: { ...english.source, name: english.source.title, url: QURANENC_SOURCES.english.url },
      },
    } satisfies OfflineQuranPackage);
    await clearStagedContentResources();
    return { status: previousPackage ? 'updated' : 'saved', lastSuccessfulSyncAt: now };
  } catch (error) {
    await clearStagedContentResources().catch(() => undefined);
    if (commitStarted && previousPackage) await markOfflineQuranPackInconsistent().catch(() => undefined);
    throw error;
  }
}

function snapshotMatchesManifest(
  source: { key: string; version: string; lastUpdate: number; sourceFileSha256: string },
  expected: { key: string; version: string; lastUpdate: number; sourceFileSha256: string },
): boolean {
  return source.key === expected.key
    && source.version === expected.version
    && source.lastUpdate === expected.lastUpdate
    && source.sourceFileSha256 === expected.sourceFileSha256;
}

async function hashText(value: string): Promise<string> {
  if (!globalThis.crypto?.subtle) throw new Error('Offline source integrity checks are unavailable on this device.');
  const digest = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}
