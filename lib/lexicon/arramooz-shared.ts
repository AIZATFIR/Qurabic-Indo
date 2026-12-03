import type { LaneRootLexicon } from './types';

export interface ArramoozForm {
  arabic: string;
  unvocalized?: string;
  pos: 'noun' | 'verb';
  wordType?: string;
  wazn?: string;
  definition?: string;
  laneEnglishDefinition?: string;
  laneSourceCitation?: string;
}

function normalizeArabicHeadword(value: string): string {
  return value
    // Preserve internal vowels and shadda so homographs with distinct
    // vocalization do not inherit each other's Lane senses.
    .replace(/[\u064B-\u0652\u0670]$/g, '')
    .replace(/[\u0640]/g, '')
    .replace(/[\u0622\u0623\u0625\u0671]/g, 'ا')
    .trim();
}

export function attachLaneEnglishDefinitions(
  forms: ArramoozForm[],
  laneRoot?: LaneRootLexicon | null
): ArramoozForm[] {
  if (!laneRoot) return forms;

  const definitions = new Map<string, string[]>();
  for (const entry of laneRoot.entries) {
    const key = normalizeArabicHeadword(entry.headwordArabic);
    const senses = entry.senses.map((sense) => sense.text.trim()).filter(Boolean);
    if (!key || senses.length === 0) continue;
    definitions.set(key, [...(definitions.get(key) || []), ...senses]);
  }

  return forms.map((form) => {
    const senses = definitions.get(normalizeArabicHeadword(form.arabic));
    if (!senses?.length) return form;
    return {
      ...form,
      laneEnglishDefinition: [...new Set(senses)].slice(0, 3).join('\n\n'),
      laneSourceCitation: laneRoot.sourceCitation,
    };
  });
}

export function filterOtherArabicForms(records: ArramoozForm[], quranicForms: string[]): ArramoozForm[] {
  const normalize = (value: string) => value
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[\u0622\u0623\u0625\u0671]/g, 'ا')
    .trim();
  const known = new Set(quranicForms.map(normalize));
  return records.filter((record) => record.arabic && !known.has(normalize(record.arabic)));
}
