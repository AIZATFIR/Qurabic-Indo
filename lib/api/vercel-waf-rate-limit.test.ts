import test from 'node:test';
import assert from 'node:assert/strict';
import { checkQurabicProxyRateLimit } from './vercel-waf-rate-limit';

test('local requests do not need a remote firewall check', async () => {
  let calls = 0;
  const result = await checkQurabicProxyRateLimit(
    new Request('https://qurabic.test/api/qf/recitations'),
    { NODE_ENV: 'development' },
    async () => { calls += 1; return { rateLimited: false }; },
  );
  assert.equal(result, 'allowed');
  assert.equal(calls, 0);
});

test('production requests use the named per-client WAF rule', async () => {
  const request = new Request('https://qurabic.test/api/qf/recitations');
  let received: unknown;
  const result = await checkQurabicProxyRateLimit(request, { VERCEL: '1' }, async (id, options) => {
    received = { id, request: options.request, timeout: options.timeout };
    return { rateLimited: false };
  });
  assert.equal(result, 'allowed');
  assert.deepEqual(received, { id: 'qurabic-upstream-proxy', request, timeout: 1000 });
});

test('production rejects over-limit clients and fails closed if the WAF check fails', async () => {
  const request = new Request('https://qurabic.test/api/content-sync', { method: 'POST' });
  const production = { NODE_ENV: 'production', VERCEL: '1' };
  assert.equal(await checkQurabicProxyRateLimit(request, production, async () => ({ rateLimited: true })), 'limited');
  assert.equal(await checkQurabicProxyRateLimit(request, production, async () => ({ rateLimited: false, error: 'not-found' })), 'unavailable');
  assert.equal(await checkQurabicProxyRateLimit(request, production, async () => { throw new Error('missing rule'); }), 'unavailable');
});
