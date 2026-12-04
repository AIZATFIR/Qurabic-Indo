import { NextResponse } from 'next/server';
import { loadMp3QuranCatalog } from '@/lib/api/mp3quran-catalog';

export const revalidate = 21_600;

export async function GET() {
  try {
    const reciters = await loadMp3QuranCatalog();
    return NextResponse.json({ reciters }, {
      headers: { 'Cache-Control': 'public, max-age=3600, s-maxage=21600, stale-while-revalidate=86400' },
    });
  } catch {
    return NextResponse.json({ error: 'Reciter catalogue is temporarily unavailable.' }, {
      status: 502,
      headers: { 'Cache-Control': 'public, max-age=60, s-maxage=60' },
    });
  }
}
