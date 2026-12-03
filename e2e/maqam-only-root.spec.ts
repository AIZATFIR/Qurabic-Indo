import { expect, test } from '@playwright/test';

test('root index opens a separately sourced MAQAM-only root page', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/morfologi', { waitUntil: 'domcontentloaded' });
  await page.getByRole('textbox', { name: 'Cari akar kata' }).fill('أبرق');

  const root = page.locator('a[href="/akar/mq-623-628-631-642"]').first();
  await expect(root).toContainText('MAQAM · CC BY 4.0');
  await root.click();

  await expect(page.getByRole('heading', { name: 'Bentuk dalam Al-Qur’an' })).toBeVisible();
  await expect(page.getByText('إِبْرِيق', { exact: true })).toBeVisible();
  await expect(page.getByText('jug', { exact: false }).first()).toBeVisible();
  await expect(page.getByText('arti akar tidak disimpulkan dari glos kata', { exact: false })).toBeVisible();

  await page.goto('/morfologi', { waitUntil: 'domcontentloaded' });
  await page.getByRole('textbox', { name: 'Cari akar kata' }).fill('أبرق');
  await page.getByRole('button', { name: 'Simpan akar أ ب ر ق' }).click();
  await page.goto('/favorit', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('a[href="/akar/mq-623-628-631-642"]').first()).toBeVisible();
});

test('MAQAM-only root pages show a cited Lane entry when the root matches', async ({ page }) => {
  await page.goto('/akar/mq-623-62f-645', { waitUntil: 'domcontentloaded' });

  await expect(page.getByRole('heading', { name: /Lane’s Arabic-English Lexicon/ })).toBeVisible();
  await expect(page.getByText('Book I, Part 1, p. 36', { exact: false }).first()).toBeVisible();
  await expect(page.getByText(/Satu akar dapat mencakup beberapa bentuk dan makna|One root can include several forms and senses/)).toBeVisible();
});

test('MAQAM-only roots show the cited Quran reading when Lane has no entry', async ({ page }) => {
  await page.goto('/akar/mq-646-628-648', { waitUntil: 'domcontentloaded' });

  await expect(page.getByRole('heading', { name: /Quran-based root reading|Pembacaan akar dalam Al-Qur’an/ })).toBeVisible();
  await expect(page.getByText(/AI assisted drafting and critique|AI membantu draf dan kritik/)).toBeVisible();
  await expect(page.getByRole('link', { name: /al-quran\.fr/ })).toHaveAttribute('href', 'https://www.al-quran.fr/etudes/dictionnaire.php');
});

test('MAQAM-only roots load original Arramooz definitions when no Lane entry exists', async ({ page }) => {
  await page.route('**/api/arramooz/search?**', (route) => route.fulfill({
    status: 200,
    json: { groups: [{ root: 'ريح', total: 1, hasMore: false, offset: 0, forms: [{ arabic: 'مِرْيَاحٌ', unvocalized: 'مرياح', pos: 'noun', definition: 'آلة لقياس سرعة الريح' }] }] },
  }));
  await page.goto('/akar/mq-631-64a-62d', { waitUntil: 'domcontentloaded' });

  await expect(page.getByRole('heading', { name: /Arramooz/ })).toBeVisible();
  await expect(page.getByText('مِرْيَاحٌ', { exact: true })).toBeVisible();
  await expect(page.getByText('آلة لقياس سرعة الريح', { exact: true })).toBeVisible();
  await expect(page.getByText(/GPL-2/)).toBeVisible();
});
