import assert from 'node:assert/strict';
import { getCanonicalRootDetail } from '../morphology/canonical-service';
import { getClassicalRootReading } from './classical-root-readings';

const reading = getClassicalRootReading('w-j-l');
assert.ok(reading, 'Root و ج ل should have its cited classical dictionary note');
assert.equal(getClassicalRootReading('w-J-l'), null, 'Buckwalter root IDs are case-sensitive and must not collide');
assert.equal(reading.rootArabic, 'و ج ل');
assert.equal(reading.excerptArabic, 'الوجل: الفزع والخوف');
assert.equal(reading.sourceName, 'Lisān al-ʿArab · Ibn Manẓūr');
assert.match(reading.sourceUrl, /lissan\.byteflowers\.com\/root/);
assert.equal(reading.license, 'CC BY-NC-SA 4.0');
assert.match(reading.translationDisclosureIndonesian, /berbantuan AI.*belum ditinjau/i);
assert.match(reading.translationDisclosureEnglish, /AI-assisted.*not reviewed/i);

const root = getCanonicalRootDetail('w-j-l', { includeOccurrences: false });
assert.equal(root?.classicalReading?.excerptArabic, reading.excerptArabic);
assert.ok(root?.quranRootReading, 'The existing Quran-based reading should remain available');

console.log('Passed: the Lisān excerpt, license, translation disclosure, and root detail are connected.');
