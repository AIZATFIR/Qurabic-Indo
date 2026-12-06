import { NextRequest, NextResponse } from 'next/server';
import englishSnapshot from '../../../../public/data/offline/quranenc-english-saheeh-v1.json';
import licensedManifest from '../../../../public/data/offline/manifest.json';
import { getQurabicDb } from '@/lib/db/client';
import { getSurahByNumber } from '@/lib/data/surah-list';
import { createQuranEncEnglishSearch } from '@/lib/api/quranenc-english-search';

export const dynamic = 'force-dynamic';

const PAGE_SIZE = 30;
const RATE_WINDOW_MS = 60_000;
const RATE_LIMIT = 60;
const requestWindows = new Map<string, { startedAt: number; count: number }>();
const searchEnglish = createQuranEncEnglishSearch(englishSnapshot, licensedManifest);

function isRateLimited(request: NextRequest): boolean {
  const now = Date.now();
  const key = request.headers.get('x-real-ip') || 'unknown-client';
  const current = requestWindows.get(key);
  if (!current || now - current.startedAt >= RATE_WINDOW_MS) {
    requestWindows.set(key, { startedAt: now, count: 1 });
    if (requestWindows.size > 2_000) {
      for (const [ip, window] of requestWindows) {
        if (now - window.startedAt >= RATE_WINDOW_MS) requestWindows.delete(ip);
      }
      while (requestWindows.size > 1_800) {
        const oldest = requestWindows.keys().next().value;
        if (oldest === undefined) break;
        requestWindows.delete(oldest);
      }
    }
    return false;
  }
  current.count += 1;
  return current.count > RATE_LIMIT;
}

export async function GET(request: NextRequest) {
  if (isRateLimited(request)) {
    return NextResponse.json({ error: 'Search is temporarily rate limited.' }, { status: 429 });
  }
  const query = (request.nextUrl.searchParams.get('q') || '').trim();
  if (query.length < 2 || query.length > 80) return NextResponse.json({ results: [] });
  const language = request.nextUrl.searchParams.get('language') === 'en' ? 'en' : 'id';
  const requestedPage = Number(request.nextUrl.searchParams.get('page') || '1');
  const page = Number.isInteger(requestedPage) ? Math.max(1, Math.min(requestedPage, 1000)) : 1;

  try {
    if (language === 'en') {
      const data = searchEnglish(query, page, PAGE_SIZE);
      if (data.matches.length === 0) {
        return NextResponse.json({ results: [], page, hasMore: false, nextPage: null, source: data.source });
      }
      const predicates = data.matches.map(() => '(surah = ? AND ayah = ?)').join(' OR ');
      const args = data.matches.flatMap(({ surah, ayah }) => [surah, ayah]);
      const canonicalText = await getQurabicDb().execute({
        sql: `SELECT surah, ayah, arabic_uthmani FROM ayahs WHERE ${predicates}`,
        args,
      });
      const arabicByKey = new Map(canonicalText.rows.map((row) => [
        `${Number(row.surah)}:${Number(row.ayah)}`,
        String(row.arabic_uthmani || ''),
      ]));
      const results = data.matches.flatMap(({ surah, ayah, key, translation }) => {
        const arabic = arabicByKey.get(key);
        const meta = getSurahByNumber(surah);
        if (!arabic || !meta) return [];
        return [{
          surah,
          ayah,
          arabic,
          translationEnglish: translation,
          surahName: meta.nameIndo,
          surahNameEnglish: meta.transliteration,
        }];
      });
      return NextResponse.json({
        results,
        page: data.page,
        hasMore: data.hasMore,
        nextPage: data.nextPage,
        source: data.source,
      });
    }

    const escaped = query.replace(/[\\%_]/g, '\\$&');
    const needle = `%${escaped}%`;
    const response = await getQurabicDb().execute({
      sql: `SELECT surah, ayah, arabic_uthmani, translation_id
            FROM ayahs
            WHERE arabic_uthmani LIKE ? ESCAPE '\\' OR translation_id LIKE ? ESCAPE '\\'
            ORDER BY surah, ayah LIMIT ? OFFSET ?`,
      args: [needle, needle, PAGE_SIZE + 1, (page - 1) * PAGE_SIZE],
    });
    const hasMore = response.rows.length > PAGE_SIZE;
    const results = response.rows.slice(0, PAGE_SIZE).map((row) => {
      const surah = Number(row.surah);
      const meta = getSurahByNumber(surah);
      return {
        surah,
        ayah: Number(row.ayah),
        arabic: String(row.arabic_uthmani || ''),
        translationId: String(row.translation_id || ''),
        surahName: meta?.nameIndo || `Surah ${surah}`,
        surahNameEnglish: meta?.transliteration || `Surah ${surah}`,
      };
    });
    return NextResponse.json({ results, page, hasMore, nextPage: hasMore ? page + 1 : null });
  } catch {
    return NextResponse.json({
      error: language === 'en' ? 'Verse search is unavailable.' : 'Pencarian ayat tidak tersedia.',
    }, { status: 500 });
  }
}
