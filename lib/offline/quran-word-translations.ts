export function attachOfflineWordTranslations<T extends { id: number; meaningIndo: string }>(
  words: T[],
  rows: Array<{ data: Record<string, unknown> }>,
): T[] {
  const meanings = new Map<number, string>();
  for (const row of rows) {
    const wordId = row.data.word_id;
    const text = row.data.text;
    if (typeof wordId === 'number' && Number.isInteger(wordId) && typeof text === 'string' && text.trim()) {
      meanings.set(wordId, text.trim());
    }
  }
  return words.map((word) => ({ ...word, meaningIndo: meanings.get(word.id) || word.meaningIndo }));
}

export function hasOfflineWordTranslationResource(resourcesFilter: string, resourceId: number): boolean {
  const filterEntry = resourcesFilter.split(';').find((entry) => entry.startsWith('word_by_word_translations:'));
  return filterEntry?.slice('word_by_word_translations:'.length).split(',').some((id) => Number(id) === resourceId) || false;
}

export function hasCompleteWordIdSet(wordIds: Set<number>, expectedCount: number): boolean {
  return wordIds.size === expectedCount && [...wordIds].every((id) => id >= 1 && id <= expectedCount);
}
