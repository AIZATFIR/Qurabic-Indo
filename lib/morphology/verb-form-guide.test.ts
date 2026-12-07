import test from 'node:test';
import assert from 'node:assert/strict';
import { TRILITERAL_VERB_FORM_GUIDE, TRILITERAL_VERB_FORM_SOURCE } from './verb-form-guide';

test('the verb-form guide covers Forms I–X and labels meanings as tendencies', () => {
  assert.deepEqual(TRILITERAL_VERB_FORM_GUIDE.map(({ form }) => form), ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X']);
  assert.equal(new Set(TRILITERAL_VERB_FORM_GUIDE.map(({ pattern }) => pattern)).size, 10);
  assert.ok(TRILITERAL_VERB_FORM_GUIDE.every(({ id, en }) => id.trim() && en.trim()));
  assert.match(TRILITERAL_VERB_FORM_GUIDE[0].id, /beragam|tidak tunggal|bergantung/i);
  assert.match(TRILITERAL_VERB_FORM_GUIDE[0].en, /vary/i);
  assert.ok(TRILITERAL_VERB_FORM_GUIDE.slice(1).every(({ id }) => /sering|umumnya|dapat|beragam/i.test(id)));
  assert.ok(TRILITERAL_VERB_FORM_GUIDE.slice(1).every(({ en }) => /often|usually|may|generally|vary/i.test(en)));
  assert.match(TRILITERAL_VERB_FORM_SOURCE.title, /Wright/);
  assert.match(TRILITERAL_VERB_FORM_SOURCE.url, /^https:\/\//);
});
