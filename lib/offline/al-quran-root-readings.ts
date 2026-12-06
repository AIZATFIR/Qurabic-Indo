import type { OfflineRootReading } from '@/lib/lexicon/offline-root-readings';
import { buckwalterToArabic } from '@/lib/morphology/buckwalter';
import { stripArabicHarakat } from '@/lib/search/arabic-normalization';

let readingsPromise: Promise<OfflineRootReading[]> | null = null;

async function loadRootReadings(): Promise<OfflineRootReading[]> {
  if (!readingsPromise) {
    readingsPromise = fetch('/api/offline/root-readings', { cache: 'force-cache' })
      .then((response) => {
        if (!response.ok) throw new Error('Offline root readings are not available.');
        return response.json() as Promise<OfflineRootReading[]>;
      })
      .catch((error) => {
        readingsPromise = null;
        throw error;
      });
  }
  return readingsPromise;
}

function normalizeRoot(root: string): string {
  return stripArabicHarakat(root).replace(/\s+/g, '');
}

export async function getOfflineRootReading(root: string): Promise<OfflineRootReading | null> {
  const cleanRoot = root.trim();
  if (!cleanRoot) return null;
  const readings = await loadRootReadings();
  const slug = cleanRoot.replace(/-/g, '');
  const slugMatch = readings.find((reading) => reading.rootSlug.replace(/-/g, '') === slug);
  if (slugMatch) return slugMatch;
  const arabicRoot = /[\u0600-\u06ff]/.test(cleanRoot) ? cleanRoot : buckwalterToArabic(cleanRoot);
  const key = normalizeRoot(arabicRoot);
  if (!key) return null;
  return readings.find((reading) => normalizeRoot(reading.rootArabic) === key) || null;
}
