import { test, expect } from '@playwright/test';

test('licensed source root readings can be searched by Arabic and show source disclosure', async ({ page }) => {
  await page.goto('/kamus/akar-quran-fr');
  await expect(page.getByRole('heading', { name: 'Pembacaan akar kata' })).toBeVisible();
  await page.getByRole('searchbox').fill('صبر');
  await page.locator('form[role="search"]').getByRole('button', { name: 'Cari', exact: true }).click();

  await expect(page).toHaveURL(/q=%D8%B5%D8%A8%D8%B1/);
  await expect(page.getByRole('heading', { name: 'صبر' })).toBeVisible();
  await expect(page.getByText(/AI membantu penyusunan draf dan kritik/)).toBeVisible();
  await expect(page.getByRole('link', { name: /al-Quran\.fr, Edition 1\.6/ })).toHaveAttribute('href', 'https://www.al-quran.fr/downloads.php');
});

test('English sense search returns source text without a made-up Indonesian translation', async ({ page }) => {
  await page.goto('/kamus/akar-quran-fr?q=patience');
  await expect(page.getByText(/Menampilkan .* entri/)).toBeVisible();
  await expect(page.locator('article').first()).toContainText(/patience/i);
  await expect(page.getByText(/arti Indonesia tidak ditambahkan/)).toBeVisible();
});
