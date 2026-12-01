import { SURAH_LIST } from '@/lib/data/surah-list';
import type { StoredContentRow } from './quran-content-store';

export interface QuranEncSnapshotMetadata {
  key: string;
  title: string;
  description: string;
  version: string;
  lastUpdate: number;
  sourceFileSha256: string;
  termsUrl: string;
}

export interface QuranEncSnapshot {
  source: QuranEncSnapshotMetadata;
  rows: StoredContentRow[];
}

interface QuranEncRawSnapshot {
  source?: Record<string, unknown>;
  translations?: unknown;
}

const EXPECTED_AYAH_COUNT = SURAH_LIST.reduce((total, surah) => total + surah.ayahsCount, 0);
const SURAH_AYAH_COUNTS = new Map(SURAH_LIST.map((surah) => [surah.number, surah.ayahsCount]));

function requiredString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

/** Validate and map QuranEnc's published verse database while keeping its text and notes verbatim. */
export function parseQuranEncSnapshot(
  value: unknown,
  expectedKey: 'indonesian_affairs' | 'english_saheeh',
  resourceId: 1 | 2,
): QuranEncSnapshot {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('QuranEnc snapshot is incomplete.');
  }
  const input = value as QuranEncRawSnapshot;
  const source = input.source;
  const hash = (value as Record<string, unknown>).sourceFileSha256;
  if (!source || source.key !== expectedKey || !requiredString(source.title) || !requiredString(source.description)
    || !requiredString(source.version) || !Number.isInteger(source.last_update)
    || !requiredString(source.terms_url) || typeof hash !== 'string' || !/^[a-f0-9]{64}$/.test(hash)
    || !Array.isArray(input.translations)) {
    throw new Error('QuranEnc snapshot source key or version is invalid.');
  }
  if (input.translations.length !== EXPECTED_AYAH_COUNT) {
    throw new Error(`QuranEnc snapshot must contain ${EXPECTED_AYAH_COUNT.toLocaleString('en-US')} translations.`);
  }

  const seen = new Set<string>();
  const rows: StoredContentRow[] = [];
  for (const raw of input.translations) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      throw new Error('QuranEnc snapshot is incomplete.');
    }
    const item = raw as Record<string, unknown>;
    const surah = Number(item.sura);
    const ayah = Number(item.aya);
    const key = `${surah}:${ayah}`;
    if (!Number.isInteger(surah) || !Number.isInteger(ayah) || SURAH_AYAH_COUNTS.get(surah) === undefined
      || ayah < 1 || ayah > SURAH_AYAH_COUNTS.get(surah)! || seen.has(key)
      || !requiredString(item.translation) || typeof item.footnotes !== 'string') {
      throw new Error('QuranEnc snapshot is incomplete or contains duplicate or invalid ayahs.');
    }
    seen.add(key);
    rows.push({
      resourceGroup: 'quranenc_translations',
      resourceId,
      recordType: 'translation',
      recordKey: `translation:${key}`,
      chapterId: surah,
      data: {
        verse_key: key,
        text: item.translation,
        footnotes: item.footnotes,
        translation_key: expectedKey,
        translation_version: source.version,
      },
      updatedAt: new Date().toISOString(),
    });
  }
  if (seen.size !== EXPECTED_AYAH_COUNT) {
    throw new Error(`QuranEnc snapshot must cover all ${EXPECTED_AYAH_COUNT.toLocaleString('en-US')} ayahs.`);
  }

  return {
    source: {
      key: expectedKey,
      title: source.title as string,
      description: source.description as string,
      version: source.version as string,
      lastUpdate: source.last_update as number,
      sourceFileSha256: hash,
      termsUrl: source.terms_url as string,
    },
    rows,
  };
}
