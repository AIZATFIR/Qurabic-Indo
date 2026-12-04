import { expect, test } from '@playwright/test';

test('privacy policy explains plan-dependent Vercel log retention in Indonesian and English', async ({ page }) => {
  await page.goto('/privacy', { waitUntil: 'networkidle' });

  await expect(page.getByRole('heading', { name: 'Retensi dan penghapusan' })).toBeVisible();
  await expect(page.getByText(/Hobby: 1 jam.*Pro: 1 hari.*Enterprise: 3 hari.*30 hari dengan Observability Plus/)).toBeVisible();
  await expect(page.getByText(/paket Vercel yang dipakai proyek ini belum dikonfirmasi/i)).toBeVisible();
  await expect(page.getByRole('link', { name: 'Vercel · masa simpan log' }))
    .toHaveAttribute('href', 'https://vercel.com/docs/logs/runtime');

  await page.getByRole('combobox', { name: 'Bahasa' }).selectOption('en');
  await expect(page.getByRole('heading', { name: 'Retention and deletion' })).toBeVisible();
  await expect(page.getByText(/Hobby: 1 hour.*Pro: 1 day.*Enterprise: 3 days.*30 days with Observability Plus/)).toBeVisible();
  await expect(page.getByText(/this project’s Vercel plan has not been confirmed/i)).toBeVisible();
  await expect(page.getByRole('link', { name: 'Vercel · runtime log retention' }))
    .toHaveAttribute('href', 'https://vercel.com/docs/logs/runtime');
});

test('privacy policy identifies recitation hosts in Indonesian and English', async ({ page }) => {
  await page.goto('/privacy', { waitUntil: 'networkidle' });

  await expect(page.getByText(/Di Android maupun web, qari yang dipilih dapat diputar dari Quran Foundation, EveryAyah, atau MP3Quran/)).toBeVisible();
  await expect(page.getByRole('link', { name: 'EveryAyah · audio tilawah' }))
    .toHaveAttribute('href', 'https://everyayah.com/');
  await expect(page.getByRole('link', { name: 'MP3Quran · audio dan hak cipta' }))
    .toHaveAttribute('href', 'https://www.mp3quran.net/eng/privacy');

  await page.getByRole('combobox', { name: 'Bahasa' }).selectOption('en');
  await expect(page.getByText(/On both Android and web, selected recitations may stream from Quran Foundation, EveryAyah, or MP3Quran/)).toBeVisible();
  await expect(page.getByRole('link', { name: 'EveryAyah · recitation audio' }))
    .toHaveAttribute('href', 'https://everyayah.com/');
  await expect(page.getByRole('link', { name: 'MP3Quran · audio and copyright' }))
    .toHaveAttribute('href', 'https://www.mp3quran.net/eng/privacy');
});
