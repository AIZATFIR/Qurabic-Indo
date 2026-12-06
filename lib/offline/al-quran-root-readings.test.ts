import assert from 'node:assert/strict';
import test from 'node:test';
import { getOfflineAlQuranRootReading } from './al-quran-root-readings';

test('loads a sourced root reading once and matches Buckwalter slugs', async () => {
  const originalFetch = globalThis.fetch;
  let requests = 0;
  const reading = {
    racine: 'رحم',
    categorie: 'RACINE' as const,
    occurrences: 339,
    definition_en: '**Core meaning**\nTo show mercy.',
    definition_ar: '',
    rendus_en: 'mercy',
  };
  globalThis.fetch = async (input) => {
    requests += 1;
    assert.equal(String(input), '/api/offline/root-readings');
    return new Response(JSON.stringify([reading]), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  };

  try {
    assert.deepEqual(await getOfflineAlQuranRootReading('r-H-m'), reading);
    assert.deepEqual(await getOfflineAlQuranRootReading('ر ح م'), reading);
    assert.equal(await getOfflineAlQuranRootReading('m-r-A'), null);
    assert.equal(requests, 1);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
