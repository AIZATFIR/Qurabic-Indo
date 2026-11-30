import { expect, test } from '@playwright/test';

test('English verse search falls back to Quran.com when the protected server route is unavailable', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('qurabic_language', 'en'));
  await page.route('**/api/search/ayah**', route => route.fulfill({
    status: 503,
    json: { error: 'unavailable', code: 'EDGE_RATE_LIMIT_REQUIRED' },
  }));
  const requestedPages: number[] = [];
  await page.route('https://api.quran.com/api/v4/search**', async route => {
    const url = new URL(route.request().url());
    requestedPages.push(Number(url.searchParams.get('page')));
    expect(url.searchParams.get('translations')).toBe('20');
    const pageNumber = Number(url.searchParams.get('page'));
    await route.fulfill({ json: {
      search: {
        current_page: pageNumber,
        total_pages: 2,
        results: [{
          verse_key: pageNumber === 1 ? '1:1' : '1:2',
          text: pageNumber === 1 ? 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ' : 'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ',
          translations: [{ resource_id: 20, text: pageNumber === 1
            ? 'In the name of Allah, the Most <em>Merciful</em>.'
            : 'All praise is due to Allah, Lord of the worlds.' }],
        }],
      },
    } });
  });

  await page.goto('/cari?q=mercy', { waitUntil: 'domcontentloaded' });
  await expect(page.getByText('In the name of Allah, the Most Merciful.', { exact: true })).toBeVisible({ timeout: 15000 });
  await expect(page.getByText('English verse results · Saheeh International · Quran.com API v4.', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Load more verses' }).click();
  await expect(page.getByText('All praise is due to Allah, Lord of the worlds.', { exact: true })).toBeVisible();
  expect(requestedPages).toEqual([1, 2]);
});
