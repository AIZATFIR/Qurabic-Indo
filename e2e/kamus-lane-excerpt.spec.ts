import { expect, test } from '@playwright/test';

test('shows a cited Lane definition on the first root lookup', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('qurabic_language', 'en'));
  await page.goto('/kamus?root=%D8%B5%D8%A8%D8%B1', { waitUntil: 'domcontentloaded' });

  const definition = page.getByText(/Patience, or endurance/).first();
  await expect(definition).toBeVisible();
  await expect(definition).toHaveAttribute('lang', 'en');
  await expect(page.getByText(/Edward William Lane, An Arabic-English Lexicon/).first()).toBeVisible();
});
