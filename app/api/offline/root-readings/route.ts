import { getAllOfflineRootReadings } from '@/lib/lexicon/offline-root-readings';

export const dynamic = 'force-static';

export function GET(): Response {
  return Response.json(getAllOfflineRootReadings(), {
    headers: {
      'Cache-Control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800',
    },
  });
}
