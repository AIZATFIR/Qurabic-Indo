import assert from 'node:assert/strict';
import { isLicensedOfflinePackCurrent, parseLicensedQuranManifest } from './licensed-quran-manifest';

const manifest = {
  schemaVersion: 1,
  arabic: { version: '1.1', sourceFileSha256: 'a'.repeat(64) },
  indonesian: { key: 'indonesian_affairs', version: '1.0.1', lastUpdate: 1750665512, sourceFileSha256: 'b'.repeat(64) },
  english: { key: 'english_saheeh', version: '1.1.2', lastUpdate: 1750772247, sourceFileSha256: 'c'.repeat(64) },
};
const savedPack = {
  id: 'quran-content' as const,
  provider: 'tanzil-quranenc' as const,
  resourcesFilter: 'tanzil_text:1;quranenc_translations:1,2',
  savedAt: '2026-12-01T00:00:00.000Z',
  lastSuccessfulSyncAt: '2026-12-01T00:00:00.000Z',
  sources: {
    arabic: { name: 'Tanzil Project', version: '1.1', copyright: 'CC BY 3.0', sourceFileSha256: 'a'.repeat(64), url: 'https://tanzil.net' },
    indonesian: { name: 'Kemenag', key: 'indonesian_affairs', description: 'Indonesian source', version: '1.0.1', lastUpdate: 1750665512, sourceFileSha256: 'b'.repeat(64), termsUrl: 'https://quranenc.com/terms', url: 'https://quranenc.com/id' },
    english: { name: 'Saheeh International', key: 'english_saheeh', description: 'English source', version: '1.1.2', lastUpdate: 1750772247, sourceFileSha256: 'c'.repeat(64), termsUrl: 'https://quranenc.com/terms', url: 'https://quranenc.com/en' },
  },
  isConsistent: true,
};

assert.equal(isLicensedOfflinePackCurrent(savedPack, manifest), true);
assert.deepEqual(parseLicensedQuranManifest(manifest), manifest);
assert.equal(parseLicensedQuranManifest({ ...manifest, english: { ...manifest.english, sourceFileSha256: 'bad' } }), null);
assert.equal(isLicensedOfflinePackCurrent(savedPack, { ...manifest, english: { ...manifest.english, version: '1.1.3' } }), false);
assert.equal(isLicensedOfflinePackCurrent({ ...savedPack, provider: 'quran-foundation' }, manifest), false);
assert.equal(isLicensedOfflinePackCurrent({ ...savedPack, isConsistent: false }, manifest), false);

console.log('Licensed offline Quran manifest checks passed.');
