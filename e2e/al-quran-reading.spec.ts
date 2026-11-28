import { expect, test } from '@playwright/test';

test('root page shows the al-quran.fr reading separately from Lane', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('qurabic_language', 'en'));
  await page.goto('/akar/q-s-w', { waitUntil: 'domcontentloaded' });

  const reading = page.getByRole('heading', { name: 'A Quran-based root reading' }).locator('../..');
  await expect(reading).toContainText('Core meaning');
  await expect(reading).toContainText('AI assisted drafting and critique');
  await expect(reading).toContainText('not a classical dictionary');
  await expect(reading.locator('details summary')).toContainText('Read source examples and explanation');
  await reading.locator('details summary').click();
  await expect(reading).toContainText('Evidence from the text');
  await expect(page.locator('section[aria-labelledby="lane-heading"]')).toBeVisible();
});

test('word study shows sourced particle senses and keeps the English interface', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('qurabic_language', 'en'));
  await page.goto('/kata/%D9%85%D9%90%D9%86%D9%92', { waitUntil: 'domcontentloaded' });

  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByText('Quran-based reading · al-quran.fr')).toBeVisible();
  await expect(page.getByText('Core meaning', { exact: true })).toBeVisible();
  await expect(page.getByText('Original English. AI-assisted drafting and critique', { exact: false })).toBeVisible();
  await expect(page.getByText('AI-assisted note · not scholar-reviewed')).toHaveCount(0);
});
