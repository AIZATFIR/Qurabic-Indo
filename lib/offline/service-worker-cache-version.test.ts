import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const serviceWorker = readFileSync(new URL('../../public/service-worker.js', import.meta.url), 'utf8');
assert.match(serviceWorker, /const SHELL_CACHE = 'qurabic-reader-shell-v3';/);
assert.match(serviceWorker, /name\.startsWith\('qurabic-reader-shell-'\).*name !== SHELL_CACHE/);

console.log('Passed: shell cache upgrades to v3 and removes older shell caches.');
