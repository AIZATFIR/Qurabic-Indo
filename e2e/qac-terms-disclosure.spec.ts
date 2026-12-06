import { expect, test } from '@playwright/test';

test('shows QAC download terms and its separate research-use limitation in both languages', async ({ page }) => {
  await page.goto('/tentang', { waitUntil: 'domcontentloaded' });

  const downloadTerms = page.getByRole('link', { name: 'Quranic Arabic Corpus · morphology v0.4' });
  await expect(downloadTerms).toHaveAttribute('href', 'https://corpus.quran.com/download/');
  await expect(page.getByText(/FAQ membatasi data unduhan untuk riset nonkomersial/)).toBeVisible();
  await expect(page.getByText(/Cakupan penggunaan di aplikasi Play Store, termasuk aplikasi gratis/)).toBeVisible();

  await page.getByRole('combobox', { name: 'Bahasa' }).first().selectOption('en');
  await expect(page.getByRole('link', { name: 'Quranic Arabic Corpus · scope of use' }))
    .toHaveAttribute('href', 'https://corpus.quran.com/faq.jsp');
  await expect(page.getByText(/The FAQ limits downloaded data to non-commercial research/)).toBeVisible();
  await expect(page.getByText(/Its scope for Play Store apps, including free apps, is unclear/)).toBeVisible();
});
