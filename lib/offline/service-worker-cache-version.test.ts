import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const serviceWorker = readFileSync(new URL('../../public/service-worker.js', import.meta.url), 'utf8');
assert.match(serviceWorker, /const SHELL_CACHE = 'qurabic-reader-shell-v3';/);
assert.match(serviceWorker, /name\.startsWith\('qurabic-reader-shell-'\).*name !== SHELL_CACHE/);
assert.match(serviceWorker, /const OFFLINE_CONTENT_CACHE = 'qurabic-offline-content-v1';/);
assert.match(serviceWorker, /name\.startsWith\('qurabic-offline-content-'\).*name !== OFFLINE_CONTENT_CACHE/);
assert.match(serviceWorker, /url\.pathname\.startsWith\('\/data\/occurrences\/'\)/);

console.log('Passed: shell and bounded root-content caches remove older versions.');
