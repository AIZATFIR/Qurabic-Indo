import { SURAH_LIST } from '@/lib/data/surah-list';
import type { StoredContentRow } from './quran-content-store';

export interface TanzilUthmaniVerse {
  verseKey: string;
  surah: number;
  ayah: number;
  text: string;
}

/** Parse the pinned Tanzil text file without changing any Quran text characters. */
export function parseTanzilUthmaniText(source: string): TanzilUthmaniVerse[] {
  const lines = source.split(/\r?\n/).filter((line) => line.trim() && !line.startsWith('#'));
  const expectedVerses = SURAH_LIST.reduce((total, surah) => total + surah.ayahsCount, 0);
  if (lines.length !== expectedVerses) {
    throw new Error(`Tanzil Uthmani source must contain ${expectedVerses.toLocaleString('en-US')} ayah rows.`);
  }

  const verses: TanzilUthmaniVerse[] = [];
  let lineIndex = 0;
  for (const surah of SURAH_LIST) {
    for (let ayah = 1; ayah <= surah.ayahsCount; ayah++) {
      const text = lines[lineIndex++];
      if (!text || text.includes('|') || text.trim() !== text) {
        throw new Error(`Tanzil Uthmani source has an invalid row at ${surah.number}:${ayah}.`);
      }
      verses.push({ verseKey: `${surah.number}:${ayah}`, surah: surah.number, ayah, text });
    }
  }
  return verses;
}

/** Keep each ayah verbatim and split only on its existing spaces for the reader's plain offline layout. */
export function buildTanzilTextRows(verses: TanzilUthmaniVerse[], updatedAt = new Date().toISOString()): StoredContentRow[] {
  const rows: StoredContentRow[] = [];
  for (const verse of verses) {
    const tokens = verse.text.split(' ');
    if (tokens.some((token) => !token) || tokens.join(' ') !== verse.text) {
      throw new Error(`Tanzil Uthmani ayah ${verse.verseKey} cannot be split without changing its text.`);
    }
    rows.push({
      resourceGroup: 'tanzil_text',
      resourceId: 1,
      recordType: 'verse',
      recordKey: `verse:${verse.verseKey}`,
      chapterId: verse.surah,
      data: { verse_key: verse.verseKey, verse_number: verse.ayah, text_uthmani: verse.text },
      updatedAt,
    });
    tokens.forEach((arabic, index) => rows.push({
      resourceGroup: 'tanzil_text',
      resourceId: 1,
      recordType: 'word',
      recordKey: `word:${verse.verseKey}:${index + 1}`,
      chapterId: verse.surah,
      data: { verse_key: verse.verseKey, position: index + 1, text_uthmani_tajweed: arabic, text_imlaei: arabic },
      updatedAt,
    }));
  }
  return rows;
}
