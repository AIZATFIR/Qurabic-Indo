import assert from 'node:assert/strict';
import { getMaqamRootFamily } from './maqam';

async function run() {
  const family = await getMaqamRootFamily('ص ب ر');
  assert.ok(family.length > 0, 'MAQAM should return the Quranic family for ṣ-b-r');
  assert.ok(family.some((item) => item.lemma === 'صَبْر' && item.pos === 'noun' && item.count === 15));
  assert.ok(family.some((item) => item.lemma === 'صَبَر' && item.pos === 'verb' && item.count === 57));
  assert.ok(family.every((item) => /^\d{1,3}:\d{1,3}:\d{1,3}$/.test(item.coordinate) && item.gloss));
}

run().then(() => console.log('MAQAM root-family checks passed')).catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
