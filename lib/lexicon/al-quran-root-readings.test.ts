import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { getAlQuranWordReadings, getAlQuranRootReading, searchAlQuranRootReadings } from './al-quran-root-readings';
import { getCanonicalRootDetail, getCanonicalWordDetail } from '../morphology/canonical-service';
import { ROOT_DATABASE } from '../data/roots';

describe('al-quran.fr root and particle readings', () => {
  it('searches the published root readings and paginates without mixing non-root categories', () => {
    const first = searchAlQuranRootReadings('', 0, 5);
    assert.equal(first.total, 1684);
    assert.equal(first.items.length, 5);
    assert.ok(first.items.every((item) => item.categorie === 'RACINE'));

    const sabr = searchAlQuranRootReadings('صبر', 0, 10);
    assert.equal(sabr.total, 1);
    assert.equal(sabr.items[0].racine, 'صبر');

    const english = searchAlQuranRootReadings('patience', 0, 10);
    assert.ok(english.total > 0);
    assert.ok(english.items.every((item) => /patience/i.test(item.definition_en.split(/\n\s*\*\*Uses\*\*/)[0])));

    const second = searchAlQuranRootReadings('', 5, 5);
    assert.equal(second.items.length, 5);
    assert.notEqual(second.items[0].racine, first.items[0].racine);
  });

  it('matches only exact QAC root spellings and keeps the source category', () => {
    const reading = getAlQuranRootReading('q-s-w');
    assert.equal(reading?.racine, 'قسو');
    assert.equal(reading?.categorie, 'RACINE');
    assert.match(reading?.definition_en || '', /Core meaning/);
    assert.equal(getAlQuranRootReading('m-r-A'), null);
  });

  it('has a published root reading for 1540 of the 1642 indexed QAC roots', () => {
    const covered = ROOT_DATABASE.filter((root) => getAlQuranRootReading(root.id) !== null);
    assert.equal(ROOT_DATABASE.length, 1642);
    assert.equal(covered.length, 1540);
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
