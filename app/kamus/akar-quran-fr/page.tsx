import type { Metadata } from 'next';
import { searchAlQuranRootReadings } from '@/lib/lexicon/al-quran-root-readings';
import AlQuranRootReadingsBrowser from './AlQuranRootReadingsBrowser';

export const dynamic = 'force-dynamic';
const PAGE_SIZE = 30;

export const metadata: Metadata = {
  title: 'Quran root readings · al-Quran.fr | Qurabic',
  description: 'Browse attributed root readings from the published al-Quran.fr Edition 1.6 source.',
};

interface PageProps {
  searchParams: Promise<{ q?: string; offset?: string }>;
}

export default async function AlQuranRootReadingsPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const query = (params.q || '').trim().slice(0, 80);
  const requestedOffset = Number.parseInt(params.offset || '0', 10);
  const offset = Number.isFinite(requestedOffset) ? Math.max(0, requestedOffset) : 0;
  const result = searchAlQuranRootReadings(query, offset, PAGE_SIZE);
  const safeOffset = result.total > 0 ? Math.min(offset, Math.floor((result.total - 1) / PAGE_SIZE) * PAGE_SIZE) : 0;
  const page = safeOffset === offset ? result : searchAlQuranRootReadings(query, safeOffset, PAGE_SIZE);

  return <AlQuranRootReadingsBrowser
    query={query}
    offset={safeOffset}
    total={page.total}
    readings={page.items}
    pageSize={PAGE_SIZE}
  />;
}
