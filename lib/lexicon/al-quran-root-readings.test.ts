import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { getAlQuranWordReadings, getAlQuranRootReading } from './al-quran-root-readings';
import { getCanonicalRootDetail, getCanonicalWordDetail } from '../morphology/canonical-service';

describe('al-quran.fr root and particle readings', () => {
  it('matches only exact QAC root spellings and keeps the source category', () => {
    const reading = getAlQuranRootReading('q-s-w');
    assert.equal(reading?.racine, 'قسو');
    assert.equal(reading?.categorie, 'RACINE');
    assert.match(reading?.definition_en || '', /Core meaning/);
    assert.equal(getAlQuranRootReading('m-r-A'), null);
  });

  it('returns every matching sourced particle sense instead of choosing one', () => {
    const min = getAlQuranWordReadings('مِنْ');
    assert.equal(min.length, 1);
    assert.equal(min[0].racine, 'من');
    assert.equal(min[0].categorie, 'PARTICULE');

    const amma = getAlQuranWordReadings('أَمَّا');
    assert.equal(amma.length, 2);
    assert.ok(amma.every((entry) => entry.categorie === 'PARTICULE'));

    for (const particle of ['وَ', 'بِ', 'لِ']) {
      assert.ok(
        getAlQuranWordReadings(particle).some((entry) => entry.categorie === 'PARTICULE'),
        `The official bulk source should provide a reading for attached particle ${particle}`,
      );
    }
  });

  it('attaches the source reading to canonical root and harf records', () => {
    const root = getCanonicalRootDetail('q-s-w', { includeOccurrences: false });
    assert.equal(root?.quranRootReading?.racine, 'قسو');

    const particle = getCanonicalWordDetail('مِنْ');
    assert.equal(particle.quranicReadings?.[0].racine, 'من');

    for (const [particle, root] of [['وَ', 'و'], ['بِ', 'ب'], ['لِ', 'ل']]) {
      const detail = getCanonicalWordDetail(particle);
      assert.ok(
        detail.quranicReadings?.some((reading) => reading.categorie === 'PARTICULE' && reading.racine === root),
        `The canonical word detail should attach the sourced reading to ${particle}`,
      );
    }
  });
});
