import assert from 'node:assert/strict';
import test from 'node:test';
import { getOfflineRootReading } from './al-quran-root-readings';

test('loads a sourced root reading once and matches Buckwalter slugs', async () => {
  const originalFetch = globalThis.fetch;
  let requests = 0;
  const readings = [
    {
      rootSlug: 'r-H-m', rootArabic: 'رحم', source: 'al-quran.fr' as const,
      sourceUrl: 'https://www.al-quran.fr/downloads.php', textEnglish: '**Core meaning**\nTo show mercy.',
      aiDisclosure: true, alQuranReading: {
        racine: 'رحم', categorie: 'RACINE' as const, occurrences: 339,
        definition_en: '**Core meaning**\nTo show mercy.', definition_ar: '', rendus_en: 'mercy',
      },
    },
    {
      rootSlug: 'h-A-t', rootArabic: 'ه أ ت', source: 'QAC' as const,
      sourceUrl: 'https://corpus.quran.com/qurandictionary.jsp?q=hAt', textEnglish: 'Bring.',
    },
  ];
  globalThis.fetch = async (input) => {
    requests += 1;
    assert.equal(String(input), '/api/offline/root-readings');
    return new Response(JSON.stringify(readings), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  };

  try {
    assert.deepEqual(await getOfflineRootReading('r-H-m'), readings[0]);
    assert.deepEqual(await getOfflineRootReading('ر ح م'), readings[0]);
    assert.deepEqual(await getOfflineRootReading('h-A-t'), readings[1]);
    assert.equal(await getOfflineRootReading('m-r-A'), null);
    assert.equal(requests, 1);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
