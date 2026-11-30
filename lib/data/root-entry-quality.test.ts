import assert from 'node:assert/strict';
import { getCanonicalRootDetail } from '../morphology/canonical-service';
import { getQbqRootEntry, getRootSemanticProfile } from './root-semantics';
import { ROOT_DATABASE } from './roots';

// These roots had only a generated occurrence-count sentence in the root data.
// They must not present that sentence as a lexical definition.
const rootsWithoutIndexedDefinition = ['r-A-y', 'm-l-A', 'f-A-y', 'm-A-y'];

for (const rootId of rootsWithoutIndexedDefinition) {
  const root = getCanonicalRootDetail(rootId);
  assert.ok(root, `Root ${rootId} should resolve from the Quranic corpus`);
  assert.equal(root.coreMeaning, '', `Root ${rootId} must not show a generated filler as its definition`);
  assert.deepEqual(root.meaningsIndonesian, [], `Root ${rootId} must not treat corpus forms as definitions`);
}

const malikProfile = getRootSemanticProfile('m-l-k', 'م ل ك');
assert.ok(malikProfile?.coreMeaningEnglish, 'Root م ل ك should retain its source English gloss');
assert.equal(malikProfile.coreMeaning, '', 'An English source gloss must not be placed in the Indonesian field');
assert.ok(malikProfile.classicalArabicExcerpt, 'The classical Arabic excerpt should remain available separately');
const malikRoot = getCanonicalRootDetail('m-l-k');
assert.ok(malikRoot?.coreMeaningEnglish, 'The root page should receive the English gloss');
assert.equal(malikRoot.coreMeaning, '', 'An uncited generated Indonesian summary must not appear as a sourced definition');
assert.notEqual(malikRoot.coreMeaning, malikRoot.coreMeaningEnglish, 'The root page must keep Indonesian and English summaries separate');

const samwRoot = getCanonicalRootDetail('s-m-w');
assert.ok(samwRoot?.coreMeaningEnglish, 'The source gloss should take precedence over an uncited curated summary');
assert.equal(samwRoot.coreMeaning, '', 'An uncited curated summary must not appear as a sourced definition');

const nadwProfile = getRootSemanticProfile('n-d-w', 'ن د و');
assert.ok(nadwProfile?.coreMeaningEnglish?.includes('call'), 'Root ن د و should use Quranic Arabic Corpus form glosses');
assert.ok(nadwProfile?.coreMeaning.includes('Memanggil'), 'Root ن د و should have a clear Indonesian translation of the corpus gloss');
assert.equal(nadwProfile?.meaningSource?.url, 'https://corpus.quran.com/qurandictionary.jsp?q=ndw');
assert.match(nadwProfile?.contextualNote || '', /Lane.*ندى|Lane.*ndy/i, 'The different root spelling in Lane should be disclosed');

const luLuProfile = getRootSemanticProfile('l-A-l-A', 'ل ا ل ا');
assert.ok(luLuProfile?.coreMeaningEnglish?.includes('pearls'), 'Root ل أ ل أ should use the corpus noun gloss');
assert.ok(luLuProfile?.coreMeaning.includes('mutiara'), 'Root ل أ ل أ should have a clear Indonesian translation of the corpus gloss');
assert.equal(luLuProfile?.meaningSource?.url, 'https://corpus.quran.com/qurandictionary.jsp?q=lAlA');
assert.match(luLuProfile?.contextualNote || '', /Lane.*لأ|Lane.*lA/i, 'The Lane headword indexing should be disclosed');

const nasProfile = getRootSemanticProfile('n-w-s', 'ن و س');
assert.ok(nasProfile?.coreMeaningEnglish?.includes('people'), 'Root ن و س should have a sourced English gloss');
assert.ok(nasProfile?.coreMeaning.includes('manusia'), 'Root ن و س should have a readable Indonesian gloss');
assert.equal(nasProfile?.meaningSource?.url, 'https://corpus.quran.com/qurandictionary.jsp?q=nws');

const tamaProfile = getRootSemanticProfile('T-m-n', 'ط م ن');
assert.ok(tamaProfile?.coreMeaningEnglish?.includes('secure'), 'Root ط م ن should distinguish the corpus gloss from generic filler');
assert.ok(tamaProfile?.coreMeaning.includes('tenteram'), 'Root ط م ن should have a readable Indonesian gloss');
assert.equal(tamaProfile?.meaningSource?.url, 'https://corpus.quran.com/qurandictionary.jsp?q=Tmn');

const maunProfile = getRootSemanticProfile('m-E-n', 'م ع ن');
assert.ok(maunProfile?.coreMeaningEnglish?.includes('small kindnesses'), 'Root م ع ن should use the cited gloss for مَاعُون');
assert.ok(maunProfile?.coreMeaning.includes('kebaikan kecil'), 'Root م ع ن should have a readable Indonesian gloss');
assert.equal(maunProfile?.meaningSource?.url, 'https://corpus.quran.com/qurandictionary.jsp?q=mEn');

const nataqProfile = getRootSemanticProfile('n-t-q', 'ن ت ق');
assert.equal(nataqProfile?.meaningSource?.name, 'Quranic Arabic Corpus', 'Root ن ت ق must not inherit an unrelated unreviewed QBQ summary');
assert.equal(nataqProfile?.meaningSource?.url, 'https://corpus.quran.com/qurandictionary.jsp?q=ntq');
assert.ok(nataqProfile?.coreMeaningEnglish?.includes('We raised'), 'The single Quranic form should use the QAC gloss “We raised”');
assert.ok(nataqProfile?.coreMeaning.includes('Kami mengangkat'), 'Indonesian should translate the cited Quranic form gloss');

const muhayminProfile = getRootSemanticProfile('h-m-n', 'ه م ن');
assert.equal(muhayminProfile?.meaningSource?.name, 'Quranic Arabic Corpus');
assert.equal(muhayminProfile?.meaningSource?.url, 'https://corpus.quran.com/qurandictionary.jsp?q=hmn');
assert.ok(muhayminProfile?.coreMeaningEnglish?.includes('a guardian'), 'Root ه م ن should use the two contextual QAC glosses');
assert.ok(muhayminProfile?.coreMeaning.includes('penjaga'), 'Root ه م ن should have a sourced Indonesian form gloss');

const muhtieenProfile = getRootSemanticProfile('h-T-E', 'ه ط ع');
assert.equal(muhtieenProfile?.meaningSource?.name, 'Quranic Arabic Corpus');
assert.equal(muhtieenProfile?.meaningSource?.url, 'https://corpus.quran.com/qurandictionary.jsp?q=hTE');
assert.ok(muhtieenProfile?.coreMeaningEnglish?.includes('Racing ahead'), 'Root ه ط ع should use QAC’s contextual form glosses');
assert.ok(muhtieenProfile?.coreMeaning.includes('bergegas'), 'Root ه ط ع should have a sourced Indonesian form gloss');
assert.ok(muhtieenProfile?.classicalArabicExcerpt?.includes('هطع الرجل'), 'The Al-Mufradat Arabic excerpt must remain separate from the QAC gloss');

for (const root of [
  { id: 'm-r-A', arabic: 'م ر أ', url: 'https://corpus.quran.com/qurandictionary.jsp?q=mrA', expected: /perempuan|istri|laki-laki|orang/i },
  { id: 'h-A-t', arabic: 'ه أ ت', url: 'https://corpus.quran.com/qurandictionary.jsp?q=hAt', expected: /bawa|kemukakan/i },
  { id: 'd-s-w', arabic: 'د س و', url: 'https://corpus.quran.com/qurandictionary.jsp?q=dsw', expected: /mengubur/i },
]) {
  const profile = getRootSemanticProfile(root.id, root.arabic);
  assert.ok(profile?.coreMeaningEnglish, `Root ${root.id} should use a cited Quranic Arabic Corpus gloss`);
  assert.match(profile?.coreMeaning || '', root.expected, `Root ${root.id} should have a clear Indonesian summary`);
  assert.equal(profile?.meaningSource?.url, root.url, `Root ${root.id} should link to its exact corpus entry`);
  const rootDetail = getCanonicalRootDetail(root.id, { includeOccurrences: false });
  assert.equal(rootDetail?.rootArabic, root.arabic, `Root ${root.id} should display the Arabic spelling used by its corpus source`);
  assert.equal(rootDetail?.coreMeaning, profile?.coreMeaning, `Root ${root.id} should render the same sourced Indonesian summary`);
  assert.equal(rootDetail?.meaningSource?.url, root.url, `Root ${root.id} should preserve its source link in root detail`);
}

assert.equal(getQbqRootEntry('ا ل ه')?.meaningEn.startsWith('Allah ('), true, 'Alif in the corpus root should match the hamza-on-alif spelling in the sourced QBQ gloss');

let checkedEnglishGlosses = 0;
let rootsWithSourcedEntry = 0;
for (const root of ROOT_DATABASE) {
  const profile = getRootSemanticProfile(root.id, root.rootArabic);
  if (profile?.coreMeaningEnglish || profile?.coreMeaning || profile?.classicalArabicExcerpt) rootsWithSourcedEntry++;
  else assert.fail(`Root ${root.id} has no lexical source entry`);
  if (!profile?.coreMeaningEnglish) continue;
  checkedEnglishGlosses++;
  assert.notEqual(profile.coreMeaning, profile.coreMeaningEnglish, `Root ${root.id} must not place its English gloss in the Indonesian field`);
  assert.ok(!profile.meaningsIndonesian.includes(profile.coreMeaningEnglish), `Root ${root.id} must not label its English gloss as Indonesian`);
}
assert.equal(checkedEnglishGlosses, ROOT_DATABASE.length, 'Every indexed Quranic root should have a sourced English gloss');
assert.equal(rootsWithSourcedEntry, ROOT_DATABASE.length, 'Every indexed Quranic root must have at least one source-backed lexical entry');

console.log(`Passed: ${rootsWithoutIndexedDefinition.length} roots have no filler; all ${rootsWithSourcedEntry} roots have a lexical source entry; ${checkedEnglishGlosses} English glosses stay out of Indonesian fields.`);
