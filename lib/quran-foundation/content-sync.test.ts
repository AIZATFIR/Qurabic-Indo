import assert from 'node:assert/strict';
import test from 'node:test';
import { isAllowedQuranSnapshotPath } from './content-sync';

test('allows only approved Quran Foundation offline snapshots', () => {
  assert.equal(isAllowedQuranSnapshotPath('/api/v4/resources/snapshots/quran_core/1'), true);
  assert.equal(isAllowedQuranSnapshotPath('/api/v4/resources/snapshots/word_by_word_translations/59'), true);
  assert.equal(isAllowedQuranSnapshotPath('/api/v4/resources/snapshots/word_by_word_translations/100'), true);
  assert.equal(isAllowedQuranSnapshotPath('/api/v4/resources/snapshots/word_by_word_translations/96'), false);
  assert.equal(isAllowedQuranSnapshotPath('/api/v4/resources/snapshots/translations/999'), false);
  assert.equal(isAllowedQuranSnapshotPath('/api/v4/resources/snapshots/../../secrets'), false);
});
