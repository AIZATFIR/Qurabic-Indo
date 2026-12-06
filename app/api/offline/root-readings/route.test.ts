import assert from 'node:assert/strict';
import test from 'node:test';
import { GET } from './route';

test('serves the complete CC BY root-reading index without non-root categories', async () => {
  const response = GET();
  const readings = await response.json();
  assert.equal(response.status, 200);
  assert.match(response.headers.get('cache-control') || '', /s-maxage=86400/);
  assert.equal(readings.length, 1684);
  assert.ok(readings.every((reading: { categorie: string }) => reading.categorie === 'RACINE'));
  assert.ok(readings.some((reading: { racine: string }) => reading.racine === 'رحم'));
});
