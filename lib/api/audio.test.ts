import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AVAILABLE_QARIS, DEFAULT_TRANSLATION_VOICE_MODE, TRANSLATION_VOICE_OPTIONS, AUDIO_STARTUP_TIMEOUT_MS, getAudioCandidateUrls, getAyahAudioUrl, getTranslationAudioCandidateUrls, getNextAudioTrack, getFirstAudioTrack, isHumanTranslationAvailable, isTranslationAudioAvailable, isMp3QuranAudioUrl, isQuranFoundationAudioUrl, mergeRecitationCatalog, parseMp3QuranReciterCatalog, shouldRepeatVerse, shouldUseOfficialQuranFoundationAudio, supportsVerseNavigation } from './audio';

test('surah recordings only expose verse controls when their timings are available', () => {
  assert.equal(supportsVerseNavigation(AVAILABLE_QARIS.find(qari => qari.id === 'al_luhaidan'), false), false);
  assert.equal(supportsVerseNavigation({ isSurahLevel: true, mp3QuranTimingReadId: 301 }, false), false);
  assert.equal(supportsVerseNavigation({ isSurahLevel: true, mp3QuranTimingReadId: 301 }, true), true);
  assert.equal(supportsVerseNavigation(AVAILABLE_QARIS.find(qari => qari.id === 'alafasy'), false), true);
});

test('the native reciter catalogue keeps web reciters and adds official recordings without duplicating Al-Afasy', () => {
  const catalog = mergeRecitationCatalog([
    { id: 7, reciterName: 'Mishary Rashid Alafasy', style: 'Murattal', name: 'Mishary Rashid Alafasy' },
    { id: 159, reciterName: 'Another reciter', style: 'Murattal', name: 'Another reciter' },
    { id: 159, reciterName: 'Another reciter', style: 'Murattal', name: 'Another reciter' },
  ]);
  const ids = catalog.map((qari) => qari.id);
  assert.ok(ids.includes('al_luhaidan'));
  assert.ok(ids.includes('yasser_dossary'));
  assert.ok(ids.includes('qf-159'));
  assert.equal(ids.filter((id) => id === 'qf-7').length, 0);
  assert.equal(ids.filter((id) => id === 'qf-159').length, 1);
});
test('the merged reciter catalogue accepts complete MP3Quran recordings', () => {
  const mp3Quran = [{
    id: 'mp3quran-231-301', name: 'Hazza Al-Balushi', nameEnglish: 'Hazza Al-Balushi', arabicName: '',
    descriptionId: 'Rekaman satu surat · Hafs · Murattal', descriptionEn: 'Full-surah recording · Hafs · Murattal',
    everyAyahFolder: '', surahAudioBaseUrl: 'https://server15.mp3quran.net/hazza', isSurahLevel: true, mp3QuranEditionId: 301,
  }];
  const catalog = Reflect.apply(mergeRecitationCatalog, undefined, [[], mp3Quran]) as typeof AVAILABLE_QARIS;
  assert.ok(catalog.some(qari => qari.id === 'mp3quran-231-301'));
  assert.ok(catalog.some(qari => qari.id === 'al_luhaidan'));
});
test('MP3Quran catalogue parser keeps only complete surahs on trusted HTTPS hosts', () => {
  const surahs = Array.from({ length: 114 }, (_, index) => index + 1).join(',');
  const catalog = parseMp3QuranReciterCatalog({ reciters: [{ id: 231, name: 'Hazza Al-Balushi', moshaf: [
    { id: 301, name: 'Hafs - Murattal', server: 'https://server15.mp3quran.net/hazza/', surah_list: surahs },
    { id: 302, name: 'Partial', server: 'https://server15.mp3quran.net/hazza/', surah_list: '1,18' },
    { id: 303, name: 'Untrusted', server: 'https://audio.example.org/hazza/', surah_list: surahs },
    { id: 304, name: 'Insecure', server: 'http://server15.mp3quran.net/hazza/', surah_list: surahs },
  ] }] });
  assert.deepEqual(catalog.map(qari => qari.id), ['mp3quran-231-301']);
  assert.equal(catalog[0].surahAudioBaseUrl, 'https://server15.mp3quran.net/hazza');
  assert.equal(catalog[0].isSurahLevel, true);
});

test('MP3Quran editions with ayah timing IDs are marked for verse navigation', () => {
  const surahs = Array.from({ length: 114 }, (_, index) => index + 1).join(',');
  const catalog = Reflect.apply(parseMp3QuranReciterCatalog, undefined, [{ reciters: [{ id: 123, name: 'Mishary Alafasy', moshaf: [
    { id: 123, name: 'Hafs', server: 'https://cdn.mp3quran.net/audio/mishary-alafasy/r1/', surah_list: surahs },
  ] }] }, new Set([123])]) as Array<typeof AVAILABLE_QARIS[number] & { mp3QuranTimingReadId?: number }>;
  assert.equal(catalog[0].mp3QuranTimingReadId, 123);
});

test('recitation URLs identify the requested verse and real reciter', () => {
  assert.match(getAyahAudioUrl(18, 10), /018010\.mp3$/);
  assert.ok(getAudioCandidateUrls(18, 10).every(url => !url.includes('everyayah.com')));
  assert.ok(getAudioCandidateUrls(18, 10).some(isQuranFoundationAudioUrl));
  assert.ok(getAudioCandidateUrls(18, 10).every(url => !url.includes('cdn.equran.id')));
  assert.ok(AVAILABLE_QARIS.some(qari => qari.id === 'yasser_dossary'));
});

test('all built-in Arabic reciters use Quran Foundation or MP3Quran sources', () => {
  assert.equal(AVAILABLE_QARIS.length, 13);
  for (const qari of AVAILABLE_QARIS) {
    const candidates = getAudioCandidateUrls(18, 1, qari.id, qari);
    assert.ok(candidates.length > 0, `${qari.id} has at least one source`);
    assert.ok(candidates.every(url => isQuranFoundationAudioUrl(url) || isMp3QuranAudioUrl(url)), `${qari.id} only uses cleared audio hosts`);
  }
  assert.equal(AVAILABLE_QARIS.find(qari => qari.id === 'yasser_dossary')?.mp3QuranTimingReadId, 92);
  assert.equal(AVAILABLE_QARIS.find(qari => qari.id === 'al_minshawi_mujawwad')?.mp3QuranTimingReadId, undefined);
});
test('dynamic MP3Quran catalog does not duplicate built-in editions', () => {
  const builtIn = AVAILABLE_QARIS.find(qari => qari.mp3QuranEditionId === 92)!;
  const dynamic = { ...builtIn, id: 'mp3quran-1-92' };
  const merged = mergeRecitationCatalog([], [dynamic]);
  assert.equal(merged.filter(qari => qari.mp3QuranEditionId === 92).length, 1);
});
test('dynamic MP3Quran reciters play their full-surah file, not Al-Afasy audio', () => {
  const qari = {
    id: 'mp3quran-231-301', name: 'Hazza Al-Balushi', nameEnglish: 'Hazza Al-Balushi', arabicName: '',
    descriptionId: 'Rekaman satu surat', descriptionEn: 'Full-surah recording', everyAyahFolder: '',
    surahAudioBaseUrl: 'https://server15.mp3quran.net/hazza', isSurahLevel: true,
  };
  const candidates = Reflect.apply(getAudioCandidateUrls, undefined, [18, 1, qari.id, qari]) as string[];
  assert.deepEqual(candidates, ['https://server15.mp3quran.net/hazza/018.mp3']);
});

test('Al-Afasy uses its direct CDN when the Quran Foundation audio route is unavailable', () => {
  assert.equal(shouldUseOfficialQuranFoundationAudio('alafasy', 7, true), false);
  assert.equal(shouldUseOfficialQuranFoundationAudio('qf-7', 7, true), false);
  assert.equal(shouldUseOfficialQuranFoundationAudio('qf-10', 10, true), true);
});

test('translation audio only uses human recordings and never falls back to generated speech', () => {
  assert.equal(DEFAULT_TRANSLATION_VOICE_MODE, 'human');
  assert.deepEqual(TRANSLATION_VOICE_OPTIONS.map(option => option.id), ['human', 'off']);
  assert.equal(getTranslationAudioCandidateUrls(1, 1, undefined, DEFAULT_TRANSLATION_VOICE_MODE, 'id')[0].startsWith('https://archive.org/'), true);
  assert.deepEqual(getTranslationAudioCandidateUrls(3, 1, undefined, DEFAULT_TRANSLATION_VOICE_MODE, 'id'), []);
  assert.deepEqual(getTranslationAudioCandidateUrls(18, 1, undefined, 'human'), []);
  assert.deepEqual(getTranslationAudioCandidateUrls(18, 1, undefined, 'human', 'id'), []);
  assert.equal(isHumanTranslationAvailable(41, 'id', 1), false, 'known missing archive file should not delay handsfree playback');
  assert.deepEqual(getTranslationAudioCandidateUrls(41, 1, undefined, 'human', 'id'), []);
  assert.equal(isTranslationAudioAvailable(18, 'id', 'human'), false);
  assert.deepEqual(getTranslationAudioCandidateUrls(1, 1, undefined, 'off'), []);
  assert.equal(isTranslationAudioAvailable(1, 'id', 'off'), false);
  assert.equal(getTranslationAudioCandidateUrls(18, 1, undefined, 'human', 'en').length, 1);
  const legacyCandidates = getTranslationAudioCandidateUrls(1, 1, 'Dengan nama Allah', 'tts' as any);
  assert.ok(legacyCandidates.every(url => url.startsWith('https://archive.org/')));
  assert.ok(getTranslationAudioCandidateUrls(1, 1).every(url => !url.includes('/api/')));
});

test('handsfree translation follows the selected interface language', () => {
  assert.equal(isHumanTranslationAvailable(18, 'en'), true);
  assert.equal(isHumanTranslationAvailable(18, 'id'), false);
  assert.match(getTranslationAudioCandidateUrls(18, 1, undefined, 'human', 'en')[0], /English\/Sahih_Intnl_Ibrahim_Walk_192kbps\/018001\.mp3$/);
  assert.match(getTranslationAudioCandidateUrls(1, 1, undefined, 'human', 'id')[0], /archive\.org\/download\/AlQuran-terjemahan-indonesia-tanpa-bahasa-arab\/001001\.mp3$/);
  assert.deepEqual(getFirstAudioTrack(18, 5, 'reverse', 'en'), { ayahNumber: 5, phase: 'translation' });
  assert.deepEqual(getNextAudioTrack({ ...base, surahNumber: 18, ayahNumber: 5, totalAyahs: 110, phase: 'arabic', handsfreeMode: 'normal', translationLanguage: 'en' }), { ayahNumber: 5, phase: 'translation' });
});

test('reverse handsfree starts Arabic on Al-Kahf when Indonesian recording is missing', () => {
  assert.deepEqual(getFirstAudioTrack(18, 5, 'reverse'), { ayahNumber: 5, phase: 'arabic' });
  assert.deepEqual(getFirstAudioTrack(18, 5, 'reverse', 'id', 'off'), { ayahNumber: 5, phase: 'arabic' });
  assert.deepEqual(getFirstAudioTrack(18, 5, 'reverse', 'id', 'human'), { ayahNumber: 5, phase: 'arabic' });
  assert.deepEqual(getFirstAudioTrack(69, 38, 'reverse'), { ayahNumber: 38, phase: 'arabic' });
  assert.deepEqual(getTranslationAudioCandidateUrls(69, 38), []);
  assert.equal(AUDIO_STARTUP_TIMEOUT_MS.translation, 10000, 'Slow human translation audio gets time to start before handsfree advances');
  assert.equal('translationFallback' in AUDIO_STARTUP_TIMEOUT_MS, false, 'There is no generated-voice fallback timeout');
  assert.deepEqual(getNextAudioTrack({ surahNumber: 18, ayahNumber: 5, phase: 'arabic', totalAyahs: 110, handsfreeMode: 'reverse', repeatMode: 'off', autoNext: true }), { ayahNumber: 6, phase: 'arabic' });
});

const base = { surahNumber: 1, ayahNumber: 2, totalAyahs: 7, handsfreeMode: 'normal' as const, repeatMode: 'off' as const, autoNext: true };
test('normal handsfree plays translation then advances; reverse plays same-verse Arabic', () => {
  assert.deepEqual(getNextAudioTrack({ ...base, phase: 'arabic' }), { ayahNumber: 2, phase: 'translation' });
  assert.deepEqual(getNextAudioTrack({ ...base, phase: 'translation' }), { ayahNumber: 3, phase: 'arabic' });
  assert.deepEqual(getNextAudioTrack({ ...base, phase: 'translation', handsfreeMode: 'reverse' }), { ayahNumber: 2, phase: 'arabic' });
  assert.deepEqual(getNextAudioTrack({ ...base, surahNumber: 18, ayahNumber: 5, totalAyahs: 110, phase: 'arabic', translationVoiceMode: 'human' }), { ayahNumber: 6, phase: 'arabic' });
});
test('auto-next off finishes current verse including translation and then stops', () => {
  assert.deepEqual(getNextAudioTrack({ ...base, phase: 'arabic', autoNext: false }), { ayahNumber: 2, phase: 'translation' });
  assert.equal(getNextAudioTrack({ ...base, phase: 'translation', autoNext: false }), null);
  assert.equal(getNextAudioTrack({ ...base, phase: 'arabic', handsfreeMode: 'off', autoNext: false }), null);
});
test('repeat completes both phases and respects surah boundaries', () => {
  assert.deepEqual(getNextAudioTrack({ ...base, phase: 'translation', repeatMode: 'ayah' }), { ayahNumber: 2, phase: 'arabic' });
  assert.deepEqual(getNextAudioTrack({ ...base, ayahNumber: 7, phase: 'translation', repeatMode: 'surah' }), { ayahNumber: 1, phase: 'arabic' });
  assert.equal(getNextAudioTrack({ ...base, ayahNumber: 7, phase: 'translation' }), null);
});
test('verse repeat count represents total plays and supports repeat-until-stopped', () => {
  assert.equal(shouldRepeatVerse(1, 3), true);
  assert.equal(shouldRepeatVerse(2, 3), true);
  assert.equal(shouldRepeatVerse(3, 3), false);
  assert.equal(shouldRepeatVerse(1, 1), false);
  assert.equal(shouldRepeatVerse(30, 0), true);
});
