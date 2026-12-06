import { parseLicensedQuranManifest } from '@/lib/offline/licensed-quran-manifest';
import { parseQuranEncSnapshot } from '@/lib/offline/quranenc-snapshot';
import { searchOfflineTranslationRows } from '@/lib/offline/quran-translation-search';

export interface QuranEncEnglishSearchSource {
  title: string;
  version: string;
  termsUrl: string;
}

export interface QuranEncEnglishSearchPage {
  matches: Array<{ surah: number; ayah: number; key: string; translation: string }>;
  page: number;
  hasMore: boolean;
  nextPage: number | null;
  source: QuranEncEnglishSearchSource;
}

/** Build a validated, reusable search index from the complete licensed Saheeh snapshot. */
export function createQuranEncEnglishSearch(snapshot: unknown, rawManifest: unknown) {
  const manifest = parseLicensedQuranManifest(rawManifest);
  if (!manifest) throw new Error('QuranEnc source manifest is invalid.');
  const parsed = parseQuranEncSnapshot(snapshot, 'english_saheeh', 2);
  const expected = manifest.english;
  if (parsed.source.version !== expected.version || parsed.source.lastUpdate !== expected.lastUpdate
    || parsed.source.sourceFileSha256 !== expected.sourceFileSha256) {
    throw new Error('QuranEnc English snapshot does not match the published source manifest.');
  }

  return (query: string, requestedPage = 1, pageSize = 30): QuranEncEnglishSearchPage => {
    const result = searchOfflineTranslationRows(parsed.rows, query, requestedPage, pageSize);
    if (!result) throw new Error('QuranEnc English snapshot is incomplete.');
    return {
      matches: result.matches,
      page: result.page,
      hasMore: result.hasMore,
      nextPage: result.nextPage,
      source: {
        title: parsed.source.title,
        version: parsed.source.version,
        termsUrl: parsed.source.termsUrl,
      },
    };
  };
}
