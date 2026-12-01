import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { getLaneRootRecord } from './lane-loader';

describe('Lane root lookup through the Arabic index', () => {
  it('resolves repeated-syllable Quran roots through Lane’s two-letter root entries', () => {
    const cases = [
      { root: 'zHzH', entryId: 'lane_30929' },
      { root: 'wsws', entryId: 'lane_45230' },
      { root: 'EsEs', entryId: 'lane_3158' },
    ];

    for (const expected of cases) {
      const result = getLaneRootRecord(expected.root, true);
      assert.ok(result, `Quran root ${expected.root} should resolve through Lane’s documented root classification`);
      assert.ok(
        result.entries.some((entry) => entry.entryId === expected.entryId),
        `Expected Lane source entry ${expected.entryId} for Quran root ${expected.root}`,
      );
    }
  });

  it('checks Arabic spellings of alternate Lane root keys', () => {
    const cases = [
      { root: 'Ayy', entryId: 'lane_7558' },
      { root: 'Eyy', entryId: 'lane_5411' },
      { root: 'ydy', entryId: 'lane_12165' },
    ];

    for (const expected of cases) {
      const result = getLaneRootRecord(expected.root, true);
      assert.ok(result, `Quran root ${expected.root} should resolve to its sourced Lane root`);
      assert.ok(result.entries.some((entry) => entry.entryId === expected.entryId));
    }
  });

  it('returns the matching cited Lane root when the Buckwalter root key is absent', () => {
    const cases = [
      { root: 'rAy', entryId: 'lane_22014', volume: 3, page: 999 },
      { root: 'jhl', entryId: 'lane_47641', volume: 2, page: 477 },
      { root: 'mlA', entryId: 'lane_12912', volume: 7, page: 2729 },
      { root: 'fAy', entryId: 'lane_33073', volume: 6, page: 2326 },
      { root: 'mAy', entryId: 'lane_5599', volume: 8, page: 3016 },
    ];

    for (const expected of cases) {
      const result = getLaneRootRecord(expected.root, true);
      assert.ok(result, `Quran root ${expected.root} should resolve through Lane's Arabic root index`);
      assert.strictEqual(result.rootBw, expected.root, 'The result must preserve the Quran root identifier');
      assert.strictEqual(result.volume, expected.volume);
      assert.strictEqual(result.page, expected.page);
      assert.ok(
        result.entries.some((entry) => entry.entryId === expected.entryId),
        `Expected the source entry ${expected.entryId} for ${expected.root}`,
      );
    }

    const arabicInput = getLaneRootRecord('رأي', true);
    assert.ok(arabicInput, 'Arabic root input should resolve through Lane’s Arabic root index');
    assert.ok(arabicInput.entries.some((entry) => entry.entryId === 'lane_22014'));
  });

  it('matches final hamza roots filed with Lane’s explicit hamza mark', () => {
    const result = getLaneRootRecord('mrA', true);
    assert.ok(result, 'Quran root mrA should resolve through Lane’s final-hamza spelling');
    assert.strictEqual(result.volume, 7);
    assert.strictEqual(result.page, 2702);
    assert.ok(result.entries.some((entry) => entry.entryId === 'lane_12453' && entry.headwordArabic === 'مَرْءٌ'));
  });
});
