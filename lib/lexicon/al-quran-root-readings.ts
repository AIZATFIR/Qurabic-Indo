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
const rootReadings = readings.filter((reading) => reading.categorie === 'RACINE');

export function getAllAlQuranRootReadings(): AlQuranReading[] {
  return rootReadings;
}

export function searchAlQuranRootReadings(query: string, offset = 0, limit = 30): { items: AlQuranReading[]; total: number } {
  const safeOffset = Number.isFinite(offset) ? Math.max(0, Math.floor(offset)) : 0;
  const safeLimit = Number.isFinite(limit) ? Math.min(50, Math.max(1, Math.floor(limit))) : 30;
  const cleanQuery = query.trim().toLocaleLowerCase();
  const arabicQuery = /[\u0600-\u06ff]/.test(query);
  const matches = cleanQuery
    ? rootReadings.filter((reading) =>
        arabicQuery
          ? normalize(reading.racine) === normalize(query)
          : reading.definition_en
              .split(/\n\s*\*\*Uses\*\*/)[0]
              .replace(/<\/?mark>/g, '')
              .toLocaleLowerCase()
              .includes(cleanQuery),
      )
    : rootReadings;

  return { items: matches.slice(safeOffset, safeOffset + safeLimit), total: matches.length };
}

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
