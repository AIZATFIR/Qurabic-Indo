import { expect, test } from '@playwright/test';

test('root index opens a separately sourced MAQAM-only root page', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/morfologi', { waitUntil: 'domcontentloaded' });
  await page.getByRole('textbox', { name: 'Cari akar kata' }).fill('أبرق');

  const root = page.locator('a[href="/akar/mq-623-628-631-642"]').first();
  await expect(root).toContainText('MAQAM · CC BY 4.0');
  await root.click();

  await expect(page.getByRole('heading', { name: 'Bentuk dalam Al-Qur’an' })).toBeVisible();
  await expect(page.getByText('إِبْرِيق', { exact: true })).toBeVisible();
  await expect(page.getByText('jug', { exact: false }).first()).toBeVisible();
  await expect(page.getByText('arti akar tidak disimpulkan dari glos kata', { exact: false })).toBeVisible();

  await page.goto('/morfologi', { waitUntil: 'domcontentloaded' });
  await page.getByRole('textbox', { name: 'Cari akar kata' }).fill('أبرق');
  await page.getByRole('button', { name: 'Simpan akar أ ب ر ق' }).click();
  await page.goto('/favorit', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('a[href="/akar/mq-623-628-631-642"]').first()).toBeVisible();
});
