import assert from 'node:assert/strict';
import test from 'node:test';
import { attachOfflineWordTranslations, hasCompleteWordIdSet, hasOfflineWordTranslationResource } from './quran-word-translations';

test('matches Quran Foundation word translations to canonical Quran word IDs', () => {
  const words = [
    { id: 7, position: 1, meaningIndo: '' },
    { id: 8, position: 2, meaningIndo: '' },
  ];
  const rows = [
    { data: { word_id: 7, text: 'in' } },
    { data: { word_id: 8, text: 'the name' } },
    { data: { word_id: 99, text: 'unrelated word' } },
  ];

  assert.deepEqual(attachOfflineWordTranslations(words, rows), [
    { id: 7, position: 1, meaningIndo: 'in' },
    { id: 8, position: 2, meaningIndo: 'the name' },
  ]);
});

test('ignores malformed or blank word translation records', () => {
  const words = [{ id: 7, meaningIndo: '' }];
  const rows = [
    { data: { word_id: 7, text: '   ' } },
    { data: { word_id: '7', text: 'malformed' } },
  ];

  assert.deepEqual(attachOfflineWordTranslations(words, rows), [{ id: 7, meaningIndo: '' }]);
});

test('recognizes selected word translation IDs inside a grouped sync filter', () => {
  const filter = 'quran_core:1;word_by_word_translations:59,100;recitations:7';

  assert.equal(hasOfflineWordTranslationResource(filter, 59), true);
  assert.equal(hasOfflineWordTranslationResource(filter, 100), true);
  assert.equal(hasOfflineWordTranslationResource(filter, 806), false);
});

test('rejects partial or out-of-range word gloss snapshots', () => {
  assert.equal(hasCompleteWordIdSet(new Set([1, 2, 3]), 3), true);
  assert.equal(hasCompleteWordIdSet(new Set([1, 3]), 3), false);
  assert.equal(hasCompleteWordIdSet(new Set([1, 2, 4]), 3), false);
});
