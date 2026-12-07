import { expect, test } from '@playwright/test';

const qacRootExamples = [
  {
    slug: 'm-r-A',
    arabic: 'م ر أ',
    english: 'The Quranic Arabic Corpus lists 38 occurrences across six forms under م ر أ.',
    indonesian: 'Quranic Arabic Corpus mencatat 38 kemunculan dalam enam bentuk di bawah م ر أ.',
    source: 'https://corpus.quran.com/qurandictionary.jsp?q=mrA',
  },
  {
    slug: 'h-A-t',
    arabic: 'ه أ ت',
    english: 'The Quranic Arabic Corpus lists هَاتُوا as a Form I verb',
    indonesian: 'Quranic Arabic Corpus mencatat هَاتُوا sebagai verba Form I',
    source: 'https://corpus.quran.com/qurandictionary.jsp?q=hAt',
  },
  {
    slug: 'd-s-w',
    arabic: 'د س و',
    english: 'The Quranic Arabic Corpus records one occurrence of the verb دَسَّىٰ',
    indonesian: 'Quranic Arabic Corpus mencatat satu pemakaian verba دَسَّىٰ',
    source: 'https://corpus.quran.com/qurandictionary.jsp?q=dsw',
  },
  {
    slug: 'n-t-q',
    arabic: 'ن ت ق',
    english: 'The Quranic Arabic Corpus records one Form I form, نَتَقْنَا, “We raised,” at 7:171.',
    indonesian: 'Quranic Arabic Corpus mencatat satu bentuk I نَتَقْنَا, “Kami mengangkat”, pada QS 7:171.',
    source: 'https://corpus.quran.com/qurandictionary.jsp?q=ntq',
  },
  {
    slug: 'h-m-n',
    arabic: 'ه م ن',
    english: 'The Quranic Arabic Corpus records مُهَيْمِن twice',
    indonesian: 'Quranic Arabic Corpus mencatat مُهَيْمِن dua kali',
    source: 'https://corpus.quran.com/qurandictionary.jsp?q=hmn',
  },
  {
    slug: 'h-T-E',
    arabic: 'ه ط ع',
    english: 'The Quranic Arabic Corpus records مُهْطِعِينَ three times',
    indonesian: 'Quranic Arabic Corpus mencatat مُهْطِعِينَ tiga kali',
    source: 'https://corpus.quran.com/qurandictionary.jsp?q=hTE',
  },
];

test('root page leads with a readable source interpretation and tucks Lane text below it', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => localStorage.setItem('qurabic_language', 'en'));
  await page.goto('/akar/S-b-r', { waitUntil: 'domcontentloaded' });

  const meaningSection = page.locator('section[aria-labelledby="root-meaning-heading"]');
  await expect(meaningSection.locator('#root-meaning-heading')).toHaveText('Core meaning');
  await expect(meaningSection.getByText('To hold firm in waiting or in trial, without slackening or giving way.', { exact: true })).toBeVisible();
  await expect(meaningSection.getByText('Edward William Lane, An Arabic-English Lexicon', { exact: false }).first()).toBeHidden();
  await expect(page.getByRole('heading', { name: 'Word family in the Quran' })).toBeVisible();
  await expect(page.getByText('Root, lemma, and frequency data below come from Quranic Arabic Corpus (University of Leeds).', { exact: false })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Quranic Arabic Corpus', exact: true }).first()).toHaveAttribute('href', 'https://corpus.quran.com');

  await page.getByRole('combobox', { name: 'Language' }).selectOption('id');
  await expect(meaningSection.locator('#root-meaning-heading')).toHaveText('Makna dasar');
  await expect(meaningSection.getByText('Pembacaan akar berbasis ayat · al-quran.fr · English', { exact: true })).toBeVisible();
  await expect(meaningSection.getByText(/Teks sumber berbahasa Inggris/)).toBeVisible();
});

test('roots without a Lane entry show their bilingual Quranic Arabic Corpus reading and source', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('qurabic_language', 'en'));

  for (const root of qacRootExamples) {
    await page.goto(`/akar/${root.slug}`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('combobox', { name: 'Language' }).selectOption('en');
    await expect(page.getByText(root.arabic, { exact: true }).first()).toBeVisible();
    const additionalGloss = page.locator('summary').filter({ hasText: 'View the additional index gloss' });
    if (await additionalGloss.isVisible()) await additionalGloss.click();
    await expect(page.getByText(root.english, { exact: false })).toBeVisible();
    const sourceLink = page.locator(`a[href="${root.source}"]`).first();
    await expect(sourceLink).toHaveAttribute('href', root.source);

    await page.getByRole('combobox', { name: 'Language' }).selectOption('id');
    await expect(page.getByText(root.indonesian, { exact: false })).toBeVisible();
    await expect(page.locator(`a[href="${root.source}"]`).first()).toHaveAttribute('href', root.source);
  }
});

test('root word-family glosses show the source returned for each form', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('qurabic_language', 'en'));
  await page.route('**/api/word-glosses**', async (route) => {
    const url = new URL(route.request().url());
    const locations = (url.searchParams.get('locations') || '').split(',').filter(Boolean);
    await route.fulfill({
      status: 200,
      json: {
        meanings: Object.fromEntries(locations.map((location) => [location, 'a sourced stem gloss'])),
        sources: Object.fromEntries(locations.map((location) => [location, 'maqam-english-gloss'])),
        language: 'en',
      },
    });
  });

  await page.goto('/akar/r-H-m', { waitUntil: 'domcontentloaded' });
  await expect(page.getByText('a sourced stem gloss', { exact: true }).first()).toBeVisible();
  await expect(page.getByText(/MAQAM · English stem gloss/).first()).toBeVisible();
  await expect(page.getByText(/Quran\.com ·/).first()).toHaveCount(0);

  await page.getByRole('combobox', { name: 'Language' }).selectOption('id');
  await expect(page.getByText(/MAQAM · glos Inggris bentuk dasar/).first()).toBeVisible();
});

test('roots without a Lane entry open their cited Arramooz definitions', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('qurabic_language', 'en'));
  await page.goto('/akar/q-s-w', { waitUntil: 'domcontentloaded' });

  await expect(page.getByRole('button', { name: 'Hide forms' })).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByText('أقْسَى', { exact: true })).toBeVisible();
  await expect(page.getByText(/مِنْ أصْلَبِهِم/)).toBeVisible();
  await expect(page.getByRole('link', { name: 'Arramooz · GPL-2' })).toHaveAttribute('href', 'https://github.com/linuxscout/arramooz');
});
