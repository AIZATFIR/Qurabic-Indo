import type { Metadata } from 'next';
import { getCanonicalRootDetail } from '@/lib/morphology/canonical-service';
import { getQACRecordsByRoot } from '@/lib/morphology/qac-parser';
import { fetchLiveRoot } from '@/lib/api/quran-corpus-api';
import { notFound } from 'next/navigation';
import RootDetailView, { type RootLemmaSample } from '@/components/RootDetailView';
import { getQabasLemmaId } from '@/lib/lexicon/qabas-lemma-lookup';
import { getMaqamRootFamily } from '@/lib/lexicon/maqam';
import { getMaqamOnlyRoot } from '@/lib/data/maqam-only-roots';
import MaqamOnlyRootView from '@/components/MaqamOnlyRootView';
import { getLaneRootRecord } from '@/lib/lexicon/lane-loader';
import { getAlQuranRootReading } from '@/lib/lexicon/al-quran-root-readings';

export function generateStaticParams() {
  // Render root pages on demand via dynamicParams = true to eliminate build-time CPU/memory locks
  return [];
}

// QAC and MAQAM-only root entries are generated on demand.
export const dynamicParams = true;
export const dynamic = 'force-static';
// Root entries can be generated on demand and Vercel keeps ISR output across
// deployments, so periodically refresh cached HTML when the interface changes.
export const revalidate = 60;

interface PageProps {
  params: Promise<{
    slug: string;
  }>;
}

export async function generateMetadata({ params: paramsPromise }: PageProps): Promise<Metadata> {
  const params = await paramsPromise;
  const maqamOnlyRoot = getMaqamOnlyRoot(params.slug);
  if (maqamOnlyRoot) {
    return {
      title: `${maqamOnlyRoot.rootArabic} (${maqamOnlyRoot.rootLatin}) — MAQAM | Qurabic`,
      description: `MAQAM Quranic root family: ${maqamOnlyRoot.totalOccurrences} root-assigned occurrences. Forms and English stem glosses are shown with source attribution.`,
      alternates: { canonical: `/akar/${maqamOnlyRoot.id}` },
    };
  }
  let rootModel = getCanonicalRootDetail(params.slug, { includeOccurrences: false });
  if (!rootModel) {
    const liveRoot = await fetchLiveRoot(params.slug);
    if (liveRoot) {
      rootModel = getCanonicalRootDetail(liveRoot.id, { includeOccurrences: false });
    }
  }

  if (!rootModel) {
    return {
      title: `Akar Kata: ${params.slug} | Qurabic`,
      description: `Eksplorasi akar kata ${params.slug} dalam Al-Qur'an.`,
    };
  }

  const rootAr = rootModel.rootArabic || rootModel.rootArabicJoined || params.slug;
  const translit = rootModel.rootLatin || rootModel.id;
  const occ = rootModel.statistics.totalOccurrences;
  const lemmas = rootModel.statistics.uniqueLemmas;

  return {
    title: `${rootAr} (${translit}) — Bedah Akar Kata & Leksikon`,
    description: `Quran root ${rootAr} (${translit}): ${occ} QAC occurrences, ${lemmas} lemmas, contextual word translations and indexed Lane lexicon excerpts.`,
    alternates: {
      canonical: `/akar/${rootModel.id}`,
    },
    openGraph: {
      title: `${rootAr} (${translit}) — Bedah Akar Kata Al-Qur'an | Qurabic`,
      description: `Quran root ${rootAr}: ${occ} occurrences. QAC morphology, contextual word translations and indexed Lane lexicon excerpts.`,
    },
  };
}

export default async function RootDetailPage({ params: paramsPromise }: PageProps) {
  const params = await paramsPromise;
  const maqamOnlyRoot = getMaqamOnlyRoot(params.slug);
  if (maqamOnlyRoot) {
    const family = await getMaqamRootFamily(maqamOnlyRoot.rootArabic);
    const laneRoot = getLaneRootRecord(maqamOnlyRoot.rootArabic);
    const quranRootReading = getAlQuranRootReading(maqamOnlyRoot.rootArabic);
    return <MaqamOnlyRootView root={maqamOnlyRoot} family={family} laneRoot={laneRoot} quranRootReading={quranRootReading} />;
  }
  let rootModel = getCanonicalRootDetail(params.slug, { includeOccurrences: false });

  // Real-time Live API Fallback if root is not in static bundle
  if (!rootModel) {
    const liveRoot = await fetchLiveRoot(params.slug);
    if (liveRoot) {
      rootModel = getCanonicalRootDetail(liveRoot.id, { includeOccurrences: false });
    }
  }

  if (!rootModel) {
    notFound();
  }

  const lemmaSamples: Record<string, RootLemmaSample> = {};
  const records = getQACRecordsByRoot(rootModel.id.replace(/-/g, ''));
  for (const record of records) {
    if (!record.lemma) continue;
    const key = `${record.pos}:${record.lemma}`;
    const existing = lemmaSamples[key];
    if (existing?.meaningIndo || existing?.meaningEnglish) continue;
    const qabasLemmaId = getQabasLemmaId(record.wordLocationKey);
    const resolvedQabasLemmaId = qabasLemmaId || existing?.qabasLemmaId;
    const sample: RootLemmaSample = {
      coordinate: record.wordLocationKey,
      formArabic: record.formArabic,
      ...(record.verbForm ? { verbForm: record.verbForm } : {}),
      ...(resolvedQabasLemmaId ? { qabasLemmaId: resolvedQabasLemmaId } : {}),
    };
    if (!existing) lemmaSamples[key] = sample;
  }

  const maqamFamily = await getMaqamRootFamily(rootModel.rootArabic);
  return <RootDetailView root={rootModel} lemmaSamples={lemmaSamples} maqamFamily={maqamFamily} />;
}
