/* Real browser playback check for the licensed Quran recitation path.
 * Run after build + start: node scripts/qa/real-media-smoke.cjs
 * QA_BASE_URL may point at a deployed site. No translation recording is used.
 */
const { chromium } = require('playwright');
const assert = require('node:assert/strict');

const base = process.env.QA_BASE_URL || 'http://localhost:3000';

(async () => {
  const browser = await chromium.launch({ headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
  try {
    const context = await browser.newContext();
    await context.addInitScript(() => localStorage.setItem('qurabic_language', 'en'));
    const page = await context.newPage();
    const audioRequests = [];
    const errors = [];
    page.on('request', request => {
      if (/\/(?:Alafasy\/mp3\/|Alafasy_128kbps\/).*\.mp3(?:\?|$)/i.test(request.url())) audioRequests.push(request.url());
    });
    page.on('pageerror', error => errors.push(error.message));

    await page.goto(`${base}/baca?surah=18`, { waitUntil: 'domcontentloaded' });
    await page.locator('#ayah-1').waitFor({ timeout: 60000 });
    await page.getByRole('button', { name: 'Play verse 1', exact: true }).click();
    const player = page.getByRole('complementary', { name: 'Quran audio player' });
    await player.waitFor();
    await player.getByRole('button', { name: 'Audio settings', exact: true }).click();
    const translationAudio = player.getByLabel('Translation audio');
    assert.equal(await translationAudio.isDisabled(), true, 'production must keep unverified spoken translation audio unavailable');
    await player.getByText('Translation audio is unavailable.', { exact: true }).waitFor({ state: 'visible' });
    await player.getByRole('button', { name: 'Audio settings', exact: true }).click();

    await page.waitForFunction(() => Array.from(document.querySelectorAll('aside')).some(element => /0:0[1-9] \/ 0:/.test(element.innerText)), undefined, { timeout: 30000 });
    assert.ok(audioRequests.some(url => /^https:\/\/(?:verses\.quran\.com|verses\.quran\.foundation|audio\.qurancdn\.com|everyayah\.com)\//i.test(url)), 'no approved human recitation host was requested');
    assert.equal(errors.length, 0, errors.join('\n'));
    console.log('PASS real human Al-Afasy recitation decoded and advanced in Chromium');
    console.log('PASS production kept unverified translation audio disabled');
    console.log(`PASS recitation requested from ${new URL(audioRequests[0]).hostname}`);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exit(1); });
