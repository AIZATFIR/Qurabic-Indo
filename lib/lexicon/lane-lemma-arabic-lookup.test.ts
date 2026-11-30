import assert from 'node:assert/strict';
import test from 'node:test';
import quranManifestData from './data/quran-manifest.json';
import { getCanonicalWordDetail } from '../morphology/canonical-service';
import { getWordStudy } from '../morphology/word-study-service';
import { getLaneLemmaRecord } from './lane-loader';

test('Lane resolves rootless particles from Arabic input without a QAC Buckwalter lemma', () => {
  assert.equal(quranManifestData['lemma_bw:wa'], 'chunk_17.json', 'The deployment manifest must include the Quranic conjunction lookup');
  const waw = getLaneLemmaRecord(undefined, 'وَ', { isParticle: true, quranOnly: true });
  assert.ok(waw, 'The conjunction وَ should resolve to its cited Lane headword');
  assert.equal(waw.headwordBw, 'wa', 'The conjunction must not collide with Lane’s distinct entry for the letter و');
  assert.equal(waw.page, 3048);
  assert.ok(waw.senses.length > 0);

  const canonicalWaw = getCanonicalWordDetail('وَ');
  assert.equal(canonicalWaw.lexicon?.source, "Lane's Arabic-English Lexicon");
  assert.equal(canonicalWaw.lexicon?.volume, 8);
  assert.equal(canonicalWaw.lexicon?.page, 3048);
  assert.ok(canonicalWaw.lexicon?.senses.length);

  const study = getWordStudy('وَ', undefined, canonicalWaw);
  assert.equal(study.lexical.sourceCitation, "Edward William Lane, An Arabic-English Lexicon · Book I, Part 8, p. 3048");
  assert.equal(study.lexical.senses.length, 4, 'The cited senses must reach the word-study view model');
});
