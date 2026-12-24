import assert from 'node:assert/strict';
import test from 'node:test';
import { getAllOfflineRootReadings } from './offline-root-readings';

test('provides a sourced offline reading for every indexed Quran root', () => {
  const readings = getAllOfflineRootReadings();
  const counts = readings.reduce<Record<string, number>>((result, reading) => {
    result[reading.source] = (result[reading.source] || 0) + 1;
    return result;
  }, {});

  assert.equal(readings.length, 1642);
  assert.equal(new Set(readings.map((reading) => reading.rootSlug)).size, 1642);
  assert.deepEqual(counts, { 'al-quran.fr': 1540, Lane: 99, QAC: 3 });
  assert.ok(readings.every((reading) => reading.sourceUrl && reading.textEnglish.trim()));
  assert.ok(readings.every((reading) => reading.source !== 'al-quran.fr' || reading.aiDisclosure));
  assert.ok(readings.every((reading) => reading.source !== 'Lane' || reading.citation));
  const wjl = readings.find((reading) => reading.rootSlug === 'w-j-l');
  assert.equal(wjl?.classicalReading?.excerptArabic, 'الوجل: الفزع والخوف');
  assert.equal(wjl?.classicalReading?.license, 'CC BY-NC-SA 4.0');
});
