import readingsData from './data/al-quran-root-readings.json';
import { buckwalterToArabic } from '../morphology/buckwalter';
import { stripArabicHarakat } from '../search/arabic-normalization';

export interface AlQuranReading {
  racine: string;
  categorie: 'RACINE' | 'PARTICULE' | 'PRONOM' | 'ISM_ISHARA_MAWSUL' | 'NOM_PROPRE';
  occurrences: number;
  definition_en: string;
  definition_ar: string;
  rendus_en: string;
}

const readings = readingsData as AlQuranReading[];
const normalize = (text: string) => stripArabicHarakat(text).replace(/\s+/g, '');

export function getAlQuranRootReading(root: string): AlQuranReading | null {
  const cleanRoot = root.replace(/-/g, '');
  const arabicRoot = /[\u0600-\u06ff]/.test(cleanRoot) ? cleanRoot : buckwalterToArabic(cleanRoot);
  const key = normalize(arabicRoot);
  return readings.find((reading) => reading.categorie === 'RACINE' && normalize(reading.racine) === key) || null;
}

export function getAlQuranWordReadings(lemmaArabic: string): AlQuranReading[] {
  const key = normalize(lemmaArabic);
  return readings.filter((reading) =>
    reading.categorie !== 'RACINE' && normalize(reading.racine) === key,
  );
}
