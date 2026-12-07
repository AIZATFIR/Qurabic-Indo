import { expect, test } from '@playwright/test';

test('root page exposes the full Lane dictionary family beyond QAC lemmas', async ({ page }) => {
  await page.goto('/akar/S-b-r', { waitUntil: 'domcontentloaded' });

  const laneFamily = page.getByTestId('lane-root-family');
  await expect(laneFamily).toBeVisible();
  await expect(laneFamily).not.toHaveAttribute('open', '');
  await expect(laneFamily).toContainText('42');

  await laneFamily.locator('summary').first().click();
  await expect(laneFamily.getByText('صَبَرَهُ', { exact: true })).toBeVisible();
  await expect(laneFamily).toContainText('He confined him');
  await expect(laneFamily).toContainText('hlm. 1644');
});
