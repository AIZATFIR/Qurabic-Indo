import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildTanzilTextRows, parseTanzilUthmaniText } from './tanzil-quran-text';

const sourceText = readFileSync('public/data/offline/tanzil-uthmani-v1.1.txt', 'utf8');
const verses = parseTanzilUthmaniText(sourceText);

assert.equal(verses.length, 6_236);
assert.equal(verses[0].verseKey, '1:1');
assert.equal(verses[0].text, sourceText.split(/\r?\n/).find((line) => line && !line.startsWith('#')));
assert.equal(verses.at(-1)?.verseKey, '114:6');
assert.equal(new Set(verses.map((verse) => verse.verseKey)).size, 6_236);
assert.ok(verses.every((verse) => verse.text.trim() === verse.text && !verse.text.includes('|')));
const firstChapterRows = buildTanzilTextRows(verses.filter((verse) => verse.surah === 1));
assert.equal(firstChapterRows.filter((row) => row.recordType === 'verse').length, 7);
assert.equal(firstChapterRows.filter((row) => row.recordType === 'word').length, verses.slice(0, 7).reduce((count, verse) => count + verse.text.split(' ').length, 0));
for (const verse of verses.slice(0, 7)) {
  const words = firstChapterRows.filter((row) => row.recordType === 'word' && row.data.verse_key === verse.verseKey);
  assert.equal(words.map((row) => row.data.text_uthmani_tajweed).join(' '), verse.text);
}

assert.throws(() => parseTanzilUthmaniText('ayah\n# license\n'), /6,236/);

console.log('Tanzil Uthmani source integrity checks passed for 6,236 verses.');
