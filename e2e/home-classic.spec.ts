import { test, expect } from '@playwright/test';

test('classic landing restores the Quran photo hero and the featured root-family card', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('qurabic_layout_preference_v5', 'minimal'));
  await page.goto('/');
  const heroHeading = page.getByRole('heading', { name: /Baca Al-Qur'an\. Pelajari katanya|Read the Quran\. Explore every word/i });
  await expect(heroHeading).toBeVisible();
  await expect(heroHeading).toHaveCSS('opacity', '1', { timeout: 10000 });
  await expect(page.getByRole('heading', { name: /Akar kata populer|Popular roots/i })).toBeVisible();
  await expect(page.locator('section[aria-labelledby="root-showcase-heading"]')).toBeVisible();
  await expect(page.locator('[data-ui="root-corpus-preview"]')).toContainText('Quranic Arabic Corpus');
  await expect(page.locator('[data-ui="root-corpus-preview"]')).toContainText(/Contoh bentuk dalam korpus|Examples in the corpus/);
  await expect(page.locator('[data-ui="root-corpus-preview"] li')).toHaveCount(4);
  await expect(page.locator('[data-ui="verse-study-preview"]')).toHaveCount(0);
  const hero = heroHeading.locator('xpath=ancestor::header[1]');
  const backgroundImage = hero.locator('img[src*="quran.jpg"]');
  await expect(backgroundImage).toBeVisible();
  await expect.poll(() => backgroundImage.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
  const overlay = await hero.locator('div[aria-hidden="true"]').evaluate((element) => getComputedStyle(element).backgroundImage);
  expect(overlay).toContain('rgba(8, 20, 15, 0.9)');
  const imageCoversHero = await hero.evaluate((element) => {
    const image = element.querySelector('img[src*="quran.jpg"]');
    if (!image) return false;
    const heroRect = element.getBoundingClientRect();
    const imageRect = image.getBoundingClientRect();
    return getComputedStyle(image).position === 'absolute'
      && Math.abs(imageRect.width - heroRect.width) < 2
      && Math.abs(imageRect.height - heroRect.height) < 2;
  });
  expect(imageCoversHero).toBe(true);
});

test('the minimal homepage keeps the Quran manuscript photo behind its hero', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('qurabic_layout_preference_v6', 'minimal'));
  await page.goto('/');
  const hero = page.getByRole('heading', { name: /Baca Al-Qur'an|Read the Quran/i }).locator('xpath=ancestor::header[1]');
  await expect(hero.locator('img[src*="quran-hero.jpg"]')).toBeVisible();
});

test('classic homepage presents popular roots as distinct study cards', async ({ page }) => {
  await page.goto('/');
  const rootCards = page.locator('section[aria-labelledby="roots-heading"] article');
  await expect(rootCards).toHaveCount(6);
  const style = await rootCards.first().evaluate((element) => {
    const computed = getComputedStyle(element);
    return { radius: computed.borderRadius, background: computed.backgroundColor };
  });
  expect(style.radius).not.toBe('0px');
  expect(style.background).not.toBe('rgba(0, 0, 0, 0)');
  const desktopColumns = await rootCards.first().locator('xpath=..').evaluate((element) => getComputedStyle(element).gridTemplateColumns.split(' ').length);
  expect(desktopColumns).toBe(3);
  await page.screenshot({ path: 'test-results/home-classic-desktop.png', fullPage: true });

  await page.setViewportSize({ width: 390, height: 844 });
  const mobileColumns = await rootCards.first().locator('xpath=..').evaluate((element) => getComputedStyle(element).gridTemplateColumns.split(' ').length);
  expect(mobileColumns).toBe(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test('the restored root-family card fits on mobile and follows the English setting', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.getByRole('combobox', { name: /bahasa|language/i }).selectOption('en');
  const card = page.locator('[data-ui="root-corpus-preview"]');
  await expect(card.getByRole('heading', { name: 'Examples in the corpus' })).toBeVisible();
  await expect(card).toContainText('Quranic Arabic Corpus');
  await expect(card.locator('li').first()).toBeVisible();
  await expect(card.locator('li').nth(1)).toBeVisible();
  await expect(card.getByRole('link', { name: 'Explore this root' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await card.screenshot({ path: 'test-results/home-root-card-mobile.png' });
});
