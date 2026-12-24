import { SOURCES_REGISTRY } from '@/lib/data/sources';
import { ROOT_DATABASE } from '@/lib/data/roots';
import { getRootSemanticProfile } from '@/lib/data/root-semantics';
import { getAlQuranRootReading } from '@/lib/lexicon/al-quran-root-readings';
import { getLaneRootRecord } from '@/lib/lexicon/lane-loader';
import { getClassicalRootReading, type ClassicalRootReading } from '@/lib/lexicon/classical-root-readings';
import type { AlQuranReading } from '@/lib/lexicon/al-quran-root-readings';

export interface OfflineLaneEntry {
  headwordArabic: string;
  senses: Array<{ text: string; citation: string }>;
}

export interface OfflineRootReading {
  rootSlug: string;
  rootArabic: string;
  source: 'al-quran.fr' | 'Lane' | 'QAC';
  sourceUrl: string;
  textEnglish: string;
  textIndonesian?: string;
  noteEnglish?: string;
  noteIndonesian?: string;
  aiDisclosure?: boolean;
  citation?: string;
  alQuranReading?: AlQuranReading;
  laneEntries?: OfflineLaneEntry[];
  classicalReading?: ClassicalRootReading;
}

export function getAllOfflineRootReadings(): OfflineRootReading[] {
  return ROOT_DATABASE.map((root) => {
    const alQuranReading = getAlQuranRootReading(root.id);
    const classicalReading = getClassicalRootReading(root.id) || undefined;
    if (alQuranReading) {
      return {
        rootSlug: root.id,
        rootArabic: alQuranReading.racine,
        source: 'al-quran.fr',
        sourceUrl: SOURCES_REGISTRY.quranRootReading.url,
        textEnglish: alQuranReading.definition_en,
        aiDisclosure: true,
        alQuranReading,
        classicalReading,
      };
    }

    const laneRoot = getLaneRootRecord(root.id, true);
    if (laneRoot?.entries.length) {
      const laneEntries = laneRoot.entries.map((entry) => ({
        headwordArabic: entry.headwordArabic,
        senses: entry.senses.map((sense) => ({
          text: sense.englishText?.trim() || sense.text.trim(),
          citation: `Edward William Lane, An Arabic-English Lexicon · Book I, Part ${sense.citation.volume}, p. ${sense.citation.page}`,
        })).filter((sense) => sense.text),
      })).filter((entry) => entry.senses.length > 0);

      return {
        rootSlug: root.id,
        rootArabic: laneRoot.rootArabic,
        source: 'Lane',
        sourceUrl: SOURCES_REGISTRY.laneLexicon.url,
        textEnglish: laneEntries[0]?.senses[0]?.text || laneRoot.sourceCitation,
        citation: laneRoot.sourceCitation,
        laneEntries,
        classicalReading,
      };
    }

    const qacProfile = getRootSemanticProfile(root.id, root.rootArabic);
    if (qacProfile?.meaningSource?.id === 'qac' && qacProfile.coreMeaningEnglish) {
      return {
        rootSlug: root.id,
        rootArabic: qacProfile.rootArabicDisplay || root.rootArabic,
        source: 'QAC',
        sourceUrl: qacProfile.meaningSource.url,
        textEnglish: qacProfile.coreMeaningEnglish,
        textIndonesian: qacProfile.coreMeaning,
        noteEnglish: qacProfile.meaningSource.noteEnglish,
        noteIndonesian: qacProfile.meaningSource.noteIndonesian,
        classicalReading,
      };
    }

    throw new Error(`No sourced offline reading for QAC root ${root.id}`);
  });
}
