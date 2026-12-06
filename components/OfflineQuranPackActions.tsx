'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Download, Loader2, RefreshCw, Trash2, X } from 'lucide-react';
import { useLanguage } from '@/lib/context/LanguageContext';
import { syncOfflineQuranContent, withOfflineQuranLock } from '@/lib/offline/quran-content-sync';
import { syncLicensedOfflineQuranPack } from '@/lib/offline/licensed-quran-pack';
import type { OfflineSyncProgress } from '@/lib/offline/quran-content-sync';
import { deleteOfflineQuranPackage, getOfflineQuranPackage } from '@/lib/offline/quran-content-store';
import type { OfflineQuranPackage } from '@/lib/offline/quran-content-store';

const READER_SHELL_CACHE_PREFIX = 'qurabic-reader-shell-';
const READER_RUNTIME_CACHE_PREFIX = 'qurabic-static-runtime-';

async function isOfflineReaderShellReady(): Promise<boolean> {
  if (typeof window === 'undefined' || !('caches' in window) || !('serviceWorker' in navigator)) return false;
  try {
    const registration = await navigator.serviceWorker.getRegistration();
    if (!registration?.active) return false;
    const cacheNames = await window.caches.keys();
    const shellCacheName = cacheNames.find((name) => name.startsWith(READER_SHELL_CACHE_PREFIX));
    if (!shellCacheName) return false;
    const cache = await window.caches.open(shellCacheName);
    const runtimeCacheName = cacheNames.find((name) => name.startsWith(READER_RUNTIME_CACHE_PREFIX));
    const runtimeCache = runtimeCacheName
      ? await window.caches.open(runtimeCacheName)
      : null;
    const reader = await cache.match(new URL('/baca', window.location.origin).toString());
    if (!reader) return false;
    const html = await reader.text();
    const assets = [...new Set([...html.matchAll(/(?:src|href)=["']([^"']*\/_next\/static\/[^"']+)["']/g)]
      .map((match) => new URL(match[1], window.location.origin).toString()))];
    if (assets.length === 0) return false;
    const cachedAssets = await Promise.all(assets.map(async (asset) => (
      await cache.match(asset) || await runtimeCache?.match(asset)
    )));
    return cachedAssets.every((response) => Boolean(response));
  } catch {
    return false;
  }
}

function syncErrorMessage(
  error: unknown,
  t: (id: string, en: string) => string,
  hasSavedPack: boolean,
  savedPackIsConsistent = true,
): string {
  const message = error instanceof Error ? error.message : '';
  if (message.includes('not configured')) {
    return t('Sinkronisasi offline belum diaktifkan pada server aplikasi.', 'Offline sync is not enabled on the app server.');
  }
  if (message.includes('server rate protection')) {
    return t('Unduhan diblokir sampai pelindung laju server disetel.', 'Downloads are blocked until server rate protection is configured.');
  }
  if (message.includes('rate limited')) {
    return t('Server sedang membatasi unduhan. Coba lagi sebentar.', 'The server is limiting downloads. Please try again shortly.');
  }
  if (message.includes('Connect to the internet')) {
    return t('Hubungkan perangkat ke internet untuk mengunduh atau memperbarui paket.', 'Connect to the internet to download or update the pack.');
  }
  if (message.includes('busy in another Qurabic tab')) {
    return t('Penyimpanan sedang dipakai tab Qurabic lain. Tunggu sebentar, lalu coba lagi.', 'Another Qurabic tab is using storage. Wait a moment, then try again.');
  }
  if (message.includes('storage is already busy')) {
    return t('Penyimpanan sedang dipakai. Tunggu sebentar, lalu coba lagi.', 'Storage is busy. Wait a moment, then try again.');
  }
  if (message.includes('storage')) {
    return t('Penyimpanan perangkat tidak dapat digunakan. Periksa ruang yang tersedia.', 'Device storage is unavailable. Check the available space.');
  }
  if (message.includes('incomplete')) {
    return hasSavedPack && !savedPackIsConsistent
      ? t('Sumber belum mengirim perubahan lengkap. Data tetap tersimpan, tetapi selesaikan sinkronisasi sebelum membaca offline.', 'The source did not return all updates. Stored data remains, but finish syncing before reading offline.')
      : t('Sumber tidak mengirim paket lengkap. Paket baru tidak ditandai tersimpan.', 'The source did not return a complete pack. No new pack was marked as saved.');
  }
  return hasSavedPack
    ? savedPackIsConsistent
      ? t('Pembaruan belum selesai. Paket offline yang tersimpan tetap ada; coba sinkronkan lagi saat online.', 'The update did not finish. Your saved offline pack is still present; sync again when online.')
      : t('Paket tersimpan, tetapi perubahan belum lengkap. Selesaikan sinkronisasi sebelum membaca offline.', 'The saved pack has incomplete updates. Finish syncing before reading offline.')
    : t('Paket belum berhasil diunduh. Tidak ada paket yang ditandai tersimpan.', 'The pack could not be downloaded. No pack was marked as saved.');
}

export default function OfflineQuranPackActions() {
  const { language, t } = useLanguage();
  const [offlinePackage, setOfflinePackage] = useState<OfflineQuranPackage | null>(null);
  const [readerShellReady, setReaderShellReady] = useState<boolean | null>(null);
  const [checking, setChecking] = useState(true);
  const [progress, setProgress] = useState<OfflineSyncProgress | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const controllerRef = useRef<AbortController | null>(null);

  const refreshPackageState = useCallback(async () => {
    try {
      setOfflinePackage((await getOfflineQuranPackage()) || null);
    } catch {
      setError(t('Penyimpanan offline tidak dapat dibaca.', 'Offline storage could not be read.'));
    } finally {
      setChecking(false);
    }
  }, [t]);

  const refreshReaderShellState = useCallback(async (waitForWorker = false) => {
    let timeout: number | undefined;
    if (waitForWorker && 'serviceWorker' in navigator && !navigator.serviceWorker.controller) {
      await Promise.race([
        navigator.serviceWorker.ready.then(() => undefined).catch(() => undefined),
        new Promise<void>((resolve) => { timeout = window.setTimeout(resolve, 3_000); }),
      ]);
      if (timeout !== undefined) window.clearTimeout(timeout);
    }
    setReaderShellReady(await isOfflineReaderShellReady());
  }, []);

  const refreshStalePackage = useCallback(async () => {
    if (controllerRef.current || !navigator.onLine || document.visibilityState !== 'visible') return;
    const controller = new AbortController();
    controllerRef.current = controller;
    setError('');
    let savedPackage: OfflineQuranPackage | undefined;
    try {
      savedPackage = await getOfflineQuranPackage();
      if (!savedPackage || controller.signal.aborted) return;
      const result = savedPackage.provider === 'tanzil-quranenc'
        ? await syncLicensedOfflineQuranPack(setProgress, controller.signal, false)
        : await syncOfflineQuranContent(false, setProgress, controller.signal);
      if (result.status === 'updated') {
        setNotice(t('Paket offline diperbarui.', 'Offline pack updated.'));
      }
    } catch (caught) {
      if (!controller.signal.aborted) {
        setError(syncErrorMessage(caught, t, true, savedPackage?.isConsistent !== false));
      }
    } finally {
      if (controllerRef.current === controller) {
        controllerRef.current = null;
        setProgress(null);
        await refreshPackageState();
      }
    }
  }, [refreshPackageState, t]);

  useEffect(() => {
    void refreshPackageState();
    void refreshStalePackage();
    void refreshReaderShellState(true);
    const refreshWhenControlled = () => { void refreshReaderShellState(); };
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('controllerchange', refreshWhenControlled);
      void navigator.serviceWorker.ready.then(refreshWhenControlled).catch(() => undefined);
    }
    const refreshWhenVisible = () => {
      if (document.visibilityState === 'visible') void refreshStalePackage();
    };
    const refreshInterval = window.setInterval(refreshStalePackage, 12 * 60 * 60 * 1000);
    window.addEventListener('online', refreshStalePackage);
    document.addEventListener('visibilitychange', refreshWhenVisible);
    return () => {
      window.clearInterval(refreshInterval);
      window.removeEventListener('online', refreshStalePackage);
      document.removeEventListener('visibilitychange', refreshWhenVisible);
      if ('serviceWorker' in navigator) navigator.serviceWorker.removeEventListener('controllerchange', refreshWhenControlled);
    };
  }, [refreshPackageState, refreshReaderShellState, refreshStalePackage]);
  useEffect(() => () => controllerRef.current?.abort(), []);

  const startSync = async () => {
    if (controllerRef.current) return;
    const controller = new AbortController();
    controllerRef.current = controller;
    setError('');
    setNotice('');
    setProgress({ phase: 'sync', page: 1 });

    try {
      let persistentStorage = false;
      try {
        persistentStorage = await navigator.storage?.persist?.() || false;
      } catch {
        persistentStorage = false;
      }
      let usedLicensedSources = false;
      try {
        await syncOfflineQuranContent(true, setProgress, controller.signal);
      } catch (syncError) {
        const safeStaticFallback = syncError instanceof Error
          && (syncError.message.includes('not configured') || syncError.message.includes('server rate protection'));
        if (controller.signal.aborted || !safeStaticFallback) throw syncError;
        usedLicensedSources = true;
        await withOfflineQuranLock(() => syncLicensedOfflineQuranPack(setProgress, controller.signal));
      }
      await refreshPackageState();
      await refreshReaderShellState();
      setNotice(usedLicensedSources
        ? t('Teks dan terjemahan lengkap tersimpan. Sumber: Tanzil 1.1, Kemenag 1.0.1, Noor International Center 1.1.2. Audio dan bedah kata perlu diunduh atau koneksi terpisah.', 'The complete text and translations are saved. Sources: Tanzil 1.1, Kemenag 1.0.1, Noor International Center 1.1.2. Audio and word study need a separate download or connection.')
        : persistentStorage
          ? t('Teks, dua terjemahan, dan arti kata per kata tersimpan di perangkat.', 'Quran text, both translations, and word-by-word meanings are saved on this device.')
          : t('Teks, terjemahan, dan arti kata per kata tersimpan. Sistem dapat mengelola ulang penyimpanan saat ruang sangat terbatas.', 'Text, translations, and word-by-word meanings are saved. The system may reclaim storage when space is critically low.'));
    } catch (caught) {
      if (controller.signal.aborted) {
        setNotice(offlinePackage
          ? t('Pembaruan dihentikan. Paket offline tetap ada; selesaikan sinkronisasi sebelum mengandalkannya.', 'Update stopped. The offline pack is still present; finish syncing before relying on it.')
          : t('Proses dihentikan. Data unduhan yang belum lengkap sudah dibersihkan.', 'Download stopped. Incomplete downloaded data was removed.'));
      } else {
        setError(syncErrorMessage(caught, t, Boolean(offlinePackage), offlinePackage?.isConsistent !== false));
      }
    } finally {
      controllerRef.current = null;
      setProgress(null);
      await refreshPackageState();
    }
  };

  const deletePack = async () => {
    const approved = window.confirm(t(
      'Hapus teks dan dua terjemahan yang disimpan di perangkat ini?',
      'Remove the saved Quran text and both translations from this device?',
    ));
    if (!approved) return;
    setError('');
    setNotice('');
    try {
      await withOfflineQuranLock(() => deleteOfflineQuranPackage());
      setOfflinePackage(null);
      setNotice(t('Paket teks dan terjemahan dihapus dari perangkat.', 'The Quran text and translation pack was removed from this device.'));
    } catch {
      setError(t('Paket tidak dapat dihapus. Coba lagi.', 'The pack could not be removed. Try again.'));
    }
  };

  const progressLabel = progress?.phase === 'rate-limit'
    ? t('Menunggu batas permintaan sebelum mencoba lagi…', 'Waiting for the rate limit before retrying…')
    : progress?.phase === 'snapshot'
    ? progress.resourceGroup === 'quran_core'
      ? t('Menyimpan teks Al-Qur’an…', 'Saving Quran text…')
      : progress.resourceGroup?.startsWith('tanzil_text')
        ? t('Menyimpan teks Arab…', 'Saving Arabic text…')
      : progress.resourceGroup === 'recitations'
        ? t('Menyelaraskan audio qari…', 'Syncing recitation audio…')
        : progress.resourceGroup === 'word_by_word_translations'
          ? t('Menyimpan arti kata per kata…', 'Saving word-by-word meanings…')
        : t('Menyimpan terjemahan…', 'Saving translations…')
    : t(`Menyelaraskan halaman ${progress?.page || 1}…`, `Syncing page ${progress?.page || 1}…`);
  const savedAt = offlinePackage?.lastSuccessfulSyncAt
    ? new Intl.DateTimeFormat(language === 'id' ? 'id-ID' : 'en', { dateStyle: 'medium' }).format(new Date(offlinePackage.lastSuccessfulSyncAt))
    : '';
  const offlineWordStudySaved = offlinePackage?.provider !== 'tanzil-quranenc'
    && offlinePackage?.resourcesFilter.split(';').includes('word_by_word_translations:59,100');

  return (
    <section aria-labelledby="offline-quran-heading" className="space-y-3 border-t border-hairline pt-4">
      <div>
        <h3 id="offline-quran-heading" className="text-sm font-semibold text-ink-primary">
          {t('Baca tanpa internet', 'Read offline')}
        </h3>
        <p className="mt-1 text-sm leading-relaxed text-ink-secondary">
          {offlineWordStudySaved
            ? t('Paket mencakup semua 114 surah, terjemahan, dan arti kata per kata Indonesia serta English. Audio tilawah diunduh terpisah.', 'This pack includes all 114 surahs, translations, and Indonesian and English word-by-word meanings. Recitation audio is downloaded separately.')
            : t('Simpan teks Al-Qur’an dan terjemahan Indonesia Kemenag RI serta English dari Noor International Center melalui QuranEnc. Paket mencakup semua 114 surah; arti kata per kata ikut tersedia bila sinkronisasi resmi berhasil.', 'Save Quran text and the Kemenag RI Indonesian translation plus the English translation published by Noor International Center through QuranEnc. The pack includes all 114 surahs; word-by-word meanings are included when official sync succeeds.')}
        </p>
        <p className="mt-1 text-xs text-ink-mute">
          {t('Sumber: ', 'Sources: ')}
          {offlinePackage?.provider === 'tanzil-quranenc' ? (
            <>
              <a href={offlinePackage.sources?.arabic?.url || 'https://tanzil.net/docs/Text_License'} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-ink-primary">Tanzil {offlinePackage.sources?.arabic?.version || '1.1'}</a>
              {' · '}
              <a href={offlinePackage.sources?.indonesian?.url || 'https://quranenc.com/id/browse/indonesian_affairs'} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-ink-primary">Kemenag RI · QuranEnc {offlinePackage.sources?.indonesian?.version || ''}</a>
              {' · '}
              <a href={offlinePackage.sources?.english?.url || 'https://quranenc.com/en/browse/english_saheeh'} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-ink-primary">{offlinePackage.sources?.english?.name || 'Noor International Center'} · QuranEnc {offlinePackage.sources?.english?.version || ''}</a>
            </>
          ) : (
            <>
              <a href="https://api-docs.quran.com/docs/tutorials/content-sync/getting-started/" target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-ink-primary">Quran Foundation Content Sync</a>
              {' · Kemenag RI · Saheeh International'}
            </>
          )}
        </p>
        {offlinePackage?.provider === 'tanzil-quranenc' && (
          <p className="mt-1 text-xs text-ink-mute">
            {offlinePackage.sources?.arabic?.copyright || 'Tanzil Project · CC BY 3.0'}
            {' · '}
            <a href={offlinePackage.sources?.indonesian?.termsUrl || 'https://quranenc.com/en/home/about/conditions'} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-ink-primary">
              {t('Ketentuan QuranEnc', 'QuranEnc terms')}
            </a>
          </p>
        )}
      </div>

      {checking ? (
        <p role="status" className="text-sm text-ink-secondary">{t('Memeriksa penyimpanan…', 'Checking saved content…')}</p>
      ) : progress ? (
        <div className="flex min-h-11 items-center justify-between gap-3">
          <p role="status" aria-live="polite" className="flex items-center gap-2 text-sm text-ink-secondary">
            <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />{progressLabel}
          </p>
          <button type="button" onClick={() => controllerRef.current?.abort()} className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-control)] px-3 text-sm text-ink-secondary hover:bg-canvas-soft">
            <X className="h-4 w-4" aria-hidden="true" />{t('Hentikan', 'Stop')}
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void startSync()}
            className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-control)] bg-primary px-4 text-sm font-medium text-white hover:bg-primary-deep focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-50"
            disabled={checking}
          >
            {offlinePackage ? <RefreshCw className="h-4 w-4" aria-hidden="true" /> : <Download className="h-4 w-4" aria-hidden="true" />}
            {offlinePackage ? t('Perbarui paket', 'Update pack') : t('Simpan semua surah', 'Save all surahs')}
          </button>
          {offlinePackage && (
            <button type="button" onClick={() => void deletePack()} className="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-control)] px-3 text-sm text-ink-secondary hover:bg-canvas-soft hover:text-ink-primary">
              <Trash2 className="h-4 w-4" aria-hidden="true" />{t('Hapus', 'Remove')}
            </button>
          )}
        </div>
      )}

      {offlinePackage && offlinePackage.isConsistent === false && !progress && (
        <p role="status" className="text-sm leading-relaxed text-ink-secondary">
          {t('Data paket tetap tersimpan, tetapi pembaruan sebelumnya belum tuntas. Sambungkan internet dan selesaikan sinkronisasi sebelum mengandalkan paket offline.', 'Pack data is still stored, but the previous update did not finish. Connect to the internet and complete sync before relying on offline reading.')}
        </p>
      )}
      {offlinePackage && offlinePackage.isConsistent !== false && !progress && (
        <p className="flex items-center gap-2 text-sm text-ink-secondary">
          <Check className="h-4 w-4 text-primary" aria-hidden="true" />
          {t(`Tersimpan di perangkat · diperbarui ${savedAt}`, `Saved on this device · updated ${savedAt}`)}
        </p>
      )}
      {readerShellReady === false && !progress && (
        <p role="note" className="text-sm leading-relaxed text-ink-secondary">
          {t('Pembaca offline belum tersimpan lengkap. Muat ulang halaman baca saat online, lalu coba lagi.', 'The offline reader is not fully cached. Reload the reader while online, then try again.')}
        </p>
      )}
      {error && <p role="alert" className="text-sm leading-relaxed text-ink-secondary">{error}</p>}
      {notice && <p role="status" className="text-sm leading-relaxed text-ink-secondary">{notice}</p>}
    </section>
  );
}
