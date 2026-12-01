import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import sqlite3 from 'better-sqlite3';
import { parseQuranEncSnapshot } from '../../lib/offline/quranenc-snapshot';

const SOURCE_LIST_URL = 'https://quranenc.com/api/v1/translations/list';
const TERMS_URL = 'https://quranenc.com/en/home/about/conditions';
const DESTINATION = path.resolve('public/data/offline');

interface QuranEncMetadata {
  key?: unknown;
  title?: unknown;
  version?: unknown;
  description?: unknown;
  last_update?: unknown;
  database_uncompressed_url?: unknown;
}

async function fetchJson(url: string): Promise<unknown> {
  const response = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error(`QuranEnc request failed with HTTP ${response.status}.`);
  return response.json();
}

async function rebuildSnapshot(
  language: 'id' | 'en',
  key: 'indonesian_affairs' | 'english_saheeh',
  resourceId: 1 | 2,
  outputName: string,
): Promise<{ key: string; version: string; lastUpdate: number; sourceFileSha256: string }> {
  const catalog = await fetchJson(`${SOURCE_LIST_URL}/${language}?localization=en`) as { translations?: QuranEncMetadata[] };
  const metadata = catalog.translations?.find((item) => item.key === key);
  if (typeof metadata?.title !== 'string' || typeof metadata.version !== 'string'
    || typeof metadata.description !== 'string'
    || !Number.isInteger(metadata.last_update) || typeof metadata.database_uncompressed_url !== 'string') {
    throw new Error(`QuranEnc did not publish complete metadata for ${key}.`);
  }

  const response = await fetch(metadata.database_uncompressed_url);
  if (!response.ok) throw new Error(`QuranEnc database download failed with HTTP ${response.status}.`);
  const databaseBytes = Buffer.from(await response.arrayBuffer());
  const temporaryDirectory = await mkdtemp(path.join(os.tmpdir(), 'qurabic-quranenc-'));
  const databasePath = path.join(temporaryDirectory, `${key}.sqlite`);
  try {
    await writeFile(databasePath, databaseBytes);
    const database = sqlite3(databasePath, { readonly: true, fileMustExist: true });
    let translations: Array<Record<string, unknown>>;
    try {
      translations = database.prepare(
        'SELECT id, sura, aya, translation, footnotes FROM translations ORDER BY sura, aya',
      ).all() as Array<Record<string, unknown>>;
    } finally {
      database.close();
    }

    const snapshot = {
      source: {
        key,
        title: metadata.title,
        description: metadata.description,
        version: metadata.version,
        last_update: metadata.last_update,
        terms_url: TERMS_URL,
      },
      sourceFileSha256: createHash('sha256').update(databaseBytes).digest('hex'),
      translations: translations.map((row) => ({
        id: String(row.id),
        sura: String(row.sura),
        aya: String(row.aya),
        translation: row.translation,
        footnotes: row.footnotes,
      })),
    };
    parseQuranEncSnapshot(snapshot, key, resourceId);
    await mkdir(DESTINATION, { recursive: true });
    const target = path.join(DESTINATION, outputName);
    await writeFile(target, JSON.stringify(snapshot));
    const { size } = await stat(target);
    process.stdout.write(`${key} ${metadata.version}: 6,236 ayahs; ${size.toLocaleString('en-US')} bytes; ${snapshot.sourceFileSha256}\n`);
    return { key, version: metadata.version, lastUpdate: Number(metadata.last_update), sourceFileSha256: snapshot.sourceFileSha256 };
  } finally {
    await rm(temporaryDirectory, { recursive: true, force: true });
  }
}

async function main() {
  const indonesian = await rebuildSnapshot('id', 'indonesian_affairs', 1, 'quranenc-indonesian-kemenag-v1.json');
  const english = await rebuildSnapshot('en', 'english_saheeh', 2, 'quranenc-english-saheeh-v1.json');
  const tanzil = await readFile(path.join(DESTINATION, 'tanzil-uthmani-v1.1.txt'));
  const manifest = {
    schemaVersion: 1,
    arabic: {
      version: '1.1',
      sourceFileSha256: createHash('sha256').update(tanzil).digest('hex'),
    },
    indonesian,
    english,
  };
  await writeFile(path.join(DESTINATION, 'manifest.json'), JSON.stringify(manifest));
}

main().catch((error: unknown) => {
  process.stderr.write(`${error instanceof Error ? error.message : 'Could not rebuild QuranEnc snapshots.'}\n`);
  process.exitCode = 1;
});
