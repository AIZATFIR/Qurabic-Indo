import assert from 'node:assert/strict';
import { ROOT_SEARCH_INDEX, searchRoots } from './root-index-search';
import { ROOT_DATABASE } from '../data/roots';

const additional = ROOT_SEARCH_INDEX.filter((root) => root.id.startsWith('mq-'));
assert.equal(additional.length, 143, 'only MAQAM roots with no QAC match should be added');
assert.equal(ROOT_SEARCH_INDEX.length, ROOT_DATABASE.length + 143);

const pitcherRoot = searchRoots('أبرق').find((root) => root.id.startsWith('mq-'));
assert.ok(pitcherRoot, 'MAQAM-only roots should be searchable by Arabic');
assert.equal(pitcherRoot.rootArabicJoined, 'أبرق');
assert.equal(pitcherRoot.totalOccurrences, 1);
assert.ok(pitcherRoot.tags.includes('MAQAM'));
