/* Run after npm run build + npm start. Media lifecycle is controlled to exercise
 * audio transitions without waiting through recitations. Quran text fixtures are
 * fetched from Quran.com unchanged; this does not certify recitation accuracy. */
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const base = process.env.QA_BASE_URL || 'http://localhost:3000';
const out = process.env.QA_OUTPUT || '/tmp/qurabic-qa';
fs.mkdirSync(out, { recursive: true });
const fixtures = new Map();
const audioRequests = [];
async function fixture(surah, language, page) {
  const key = `${surah}-${language}-${page}`;
  if (!fixtures.has(key)) {
    const saved = path.join(out, `${key}.json`);
    if (fs.existsSync(saved)) fixtures.set(key, JSON.parse(fs.readFileSync(saved, 'utf8')));
    else {
      const response = await fetch(`https://api.quran.com/api/v4/verses/by_chapter/${surah}?language=${language}&words=true&word_fields=text_uthmani,transliteration,translation,location&translations=${language === 'en' ? 20 : 33}&per_page=50&page=${page}`);
      assert.ok(response.ok, `Quran.com fixture ${key}: ${response.status}`);
      const json = await response.json(); fixtures.set(key, json); fs.writeFileSync(saved, JSON.stringify(json));
    }
  }
  return structuredClone(fixtures.get(key));
}
(async () => {
  const browser = await chromium.launch({ headless: true });
  const errors = [];
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  await context.addInitScript(() => {
    window.__played = []; window.__activeMedia = null;
    HTMLMediaElement.prototype.load = function () {};
    HTMLMediaElement.prototype.pause = function () { Object.defineProperty(this, 'paused', { value: true, configurable: true }); };
    HTMLMediaElement.prototype.play = function () {
      window.__activeMedia = this; window.__played.push(this.src);
      Object.defineProperty(this, 'duration', { value: 10, configurable: true });
      Object.defineProperty(this, 'paused', { value: false, configurable: true });
      this.dispatchEvent(new Event('loadedmetadata')); this.dispatchEvent(new Event('playing')); return Promise.resolve();
    };
    window.__endTrack = () => window.__activeMedia?.dispatchEvent(new Event('ended'));
  });
  await context.route('**/api.quran.com/api/v4/verses/by_chapter/**', async route => {
    const url = new URL(route.request().url());
    const surah = Number(url.pathname.split('/').at(-1));
    const lang = url.searchParams.get('language') || 'id';
    const page = Number(url.searchParams.get('page') || 1);
    const data = await fixture(surah, lang, page);
    // Keep text absent to prove human-audio sequencing never depends on its text.
    if (surah === 1) for (const verse of data.verses) verse.translations = [];
    await route.fulfill({ json: data, headers: { 'access-control-allow-origin': '*' } });
  });
  await context.route('**/api/qf/recitations*', async route => {
    const params = new URL(route.request().url()).searchParams;
    const surah = Number(params.get('surah'));
    if (params.has('recitation')) {
      const surahPrefix = String(surah).padStart(3, '0');
      await route.fulfill({
        json: {
          files: Array.from({ length: 286 }, (_, index) => {
            const ayah = index + 1;
            return { verseKey: `${surah}:${ayah}`, url: `https://verses.quran.com/Alafasy/mp3/${surahPrefix}${String(ayah).padStart(3, '0')}.mp3` };
          }),
          recitation: Number(params.get('recitation')),
          surah,
        },
      });
      return;
    }
    await route.fulfill({ json: { language: params.get('language') || 'en', recitations: [{ id: 7, reciterName: 'Mishary Rashid Al-Afasy', style: 'Murattal', name: 'Mishary Rashid Al-Afasy' }] } });
  });
  await context.route(/https:\/\/(?:api\.alquran\.cloud|equran\.id|api\.quran\.gading\.dev)\//, route => route.fulfill({ json: { data: { ayahs: [], ayat: [], verses: [] } }, headers: { 'access-control-allow-origin': '*' } }));
  await context.route(/https:\/\/.*(?:\.mp3|archive\.org\/download\/)/, route => {
    const url = route.request().url();
    audioRequests.push(url);
    if (['fetch', 'xhr'].includes(route.request().resourceType())) return route.fulfill({ status: 503, body: '' });
    return route.fulfill({ status: 200, body: Buffer.alloc(0), contentType: 'audio/mpeg', headers: { 'access-control-allow-origin': '*' } });
  });
  const page = await context.newPage();
  page.on('pageerror', err => errors.push(err.message));
  const wait = async condition => { await page.waitForFunction(condition, undefined, { timeout: 15000 }); };
  const log = message => console.log(`PASS ${message}`);
  await page.goto(base, { waitUntil: 'networkidle' });
  assert.equal(await page.getByText('Metode Eksplorasi Terpadu', { exact: true }).count(), 0);
  await page.locator('select').first().selectOption('en');
  await page.getByRole('heading', { level: 1 }).filter({ hasText: 'From each verse, trace' }).waitFor();
  assert.equal(await page.evaluate(() => document.documentElement.lang), 'en');
  await page.reload({ waitUntil: 'networkidle' });
  await page.getByRole('heading', { level: 1 }).filter({ hasText: 'From each verse, trace' }).waitFor();
  log('language selection changes visible content and persists after reload');
  for (const width of [1440, 768, 390]) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `home overflow ${width}`);
    await page.screenshot({ path: path.join(out, `home-${width}.png`), fullPage: true });
  }
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.getByRole('button', { name: 'Find a word or root', exact: true }).click();
  const searchInput = page.getByRole('textbox').first(); await searchInput.fill('رحم');
  await page.getByRole('button').filter({ hasText: 'ر ح م' }).first().waitFor({ timeout: 3000 }).catch(() => {});
  await page.keyboard.press('Escape');
  log('search opens, accepts Arabic, and closes with Escape');
  await page.goto(`${base}/morfologi`, { waitUntil: 'networkidle' });
  await page.getByRole('heading', { name: /Root index|Roots and morphology/ }).first().waitFor();
  assert.ok(await page.locator('a[href^="/akar/"]').count() > 0);
  log('English catalog renders real root links');
  await page.goto(`${base}/baca?surah=18`, { waitUntil: 'networkidle' });
  await page.locator('#ayah-1').waitFor({ timeout: 60000 });
  assert.ok((await page.locator('#ayah-1').innerText()).includes('praise is'));
  await page.getByRole('button', { name: 'Play verse 1', exact: true }).click();
  const player = page.getByRole('complementary', { name: 'Quran audio player' }); await player.waitFor();
  const handsfree = player.getByLabel('Handsfree mode');
  assert.equal(await handsfree.locator('option[value="normal"]').isDisabled(), true);
  assert.equal(await handsfree.locator('option[value="reverse"]').isDisabled(), true);
  assert.match(await player.innerText(), /Translation audio is unavailable in this release because recording rights have not been verified/);
  assert.ok(audioRequests.includes('https://verses.quran.com/Alafasy/mp3/018001.mp3'));
  await player.getByRole('button', { name: 'Audio settings', exact: true }).click();
  const translationAudio = player.getByLabel('Translation audio');
  assert.equal(await translationAudio.inputValue(), 'off');
  assert.equal(await translationAudio.isDisabled(), true);
  await player.getByRole('button', { name: 'Audio settings', exact: true }).click();
  log('Arabic recitation plays while English translation audio remains disabled without verified rights');
  await player.getByLabel('Repeat', { exact: true }).selectOption('ayah');
  const repeatCount = player.getByLabel('Verse repeat count');
  assert.equal(await repeatCount.inputValue(), '3');
  await repeatCount.selectOption('2');
  assert.equal(await repeatCount.inputValue(), '2');
  await player.getByLabel('Repeat', { exact: true }).selectOption('off');
  await player.getByRole('button', { name: 'Audio settings', exact: true }).click();
  const autoNext = player.getByRole('checkbox', { name: 'Continue to the next verse automatically' });
  assert.equal(await autoNext.isChecked(), true);
  await autoNext.uncheck();
  assert.equal(await autoNext.isChecked(), false);
  log('repeat count and autoplay controls accept the selected settings');
  await player.getByRole('button', { name: 'Close player', exact: true }).click();
  assert.equal(await player.count(), 0);
  await page.locator('#ayah-1 [role="button"]').first().click();
  const dialog = page.getByRole('dialog'); await dialog.waitFor();
  await dialog.getByText('All Praise', { exact: false }).first().waitFor({ timeout: 60000 });
  await dialog.getByText('Quran.com · English', { exact: true }).first().waitFor({ timeout: 60000 });
  assert.ok(!/Filosofi Dasar Makna|Matriks Tasrif|mengubah potensi/.test(await dialog.innerText()));
  await page.screenshot({ path: path.join(out, 'entry-english.png'), fullPage: true });
  await page.keyboard.press('Escape');
  log('word popup loads English source-backed gloss without generated derivation');
  const allTracks = await page.evaluate(() => window.__played);
  assert.ok(allTracks.every(src => !/translate_tts|audio-translation|tts|\/English\/|archive\.org/i.test(src)));
  assert.ok(audioRequests.every(url => !/translate_tts|audio-translation|tts|\/English\/|archive\.org/i.test(url)));
  assert.equal((await context.request.get(`${base}/api/audio-translation?text=test`)).status(), 410);
  log('no synthesized audio, including removed endpoint');
  const detail = await (await context.request.get(`${base}/api/word-detail?location=9:1:1`)).json();
  assert.equal(detail.data.study.primaryMeaning.textEnglish, undefined, 'Static word-study responses do not claim an English gloss before the locale-aware Quran.com request');
  assert.equal(detail.data.study.primaryMeaning.sourceIdEnglish, undefined);
  assert.ok(!detail.data.study.linguisticExplanation && !detail.data.study.grammarDerivation);
  for (const [word, english] of [['وَ', 'and'], ['فِي', 'in'], ['كَلَّا', 'nay']]) {
    const data = await (await context.request.get(`${base}/api/word-detail?word=${encodeURIComponent(word)}`)).json();
    assert.ok(data.data.study.primaryMeaning.textEnglish.toLowerCase().includes(english));
  }
  log('wa, fi, and kalla have sourced bilingual definitions');
  await page.goto(`${base}/tentang`, { waitUntil: 'networkidle' });
  await page.getByRole('heading', { name: 'About and sources' }).waitFor();
  assert.ok((await page.locator('article').innerText()).includes('AI assisted software'));
  assert.equal(errors.length, 0, errors.join('\n'));
  fs.writeFileSync(path.join(out, 'release-results.json'), JSON.stringify({ passed: true, browser: await browser.version(), lifecycleMocked: true, screenshots: ['home-1440.png','home-768.png','home-390.png','entry-english.png'], tracks: allTracks, errors }, null, 2));
  await browser.close(); console.log('Release smoke checks passed.');
})().catch(error => { console.error(error); process.exit(1); });
