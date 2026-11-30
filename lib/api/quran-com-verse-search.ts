import { SURAH_LIST } from '@/lib/data/surah-list';

const API_ORIGIN = 'https://api.quran.com';
const SAHEEH_INTERNATIONAL_ID = 20;
const PAGE_SIZE = 30;

interface QuranComVerse {
  verse_key?: unknown;
  text?: unknown;
  translations?: Array<{ resource_id?: unknown; text?: unknown }>;
}

interface QuranComResponse {
  search?: {
    current_page?: unknown;
    total_pages?: unknown;
    results?: QuranComVerse[];
  };
}

export interface EnglishVerseSearchResult {
  surah: number;
  ayah: number;
  arabic: string;
  translationEnglish: string;
  surahName: string;
  surahNameEnglish: string;
}

export interface EnglishVerseSearchPage {
  results: EnglishVerseSearchResult[];
  page: number;
  hasMore: boolean;
  nextPage: number | null;
}

function cleanTranslation(value: string): string {
  return value
    .replace(/<sup\b[^>]*>[\s\S]*?<\/sup>/gi, '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&#x27;|&apos;/gi, "'")
    .replace(/&amp;/gi, '&')
    .replace(/\s+([.,!?;:])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

export function makeQuranComVerseSearchUrl(query: string, page = 1): URL {
  const url = new URL('/api/v4/search', API_ORIGIN);
  url.search = new URLSearchParams({
    mode: 'advanced',
    query: query.trim().slice(0, 80),
    page: String(Math.max(1, Math.min(1000, Math.trunc(page) || 1))),
    size: String(PAGE_SIZE),
    translations: String(SAHEEH_INTERNATIONAL_ID),
    get_text: '1',
    highlight: '0',
  }).toString();
  return url;
}

function parseResponse(payload: QuranComResponse, requestedPage: number): EnglishVerseSearchPage {
  const search = payload.search;
  if (!search || !Array.isArray(search.results)) throw new Error('Quran.com search response is invalid.');

  const results = search.results.flatMap((verse) => {
    const key = typeof verse.verse_key === 'string' ? verse.verse_key : '';
    const match = /^(\d{1,3}):(\d{1,3})$/.exec(key);
    const surah = match ? Number(match[1]) : 0;
    const ayah = match ? Number(match[2]) : 0;
    const meta = SURAH_LIST[surah - 1];
    const arabic = typeof verse.text === 'string' ? verse.text.trim() : '';
    const rawTranslation = verse.translations?.find((item) => Number(item.resource_id) === SAHEEH_INTERNATIONAL_ID)?.text;
    const translationEnglish = typeof rawTranslation === 'string' ? cleanTranslation(rawTranslation) : '';
    if (!meta || ayah < 1 || ayah > meta.ayahsCount || !arabic || !translationEnglish) return [];
    return [{
      surah,
      ayah,
      arabic,
      translationEnglish,
      surahName: meta.nameIndo,
      surahNameEnglish: meta.transliteration,
    }];
  });

  const currentPage = Number(search.current_page);
  const totalPages = Number(search.total_pages);
  const page = Number.isInteger(currentPage) && currentPage > 0 ? currentPage : requestedPage;
  const hasMore = Number.isInteger(totalPages) && totalPages > page;
  return { results, page, hasMore, nextPage: hasMore ? page + 1 : null };
}

/** Legacy public Quran.com API fallback for English search while the authenticated QF proxy is unavailable. */
export async function searchEnglishVersesWithQuranCom(
  query: string,
  page = 1,
  signal?: AbortSignal,
): Promise<EnglishVerseSearchPage> {
  const normalizedQuery = query.trim();
  if (normalizedQuery.length < 2 || normalizedQuery.length > 80) {
    return { results: [], page: Math.max(1, page), hasMore: false, nextPage: null };
  }
  const timeout = AbortSignal.timeout(8_000);
  const requestSignal = signal ? AbortSignal.any([signal, timeout]) : timeout;
  const response = await fetch(makeQuranComVerseSearchUrl(normalizedQuery, page), {
    headers: { Accept: 'application/json' },
    signal: requestSignal,
  });
  if (!response.ok) throw new Error('Quran.com verse search is unavailable.');
  return parseResponse(await response.json() as QuranComResponse, page);
}
