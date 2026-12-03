import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { describe, it } from 'node:test';

const require = createRequire(import.meta.url);
const nextConfig = require('../../next.config.js') as {
  outputFileTracingIncludes: Record<string, string[]>;
};

describe('Next.js root route tracing', () => {
  it('includes the full Lane manifest required for MAQAM-only root lookup', () => {
    assert.ok(nextConfig.outputFileTracingIncludes['/akar/[slug]'].includes('./lib/lexicon/data/manifest.json'));
  });
});
