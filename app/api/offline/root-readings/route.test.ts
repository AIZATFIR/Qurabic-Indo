import assert from 'node:assert/strict';
import test from 'node:test';
import { GET } from './route';

test('serves a cited offline source for all indexed QAC roots', async () => {
  const response = GET();
  const readings = await response.json();
  assert.equal(response.status, 200);
  assert.match(response.headers.get('cache-control') || '', /s-maxage=86400/);
  assert.equal(readings.length, 1642);
  assert.equal(new Set(readings.map((reading: { rootSlug: string }) => reading.rootSlug)).size, 1642);
  assert.deepEqual(readings.reduce((counts: Record<string, number>, reading: { source: string }) => {
    counts[reading.source] = (counts[reading.source] || 0) + 1;
    return counts;
  }, {}), { 'al-quran.fr': 1540, Lane: 99, QAC: 3 });
  assert.ok(readings.every((reading: { sourceUrl: string; textEnglish: string }) => reading.sourceUrl && reading.textEnglish.trim()));
  assert.ok(readings.some((reading: { rootSlug: string; source: string }) => reading.rootSlug === 'h-A-t' && reading.source === 'QAC'));
});
