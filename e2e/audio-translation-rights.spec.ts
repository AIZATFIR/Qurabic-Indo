import { expect, test } from '@playwright/test';
import { mockQuranFoundationAudio } from './helpers/mock-qf-audio';

test('production reader disables translation handsfree until recording rights are verified', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('qurabic_language', 'en'));
  await mockQuranFoundationAudio(page);
  await page.goto('/baca?surah=18', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('#ayah-1')).toBeVisible();
  await page.getByRole('button', { name: 'Handsfree', exact: true }).click();
  await expect(page.getByRole('button', { name: /Arabic → English/ })).toBeDisabled();
  await expect(page.getByRole('button', { name: /English → Arabic/ })).toBeDisabled();
  await page.getByRole('button', { name: 'Handsfree', exact: true }).click();
  await page.getByRole('button', { name: 'Play verse 1', exact: true }).click();
  await page.getByRole('button', { name: 'Audio settings' }).click();

  const handsfree = page.getByRole('combobox', { name: 'Handsfree mode' });
  await expect(handsfree.locator('option[value="normal"]')).toBeDisabled();
  await expect(handsfree.locator('option[value="reverse"]')).toBeDisabled();
  await expect(page.getByRole('combobox', { name: 'Translation audio' })).toHaveValue('off');
  await expect(page.getByRole('combobox', { name: 'Translation audio' })).toBeDisabled();
  await expect(page.getByText('Translation audio is unavailable in this release because recording rights have not been verified. Quran recitation remains available.')).toBeVisible();
});
