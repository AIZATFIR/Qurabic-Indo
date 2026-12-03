import rawRoots from './maqam-only-roots.json';
import type { RootWord } from '@/lib/types/morphology';
import { transliterateRootArabic } from '@/lib/morphology/transliteration';

export interface MaqamOnlyRoot {
  id: string;
  rootArabic: string;
  rootArabicJoined: string;
  rootLatin: string;
  totalOccurrences: number;
  verbsCount: number;
  nounsCount: number;
}

export const MAQAM_ONLY_ROOTS: MaqamOnlyRoot[] = rawRoots.map((root) => ({
  ...root,
  rootLatin: transliterateRootArabic(root.rootArabic),
}));

export const MAQAM_ONLY_ROOTS_AS_SEARCH_RESULTS: RootWord[] = MAQAM_ONLY_ROOTS.map((root) => ({
  ...root,
  titleIndo: 'Akar MAQAM',
  titleEnglish: 'MAQAM root',
  meaningsIndonesian: [],
  etymologyNote: '',
  verbs: [],
  nouns: [],
  occurrences: [],
  tags: ['MAQAM', root.rootArabicJoined, root.rootLatin],
}));

export function getMaqamOnlyRoot(slug: string): MaqamOnlyRoot | undefined {
  return MAQAM_ONLY_ROOTS.find((root) => root.id === slug);
}
