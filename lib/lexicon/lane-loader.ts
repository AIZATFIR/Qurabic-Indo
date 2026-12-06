import { LaneRootLexicon, LaneEntryRecord, LexicalLookupResult } from './types';
import quranManifestData from './data/quran-manifest.json';
import { buckwalterToArabic, arabicToBuckwalter } from '../morphology/buckwalter';
import { createLaneManifestLookup } from './manifest-lookup';

declare const __non_webpack_require__: any;

const QURAN_MANIFEST: Record<string, string | null> = quranManifestData as Record<string, string | null>;
const CHUNK_CACHE: Map<string, LaneEntryRecord[]> = new Map();

function loadFullManifest(): Record<string, string> {
  try {
    const nodeReq = typeof __non_webpack_require__ === 'function'
      ? __non_webpack_require__
      : (globalThis as any).require || eval('require');
    const fs = nodeReq ? nodeReq('fs') : process.getBuiltinModule('fs');
    const path = nodeReq ? nodeReq('path') : process.getBuiltinModule('path');
    const candidates = [
      path.join(process.cwd(), 'lib', 'lexicon', 'data', 'manifest.json'),
      path.join(__dirname, 'data', 'manifest.json'),
      path.join(__dirname, '..', '..', 'lib', 'lexicon', 'data', 'manifest.json'),
      path.join(process.cwd(), '.next', 'server', 'lib', 'lexicon', 'data', 'manifest.json'),
    ];
    const manifestPath = candidates.find((candidate: string) => fs.existsSync(candidate));
    if (manifestPath) return JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as Record<string, string>;
  } catch (error) {
    console.warn('Could not load the full Lane manifest:', error);
  }
  return {};
}

const getManifestChunk = createLaneManifestLookup(QURAN_MANIFEST, loadFullManifest);

function normalizeArabicKey(text: string): string {
  if (!text) return '';
  let t = text.replace(/[\u0610-\u061A\u0640\u064B-\u065F\u0670\u06D6-\u06ED]/g, '');
  t = t.replace(/[أإآٱٲٳ]/g, 'ا');
  t = t.replace(/[ىئ]/g, 'ي');
  t = t.replace(/ة/g, 'ه');
  return t.trim();
}

function normalizeVocalizedArabicKey(text: string): string {
  return text
    .replace(/[\u0610-\u061A\u0640\u06D6-\u06ED]/g, '')
    .normalize('NFC')
    .trim();
}

function loadChunk(chunkFilename: string): LaneEntryRecord[] | null {
  if (CHUNK_CACHE.has(chunkFilename)) {
    return CHUNK_CACHE.get(chunkFilename)!;
  }

  if (typeof window === 'undefined') {
    try {
      const getModule = (name: string) => {
        try {
          return Function('return require')()(name);
        } catch {
          try {
            return eval('require')(name);
          } catch {
            return null;
          }
        }
      };

      const fs = getModule('fs');
      const path = getModule('path');

      if (fs && path) {
        const candidatePaths = [
          path.join(process.cwd(), 'lib', 'lexicon', 'data', 'chunks', chunkFilename),
          path.join(__dirname, 'data', 'chunks', chunkFilename),
          path.join(__dirname, '..', '..', 'lib', 'lexicon', 'data', 'chunks', chunkFilename),
          path.join(process.cwd(), '.next', 'server', 'lib', 'lexicon', 'data', 'chunks', chunkFilename)
        ];

        for (const candidatePath of candidatePaths.flatMap((chunkPath: string) => [`${chunkPath}.gz`, chunkPath])) {
          if (fs.existsSync(candidatePath)) {
            const raw = fs.readFileSync(candidatePath);
            const payload = candidatePath.endsWith('.gz')
              ? getModule('zlib')?.gunzipSync(raw).toString('utf-8')
              : raw.toString('utf-8');
            if (!payload) continue;
            const parsed = JSON.parse(payload) as LaneEntryRecord[];
            CHUNK_CACHE.set(chunkFilename, parsed);
            return parsed;
          }
        }
      }
    } catch (err) {
      console.warn(`Could not load Lane chunk ${chunkFilename} on server:`, err);
    }
  }

  return null;
}

/**
 * Generates classical root key candidate variants (e.g. geminate ungeminated, weak letters)
 */
function getRootKeyVariants(rootBw: string): string[] {
  let clean = rootBw.trim().replace(/-/g, '');
  if (/[\u0600-\u06FF]/.test(clean)) {
    const fromAr = arabicToBuckwalter(clean.replace(/\s+/g, ''));
    if (fromAr && !/[\u0600-\u06FF]/.test(fromAr)) {
      clean = fromAr;
    }
  }

  const variants: string[] = [clean];

  // 1. Weak letter Alif Maqsura (QAC 'y' -> Lane 'Y')
  if (clean.endsWith('y')) {
    variants.push(clean.slice(0, -1) + 'Y');
    variants.push(clean.slice(0, -1) + 'w');
  }

  // Lane writes final hamzah explicitly for some roots that QAC romanizes with A.
  if (clean.endsWith('A')) variants.push(`${clean}'`);

  // 2. Geminate ungeminated (QAC 'Dmm' -> Lane 'Dm', 'gll' -> 'gl')
  if (clean.length === 3 && clean[1] === clean[2]) {
    variants.push(clean.slice(0, 2));
    // Lane indexes QAC Ayy as AY (e.g. āyah under اى).
    if (clean[2] === 'y') variants.push(`${clean[0]}Y`);
  }

  // Lane indexes the QAC hand root ydy under يد.
  if (clean === 'ydy') variants.push('yd');

  // Lane indexes many repeated-syllable quadriliterals under their two-letter base (e.g. zHzH → zH).
  if (clean.length === 4 && clean[0] === clean[2] && clean[1] === clean[3]) {
    variants.push(clean.slice(0, 2));
  }

  // 3. Hamza variants (QAC 'A' -> Lane 'A^')
  if (clean.includes('A')) {
    variants.push(clean.replace(/A/g, 'A^'));
  }

  return variants;
}

/**
 * Retrieves direct Lemma / Headword entry from Lane (supports particles, prepositions, and specific lemmas)
 */
export function getLaneLemmaRecord(
  lemmaBw?: string,
  lemmaArabic?: string,
  options?: { isParticle?: boolean; pos?: string; quranOnly?: boolean }
): LaneEntryRecord | null {
  if (!lemmaBw && !lemmaArabic) return null;

  const cleanAr = lemmaArabic ? lemmaArabic.replace(/[\u0610-\u061A\u0640\u064B-\u065F\u0670\u06D6-\u06ED]/g, '').trim() : '';
  const derivedLemmaVariants = lemmaArabic
    ? Array.from(new Set([arabicToBuckwalter(lemmaArabic), arabicToBuckwalter(cleanAr)].filter(Boolean)))
    : [];
  const lookupKeys: string[] = [];

  if (lemmaArabic) {
    const norm = normalizeArabicKey(lemmaArabic);
    if (norm) {
      lookupKeys.push(`lemma_norm:${norm}`);
      lookupKeys.push(`lemma_bare:${norm}`);
    }
    lookupKeys.push(`lemma_ar:${lemmaArabic}`);
  }

  if (lemmaBw) {
    const cleanBw = lemmaBw.replace(/[{`~]/g, '');
    lookupKeys.push(`lemma_bw:${lemmaBw}`);
    lookupKeys.push(`lemma_bw:${cleanBw}`);

    const arFromBw = buckwalterToArabic(lemmaBw);
    const normFromBw = normalizeArabicKey(arFromBw);
    if (normFromBw) {
      lookupKeys.push(`lemma_norm:${normFromBw}`);
      lookupKeys.push(`lemma_bare:${normFromBw}`);
    }
  } else if (lemmaArabic) {
    // Some QAC particles have no lemma Buckwalter value. Lane's manifest still
    // indexes these entries by Buckwalter. Preserve vowels first (e.g. وَ → wa)
    // so a particle does not collide with the standalone letter (و → w).
    for (const derivedLemmaBw of derivedLemmaVariants) {
      lookupKeys.push(`lemma_bw:${derivedLemmaBw}`);
      lookupKeys.push(`lemma_bw:${derivedLemmaBw.replace(/[\{`~]/g, '')}`);
    }
  }

  const queryHasShaddah = Boolean((lemmaArabic && lemmaArabic.includes('\u0651')) || (lemmaBw && lemmaBw.includes('~')));
  const queryHasHamzaBelow = lemmaArabic && lemmaArabic.includes('إ');
  const queryVocalized = lemmaArabic ? normalizeVocalizedArabicKey(lemmaArabic) : '';

  let bestEntry: LaneEntryRecord | null = null;
  let highestScore = -1;

  for (const k of lookupKeys) {
    const chunkFilename = getManifestChunk(k, options?.quranOnly);
    if (chunkFilename) {
      const chunk = loadChunk(chunkFilename);
      if (chunk) {
        for (const e of chunk) {
          const eNorm = normalizeArabicKey(e.headwordArabic);
          const bNorm = e.bareword ? normalizeArabicKey(e.bareword) : '';
          const targetNorm = lemmaArabic ? normalizeArabicKey(lemmaArabic) : (lemmaBw ? normalizeArabicKey(buckwalterToArabic(lemmaBw)) : '');

          if (targetNorm && eNorm !== targetNorm && bNorm !== targetNorm) continue;

          let score = 0;
          const eBare = e.bareword || e.headwordArabic.replace(/[\u0610-\u061A\u0640\u064B-\u065F\u0670\u06D6-\u06ED]/g, '').trim();
          const eHasShaddah = (e.headwordArabic && e.headwordArabic.includes('\u0651')) || (e.headwordBw && e.headwordBw.includes('~'));
          const headwordVocalized = normalizeVocalizedArabicKey(e.headwordArabic);
          if (options?.isParticle && !e.itype && queryVocalized && headwordVocalized === queryVocalized) {
            score += 100;
          }

          // 1. Shaddah agreement
          if (queryHasShaddah === eHasShaddah) {
            score += 40;
          } else if (options?.isParticle) {
            score -= 50; // Severe penalty: particles without shaddah must not match verbs/words with shaddah
          }

          // 2. Hamza orientation agreement (إ vs أ vs ا)
          if (cleanAr && eBare) {
            if (cleanAr === eBare) {
              score += 60;
            } else if (queryHasHamzaBelow && (eBare.startsWith('إ') || e.headwordBw?.startsWith('A_i') || e.headwordBw?.startsWith('<'))) {
              score += 40;
            } else if (queryHasHamzaBelow && (eBare.startsWith('أ') || e.headwordBw?.startsWith('A^') || e.headwordBw?.startsWith('>'))) {
              score -= 60; // Severe penalty: <in must never match A^an~a
            } else if (!queryHasHamzaBelow && (eBare.startsWith('أ') || e.headwordBw?.startsWith('A^'))) {
              score += 20;
            }
          }

          // 3. POS / Verb Form agreement
          if (options?.isParticle) {
            if (!e.itype) {
              score += 30; // Prepositions and particles have no verb itype
            } else {
              score -= 50; // Particles should not resolve to Form 1/2/etc. verbs
            }
          }

          // 4. Buckwalter match
          if (lemmaBw && e.headwordBw) {
            if (e.headwordBw === lemmaBw) {
              score += 50;
            } else if (e.headwordBw.replace(/[{`~]/g, '') === lemmaBw.replace(/[{`~]/g, '')) {
              score += 35;
            }
          } else if (e.headwordBw && derivedLemmaVariants.length > 0) {
            if (e.headwordBw === derivedLemmaVariants[0]) {
              score += 50;
            } else if (derivedLemmaVariants.slice(1).includes(e.headwordBw)) {
              score += 35;
            }
          }

          if (score > highestScore) {
            highestScore = score;
            bestEntry = e;
          }
        }
      }
    }
  }

  return highestScore >= 50 ? bestEntry : null;
}

/**
 * Retrieves the raw verified Lane Lexicon record for a given Buckwalter or Arabic root
 * @param rootBw Case-sensitive Buckwalter root identifier (e.g. "Ewn", "Sbr", "xlT", "ryb", "Dmm", "hdy") or Arabic root
 */
export function getLaneRootRecord(rootBw: string, quranOnly = false): LaneRootLexicon | null {
  if (!rootBw) return null;
  const candidates = getRootKeyVariants(rootBw);
  const requestedRootArabic = buckwalterToArabic(candidates[0]);
  const normalizedRequestedRootArabic = normalizeArabicKey(requestedRootArabic);

  for (const cand of candidates) {
    const candidateArabic = buckwalterToArabic(cand);
    const chunkFilename =
      getManifestChunk(`root_bw:${cand}`, quranOnly) ||
      getManifestChunk(`root_ar:${candidateArabic}`, quranOnly) ||
      getManifestChunk(`root_norm:${normalizeArabicKey(candidateArabic)}`, quranOnly);

    if (chunkFilename) {
      const chunk = loadChunk(chunkFilename);
      if (chunk) {
        const rootEntries = chunk.filter(e =>
          e.rootBw === cand ||
          candidates.includes(e.rootBw)
        );
        if (rootEntries.length > 0) {
          const first = rootEntries[0];
          const matchingRootBw = rootEntries.find(e => candidates.includes(e.rootBw))?.rootBw;
          return {
            rootArabic: first.rootArabic || buckwalterToArabic(rootBw),
            rootBw: /[\u0600-\u06FF]/.test(rootBw) ? matchingRootBw || rootBw : rootBw,
            volume: first.volume,
            page: first.page,
            entries: rootEntries,
            sourceCitation: `Edward William Lane, An Arabic-English Lexicon · Book I, Part ${first.volume}, p. ${first.page}`
          };
        }
      }
    }
  }

  const arabicChunkFilename =
    getManifestChunk(`root_ar:${requestedRootArabic}`, quranOnly) ||
    getManifestChunk(`root_norm:${normalizedRequestedRootArabic}`, quranOnly);
  if (arabicChunkFilename) {
    const chunk = loadChunk(arabicChunkFilename);
    const rootEntries = chunk?.filter(e =>
      e.rootArabic && normalizeArabicKey(e.rootArabic) === normalizedRequestedRootArabic
    ) || [];
    if (rootEntries.length > 0) {
      const first = rootEntries[0];
      return {
        rootArabic: first.rootArabic,
        rootBw: rootEntries.find(e => candidates.includes(e.rootBw))?.rootBw || rootBw,
        volume: first.volume,
        page: first.page,
        entries: rootEntries,
        sourceCitation: `Edward William Lane, An Arabic-English Lexicon · Book I, Part ${first.volume}, p. ${first.page}`
      };
    }
  }

  return null;
}

function normalizeVerbFormToNumber(verbForm?: string): string | null {
  if (!verbForm) return null;
  const upper = verbForm.toUpperCase().trim();
  if (upper.includes('VIII')) return '8';
  if (upper.includes('VII')) return '7';
  if (upper.includes('VI')) return '6';
  if (upper.includes('IV')) return '4';
  if (upper.includes('IX')) return '9';
  if (upper.includes('X')) return '10';
  if (upper.includes('V')) return '5';
  if (upper.includes('III')) return '3';
  if (upper.includes('II')) return '2';
  if (upper.includes('I')) return '1';

  const digits = verbForm.replace(/[^0-9]/g, '');
  return digits || null;
}

/**
 * Retrieves specific Lane lexical entry for a given root and lemma / verb form
 */
export function getLaneEntryForLemma(
  rootBw: string,
  lemmaBw?: string,
  verbForm?: string,
  pos?: string,
  quranOnly = false
): LaneEntryRecord | null {
  const rootRec = getLaneRootRecord(rootBw, quranOnly);
  if (!rootRec || !rootRec.entries || rootRec.entries.length === 0) return null;

  // 1. Try matching by verb form (itype) if verb
  const formNum = normalizeVerbFormToNumber(verbForm);
  if (formNum) {
    const matchByForm = rootRec.entries.find(e => e.itype === formNum);
    if (matchByForm) return matchByForm;
  }

  // 2. Try matching by exact lemma Buckwalter / Arabic
  if (lemmaBw) {
    const cleanLemma = lemmaBw.replace(/[{`~]/g, '');
    const matchByLemma = rootRec.entries.find(
      e => e.headwordBw === lemmaBw || e.headwordBw.replace(/[{`~]/g, '') === cleanLemma
    );
    if (matchByLemma) return matchByLemma;
  }

  // 3. Match primary Form 1 / Root Headword
  const form1 = rootRec.entries.find(e => e.itype === '1' || e.itype === 'I');
  if (form1) return form1;

  // 4. Default to first valid root entry with senses
  return rootRec.entries.find(e => e.senses && e.senses.length > 0) || rootRec.entries[0];
}

/**
 * High-level resolver: Resolves Lane definition for a given lemma/root combo with dual-layer fallback
 */
export async function resolveClassicalLexiconForLemma(
  lemmaBw?: string,
  rootBw?: string,
  verbForm?: string,
  lemmaArabic?: string
): Promise<LexicalLookupResult> {
  // Layer 1: Direct Lemma / Preposition / Particle Match
  const directMatch = getLaneLemmaRecord(lemmaBw, lemmaArabic);
  if (directMatch && directMatch.senses && directMatch.senses.length > 0) {
    return {
      hasLexicalData: true,
      source: "Lane's Arabic-English Lexicon",
      rootArabic: directMatch.rootArabic || (rootBw ? buckwalterToArabic(rootBw) : undefined),
      rootBw: directMatch.rootBw || rootBw,
      matchedLemmaArabic: directMatch.headwordArabic,
      matchedLemmaBw: directMatch.headwordBw,
      matchedForm: directMatch.itype ? `Form ${directMatch.itype}` : undefined,
      definition: directMatch.definition || directMatch.senses[0]?.text,
      sourceDefinition: directMatch.sourceDefinition,
      translationMethod: 'classical_source',
      isRootEntry: false,
      senses: directMatch.senses,
      volume: directMatch.volume,
      page: directMatch.page,
      sourceCitation: `Edward William Lane, An Arabic-English Lexicon · Book I, Part ${directMatch.volume}, p. ${directMatch.page}`
    };
  }

  // Layer 2: Root Hierarchy Match
  if (rootBw) {
    const rootRec = getLaneRootRecord(rootBw);
    const entry = rootRec ? getLaneEntryForLemma(rootBw, lemmaBw, verbForm) : null;

    if (rootRec && entry && entry.senses && entry.senses.length > 0) {
      return {
        hasLexicalData: true,
        source: "Lane's Arabic-English Lexicon",
        rootArabic: rootRec.rootArabic,
        rootBw: rootRec.rootBw,
        matchedLemmaArabic: entry.headwordArabic,
        matchedLemmaBw: entry.headwordBw,
        matchedForm: entry.itype ? `Form ${entry.itype}` : undefined,
        definition: entry.definition || entry.senses[0]?.text,
        sourceDefinition: entry.sourceDefinition,
        translationMethod: 'classical_source',
        isRootEntry: true,
        senses: entry.senses,
        volume: entry.volume,
        page: entry.page,
        sourceCitation: rootRec.sourceCitation
      };
    }
  }

  // Layer 3: Honest missing data state
  return {
    hasLexicalData: false,
    source: "Lane's Arabic-English Lexicon",
    rootArabic: rootBw ? buckwalterToArabic(rootBw) : undefined,
    rootBw,
    senses: [],
    sourceCitation: "Lane's Arabic-English Lexicon",
    message: 'Makna leksikal belum terindeks untuk entri ini'
  };
}
