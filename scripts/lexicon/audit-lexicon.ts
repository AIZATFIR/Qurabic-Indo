/**
 * Qurabic Lexicon Quality & Invariant Audit Script
 * Command: npm run audit:lexicon
 * 
 * Measures Lane source-match status across QAC lemmas and separates particle counts.
 * This script does not verify scholarly correctness, licensing, or absence of fabricated prose.
 */

import { getQACAuthoritativeIndex } from '../../lib/morphology/qac-parser';
import { getWordStudy } from '../../lib/morphology/word-study-service';

export function runLexiconQualityAudit() {
  console.log('====================================================');
  console.log('🔍 RUNNING QURABIC LEXICON QUALITY & INTEGRITY AUDIT');
  console.log('====================================================');

  const qacIndex = getQACAuthoritativeIndex();
  const allLemmas = Array.from(qacIndex.recordsByLemma.keys());
  const totalLemmas = allLemmas.length;

  let levelA_VerifiedSenses = 0;
  let levelB_SourceExcerpt = 0;
  let levelC_ParserReview = 0;
  let levelD_NoSource = 0;
  let exactLemmaMatches = 0;
  let rootFallbackMatches = 0;
  let particlesNotApplicable = 0;
  let particlesWithSource = 0;
  let unresolvedParticles = 0;
  let unresolvedNonParticles = 0;
  const unresolvedDetails: Array<{ lemmaBw: string; lemmaArabic: string; rootArabic: string; pos: string; location: string }> = [];

  for (const lemma of allLemmas) {
    const records = qacIndex.recordsByLemma.get(lemma);
    const sampleRecord = records?.[0];
    const locKey = sampleRecord?.wordLocationKey;
    const study = locKey ? getWordStudy(locKey) : getWordStudy(lemma);
    const status = study.lexical.status;

    const hasSourceSense = status === 'verified' || status === 'source_excerpt_only';
    if (!hasSourceSense) {
      unresolvedDetails.push({
        lemmaBw: lemma,
        lemmaArabic: sampleRecord?.lemmaArabic || '',
        rootArabic: sampleRecord?.rootArabic || '',
        pos: sampleRecord?.pos || '',
        location: sampleRecord?.wordLocationKey || '',
      });
    }
    if (study.morphology.isParticle) {
      particlesNotApplicable++;
      if (hasSourceSense) particlesWithSource++;
      else unresolvedParticles++;
    } else if (!hasSourceSense) {
      unresolvedNonParticles++;
    }

    if (status === 'verified') {
      levelA_VerifiedSenses++;
      if (!study.lexical.isRootEntry) {
        exactLemmaMatches++;
      } else {
        rootFallbackMatches++;
      }
    } else if (status === 'source_excerpt_only') {
      levelB_SourceExcerpt++;
      if (!study.lexical.isRootEntry) {
        exactLemmaMatches++;
      } else {
        rootFallbackMatches++;
      }
    } else if (status === 'parser_unverified') {
      levelC_ParserReview++;
    } else {
      levelD_NoSource++;
    }
  }

  const totalResolved = levelA_VerifiedSenses + levelB_SourceExcerpt;
  const coveragePercent = ((totalResolved / totalLemmas) * 100).toFixed(2);

  console.log(`\n• Total Unique QAC Lemmas       : ${totalLemmas}`);
  console.log(`• Lemmas with Lane Sense         : ${totalResolved} (${coveragePercent}%)`);
  console.log(`  ├─ Exact Lemma Headwords      : ${exactLemmaMatches}`);
  console.log(`  └─ Root Fallback Headwords    : ${rootFallbackMatches}`);
  console.log(`• QAC Particle / Mabni Lemmas   : ${particlesNotApplicable} (${particlesWithSource} with Lane senses)`);
  console.log(`• QAC lemmas without Lane sense : ${levelD_NoSource} (${unresolvedParticles} particles, ${unresolvedNonParticles} non-particles)`);

  if (process.argv.includes('--details')) {
    console.log('\n--- QAC LEMMAS WITHOUT LANE SENSE ---');
    for (const item of unresolvedDetails) {
      console.log(`${item.lemmaArabic || item.lemmaBw}\troot=${item.rootArabic || '—'}\tpos=${item.pos || '—'}\t${item.location}`);
    }
  }

  console.log('\n--- SOURCE MATCH STATUS ---');
  console.log(`[Lane sense match]       : ${levelA_VerifiedSenses} (${((levelA_VerifiedSenses / totalLemmas) * 100).toFixed(2)}%)`);
  console.log(`[Source excerpt only]    : ${levelB_SourceExcerpt}`);
  console.log(`[Parser review required] : ${levelC_ParserReview}`);
  console.log(`[No Lane sense]          : ${levelD_NoSource}`);

  console.log('\n--- AUDIT SCOPE ---');
  console.log('This audit measures lexical source-match statuses and particle flags. It does not establish scholarly correctness, rights, or completeness across other sources.');
  console.log('====================================================\n');

  return {
    totalLemmas,
    totalResolved,
    coveragePercent: parseFloat(coveragePercent),
    levelA_VerifiedSenses,
    levelB_SourceExcerpt,
    levelC_ParserReview,
    levelD_NoSource,
    particlesNotApplicable,
    particlesWithSource,
    unresolvedParticles,
    unresolvedNonParticles
  };
}

if (require.main === module) {
  runLexiconQualityAudit();
}
