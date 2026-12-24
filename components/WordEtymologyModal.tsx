'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { X } from 'lucide-react';
import WordStudy from './WordStudy';
import { useLanguage } from '@/lib/context/LanguageContext';
import { useTheme } from '@/lib/context/ThemeContext';
import { WordStudyViewModel } from '@/lib/lexicon/types';
import type { OfflineRootReading } from '@/lib/lexicon/offline-root-readings';
import { getOfflineRootReading } from '@/lib/offline/al-quran-root-readings';
import { AlQuranReadingText } from '@/components/AlQuranReadingText';
import { LaneSourceNote, LaneSourceText } from '@/components/LaneSourceText';
import { useModalBackHandler } from '@/lib/hooks/useModalBackHandler';
import { getWordDetailUrl, loadWordDetail } from '@/lib/api/word-detail-client';

interface WordEtymologyModalProps {
  isOpen: boolean;
  onClose: () => void;
  wordArabic: string;
  transliteration?: string;
  meaningIndo?: string;
  posTag?: string;
  posDetail?: string;
  matchedRootSlug?: string;
  rootLetters?: string;
  audioUrl?: string;
  surahNumber?: number;
  ayahNumber?: number;
  wordIndex?: number;
  surahNameIndo?: string;
  ayahArabic?: string;
  ayahIndo?: string;
  entryMode?: 'quran' | 'dictionary';
}

export default function WordEtymologyModal({
  isOpen,
  onClose,
  wordArabic,
  transliteration,
  meaningIndo,
  posTag,
  posDetail,
  matchedRootSlug,
  rootLetters,
  surahNumber,
  ayahNumber,
  wordIndex,
  ayahArabic,
  ayahIndo,
  surahNameIndo,
  entryMode = 'quran',
}: WordEtymologyModalProps) {
  const { language, t } = useLanguage();
  const { layoutMode } = useTheme();
  const classic = layoutMode === 'classic';
  const [loadError, setLoadError] = useState(false);
  const [offlineRootReading, setOfflineRootReading] = useState<OfflineRootReading | null>(null);
  const [asyncStudy, setAsyncStudy] = useState<WordStudyViewModel | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  // Reset asyncStudy when wordArabic changes or modal closes
  useEffect(() => {
    setAsyncStudy(null);
    setLoadError(false);
    setOfflineRootReading(null);
  }, [isOpen, wordArabic]);

  // Fetch authoritative server-side WordStudy when modal opens
  useEffect(() => {
    if (!isOpen || !wordArabic) return;
    let isMounted = true;

    const locParam = (surahNumber && ayahNumber && wordIndex) ? `${surahNumber}:${ayahNumber}:${wordIndex}` : '';
    // A verse coordinate fully identifies a Quran word. Keeping the cache key
    // independent of interface language and verse text lets CDN responses be reused.
    const url = getWordDetailUrl({
      word: wordArabic,
      location: locParam || undefined,
      surahNumber,
      ayahNumber,
      wordIndex,
      meaningIndo,
      surahNameIndo,
      ayahArabic,
      ayahIndo,
    });
    const loadOfflineRootFallback = () => {
      if (entryMode !== 'quran' || !matchedRootSlug) return;
      void getOfflineRootReading(matchedRootSlug)
        .then((reading) => { if (isMounted) setOfflineRootReading(reading); })
        .catch(() => undefined);
    };
    if (entryMode === 'quran' && !navigator.onLine) {
      setLoadError(true);
      loadOfflineRootFallback();
      return () => { isMounted = false; };
    }
    loadWordDetail(url)
      .then(json => {
        const payload = (json.data?.study || json.study) as WordStudyViewModel | undefined;
        if (isMounted && payload) {
          setAsyncStudy(locParam ? {
            ...payload,
            context: {
              ...payload.context,
              surahNumber,
              ayahNumber,
              wordIndex,
              ayahArabic,
              ayahIndo,
              surahNameIndo,
            },
          } : payload);
        } else if (isMounted) {
          setLoadError(true);
          loadOfflineRootFallback();
        }
      })
      .catch(() => {
        if (isMounted) {
          setLoadError(true);
          loadOfflineRootFallback();
        }
      });

    return () => {
      isMounted = false;
    };
  }, [isOpen, wordArabic, matchedRootSlug, entryMode, surahNumber, ayahNumber, wordIndex, meaningIndo, surahNameIndo, ayahArabic, ayahIndo, retryCount]);

  // Mobile Back Button / Browser History Interception
  const { handleClose } = useModalBackHandler(isOpen, onClose, { modalName: 'word_study' });

  // Body scroll lock & ESC keyboard dismissal
  useEffect(() => {
    if (!isOpen) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, handleClose]);

  if (!isOpen) return null;


  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-ink-primary/60 backdrop-blur-md animate-fade-in font-sans"
      dir="ltr"
      onClick={handleClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="word-study-modal-title"
        data-lenis-prevent="true"
        onWheel={(e) => e.stopPropagation()}
        className={`relative w-full max-w-3xl lg:max-w-4xl max-h-[90vh] overflow-y-auto overscroll-contain bg-[var(--bg-surface)] text-[var(--color-ink-primary)] border border-hairline ${classic ? 'rounded-3xl' : 'rounded-none'} shadow-2xl p-5 sm:p-8 space-y-6 animate-scale-up font-sans text-left opacity-100`}
        dir="ltr"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Top Control Bar (Sticky with Glassmorphism) */}
        <div className={`sticky top-0 z-20 -mx-5 -mt-5 sm:-mx-8 sm:-mt-8 px-5 py-4 sm:px-8 sm:py-4.5 bg-[var(--bg-surface)]/90 backdrop-blur-md border-b border-hairline/80 flex items-center justify-between ${classic ? 'rounded-t-3xl' : 'rounded-none'} shadow-xs`}>
          <div className="flex items-center space-x-2.5">
              <span id="word-study-modal-title" className="text-xs font-bold uppercase tracking-wider text-primary flex items-center space-x-1.5">
              <span>{entryMode === 'dictionary' ? t('Bedah kata Arab', 'Arabic word study') : t('Bedah kata Al-Qur’an', 'Quran word study')}</span>
            </span>
            {surahNumber && ayahNumber && wordIndex ? (
              <span className="text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                {t('QS.', 'Qur’an')} {surahNumber}:{ayahNumber} (#{wordIndex})
              </span>
            ) : null}
          </div>
          <button
            onClick={handleClose}
            className="p-1.5 sm:px-3 sm:py-1.5 rounded-full hover:bg-canvas-soft text-ink-mute hover:text-ink-primary transition-all border border-hairline focus:outline-none focus-visible:ring-2 focus-visible:ring-primary flex items-center space-x-1"
            title={t('Tutup jendela (ESC)', 'Close window (ESC)')}
            aria-label={t('Tutup bedah kata', 'Close word study')}
          >
            <span className="text-xs font-semibold hidden sm:inline">{t('Tutup', 'Close')}</span>
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Main Word Study Card */}
        {asyncStudy ? <WordStudy study={asyncStudy} onClose={handleClose} isModalMode={true} /> : <div className="mx-auto max-w-2xl py-8 sm:py-12">
          <div className="text-center">
            <p className="font-arabic text-4xl sm:text-5xl leading-relaxed text-primary" dir="rtl">{wordArabic}</p>
            {transliteration && <p className="mt-1 text-sm text-ink-secondary">{transliteration}</p>}
          </div>

          {meaningIndo && <section className="mt-6 border-y border-hairline py-4" aria-label={t('Padanan kata dalam ayat', 'Word gloss in this verse')}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <h2 className="text-sm font-semibold text-ink-primary">{t('Padanan kata dalam ayat', 'Word gloss in this verse')}</h2>
              <span className="text-xs text-ink-mute">Quran.com · {t('terjemahan per kata', 'word by word')}</span>
            </div>
            <p className="mt-2 text-lg leading-relaxed text-ink-primary">{meaningIndo}</p>
          </section>}

          {rootLetters && matchedRootSlug && <section className="mt-5 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-hairline pb-4" aria-label={t('Akar Kata', 'Root')}>
            <div>
              <h2 className="text-sm font-semibold text-ink-primary">{t('Akar kata', 'Root')}</h2>
              <p className="mt-1 font-arabic text-2xl leading-relaxed text-primary" dir="rtl">{rootLetters}</p>
            </div>
            <div className="text-right text-xs text-ink-mute">
              <Link href={`/akar/${encodeURIComponent(matchedRootSlug)}`} className="font-medium text-primary underline-offset-2 hover:underline">{t('Indeks akar', 'Root index')}</Link>
              <p>{t('Morfologi · Quranic Arabic Corpus', 'Morphology · Quranic Arabic Corpus')}</p>
            </div>
          </section>}

          {offlineRootReading && <section className="mt-5 space-y-3 border-s-2 border-primary/40 ps-4 sm:ps-5" aria-labelledby="offline-root-reading-title">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h2 id="offline-root-reading-title" className="text-lg font-semibold text-ink-primary">{offlineRootReading.source === 'al-quran.fr'
                ? t('Pembacaan akar dalam Al-Qur’an', 'A Quran-based root reading')
                : offlineRootReading.source === 'Lane'
                  ? t('Entri kamus Lane', 'Lane dictionary entry')
                  : t('Glos bentuk dalam Quranic Arabic Corpus', 'Quranic Arabic Corpus word-form gloss')}</h2>
              <a href={offlineRootReading.sourceUrl} target="_blank" rel="noopener noreferrer" className="min-h-11 inline-flex items-center text-sm font-medium text-primary underline underline-offset-4">{offlineRootReading.source === 'QAC' ? 'Quranic Arabic Corpus' : offlineRootReading.source}</a>
            </div>
            {offlineRootReading.source === 'al-quran.fr' && offlineRootReading.alQuranReading && <>
              <AlQuranReadingText text={offlineRootReading.alQuranReading.definition_en.split(/\n\s*\*\*Uses\*\*/)[0]} />
              <p className="text-sm leading-relaxed text-ink-secondary">{t('Teks sumber berbahasa Inggris. Penerbit menyatakan AI membantu draf dan kritik; penulis manusia meninjau serta menetapkan tiap entri. Ini pembacaan pemakaian Al-Qur’an, bukan kamus klasik atau kesepakatan ilmiah.', 'Original English. The publisher says AI assisted drafting and critique; the human author reviews and decides each entry. This is a Quran-based reading, not a classical dictionary or scholarly consensus.')}</p>
              <details>
                <summary className="min-h-11 cursor-pointer py-2 text-base font-medium text-primary">{t('Lihat contoh dan teks Arab', 'Read examples and Arabic source')}</summary>
                <div className="space-y-4 py-2">
                  <AlQuranReadingText text={offlineRootReading.alQuranReading.definition_en.split(/\n\s*\*\*Uses\*\*/)[1] ? `**Uses**${offlineRootReading.alQuranReading.definition_en.split(/\n\s*\*\*Uses\*\*/)[1]}` : offlineRootReading.alQuranReading.definition_en} />
                  <AlQuranReadingText text={offlineRootReading.alQuranReading.definition_ar} language="ar" />
                </div>
              </details>
            </>}
            {offlineRootReading.source === 'Lane' && <>
              <LaneSourceText text={offlineRootReading.textEnglish} className="text-base leading-relaxed text-ink-primary" />
              {offlineRootReading.citation && <cite className="block text-sm not-italic text-ink-secondary">{offlineRootReading.citation}</cite>}
              <LaneSourceNote language={language} />
              {offlineRootReading.laneEntries && <details>
                <summary className="min-h-11 cursor-pointer py-2 text-base font-medium text-primary">{t(`Tampilkan ${offlineRootReading.laneEntries.length} entri Lane`, `Show ${offlineRootReading.laneEntries.length} Lane entries`)}</summary>
                <div className="space-y-4 py-2">
                  {offlineRootReading.laneEntries.map((entry, entryIndex) => <div key={`${entry.headwordArabic}-${entryIndex}`} className="space-y-2 border-t border-hairline pt-3">
                    <p lang="ar" dir="rtl" className="font-arabic text-lg text-ink-primary">{entry.headwordArabic}</p>
                    {entry.senses.map((sense, senseIndex) => <div key={`${sense.citation}-${senseIndex}`}>
                      <LaneSourceText text={sense.text} className="text-base leading-relaxed text-ink-primary" />
                      <cite className="block text-sm not-italic text-ink-secondary">{sense.citation}</cite>
                    </div>)}
                  </div>)}
                </div>
              </details>}
            </>}
            {offlineRootReading.source === 'QAC' && <>
              <AlQuranReadingText text={t(offlineRootReading.textIndonesian || offlineRootReading.textEnglish, offlineRootReading.textEnglish)} />
              <p className="text-sm leading-relaxed text-ink-secondary">{t(offlineRootReading.noteIndonesian || '', offlineRootReading.noteEnglish || '')}</p>
            </>}
            {offlineRootReading.classicalReading && <details className="border-t border-hairline pt-2">
              <summary className="min-h-11 cursor-pointer py-2 text-base font-medium text-primary">{t('Kutipan Lisān al-ʿArab', 'Lisān al-ʿArab excerpt')}</summary>
              <blockquote lang="ar" dir="rtl" className="py-2 font-arabic text-xl leading-loose text-ink-primary">{offlineRootReading.classicalReading.excerptArabic}</blockquote>
              <p lang={language === 'id' ? 'id' : 'en'} className="text-base leading-relaxed text-ink-primary">{language === 'id' ? offlineRootReading.classicalReading.glossIndonesian : offlineRootReading.classicalReading.glossEnglish}</p>
              <p className="mt-2 text-sm leading-relaxed text-ink-secondary">{language === 'id' ? offlineRootReading.classicalReading.translationDisclosureIndonesian : offlineRootReading.classicalReading.translationDisclosureEnglish}</p>
              <p className="mt-2 text-sm leading-relaxed text-ink-secondary">{offlineRootReading.classicalReading.sourceEdition}</p>
              <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
                <a href={offlineRootReading.classicalReading.sourceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center text-primary underline underline-offset-4">{offlineRootReading.classicalReading.sourceName}</a>
                <a href={offlineRootReading.classicalReading.licenseUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center text-primary underline underline-offset-4">{offlineRootReading.classicalReading.license}</a>
              </div>
            </details>}
          </section>}

          <div className="py-5 text-center" role={loadError ? 'alert' : 'status'} aria-live="polite">
            <p className="text-sm text-ink-secondary">{loadError
              ? entryMode === 'dictionary'
                ? t('Bedah kamus belum termuat. Coba lagi saat koneksi tersedia.', 'The dictionary entry did not load. Try again when you are online.')
                : t('Analisis lengkap belum termuat. Padanan ayat di atas tetap tersedia.', 'The full analysis did not load. The verse gloss above is still available.')
              : entryMode === 'dictionary'
                ? t('Memuat makna, nahwu, dan rujukan kamus…', 'Loading meaning, grammar, and dictionary sources…')
                : t('Memuat akar, keluarga kata, dan rujukan leksikon…', 'Loading root, word family, and lexicon references…')}</p>
            {loadError && <button type="button" onClick={() => { setLoadError(false); setRetryCount((count) => count + 1); }} className="mt-4 min-h-11 rounded-full border border-hairline px-4 text-sm font-semibold text-ink-primary hover:bg-canvas-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">{t('Coba lagi', 'Try again')}</button>}
          </div>
        </div>}
      </div>
    </div>
  );
}
