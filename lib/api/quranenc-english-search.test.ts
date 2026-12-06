import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createQuranEncEnglishSearch } from './quranenc-english-search';

const snapshot = JSON.parse(readFileSync('public/data/offline/quranenc-english-saheeh-v1.json', 'utf8'));
const manifest = JSON.parse(readFileSync('public/data/offline/manifest.json', 'utf8'));
const search = createQuranEncEnglishSearch(snapshot, manifest);
const first = search('merciful', 1, 3);
assert.equal(first.source.version, '1.1.2');
assert.equal(first.source.title, 'English Translation - Noor International Center');
assert.equal(first.source.termsUrl, 'https://quranenc.com/en/home/about/conditions');
assert.equal(first.matches.length, 3);
assert.equal(first.hasMore, true);
assert.deepEqual(first.matches.map(({ key }) => key), ['1:1', '1:3', '2:37']);
const second = search('merciful', 2, 3);
assert.deepEqual(second.matches.map(({ key }) => key), ['2:54', '2:128', '2:143']);
assert.equal(search('no-such-phrase').matches.length, 0);
assert.throws(() => createQuranEncEnglishSearch(snapshot, { ...manifest, english: { ...manifest.english, version: 'bad' } }), /manifest/);
console.log('QuranEnc English search passes complete-snapshot, attribution, and pagination checks.');
