import type { LaneRootLexicon } from './types';

export interface ArramoozForm {
  arabic: string;
  unvocalized?: string;
  pos: 'noun' | 'verb';
  wordType?: string;
  wazn?: string;
  definition?: string;
  laneEnglishDefinitions?: { text: string; sourceCitation: string }[];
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

  const definitions = new Map<string, { text: string; sourceCitation: string }[]>();
  for (const entry of laneRoot.entries) {
    const key = normalizeArabicHeadword(entry.headwordArabic);
    if (!key) continue;
    const senses = entry.senses.flatMap((sense) => {
      const text = (sense.englishText || sense.text).trim();
      const reference = text.replace(/^[\s[(,:;]+/, '').toLowerCase();
      const crossReference = /^(?:see\b|inf\. n\. of\b|act\. part\. of\b|pass\. part\. of\b|and\s+↓)/.test(reference) ||
        /^(?:,\s*)?and its var\..*:\s*see\b/i.test(text.trim());
      if (!text || crossReference) return [];
      return [{
        text,
        sourceCitation: `Edward William Lane, An Arabic-English Lexicon · Book I, Part ${sense.citation.volume}, p. ${sense.citation.page}`,
      }];
    });
    if (senses.length === 0) continue;
    definitions.set(key, [...(definitions.get(key) || []), ...senses]);
  }

  return forms.map((form) => {
    const senses = definitions.get(normalizeArabicHeadword(form.arabic));
    if (!senses?.length) return form;
    const unique = [...new Map(senses.map((sense) => [`${sense.text}\0${sense.sourceCitation}`, sense])).values()];
    return {
      ...form,
      laneEnglishDefinitions: unique,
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
