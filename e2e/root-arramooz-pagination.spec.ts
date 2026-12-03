import { expect, test } from '@playwright/test';

test('root entry loads Arramooz forms in pages and keeps loaded rows', async ({ page }) => {
  const requestedOffsets: number[] = [];
  await page.route('**/api/arramooz/search?**', async (route) => {
    const offset = Number(new URL(route.request().url()).searchParams.get('offset')) || 0;
    requestedOffsets.push(offset);
    const forms = Array.from({ length: 60 }, (_, index) => ({
      arabic: offset + index === 0 ? 'مُسْتَصْبِرٌ' : `بَابٌ${offset + index}`,
      unvocalized: offset + index === 0 ? 'مستصبر' : `باب${offset + index}`,
      pos: 'noun',
      wordType: 'اسم',
      definition: 'تعريف المصدر',
      laneEnglishDefinition: offset + index === 0 ? ': see SaAbirN, in two places. A stony tract, of which the stones are black and worn and crumbling.' : undefined,
      laneSourceCitation: offset + index === 0 ? 'Edward William Lane, An Arabic-English Lexicon, Book I, Part 4, p. 1645' : undefined,
    }));
    await route.fulfill({
      status: 200,
      json: {
        source: 'Arramooz Arabic Morphological Dictionary',
        groups: [{ root: 'صبر', total: 120, offset, hasMore: offset < 60, forms }],
      },
    });
  });

  await page.goto('/akar/S-b-r', { waitUntil: 'networkidle' });
  const section = page.locator('section[aria-labelledby="other-root-forms-heading"]');
  await section.getByRole('button', { name: /Tampilkan bentuk tambahan|Show additional forms/ }).click();
  await expect(section.getByText(/A stony tract, of which the stones are black and worn and crumbling/)).toBeVisible();
  await expect(section.getByText('Lane’s Arabic-English Lexicon')).toBeVisible();
  await expect(section.getByText('60 dari 120 bentuk termuat')).toBeVisible();
  await section.getByRole('button', { name: 'Tampilkan 48 bentuk lagi' }).click();
  await expect(section.getByText('بَابٌ59', { exact: true })).toBeVisible();
  await section.getByRole('button', { name: /Muat 60 bentuk berikutnya|Load 60 more forms/ }).click();
  await expect(section.getByText('بَابٌ119', { exact: true })).toBeVisible();
  await expect(section.getByText(/120 dari 120 bentuk termuat|120 of 120 forms loaded/)).toBeVisible();
  expect(requestedOffsets).toEqual([0, 60]);
});

test('source definitions on a root entry render without raw doubled quotes and stay readable', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('qurabic_language', 'en'));
  await page.goto('/akar/S-b-r', { waitUntil: 'domcontentloaded' });
  const section = page.locator('section[aria-labelledby="other-root-forms-heading"]');
  await section.getByRole('button', { name: /Show additional forms/ }).click();
  await page.getByText('25 of 25 forms loaded').waitFor({ timeout: 15000 });

  const definitions = section.locator('li p[lang="ar"]:not(.font-arabic)');
  const displayedText = await section.locator('li').allTextContents();
  expect(displayedText.join('')).not.toMatch(/"{2,}/);
  expect(displayedText.join('')).toContain('«');
  expect(displayedText.join('')).toContain('…');
  expect(await definitions.first().evaluate((element) => Number.parseFloat(getComputedStyle(element).fontSize))).toBeGreaterThanOrEqual(18);
});
