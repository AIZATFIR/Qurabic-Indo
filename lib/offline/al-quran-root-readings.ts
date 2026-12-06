import type { AlQuranReading } from '@/lib/lexicon/al-quran-root-readings';
import { buckwalterToArabic } from '@/lib/morphology/buckwalter';
import { stripArabicHarakat } from '@/lib/search/arabic-normalization';

let readingsPromise: Promise<AlQuranReading[]> | null = null;

async function loadRootReadings(): Promise<AlQuranReading[]> {
  if (!readingsPromise) {
    readingsPromise = fetch('/api/offline/root-readings', { cache: 'force-cache' })
      .then((response) => {
        if (!response.ok) throw new Error('Offline root readings are not available.');
        return response.json() as Promise<AlQuranReading[]>;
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

export async function getOfflineAlQuranRootReading(root: string): Promise<AlQuranReading | null> {
  const cleanRoot = root.trim().replace(/-/g, '');
  const arabicRoot = /[\u0600-\u06ff]/.test(cleanRoot) ? cleanRoot : buckwalterToArabic(cleanRoot);
  const key = normalizeRoot(arabicRoot);
  if (!key) return null;
  const readings = await loadRootReadings();
  return readings.find((reading) => reading.categorie === 'RACINE' && normalizeRoot(reading.racine) === key) || null;
}
