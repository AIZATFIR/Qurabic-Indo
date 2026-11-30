import assert from 'node:assert/strict';
import test from 'node:test';
import { getCanonicalWordDetail } from '../morphology/canonical-service';
import { getLaneLemmaRecord } from './lane-loader';

test('Lane resolves rootless particles from Arabic input without a QAC Buckwalter lemma', () => {
  const waw = getLaneLemmaRecord(undefined, 'وَ', { isParticle: true, quranOnly: true });
  assert.ok(waw, 'The conjunction وَ should resolve to its cited Lane headword');
  assert.equal(waw.page, 3048);
  assert.ok(waw.senses.length > 0);

  const canonicalWaw = getCanonicalWordDetail('وَ');
  assert.equal(canonicalWaw.lexicon?.source, "Lane's Arabic-English Lexicon");
  assert.equal(canonicalWaw.lexicon?.volume, 8);
  assert.equal(canonicalWaw.lexicon?.page, 3048);
  assert.ok(canonicalWaw.lexicon?.senses.length);
});
