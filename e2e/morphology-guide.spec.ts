import { expect, test } from '@playwright/test';

test('morphology index explains verb forms in Indonesian and English with a classical source', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/morfologi', { waitUntil: 'domcontentloaded' });
  const guide = page.locator('details').filter({ hasText: 'Pola kata kerja (wazan)' });
  await guide.locator('summary').click();

  await expect(guide.locator('dd')).toHaveCount(10);
  expect(await guide.evaluate((element) => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(1);
  await expect(guide).toContainText('Form I');
  await expect(guide).toContainText('Form X');
  await expect(guide).toContainText('bukan terjemahan otomatis');
  await expect(guide.getByRole('link', { name: /William Wright/ }))
    .toHaveAttribute('href', /wrightarabicgrammarvolume_i\.pdf#page=54$/);

  await page.getByRole('combobox', { name: 'Bahasa' }).first().selectOption('en');
  const englishGuide = page.locator('details').filter({ hasText: 'Verb forms (awzān)' });
  await expect(englishGuide.locator('dd')).toHaveCount(10);
  await expect(englishGuide).toContainText('Form I');
  await expect(englishGuide).toContainText('Form X');
  await expect(englishGuide).toContainText('not an automatic translation');
  await expect(englishGuide).toContainText('meanings vary and may be reflexive, resultative, or reciprocal');
});
