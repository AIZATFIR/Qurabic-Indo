import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getMp3QuranAyahAtTime, parseMp3QuranAyahTimings } from './mp3quran-timings';

test('parses complete ordered ayah timing data and includes the opening segment with ayah one', () => {
  const timings = parseMp3QuranAyahTimings([
    { ayah: 0, start_time: 0, end_time: 400 },
    { ayah: 1, start_time: 400, end_time: 1000 },
    { ayah: 2, start_time: 1000, end_time: 1600 },
  ], 2);
  assert.deepEqual(timings, [
    { ayah: 1, startSeconds: 0, endSeconds: 1 },
    { ayah: 2, startSeconds: 1, endSeconds: 1.6 },
  ]);
  assert.equal(getMp3QuranAyahAtTime(timings!, 0.5)?.ayah, 1);
  assert.equal(getMp3QuranAyahAtTime(timings!, 1)?.ayah, 2);
  assert.equal(getMp3QuranAyahAtTime(timings!, 1.6)?.ayah, 2);
});

test('rejects incomplete, duplicated, unordered, or overlapping timing rows', () => {
  assert.equal(parseMp3QuranAyahTimings([{ ayah: 1, start_time: 0, end_time: 500 }], 2), undefined);
  assert.equal(parseMp3QuranAyahTimings([{ ayah: 1, start_time: 0, end_time: 500 }, { ayah: 1, start_time: 500, end_time: 900 }], 2), undefined);
  assert.equal(parseMp3QuranAyahTimings([{ ayah: 2, start_time: 0, end_time: 500 }, { ayah: 1, start_time: 500, end_time: 900 }], 2), undefined);
  assert.equal(parseMp3QuranAyahTimings([{ ayah: 1, start_time: 0, end_time: 700 }, { ayah: 2, start_time: 600, end_time: 900 }], 2), undefined);
});
