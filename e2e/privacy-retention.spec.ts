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

test('privacy policy identifies recitation hosts and reciter-profile data flow in Indonesian and English', async ({ page }) => {
  await page.goto('/privacy', { waitUntil: 'networkidle' });

  await expect(page.getByText(/Di Android dan web, tilawah Al-Afasy bawaan diputar dari Quran Foundation\/host audio Quran.com; qari Arab bawaan lainnya dan katalog surat penuh memakai MP3Quran/)).toBeVisible();
  await expect(page.getByText(/Pada Android, pengguna dapat menyimpan rekaman MP3Quran satu surah yang dipilih ke penyimpanan privat aplikasi/)).toBeVisible();
  await expect(page.getByRole('link', { name: 'EveryAyah · audio terjemahan English (nonaktif)' }))
    .toHaveAttribute('href', 'https://everyayah.com/recitations_ayat.html');
  await expect(page.getByRole('link', { name: 'MP3Quran · audio dan hak cipta' }))
    .toHaveAttribute('href', 'https://www.mp3quran.net/eng/privacy');
  await expect(page.getByText(/Membuka tautan kanal resmi qari mengirim permintaan ke YouTube/)).toBeVisible();

  await page.getByRole('combobox', { name: 'Bahasa' }).selectOption('en');
  await expect(page.getByText(/On both Android and web, built-in Al-Afasy recitation streams from Quran Foundation\/Quran.com audio hosts; the other built-in Arabic reciters and the live full-surah catalog stream from MP3Quran/)).toBeVisible();
  await expect(page.getByText(/On Android, users may save a selected MP3Quran full-surah recording to private app storage/)).toBeVisible();
  await expect(page.getByRole('link', { name: 'EveryAyah · English translation audio (disabled)' }))
    .toHaveAttribute('href', 'https://everyayah.com/recitations_ayat.html');
  await expect(page.getByRole('link', { name: 'MP3Quran · audio and copyright' }))
    .toHaveAttribute('href', 'https://www.mp3quran.net/eng/privacy');
  await expect(page.getByText(/Opening an official reciter-channel link sends a request to YouTube/)).toBeVisible();
});
