import type { QariMeta } from '../api/audio';

export interface Mp3QuranAyahTiming {
  ayah: number;
  startSeconds: number;
  endSeconds: number;
}

const CACHE_KEY = 'qurabic_mp3quran_ayah_timing_v1';
const CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const timingCache = new Map<string, Promise<Mp3QuranAyahTiming[] | undefined>>();

export function parseMp3QuranAyahTimings(payload: unknown, totalAyahs: number): Mp3QuranAyahTiming[] | undefined {
  if (!Array.isArray(payload) || !Number.isInteger(totalAyahs) || totalAyahs < 1) return undefined;
  const opening = payload.find((value) => value && typeof value === 'object' && (value as Record<string, unknown>).ayah === 0) as Record<string, unknown> | undefined;
  const rows = payload.filter((value) => value && typeof value === 'object' && (value as Record<string, unknown>).ayah !== 0);
  if (rows.length !== totalAyahs) return undefined;

  const timings: Mp3QuranAyahTiming[] = [];
  let previousEnd = 0;
  for (let index = 0; index < rows.length; index++) {
    const row = rows[index] as Record<string, unknown>;
    const startTime = Number(row.start_time);
    const endTime = Number(row.end_time);
    if (row.ayah !== index + 1 || !Number.isFinite(startTime) || !Number.isFinite(endTime) || startTime < previousEnd || endTime <= startTime) return undefined;
    timings.push({ ayah: index + 1, startSeconds: index === 0 && opening && Number(opening.start_time) === 0 ? 0 : startTime / 1000, endSeconds: endTime / 1000 });
    previousEnd = endTime;
  }
  return timings;
}

export function getMp3QuranAyahAtTime(timings: Mp3QuranAyahTiming[], seconds: number): Mp3QuranAyahTiming | undefined {
  if (!timings.length || !Number.isFinite(seconds) || seconds < timings[0].startSeconds) return undefined;
  let low = 0;
  let high = timings.length - 1;
  while (low <= high) {
    const middle = (low + high) >>> 1;
    const timing = timings[middle];
    if (seconds < timing.startSeconds) high = middle - 1;
    else if (seconds >= timing.endSeconds && middle < timings.length - 1) low = middle + 1;
    else return timing;
  }
  return timings[Math.max(0, high)];
}

function readCachedTimings(key: string, totalAyahs: number): Mp3QuranAyahTiming[] | undefined {
  try {
    const saved = localStorage.getItem(CACHE_KEY);
    const parsed: unknown = saved ? JSON.parse(saved) : null;
    if (!parsed || typeof parsed !== 'object') return undefined;
    const record = (parsed as Record<string, unknown>)[key];
    if (!record || typeof record !== 'object') return undefined;
    const entry = record as { savedAt?: unknown; timings?: unknown };
    if (typeof entry.savedAt !== 'number' || Date.now() - entry.savedAt > CACHE_TTL_MS) return undefined;
    return parseMp3QuranAyahTimings(entry.timings, totalAyahs);
  } catch {
    return undefined;
  }
}

function saveCachedTimings(key: string, timings: Mp3QuranAyahTiming[]): void {
  try {
    const saved = localStorage.getItem(CACHE_KEY);
    const parsed: unknown = saved ? JSON.parse(saved) : null;
    const current = parsed && typeof parsed === 'object' ? parsed as Record<string, unknown> : {};
    const entries = Object.entries(current).filter(([, value]) => value && typeof value === 'object' && typeof (value as { savedAt?: unknown }).savedAt === 'number' && Date.now() - Number((value as { savedAt: number }).savedAt) <= CACHE_TTL_MS);
    localStorage.setItem(CACHE_KEY, JSON.stringify(Object.fromEntries([...entries, [key, { savedAt: Date.now(), timings }]])));
  } catch {
    // Playback remains online if the browser storage quota or privacy settings block this cache.
  }
}

export function getMp3QuranSurahTimings(
  recitation: Pick<QariMeta, 'mp3QuranTimingReadId'>,
  surahNumber: number,
  totalAyahs: number,
): Promise<Mp3QuranAyahTiming[] | undefined> {
  const readId = recitation.mp3QuranTimingReadId;
  if (!Number.isInteger(readId) || Number(readId) < 1 || !Number.isInteger(surahNumber) || surahNumber < 1 || surahNumber > 114) return Promise.resolve(undefined);
  const key = `${readId}:${surahNumber}:${totalAyahs}`;
  const existing = timingCache.get(key);
  if (existing) return existing;

  const cached = typeof localStorage === 'undefined' ? undefined : readCachedTimings(key, totalAyahs);
  if (cached) return Promise.resolve(cached);

  const request = fetch(`https://www.mp3quran.net/api/v3/ayat_timing?${new URLSearchParams({ surah: String(surahNumber), read: String(readId) })}`, { signal: AbortSignal.timeout(8000) })
    .then(async (response) => {
      if (!response.ok) return undefined;
      const timings = parseMp3QuranAyahTimings(await response.json(), totalAyahs);
      if (timings && typeof localStorage !== 'undefined') saveCachedTimings(key, timings);
      return timings;
    })
    .catch(() => undefined)
    .finally(() => timingCache.delete(key));
  timingCache.set(key, request);
  return request;
}
