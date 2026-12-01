import type { OfflineQuranPackage } from './quran-content-store';

export interface LicensedQuranSourceManifest {
  key: string;
  version: string;
  lastUpdate: number;
  sourceFileSha256: string;
}

export interface LicensedQuranManifest {
  schemaVersion: 1;
  arabic: { version: string; sourceFileSha256: string };
  indonesian: LicensedQuranSourceManifest;
  english: LicensedQuranSourceManifest;
}

function sourceIsValid(value: unknown): value is LicensedQuranSourceManifest {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const source = value as Record<string, unknown>;
  return typeof source.key === 'string'
    && typeof source.version === 'string'
    && Number.isInteger(source.lastUpdate)
    && typeof source.sourceFileSha256 === 'string'
    && /^[a-f0-9]{64}$/.test(source.sourceFileSha256);
}

export function parseLicensedQuranManifest(value: unknown): LicensedQuranManifest | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const manifest = value as Record<string, unknown>;
  if (manifest.schemaVersion !== 1) return null;
  const arabic = manifest.arabic;
  if (!arabic || typeof arabic !== 'object' || Array.isArray(arabic)) return null;
  const arabicSource = arabic as Record<string, unknown>;
  if (typeof arabicSource.version !== 'string'
    || typeof arabicSource.sourceFileSha256 !== 'string'
    || !/^[a-f0-9]{64}$/.test(arabicSource.sourceFileSha256)
    || !sourceIsValid(manifest.indonesian)
    || !sourceIsValid(manifest.english)) return null;
  const indonesian = manifest.indonesian as LicensedQuranSourceManifest;
  const english = manifest.english as LicensedQuranSourceManifest;
  if (indonesian.key !== 'indonesian_affairs' || english.key !== 'english_saheeh') return null;
  return {
    schemaVersion: 1,
    arabic: { version: arabicSource.version, sourceFileSha256: arabicSource.sourceFileSha256 },
    indonesian,
    english,
  };
}

/** Return true only when a complete saved pack exactly matches every published source version and file hash. */
export function isLicensedOfflinePackCurrent(
  savedPack: OfflineQuranPackage | undefined,
  manifest: LicensedQuranManifest,
): boolean {
  if (!savedPack || savedPack.provider !== 'tanzil-quranenc' || savedPack.isConsistent === false || manifest.schemaVersion !== 1) return false;
  const sources = savedPack.sources;
  return Boolean(
    sources?.arabic?.version === manifest.arabic.version
      && sources.arabic.sourceFileSha256 === manifest.arabic.sourceFileSha256
      && sources.indonesian?.key === manifest.indonesian.key
      && sources.indonesian.version === manifest.indonesian.version
      && sources.indonesian.lastUpdate === manifest.indonesian.lastUpdate
      && sources.indonesian.sourceFileSha256 === manifest.indonesian.sourceFileSha256
      && sources.english?.key === manifest.english.key
      && sources.english.version === manifest.english.version
      && sources.english.lastUpdate === manifest.english.lastUpdate
      && sources.english.sourceFileSha256 === manifest.english.sourceFileSha256,
  );
}
