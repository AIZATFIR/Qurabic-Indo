export interface ClassicalRootReading {
  rootArabic: string;
  excerptArabic: string;
  glossEnglish: string;
  glossIndonesian: string;
  translationDisclosureEnglish: string;
  translationDisclosureIndonesian: string;
  sourceName: string;
  sourceEdition: string;
  sourceUrl: string;
  license: string;
  licenseUrl: string;
}

const readings: Record<string, ClassicalRootReading> = {
  'w-j-l': {
    rootArabic: 'و ج ل',
    excerptArabic: 'الوجل: الفزع والخوف',
    glossEnglish: 'Fear; fright.',
    glossIndonesian: 'Rasa takut; gentar.',
    translationDisclosureEnglish: 'Qurabic’s brief AI-assisted translation of the Arabic excerpt; not reviewed by a scholar.',
    translationDisclosureIndonesian: 'Terjemahan ringkas Qurabic berbantuan AI dari kutipan Arab; belum ditinjau ahli.',
    sourceName: 'Lisān al-ʿArab · Ibn Manẓūr',
    sourceEdition: 'Dār Ṣādir edition · OpenITI extract, annotated by SP Loynes and reviewed by HRH; adapted by ByteFlowers',
    sourceUrl: 'https://lissan.byteflowers.com/root/%D9%88%D8%AC%D9%84',
    license: 'CC BY-NC-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-nc-sa/4.0/',
  },
};

export function getClassicalRootReading(rootId: string): ClassicalRootReading | null {
  const normalized = rootId.trim().replace(/-/g, '');
  return Object.entries(readings).find(([id]) => id.replace(/-/g, '') === normalized)?.[1] ?? null;
}
