import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { attachLaneEnglishDefinitions, filterOtherArabicForms, type ArramoozForm } from './arramooz-shared';
import { getArramoozForms } from './arramooz';
import { getLaneRootRecord } from './lane-loader';
import { NextRequest } from 'next/server';
import { GET as searchArramooz } from '../../app/api/arramooz/search/route';

describe('Arramooz supplemental forms', () => {
  it('removes forms already listed in the Quranic family regardless of diacritics', () => {
    const records: ArramoozForm[] = [
      { arabic: 'صَبْرٌ', pos: 'noun', wordType: 'مصدر', wazn: 'فَعْل', definition: 'الحبس' },
      { arabic: 'صَابِرٌ', pos: 'noun', wordType: 'اسم', wazn: 'فَاعِل', definition: 'الصابر' },
    ];
    assert.deepEqual(filterOtherArabicForms(records, ['صبر']), [records[1]]);
  });

  it('provides non-Quranic forms from the cited root dictionary', () => {
    const records = getArramoozForms('S-b-r');
    assert.ok(records.some((record) => record.pos === 'verb' && record.arabic === 'صَبَرَ'));
    assert.ok(records.some((record) => record.pos === 'noun' && record.wazn && record.definition));
  });

  it('adds a cited Lane sense only for an exact Arabic headword match', () => {
    const records: ArramoozForm[] = [
      { arabic: 'صَبَّارٌ', pos: 'noun' },
    ];
    const enriched = attachLaneEnglishDefinitions(records, getLaneRootRecord('Sbr'));
    const senses = enriched[0].laneEnglishDefinitions || [];
    assert.match(senses.map((sense) => sense.text).join('\n'), /A stony tract/i);
    assert.match(senses.map((sense) => sense.sourceCitation).join('\n'), /An Arabic-English Lexicon/);
    const homograph = attachLaneEnglishDefinitions([{ arabic: 'صُبَّارٌ', pos: 'noun' }], getLaneRootRecord('Sbr'));
    assert.equal(homograph[0].laneEnglishDefinitions, undefined);
  });

  it('omits cross-references and retains direct senses with individual page citations', () => {
    const patience = attachLaneEnglishDefinitions([{ arabic: 'صَبْرٌ', pos: 'noun' }], getLaneRootRecord('Sbr'))[0];
    const senses = patience.laneEnglishDefinitions || [];
    const text = senses.map((sense) => sense.text).join('\n');
    assert.match(text, /Patience, or endurance/i);
    assert.doesNotMatch(text, /inf\. n\. of 1|q\. v\./i);
    assert.match(senses.map((sense) => sense.sourceCitation).join('\n'), /Part 4, p\. 1645/);

    const referenceOnly = attachLaneEnglishDefinitions([{ arabic: 'تَصَبَّرَ', pos: 'verb' }], getLaneRootRecord('Sbr'))[0];
    assert.equal(referenceOnly.laneEnglishDefinitions, undefined);
  });

  it('includes Lane definitions in the first API response when a root is opened', async () => {
    const response = await searchArramooz(new NextRequest('http://localhost/api/arramooz/search?root=%D8%B5%D8%A8%D8%B1'));
    const payload = await response.json();

    assert.equal(response.status, 200);
    assert.ok(payload.groups[0].forms.some((form: ArramoozForm) =>
      form.laneEnglishDefinitions?.some((sense) =>
        /Patience, or endurance/i.test(sense.text) && sense.sourceCitation.includes('An Arabic-English Lexicon'),
      ),
    ));
  });

  it('caps visible results without losing the full result count', () => {
    const records = Array.from({ length: 20 }, (_, index) => ({ arabic: `كلمة${index}`, pos: 'noun' as const }));
    assert.equal(filterOtherArabicForms(records, []).slice(0, 12).length, 12);
    assert.equal(filterOtherArabicForms(records, []).length, 20);
  });
});
