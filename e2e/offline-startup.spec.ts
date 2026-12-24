import { expect, test } from '@playwright/test';

test('returning online waits for the user before retrying the remote reader', async ({ page, context }) => {
  const readerRequests: string[] = [];
  await page.route('https://qurabic-indo-corpus.vercel.app/baca', async (route) => {
    readerRequests.push(route.request().url());
    await route.abort();
  });
  await page.addInitScript(() => localStorage.setItem('qurabic_language', 'id'));

  await page.goto('/offline.html');
  await context.setOffline(true);
  await expect(page.getByRole('status')).toHaveText('Perangkat sedang offline.');

  await context.setOffline(false);
  await expect(page.getByRole('status')).toHaveText('Koneksi tersedia. Tekan “Coba lagi” untuk membuka pembaca.');
  await expect(page).toHaveURL(/\/offline\.html$/);
  expect(readerRequests).toHaveLength(0);
  await page.locator('#language').click();
  await expect(page.getByRole('status')).toHaveText('Connection is available. Tap “Try again” to open the reader.');
  await page.locator('#language').click();
  await expect(page.getByRole('status')).toHaveText('Koneksi tersedia. Tekan “Coba lagi” untuk membuka pembaca.');

  await page.getByRole('button', { name: 'Coba lagi' }).click();
  await expect.poll(() => readerRequests).toHaveLength(1);
});
