import { createClient, type Client } from '@libsql/client';
import path from 'path';
import { formatMaqamGloss } from './maqam-gloss-format';

export interface MaqamLexicalGloss {
  lemma: string;
  gloss: string;
  pos: string;
  root?: string;
}

export interface MaqamRootFamilyLemma {
  lemma: string;
  pos: string;
  count: number;
  coordinate: string;
  gloss: string;
}

let client: Client | null = null;

function getClient(): Client {
  if (!client) {
    client = createClient({ url: `file:${path.join(process.cwd(), 'lib/data/maqam-glosses.sqlite')}` });
  }
  return client;
}

export async function getMaqamWordGlosses(locations: string[]): Promise<Record<string, MaqamLexicalGloss>> {
  const unique = [...new Set(locations.filter((location) => /^\d{1,3}:\d{1,3}:\d{1,3}$/.test(location)))];
  if (!unique.length) return {};
  const placeholders = unique.map(() => '?').join(',');
  const result = await getClient().execute({
    sql: `SELECT location, lemma, gloss, pos, root FROM glosses WHERE location IN (${placeholders})`,
    args: unique,
  });
  const glosses: Record<string, MaqamLexicalGloss> = {};
  for (const row of result.rows) {
    const location = String(row.location);
    glosses[location] = {
      lemma: String(row.lemma),
      gloss: String(row.gloss),
      pos: String(row.pos),
      ...(row.root ? { root: String(row.root) } : {}),
    };
  }
  return glosses;
}

export async function getMaqamRootFamily(rootArabic: string): Promise<MaqamRootFamilyLemma[]> {
  const root = rootArabic.replace(/[\s.]/g, '').split('').join('.');
  if (!/^[\u0600-\u06FF](?:\.[\u0600-\u06FF]){1,4}$/.test(root)) return [];
  const result = await getClient().execute({
    sql: 'SELECT location, lemma, pos, gloss FROM glosses WHERE root = ?',
    args: [root],
  });
  const orderedRows = result.rows.sort((a, b) => {
    const aLocation = String(a.location).split(':').map(Number);
    const bLocation = String(b.location).split(':').map(Number);
    return aLocation[0] - bLocation[0] || aLocation[1] - bLocation[1] || aLocation[2] - bLocation[2];
  });
  const family = new Map<string, MaqamRootFamilyLemma>();
  for (const row of orderedRows) {
    const lemma = String(row.lemma);
    const pos = String(row.pos);
    const key = `${pos}:${lemma}`;
    const existing = family.get(key);
    if (existing) {
      existing.count += 1;
    } else {
      family.set(key, {
        lemma,
        pos,
        count: 1,
        coordinate: String(row.location),
        gloss: formatMaqamGloss(String(row.gloss)),
      });
    }
  }
  return [...family.values()].sort((a, b) => b.count - a.count || a.lemma.localeCompare(b.lemma));
}
