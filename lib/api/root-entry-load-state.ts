export function getRootEntryLoadState<T>(uniqueAyahs: number, lexicon: T | null | undefined, occurrenceCount: number) {
  return {
    rootData: uniqueAyahs === 0 || lexicon == null,
    occurrences: occurrenceCount === 0,
  };
}
