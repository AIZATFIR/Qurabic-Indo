import SearchResultsView from '@/components/SearchResultsView';
import { searchRoots } from '@/lib/search/root-search';
import { Metadata } from 'next';

interface PageProps {
  searchParams: Promise<{
    q?: string;
  }>;
}

export async function generateMetadata({ searchParams: searchParamsPromise }: PageProps): Promise<Metadata> {
  const searchParams = await searchParamsPromise;
  const query = (searchParams.q || '').trim();
  return {
    title: query ? `Hasil Pencarian: "${query}" - Qurabic (Indo)` : 'Pencarian Korpus - Qurabic (Indo)',
    description: `Hasil pencarian akar kata, surah, dan morfologi Al-Qur'an untuk kata kunci "${query}".`,
  };
}

export default async function SearchResultsPage({ searchParams: searchParamsPromise }: PageProps) {
  const searchParams = await searchParamsPromise;
  const query = (searchParams.q || '').trim();
  const localResults = [...searchRoots(query)]
    .sort((a, b) => b.totalOccurrences - a.totalOccurrences);

  return <SearchResultsView query={query} localResults={localResults} />;
}
