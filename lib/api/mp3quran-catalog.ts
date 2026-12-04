import { parseMp3QuranReciterCatalog, parseMp3QuranTimingReadIds, QariMeta } from './audio';

const RECITERS_URL = 'https://www.mp3quran.net/api/v3/reciters?language=eng';
const TIMING_READS_URL = 'https://www.mp3quran.net/api/v3/ayat_timing/reads';

type CatalogFetch = (url: string, init?: RequestInit) => Promise<Response>;

export async function loadMp3QuranCatalog(fetcher: CatalogFetch = fetch): Promise<QariMeta[]> {
  const [recitersResponse, timingResponse] = await Promise.all([
    fetcher(RECITERS_URL, { signal: AbortSignal.timeout(10_000) }),
    fetcher(TIMING_READS_URL, { signal: AbortSignal.timeout(10_000) }).catch(() => undefined),
  ]);
  if (!recitersResponse.ok) throw new Error('MP3Quran reciter catalog unavailable');

  const reciters = await recitersResponse.json();
  const timingReads = timingResponse?.ok ? await timingResponse.json() : undefined;
  const catalog = parseMp3QuranReciterCatalog(reciters, parseMp3QuranTimingReadIds(timingReads));
  if (catalog.length === 0) throw new Error('MP3Quran returned no complete surah recordings');
  return catalog;
}
