import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { SURAH_LIST } from '@/lib/data/surah-list';
import { parseQuranEncSnapshot } from './quranenc-snapshot';
import { parseLicensedQuranManifest } from './licensed-quran-manifest';
import { mapOfflineTranslationRows } from './quran-content-reader';

const translations = SURAH_LIST.flatMap((surah) => Array.from({ length: surah.ayahsCount }, (_, index) => ({
  id: String(index + 1),
  sura: String(surah.number),
  aya: String(index + 1),
  translation: `Meaning ${surah.number}:${index + 1}`,
  footnotes: index === 0 ? 'Translator note.' : '',
})));
const snapshot = {
  source: {
    key: 'indonesian_affairs',
    title: 'Indonesian Translation - Ministry of Religious Affairs',
    description: 'A Ministry of Religious Affairs translation.',
    version: '1.0.1',
    last_update: 1750665512,
    terms_url: 'https://quranenc.com/en/home/about/conditions',
  },
  sourceFileSha256: 'a'.repeat(64),
  translations,
};

const parsed = parseQuranEncSnapshot(snapshot, 'indonesian_affairs', 1);
assert.equal(parsed.source.version, '1.0.1');
assert.equal(parsed.rows.length, 6_236);
assert.equal(parsed.rows[0].data.verse_key, '1:1');
assert.equal(parsed.rows[0].data.text, 'Meaning 1:1');
assert.equal(parsed.rows[0].data.footnotes, 'Translator note.');
assert.deepEqual(mapOfflineTranslationRows(parsed.rows).get('1:1'), {
  text: 'Meaning 1:1',
  footnotes: 'Translator note.',
});
assert.equal(parsed.rows.at(-1)?.data.verse_key, '114:6');

assert.throws(() => parseQuranEncSnapshot({ ...snapshot, translations: translations.slice(1) }, 'indonesian_affairs', 1), /6,236/);
assert.throws(() => parseQuranEncSnapshot(snapshot, 'english_saheeh', 1), /source key/);
assert.throws(() => parseQuranEncSnapshot({ ...snapshot, translations: [...translations.slice(0, -1), { ...translations.at(-1), translation: '' }] }, 'indonesian_affairs', 1), /incomplete/);

for (const asset of [
  { path: 'public/data/offline/quranenc-indonesian-kemenag-v1.json', key: 'indonesian_affairs' as const, id: 1 as const },
  { path: 'public/data/offline/quranenc-english-saheeh-v1.json', key: 'english_saheeh' as const, id: 2 as const },
]) {
  const source = JSON.parse(readFileSync(asset.path, 'utf8')) as Record<string, unknown>;
  const result = parseQuranEncSnapshot(source, asset.key, asset.id);
  assert.equal(result.rows.length, 6_236, `${asset.key} data must cover the complete Quran`);
  assert.match(String(source.sourceFileSha256), /^[a-f0-9]{64}$/);
}
const manifest = parseLicensedQuranManifest(JSON.parse(readFileSync('public/data/offline/manifest.json', 'utf8')));
assert.ok(manifest, 'The deployed offline source manifest should be valid.');
assert.equal(manifest.arabic.sourceFileSha256, createHash('sha256').update(readFileSync('public/data/offline/tanzil-uthmani-v1.1.txt')).digest('hex'));
for (const [field, key] of [['indonesian', 'indonesian_affairs'], ['english', 'english_saheeh']] as const) {
  const file = field === 'indonesian' ? 'quranenc-indonesian-kemenag-v1.json' : 'quranenc-english-saheeh-v1.json';
  const source = JSON.parse(readFileSync(`public/data/offline/${file}`, 'utf8')) as Record<string, unknown>;
  const parsed = parseQuranEncSnapshot(source, key, field === 'indonesian' ? 1 : 2);
  assert.equal(parsed.source.version, manifest[field].version);
  assert.equal(parsed.source.lastUpdate, manifest[field].lastUpdate);
  assert.equal(parsed.source.sourceFileSha256, manifest[field].sourceFileSha256);
}

console.log('QuranEnc offline translation snapshot checks passed for all 6,236 ayahs.');
