import { expect, test } from '@playwright/test';

test('root page exposes the full Lane dictionary family beyond QAC lemmas', async ({ page }) => {
  await page.goto('/akar/S-b-r', { waitUntil: 'domcontentloaded' });

  const laneFamily = page.getByTestId('lane-root-family');
  await expect(laneFamily).toBeVisible();
  await expect(laneFamily).not.toHaveAttribute('open', '');
  await expect(laneFamily).toContainText('42');

  await laneFamily.locator('summary').first().click();
  await expect(laneFamily).toContainText('Transkripsi digital Perseus, dikoreksi Alpheios');
  await expect(laneFamily.getByRole('link', { name: 'Perseus / Alpheios' })).toHaveAttribute('href', 'https://github.com/alpheios-project/lan');
  await expect(laneFamily.getByText('صَبَرَهُ', { exact: true })).toBeVisible();
  await expect(laneFamily).toContainText('He confined him');
  await expect(laneFamily).toContainText('hlm. 1644');
});

test('Lane source caution and citation are readable in English', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('qurabic_language', 'en'));
  await page.goto('/akar/S-b-r', { waitUntil: 'domcontentloaded' });

  const laneFamily = page.getByTestId('lane-root-family');
  await laneFamily.locator('summary').first().click();
  await expect(laneFamily).toContainText('Perseus digital transcription, corrected by Alpheios. The text and root matching may contain errors');
  await expect(laneFamily.getByRole('link', { name: 'Perseus / Alpheios' })).toBeVisible();
  await expect(laneFamily.getByText('p. 1644', { exact: true }).first()).toBeVisible();
});
