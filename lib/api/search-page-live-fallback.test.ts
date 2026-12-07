import assert from 'node:assert/strict';
import * as React from 'react';
import SearchResultsPage from '../../app/cari/page';

(globalThis as typeof globalThis & { React: typeof React }).React = React;

const originalFetch = globalThis.fetch;

async function main() {
  let externalSearchRequests = 0;
  globalThis.fetch = async () => {
    externalSearchRequests += 1;
    return new Response(JSON.stringify({ code: 404, data: { matches: [] } }), {
      status: 404,
      headers: { 'Content-Type': 'application/json' },
    });
  };

  try {
    await SearchResultsPage({
      searchParams: Promise.resolve({ q: 'qurabic-unmatched-probe-92341' }),
    });
    assert.equal(externalSearchRequests, 0, 'server rendering should not send each unmatched root query to a third-party search URL');
    console.log('Search page does not make a duplicate external query during server render.');
  } finally {
    globalThis.fetch = originalFetch;
  }
}

void main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
