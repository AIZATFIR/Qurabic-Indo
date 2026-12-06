import test from 'node:test';
import assert from 'node:assert/strict';
import { getWordStudy } from './word-study-service';
import { getQuranicParticleInfo, QURANIC_PARTICLES_DICTIONARY } from './particles-dictionary';
import { getCanonicalWordDetail } from './canonical-service';

test('Particles Dictionary & Zero-Fallback Placeholder Tests', async (t) => {
  await t.test('1. Particles Dictionary covers key Quranic particles', () => {
    const keys = Object.keys(QURANIC_PARTICLES_DICTIONARY);
    assert.ok(keys.length >= 25, `Expected >= 25 particles, got ${keys.length}`);

    const fi = getQuranicParticleInfo('فِي');
    assert.ok(fi, 'Expected particle فِي to be defined');
    assert.equal(fi?.particleCategory, 'Harf Jarr');
    assert.ok(fi?.primaryMeaning.includes('Di dalam'));
    assert.ok(fi?.grammaticalRole.includes('Harf Jarr'));

    const inna = getQuranicParticleInfo('إِنَّ');
    assert.ok(inna, 'Expected particle إِنَّ to be defined');
    assert.equal(inna?.particleCategory, 'Harf Taukid');
    assert.ok(inna?.primaryMeaning.includes('Sesungguhnya'));

    const min = getQuranicParticleInfo('مِنْ');
    assert.ok(min, 'Expected particle مِنْ to be defined');
    assert.ok(min?.primaryMeaning.includes('Dari'));

    const ala = getQuranicParticleInfo('عَلَىٰ');
    assert.ok(ala, 'Expected particle عَلَىٰ to be defined');
    assert.ok(ala?.primaryMeaning.includes('Di atas'));
  });

  await t.test('2. Particle فِي word study has authentic Nahwu breakdown and zero template placeholder', () => {
    const study = getWordStudy('فِي');
    assert.equal(study.morphology.pos, 'Harf');
    assert.ok(study.primaryMeaning.text.toLowerCase().includes('di dalam'));
    assert.ok(study.lexical.meanings && study.lexical.meanings.length >= 1);

    // Negative invariant: Zero leaked dummy strings
    for (const m of study.lexical.meanings || []) {
      assert.ok(!m.startsWith('Konsep & Turunan'), `Dummy string leaked: ${m}`);
      assert.ok(!m.startsWith('Gagasan pokok'), `Dummy string leaked: ${m}`);
      assert.ok(!m.startsWith('Ragam makna'), `Dummy string leaked: ${m}`);
    }
    assert.ok(!study.lexical.rootPhilosophy?.includes('memiliki peranan penting dalam kosakata Al-Qur\'an dengan berbagai bentuk turunan verba'));
  });

  await t.test('6. Standalone particles get short bilingual entry glosses with honest attribution', () => {
    const lam = getWordStudy('لِ');
    assert.equal(lam.morphology.pos, 'Harf');
    assert.match(lam.primaryMeaning.text, /Untuk|Milik|Bagi/);
    assert.match(lam.primaryMeaning.textEnglish || '', /for|to|belong/i);
    assert.equal(lam.primaryMeaning.sourceBadge, 'Catatan berbantuan AI · belum ditelaah');
    assert.equal(lam.primaryMeaning.sourceBadgeEnglish, 'AI-assisted · unreviewed');

    const waw = getWordStudy('وَ');
    assert.match(waw.primaryMeaning.text, /Dan/);
    assert.equal(waw.primaryMeaning.textEnglish, 'and');
  });

  await t.test('7. Common particles include concise bilingual function notes in the word entry', () => {
    const fi = getWordStudy('فِي');
    const min = getWordStudy('مِنْ');
    const waw = getWordStudy('وَ');
    const kalla = getWordStudy('كَلَّا');

    assert.match(fi.lexical.particleMeaning?.id || '', /berada di dalam.*berlangsung.*waktu/i);
    assert.match(fi.lexical.particleMeaning?.en || '', /within a location.*during a time/i);
    assert.match(waw.lexical.particleMeaning?.id || '', /menghubungkan/i);
    assert.match(waw.lexical.particleMeaning?.en || '', /links/i);
    assert.match(min.lexical.particleMeaning?.id || '', /hubungan tepatnya mengikuti konteks/i);
    assert.match(min.lexical.particleMeaning?.en || '', /exact relation depends on context/i);
    assert.match(kalla.lexical.particleMeaning?.id || '', /penolakan tegas/i);
    assert.match(kalla.lexical.particleMeaning?.en || '', /emphatic denial/i);
  });

  await t.test('8. Joined forms مِمَّا, عَمَّا, and مَعَهُمُ get concise bilingual particle entries', () => {
    const minMa = getWordStudy('2:3:6');
    assert.equal(minMa.identity.arabic, 'وَمِمَّا');
    assert.match(minMa.primaryMeaning.text, /dari/i);
    assert.match(minMa.primaryMeaning.textEnglish || '', /from/i);
    assert.equal(minMa.primaryMeaning.sourceBadge, 'Catatan berbantuan AI · belum ditelaah');

    const anMa = getWordStudy('2:74:36');
    assert.equal(anMa.identity.arabic, 'عَمَّا');
    assert.match(anMa.primaryMeaning.text, /tentang|dari/i);
    assert.match(anMa.primaryMeaning.textEnglish || '', /about|from/i);

    const maahum = getWordStudy('2:213:11');
    assert.equal(maahum.identity.arabic, 'مَعَهُمُ');
    assert.match(maahum.primaryMeaning.text, /bersama/i);
    assert.match(maahum.primaryMeaning.textEnglish || '', /with/i);
  });

  await t.test('3. Root ك و ن (k-w-n) labels its legacy gloss honestly, without invented philosophy', () => {
    const study = getWordStudy('كَانَ');
    assert.equal(study.lexical.rootArabic, 'ك و ن');
    assert.ok(study.primaryMeaning.text.toLowerCase().includes('adalah'));
    assert.equal(study.lexical.rootPhilosophy, undefined);
    assert.equal(study.primaryMeaning.sourceId, 'qurabic-editorial-word-gloss');
    assert.equal(study.primaryMeaning.sourceBadge, 'Qurabic · sumber/telaah tidak tercatat');

    for (const m of study.lexical.meanings || []) {
      assert.notEqual(m, 'Konsep & Turunan Akar كون');
      assert.notEqual(m, 'Gagasan pokok yang terhimpun dalam akar kata كون');
      assert.notEqual(m, 'Ragam makna kontekstual sesuai penggunaan ayat Al-Qur\'an');
    }
  });

  await t.test('4. Canonical detail for كَانُوا (k-w-n) resolves cleanly', () => {
    const detail = getCanonicalWordDetail('كَانُوا');
    assert.equal(detail.lexical.rootArabic, 'ك و ن');
    assert.ok(detail.translation.primaryMeaning.includes('Mereka') || detail.translation.primaryMeaning.includes('Adalah'));
    for (const m of detail.translation.meanings) {
      assert.ok(!m.startsWith('Konsep & Turunan'));
      assert.ok(!m.startsWith('Gagasan pokok'));
      assert.ok(!m.startsWith('Ragam makna'));
    }
  });

  await t.test('5. Uncurated words NEVER leak dummy strings', () => {
    const words = ['شَجَرَة', 'حِجَارَة', 'زَيْتُون'];
    for (const w of words) {
      const study = getWordStudy(w);
      for (const m of study.lexical.meanings || []) {
        assert.ok(!m.startsWith('Konsep & Turunan'), `Dummy string leaked in ${w}: ${m}`);
        assert.ok(!m.startsWith('Gagasan pokok'), `Dummy string leaked in ${w}: ${m}`);
        assert.ok(!m.startsWith('Ragam makna kontekstual'), `Dummy string leaked in ${w}: ${m}`);
      }
      if (study.lexical.rootPhilosophy) {
        assert.ok(!study.lexical.rootPhilosophy.includes('memiliki peranan penting dalam kosakata Al-Qur\'an dengan berbagai bentuk turunan verba'), `Dummy philosophy in ${w}: ${study.lexical.rootPhilosophy}`);
      }
    }
  });

  await t.test('9. Quranic function words use Lane senses when QAC normalizes their spellings', () => {
    const cases = [
      { token: 'ثُمَّ', page: 351, count: 3 },
      { token: 'لَعَلَّ', page: 3011, count: 2 },
      { token: 'مَعَ', page: 3022, count: 2 },
      { token: 'إِلَّا', page: 78, count: 5 },
    ];
    for (const { token, page, count } of cases) {
      const study = getWordStudy(token);
      const detail = getCanonicalWordDetail(token);
      assert.equal(study.lexical.senses.length, count, `${token} should load the complete Lane entry`);
      assert.equal(detail.lexicon?.matchedLemmaArabic, token, `${token} must not resolve to a different vocalized headword`);
      assert.match(study.lexical.sourceCitation, new RegExp(`Lane.*p\\. ${page}`));
      assert.equal(study.lexical.page, page);
    }
  });

  await t.test('10. Quranic particles have English glosses for common spellings', () => {
    for (const entry of Object.values(QURANIC_PARTICLES_DICTIONARY)) {
      const study = getWordStudy(entry.arabic);
      assert.ok(study.primaryMeaning.textEnglish?.trim(), `${entry.arabic} needs an English gloss`);
    }

    const cases: Array<[string, RegExp]> = [
      ['إِلَىٰ', /to|toward|until/i],
      ['عَلَىٰ', /on|over|against/i],
      ['حَتَّىٰ', /until|so that/i],
      ['قَدْ', /indeed|already|sometimes/i],
      ['لَمَّا', /when|not yet/i],
      ['إِذْ', /when|as/i],
      ['لَوْ', /if|would that/i],
      ['لَوْلَا', /if not|were it not/i],
    ];

    for (const [arabic, expectedGloss] of cases) {
      const study = getWordStudy(arabic);
      assert.match(study.primaryMeaning.textEnglish || '', expectedGloss, `${arabic} needs an English gloss`);
      assert.equal(study.primaryMeaning.sourceBadgeEnglish, 'AI-assisted · unreviewed', `${arabic} needs honest source disclosure`);
    }
  });

});
