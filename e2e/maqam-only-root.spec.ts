import { expect, test } from '@playwright/test';

test('root index opens a separately sourced MAQAM-only root page', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/morfologi', { waitUntil: 'networkidle' });
  await page.getByRole('textbox', { name: 'Cari akar kata' }).fill('أبرق');

  const root = page.locator('a[href="/akar/mq-623-628-631-642"]').first();
  await expect(root).toContainText('MAQAM · CC BY 4.0');
  await root.click();

  await expect(page.getByRole('heading', { name: 'Bentuk dalam Al-Qur’an' })).toBeVisible();
  await expect(page.getByText('إِبْرِيق', { exact: true })).toBeVisible();
  await expect(page.getByText('jug', { exact: false }).first()).toBeVisible();
  await expect(page.getByText('arti akar tidak disimpulkan dari glos kata', { exact: false })).toBeVisible();

  await page.goto('/morfologi', { waitUntil: 'networkidle' });
  await page.getByRole('textbox', { name: 'Cari akar kata' }).fill('أبرق');
  await page.getByRole('button', { name: 'Simpan akar أ ب ر ق' }).click();
  await page.goto('/favorit', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('a[href="/akar/mq-623-628-631-642"]').first()).toBeVisible();
});

test('MAQAM-only root pages show a cited Lane entry when the root matches', async ({ page }) => {
  await page.goto('/akar/mq-623-62f-645', { waitUntil: 'networkidle' });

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
  const requestedOffsets: string[] = [];
  await page.route('**/api/arramooz/search?**', (route) => {
    const offsetParam = new URL(route.request().url()).searchParams.get('offset') || '0';
    requestedOffsets.push(offsetParam);
    const offset = Number(offsetParam);
    const forms = offset === 0
      ? [{ arabic: 'مِرْيَاحٌ', unvocalized: 'مرياح', pos: 'noun', definition: 'آلة لقياس سرعة الريح' }, ...Array.from({ length: 59 }, (_, index) => ({ arabic: `صَوْتٌ${index}`, unvocalized: `صوت${index}`, pos: 'noun' }))]
      : [{ arabic: 'رِيحَانٌ', unvocalized: 'ريحان', pos: 'noun', definition: 'نبات طيب الرائحة' }];
    return route.fulfill({
      status: 200,
      json: { groups: [{ root: 'ريح', total: 61, hasMore: offset === 0, offset, forms }] },
    });
  });
  await page.goto('/akar/mq-631-64a-62d', { waitUntil: 'domcontentloaded' });

  await expect(page.getByRole('heading', { name: /Arramooz/ })).toBeVisible();
  await expect(page.getByText('مِرْيَاحٌ', { exact: true })).toBeVisible();
  await expect(page.getByText('آلة لقياس سرعة الريح', { exact: true })).toBeVisible();
  await expect(page.getByText(/GPL-2/)).toBeVisible();
  await page.getByRole('button', { name: /Load more definitions|Muat definisi berikutnya/ }).click();
  await expect(page.getByText('نبات طيب الرائحة', { exact: true })).toBeVisible();
  expect(requestedOffsets).toEqual(['0', '60']);
});

test('MAQAM-only roots with Lane can open additional Arabic forms outside Quranic usage', async ({ page }) => {
  const requests: string[] = [];
  await page.route('**/api/arramooz/search?**', (route) => route.fulfill({
    status: 200,
    json: { groups: [{ root: 'أدم', total: 1, hasMore: false, offset: 0, forms: [{ arabic: 'مَثَلٌ', unvocalized: 'مثل', pos: 'noun', definition: 'نموذج من النص الاختباري' }] }] },
  }));
  page.on('request', (request) => { if (request.url().includes('/api/arramooz/search?')) requests.push(request.url()); });
  await page.goto('/akar/mq-623-62f-645', { waitUntil: 'networkidle' });

  await expect(page.getByRole('heading', { name: /Lane’s Arabic-English Lexicon/ })).toBeVisible();
  await page.getByRole('combobox', { name: 'Bahasa' }).selectOption('en');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  const showForms = page.getByRole('button', { name: /additional Arabic forms|bentuk Arab tambahan/ });
  await showForms.click();
  await expect(showForms).toHaveAttribute('aria-expanded', 'true');
  await expect.poll(() => requests.length).toBe(1);
  await expect(page.getByText('مَثَلٌ', { exact: true })).toBeVisible();
  await expect(page.getByText('نموذج من النص الاختباري', { exact: true })).toBeVisible();
});

test('MAQAM-only roots include the licensed non-Quranic form index', async ({ page }) => {
  await page.route('**/api/taj-roots/search?**', (route) => route.fulfill({
    status: 200,
    json: { sourceRoot: 'أدم', matchType: 'exact', ambiguous: false, total: 1, hasMore: false, forms: [{ sourceId: 41, word: 'آدَمِيٌّ', unvowelword: 'آدمي', stem: 'آدمي' }] },
  }));
  await page.goto('/akar/mq-623-62f-645', { waitUntil: 'networkidle' });
  await page.getByRole('combobox', { name: 'Bahasa' }).selectOption('en');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');

  await expect(page.getByRole('heading', { name: 'Root forms beyond the Quran' })).toBeVisible();
  await page.getByRole('button', { name: 'Browse recorded forms' }).click();
  await expect(page.getByRole('link', { name: 'آدَمِيٌّ' })).toHaveAttribute('href', '/kamus?q=%D8%A2%D8%AF%D9%8E%D9%85%D9%90%D9%8A%D9%91%D9%8C');
  await expect(page.getByText('This index records vocalized forms', { exact: false })).toBeVisible();
});
