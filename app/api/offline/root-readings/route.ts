import { getAllAlQuranRootReadings } from '@/lib/lexicon/al-quran-root-readings';

export const dynamic = 'force-static';

export function GET(): Response {
  return Response.json(getAllAlQuranRootReadings(), {
    headers: {
      'Cache-Control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800',
    },
  });
}
