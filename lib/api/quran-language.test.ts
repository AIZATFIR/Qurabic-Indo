import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fetchSurahWithWBW } from './quran-corpus-api';

test('reader fetches requested source language and keeps its caches separate', async () => {
  const original = globalThis.fetch;
  const calls: Array<{ language: string; page: number }> = [];
  globalThis.fetch = async (input) => {
    const url = String(input);
    const params = new URL(url).searchParams;
    const language = params.get('language') || '';
    const page = Number(params.get('page'));
    calls.push({ language, page });
    const en = url.includes('language=en');
    assert.ok(url.includes(en ? 'translations=20' : 'translations=33'));
    return Response.json({ verses: [{ verse_number: page, verse_key: `18:${page}`, translations: [{ text: en ? 'All praise is due to Allah' : 'Segala puji bagi Allah' }], words: [{ id: page, position: 1, char_type_name: 'word', text_uthmani: 'ٱلْحَمْدُ', translation: { text: en ? 'All Praise' : 'segala puji' } }] }], pagination: { total_pages: 3 } });
  };
  try {
    const id = await fetchSurahWithWBW(18, 'id');
    const en = await fetchSurahWithWBW(18, 'en');
    assert.equal(id[0].textIndo, 'Segala puji bagi Allah');
    assert.equal(en[0].textIndo, 'All praise is due to Allah');
    assert.equal(en[0].words[0].meaningIndo, 'All Praise');
    assert.equal((await fetchSurahWithWBW(18, 'id'))[0].textIndo, 'Segala puji bagi Allah');
    assert.equal(calls.length, 6);
    assert.deepEqual(calls.filter((call) => call.language === 'id').map((call) => call.page).sort(), [1, 2, 3]);
    assert.deepEqual(calls.filter((call) => call.language === 'en').map((call) => call.page).sort(), [1, 2, 3]);
  } finally { globalThis.fetch = original; }
});
