import { expect, test } from '@playwright/test';
import { mockQuranFoundationAudio } from './helpers/mock-qf-audio';

test('production reader disables translation handsfree until recording rights are verified', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('qurabic_language', 'en'));
  await mockQuranFoundationAudio(page);
  await page.goto('/baca?surah=18', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('#ayah-1')).toBeVisible();
  await page.getByRole('button', { name: 'Handsfree', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Human translation recordings unavailable.');
  await expect(page.getByRole('button', { name: /Arabic → English/ })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /English → Arabic/ })).toHaveCount(0);
  await page.getByRole('button', { name: 'Handsfree', exact: true }).click();
  await page.getByRole('button', { name: 'Play verse 1', exact: true }).click();
  await page.getByRole('button', { name: 'Audio settings' }).click();

  const handsfree = page.getByRole('combobox', { name: 'Handsfree mode' });
  await expect(handsfree.locator('option')).toHaveCount(1);
  await expect(handsfree.locator('option').first()).toHaveText('Off · recitation only');
  await expect(page.getByRole('combobox', { name: 'Translation audio' })).toHaveCount(0);
  await expect(page.getByText('Human translation recordings unavailable.')).toBeVisible();
});
