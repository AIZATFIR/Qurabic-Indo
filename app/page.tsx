import HomePageClient, { type FeaturedRootPreview } from './HomePageClient';
import { ROOT_DATABASE } from '@/lib/data/roots';
import type { RootCardData } from '@/components/RootCard';
import { transliterateRootArabic } from '@/lib/morphology/transliteration';

const STARTING_ROOT_IDS = ['S-l-w', 'S-b-r', 'E-l-m', 'r-H-m', 'k-t-b', 'q-w-l'];
const FEATURED_ROOT_ID = STARTING_ROOT_IDS[0];
const STARTING_ROOTS: RootCardData[] = STARTING_ROOT_IDS.flatMap((id) => {
  const root = ROOT_DATABASE.find((entry) => entry.id === id);
  return root ? [{
    id: root.id,
    rootArabic: root.rootArabic,
    rootLatin: root.rootLatin,
    totalOccurrences: root.totalOccurrences,
    verbsCount: root.verbsCount,
    nounsCount: root.nounsCount,
  }] : [];
});
const featuredRootRecord = ROOT_DATABASE.find((entry) => entry.id === FEATURED_ROOT_ID);
const FEATURED_ROOT: FeaturedRootPreview | null = featuredRootRecord ? {
  id: featuredRootRecord.id,
  rootArabic: featuredRootRecord.rootArabic,
  rootLatin: transliterateRootArabic(featuredRootRecord.rootArabic),
  totalOccurrences: featuredRootRecord.totalOccurrences,
  sampleForms: [...featuredRootRecord.nouns, ...featuredRootRecord.verbs]
    .sort((a, b) => b.frequency - a.frequency)
    .slice(0, 4)
    .map(({ id, arabic, frequency }) => ({ id, arabic, frequency })),
} : null;

// Vercel can retain prerendered home HTML between deployments. Revalidate it
// periodically so UI updates reach the production domain without stale markup.
export const revalidate = 60;

export default function HomePage() {
  return <HomePageClient startingRoots={STARTING_ROOTS} featuredRoot={FEATURED_ROOT} />;
}
