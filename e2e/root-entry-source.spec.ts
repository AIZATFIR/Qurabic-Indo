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

test('roots without a Lane entry show their bilingual Quranic Arabic Corpus reading and source', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('qurabic_language', 'en'));

  for (const root of qacRootExamples) {
    await page.goto(`/akar/${root.slug}`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByText(root.arabic, { exact: true }).first()).toBeVisible();
    await expect(page.getByText(root.english, { exact: false })).toBeVisible();
    const sourceLink = page.getByRole('link', { name: 'Open source · Quranic Arabic Corpus' });
    await expect(sourceLink).toHaveAttribute('href', root.source);

    await page.getByRole('combobox', { name: 'Language' }).selectOption('id');
    await expect(page.getByText(root.indonesian, { exact: false })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Buka sumber · Quranic Arabic Corpus' })).toHaveAttribute('href', root.source);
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
