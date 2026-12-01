import { expect, test } from '@playwright/test';

test('root detail links each available family lemma to its Qabas record', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('qurabic_language', 'en'));
  await page.goto('/akar/r-A-y', { waitUntil: 'domcontentloaded' });

  const meaningSection = page.locator('section[aria-labelledby="root-meaning-heading"]');
  await expect(meaningSection).toContainText('Original English dictionary entry · Lane, 1863');
  const qabasLookup = meaningSection.locator('details').filter({ hasText: 'Open the related family lemmas in Qabas · Birzeit' });
  await expect(qabasLookup).toBeVisible();
  await qabasLookup.locator('summary').click();
  await expect(qabasLookup.locator('a[href^="https://sina.birzeit.edu/qabas/lemma/"]')).toHaveCount(6);
});
