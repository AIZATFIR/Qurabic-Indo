import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getRootEntryLoadState } from './root-entry-load-state';

test('keeps available root data ready while verse occurrences load', () => {
  assert.deepEqual(getRootEntryLoadState(93, { entries: [] }, 0), {
    rootData: false,
    occurrences: true,
  });
});

test('loads root data and occurrences when both are missing', () => {
  assert.deepEqual(getRootEntryLoadState(0, null, 0), {
    rootData: true,
    occurrences: true,
  });
});

test('refreshes an empty lexicon result even when the root summary already has ayah counts', () => {
  assert.deepEqual(getRootEntryLoadState(93, null, 0), {
    rootData: true,
    occurrences: true,
  });
});
