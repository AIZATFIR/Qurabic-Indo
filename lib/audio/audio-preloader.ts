/**
 * Qurabic Audio Preloader & Multi-Tier Cache (In-Memory Blob + CacheStorage API)
 * Preloads human Arabic recitation and translation audio from selected sources.
 */

import { isNativeAudioStorageAvailable, getNativeStoredAudioUrl, saveNativeAudioFile, deleteNativeStoredAudioFile, listNativeStoredAudioUrls } from './native-audio-storage';
import {
  getAudioCandidateUrls,
  getNextAudioTrack,
  getTranslationAudioCandidateUrls,
  TranslationVoiceMode,
  TranslationAudioLanguage,
  normalizeQuranFoundationAudioUrl,
  isQuranFoundationAudioUrl,
  isMp3QuranAudioUrl,
} from '../api/audio';

const AUDIO_CACHE_NAME = 'qurabic-audio-cache-v1';

// In-memory cache mapping remote audio URLs to local memory Blob URLs
const blobUrlCache = new Map<string, string>();
const inFlightFetches = new Map<string, Promise<string>>();
const inFlightControllers = new Map<string, AbortController>();
const pendingOfflineSaves = new Map<string, Promise<void>>();
const MAX_BLOB_CACHE = 80;

export function isOfflineAudioUrlAllowed(url: string, nativePlatform = isNativeAudioStorageAvailable()): boolean {
  return isQuranFoundationAudioUrl(url)
    || (nativePlatform && isMp3QuranAudioUrl(url));
}

/** Allow saved native MP3Quran files to remain playable and removable. */
export function isStoredOfflineAudioUrlAllowed(url: string, nativePlatform = isNativeAudioStorageAvailable()): boolean {
  return isQuranFoundationAudioUrl(url) || (nativePlatform && isMp3QuranAudioUrl(url));
}

/** Remove superseded QF downloads and optionally clear ambiguous pre-upgrade browser cache entries. */
export async function pruneUntrackedQuranFoundationAudio(activeUrls: ReadonlySet<string>, purgeLegacyWebCache = false): Promise<void> {
  const storedUrls = isNativeAudioStorageAvailable()
    ? await listNativeStoredAudioUrls()
    : typeof window !== 'undefined' && 'caches' in window
      ? await (async () => {
          try {
            const cache = await window.caches.open(AUDIO_CACHE_NAME);
            return (await cache.keys()).map((request) => request.url);
          } catch {
            return [];
          }
        })()
      : [];
  const purgeAllWebQf = purgeLegacyWebCache && !isNativeAudioStorageAvailable();
  const staleUrls = new Set(storedUrls
    .map(normalizeQuranFoundationAudioUrl)
    .filter((url): url is string => url !== undefined && (purgeAllWebQf || !activeUrls.has(url))));
  for (const url of staleUrls) await deleteCachedAudioForUrl(url);
}

export async function deleteCachedAudioForUrl(url: string): Promise<void> {
  if (!isStoredOfflineAudioUrlAllowed(url)) {
    throw new Error('Offline audio removal requires a supported recitation source');
  }
  inFlightControllers.get(url)?.abort();
  await pendingOfflineSaves.get(url)?.catch(() => undefined);
  const blobUrl = blobUrlCache.get(url);
  if (blobUrl?.startsWith('blob:')) URL.revokeObjectURL(blobUrl);
  blobUrlCache.delete(url);
  inFlightFetches.delete(url);
  inFlightControllers.delete(url);
  if (isNativeAudioStorageAvailable()) {
    await deleteNativeStoredAudioFile(url);
    return;
  }
  if (typeof window !== 'undefined' && 'caches' in window) {
    try {
      const cache = await window.caches.open(AUDIO_CACHE_NAME);
      await cache.delete(url);
    } catch {
      // CacheStorage may be unavailable in private browsing.
    }
  }
}

export async function cacheAudioForOffline(url: string, timeoutMs = 30000): Promise<void> {
  if (!isOfflineAudioUrlAllowed(url)) {
    throw new Error('Offline audio downloads require a supported recitation source');
  }
  if (isNativeAudioStorageAvailable()) {
    await saveNativeAudioFile(url, timeoutMs);
    return;
  }
  const pending = pendingOfflineSaves.get(url);
  if (pending) return pending;
  const save = (async () => {
    if (typeof window === 'undefined' || !('caches' in window)) throw new Error('Offline audio storage is unavailable');
    const cache = await window.caches.open(AUDIO_CACHE_NAME);
    const existing = await cache.match(url);
    if (existing?.ok) return;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(url, { signal: controller.signal, cache: 'no-store' });
      if (!response.ok) throw new Error(`Audio download failed (${response.status})`);
      await cache.put(url, response.clone());
    } finally {
      clearTimeout(timer);
    }
  })();
  pendingOfflineSaves.set(url, save);
  try {
    await save;
  } finally {
    if (pendingOfflineSaves.get(url) === save) pendingOfflineSaves.delete(url);
  }
}

/**
 * Prunes oldest entries from in-memory blob cache to prevent RAM bloat
 */
function pruneBlobCache() {
  if (blobUrlCache.size <= MAX_BLOB_CACHE) return;
  const iterator = blobUrlCache.entries();
  while (blobUrlCache.size > MAX_BLOB_CACHE) {
    const next = iterator.next();
    if (next.done) break;
    const [key, blobUrl] = next.value;
    try {
      if (typeof URL !== 'undefined' && URL.revokeObjectURL && blobUrl.startsWith('blob:')) {
        URL.revokeObjectURL(blobUrl);
      }
    } catch {
      // ignore
    }
    blobUrlCache.delete(key);
  }
}

/**
 * Returns preloaded Blob URL synchronously if already available in memory
 */
export function getCachedAudioUrl(url: string): string | undefined {
  return blobUrlCache.get(url);
}

/** Materialize a disk-cached response only when playback requests it. */
export async function getStoredAudioUrl(url: string): Promise<string | undefined> {
  const cached = getCachedAudioUrl(url);
  if (cached) return cached;
  if (!isStoredOfflineAudioUrlAllowed(url)) return undefined;
  if (isNativeAudioStorageAvailable()) {
    const nativeUrl = await getNativeStoredAudioUrl(url);
    if (nativeUrl) return nativeUrl;
  }
  if (typeof window === 'undefined' || !('caches' in window)) return undefined;
  try {
    const cache = await window.caches.open(AUDIO_CACHE_NAME);
    const response = await cache.match(url);
    if (!response?.ok) return undefined;
    const blob = await response.blob();
    if (!blob.size) return undefined;
    const blobUrl = URL.createObjectURL(blob);
    blobUrlCache.set(url, blobUrl);
    pruneBlobCache();
    return blobUrl;
  } catch {
    return undefined;
  }
}

export async function waitForPreloadedAudioUrl(url: string, timeoutMs: number): Promise<string | undefined> {
  const cached = getCachedAudioUrl(url);
  if (cached) return cached;
  const pending = inFlightFetches.get(url);
  if (!pending) return undefined;

  let timeout: ReturnType<typeof setTimeout> | undefined;
  const result = await Promise.race([
    pending,
    new Promise<undefined>((resolve) => { timeout = setTimeout(() => resolve(undefined), timeoutMs); }),
  ]);
  if (timeout) clearTimeout(timeout);
  return result?.startsWith('blob:') ? result : undefined;
}

export function cancelAudioPreload(url: string): void {
  inFlightControllers.get(url)?.abort();
}

/**
 * Preloads a single audio URL into an in-memory Blob URL for smooth playback
 * If fetch fails or times out, safely resolves to original URL as stream fallback
 */
export async function preloadAudioBlob(url: string, timeoutMs = 5000): Promise<string> {
  if (typeof window === 'undefined' || typeof fetch === 'undefined') {
    return url;
  }

  // 1. In-memory check (instant 0ms)
  const existing = blobUrlCache.get(url);
  if (existing) return existing;

  // 2. In-flight deduplication
  const inFlight = inFlightFetches.get(url);
  if (inFlight) return inFlight;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  inFlightControllers.set(url, controller);
  let fetchPromise!: Promise<string>;
  fetchPromise = (async () => {
    try {
      // 3. Read files explicitly saved by the user in an earlier session.
      if (isQuranFoundationAudioUrl(url) && 'caches' in window) {
        try {
          const cache = await window.caches.open(AUDIO_CACHE_NAME);
          const cachedResponse = await cache.match(url);
          if (cachedResponse && cachedResponse.ok) {
            const blob = await cachedResponse.blob();
            if (blob && blob.size > 0 && !controller.signal.aborted) {
              const blobUrl = URL.createObjectURL(blob);
              blobUrlCache.set(url, blobUrl);
              pruneBlobCache();
              return blobUrl;
            }
          }
        } catch {
          // CacheStorage might be restricted in some private modes
        }
      }

      // 4. Network fetch with timeout
      if (controller.signal.aborted) return url;

      const res = await fetch(url, {
        signal: controller.signal,
        cache: 'no-store',
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const blob = await res.blob();
      if (!blob || blob.size === 0 || controller.signal.aborted) {
        throw new Error('Empty audio blob');
      }

      const blobUrl = URL.createObjectURL(blob);
      blobUrlCache.set(url, blobUrl);
      pruneBlobCache();
      return blobUrl;
    } catch {
      // Return original URL so audio element can stream directly without throwing
      return url;
    } finally {
      clearTimeout(timer);
      if (inFlightFetches.get(url) === fetchPromise) inFlightFetches.delete(url);
      if (inFlightControllers.get(url) === controller) inFlightControllers.delete(url);
    }
  })();

  inFlightFetches.set(url, fetchPromise);
  return fetchPromise;
}

/**
 * Preloads Indonesian translation audio with multi-candidate failover based on user preference
 */
export async function preloadTranslationAudio(
  surahNumber: number,
  ayahNumber: number,
  translationText?: string,
  mode: TranslationVoiceMode = 'human',
  language: TranslationAudioLanguage = 'id'
): Promise<string> {
  if (typeof window === 'undefined' || mode === 'off') return '';

  const candidates = getTranslationAudioCandidateUrls(
    surahNumber,
    ayahNumber,
    translationText,
    mode,
    language
  );
  if (!candidates || candidates.length === 0) return '';

  // 1. Check if any candidate is already in memory
  for (const candidate of candidates) {
    const cached = blobUrlCache.get(candidate);
    if (cached) return cached;
  }

  // Warm only the selected human recording to save bandwidth and memory.
  return preloadAudioBlob(candidates[0], 4000).catch(() => candidates[0]);
}

/**
 * Returns preloaded translation audio URL synchronously if already available in memory
 */
export function getCachedTranslationUrl(
  surahNumber: number,
  ayahNumber: number,
  translationText?: string,
  mode: TranslationVoiceMode = 'human',
  language: TranslationAudioLanguage = 'id'
): string | undefined {
  if (mode === 'off') return undefined;

  const candidates = getTranslationAudioCandidateUrls(
    surahNumber,
    ayahNumber,
    translationText,
    mode,
    language
  );
  for (const candidate of candidates) {
    const cached = blobUrlCache.get(candidate);
    if (cached) return cached;
  }
  return undefined;
}

/**
 * Preloads Arabic recitation audio for an ayah using active Qari
 */
export async function preloadArabicAudio(
  surahNumber: number,
  ayahNumber: number,
  qariId: string = 'alafasy'
): Promise<string> {
  const candidates = getAudioCandidateUrls(surahNumber, ayahNumber, qariId);
  if (!candidates || candidates.length === 0) return '';
  return await preloadAudioBlob(candidates[0], 4000);
}

export interface NextAudioPreloadOptions {
  surahNumber: number;
  currentAyah: number;
  phase: 'arabic' | 'translation';
  totalAyahs: number;
  handsfreeMode: 'off' | 'normal' | 'reverse';
  repeatMode: 'off' | 'ayah' | 'surah';
  autoNext: boolean;
  qariId: string;
  translationLanguage: TranslationAudioLanguage;
  translationVoiceMode?: TranslationVoiceMode;
}

export function getNextAudioPreloadUrl(options: NextAudioPreloadOptions): string | undefined {
  return getNextAudioPreloadUrls(options)[0];
}

export function getNextAudioPreloadUrls(options: NextAudioPreloadOptions): string[] {
  const nextTrack = getNextAudioTrack({
    surahNumber: options.surahNumber,
    ayahNumber: options.currentAyah,
    phase: options.phase,
    totalAyahs: options.totalAyahs,
    handsfreeMode: options.handsfreeMode,
    repeatMode: options.repeatMode,
    autoNext: options.autoNext,
    translationLanguage: options.translationLanguage,
    translationVoiceMode: options.translationVoiceMode,
  });
  if (!nextTrack) return [];
  return nextTrack.phase === 'translation'
    ? getTranslationAudioCandidateUrls(options.surahNumber, nextTrack.ayahNumber, undefined, options.translationVoiceMode ?? 'human', options.translationLanguage)
    : getAudioCandidateUrls(options.surahNumber, nextTrack.ayahNumber, options.qariId);
}

/** Warm the next track from the selected human recording sources. */
export function preloadNextAudioTrack(options: NextAudioPreloadOptions): void {
  if (typeof window === 'undefined') return;
  for (const url of getNextAudioPreloadUrls(options)) {
    void preloadAudioBlob(url, 4000).catch(() => {});
  }
}
