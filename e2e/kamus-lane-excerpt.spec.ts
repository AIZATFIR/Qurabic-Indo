import { expect, test } from '@playwright/test';

test('shows cited Lane meanings alongside Arramooz forms in the dictionary', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('qurabic_language', 'en'));
  await page.route('**/api/arramooz/search?**', async (route) => {
    await route.fulfill({
      status: 200,
      json: {
        source: 'Arramooz Arabic Morphological Dictionary',
        groups: [{
          root: 'صبر',
          total: 1,
          truncated: false,
          forms: [{
            arabic: 'صَبْرٌ',
            unvocalized: 'صبر',
            pos: 'noun',
            definition: 'الحبس',
            laneEnglishDefinitions: [{
              text: 'Patience, or endurance.',
              sourceCitation: "Edward William Lane, An Arabic-English Lexicon · Book I, Part 4, p. 1645",
            }],
          }],
        }],
      },
    });
  });

  await page.goto('/kamus?root=%D8%B5%D8%A8%D8%B1', { waitUntil: 'domcontentloaded' });

  const meaning = page.getByText('Patience, or endurance.', { exact: true });
  await expect(meaning).toBeVisible();
  await expect(meaning).toHaveAttribute('lang', 'en');
  await expect(page.getByText(/Lane, An Arabic-English Lexicon/)).toBeVisible();
});
