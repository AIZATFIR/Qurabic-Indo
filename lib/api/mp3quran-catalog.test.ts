import assert from 'node:assert/strict';
import test from 'node:test';
import { loadMp3QuranCatalog } from './mp3quran-catalog';

const allSurahs = Array.from({ length: 114 }, (_, index) => index + 1).join(',');

function response(body: unknown, ok = true): Response {
  return new Response(JSON.stringify(body), { status: ok ? 200 : 503, headers: { 'Content-Type': 'application/json' } });
}

test('catalog endpoint data includes only complete surah editions and keeps verse timing metadata', async () => {
  const fetcher = async (input: string | URL | Request): Promise<Response> => {
    const url = String(input);
    if (url.includes('ayat_timing/reads')) {
      return response([{ id: 301, soar_count: 114, folder_url: 'https://cdn.mp3quran.net/audio/read-301' }]);
    }
    return response({ reciters: [
      { id: 12, name: 'Qari Example', moshaf: [
        { id: 301, name: 'Murattal', server: 'https://cdn.mp3quran.net/audio/read-301', surah_list: allSurahs },
        { id: 302, name: 'Incomplete edition', server: 'https://cdn.mp3quran.net/audio/read-302', surah_list: '1,2,3' },
      ] },
    ] });
  };

  const catalog = await loadMp3QuranCatalog(fetcher);

  assert.equal(catalog.length, 1);
  assert.equal(catalog[0].id, 'mp3quran-12-301');
  assert.equal(catalog[0].mp3QuranTimingReadId, 301);
  assert.equal(catalog[0].nameEnglish, 'Qari Example');
});

test('catalog remains available when the optional timing endpoint is down', async () => {
  const fetcher = async (input: string | URL | Request): Promise<Response> => {
    if (String(input).includes('ayat_timing/reads')) throw new Error('timing service unavailable');
    return response({ reciters: [{ id: 12, name: 'Qari Example', moshaf: [
      { id: 302, name: 'Murattal', server: 'https://cdn.mp3quran.net/audio/read-302', surah_list: allSurahs },
    ] }] });
  };

  const catalog = await loadMp3QuranCatalog(fetcher);
  assert.equal(catalog.length, 1);
  assert.equal(catalog[0].mp3QuranTimingReadId, undefined);
});
