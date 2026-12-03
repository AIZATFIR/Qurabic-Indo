'use client';

import Link from 'next/link';
import { useLanguage } from '@/lib/context/LanguageContext';
import type { AlQuranReading } from '@/lib/lexicon/al-quran-root-readings';
import { AlQuranReadingText } from '@/components/AlQuranReadingText';

interface Props {
  query: string;
  offset: number;
  total: number;
  readings: AlQuranReading[];
  pageSize: number;
}

function pageHref(query: string, offset: number) {
  const params = new URLSearchParams();
  if (query) params.set('q', query);
  if (offset > 0) params.set('offset', String(offset));
  return `/kamus/akar-quran-fr${params.size ? `?${params}` : ''}`;
}

export default function AlQuranRootReadingsBrowser({ query, offset, total, readings, pageSize }: Props) {
  const { language, t } = useLanguage();
  const end = Math.min(offset + readings.length, total);

  return <main className="mx-auto max-w-4xl px-5 pb-20 pt-8 sm:px-8 sm:pt-12">
    <Link href="/morfologi" className="inline-flex min-h-11 items-center text-base text-primary underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">
      {t('Kembali ke indeks akar', 'Back to root index')}
    </Link>

    <header className="mt-7 border-b border-hairline pb-6">
      <p className="text-sm font-medium text-primary">al-Quran.fr · Edition 1.6</p>
      <h1 className="mt-2 text-3xl font-semibold text-ink-primary sm:text-4xl">
        {t('Pembacaan akar kata', 'Root readings')}
      </h1>
      <p className="mt-3 max-w-3xl text-base leading-relaxed text-ink-secondary">
        {t(
          'Kumpulan ini memuat pembacaan akar dari sumber al-Quran.fr. Teks definisi dipertahankan dalam bahasa asli sumber (English); arti Indonesia tidak ditambahkan bila tidak tersedia dari sumber.',
          'This collection presents root readings from al-Quran.fr. Definitions remain in the source language (English); Qurabic does not add Indonesian translations when the source does not provide them.',
        )}
      </p>
    </header>

    <form action="/kamus/akar-quran-fr" method="get" role="search" className="my-6 flex flex-col gap-3 sm:flex-row">
      <label htmlFor="root-reading-search" className="sr-only">{t('Cari akar dalam bahasa Arab atau isi definisi English', 'Search roots in Arabic or English definitions')}</label>
      <input
        id="root-reading-search"
        type="search"
        name="q"
        defaultValue={query}
        maxLength={80}
        placeholder={t('Cari akar Arab atau kata English', 'Search an Arabic root or an English word')}
        className="min-h-12 min-w-0 flex-1 border-b border-hairline bg-transparent px-2 text-base text-ink-primary placeholder:text-ink-mute focus:border-primary focus:outline-none"
      />
      <button type="submit" className="min-h-12 border border-primary px-5 text-base font-medium text-primary hover:bg-canvas-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">
        {t('Cari', 'Search')}
      </button>
    </form>

    <aside className="border-s-2 border-primary/50 py-1 ps-4 text-sm leading-relaxed text-ink-secondary">
      {t(
        'Penerbit menyatakan AI membantu penyusunan draf dan kritik; penulis manusia meninjau dan menetapkan entri. Ini satu pembacaan berbasis penggunaan Al-Qur’an, bukan kamus klasik atau kesepakatan ilmiah.',
        'The publisher says AI assisted drafting and critique; a human author reviews and decides each entry. These are Quran-usage readings, not a classical dictionary or scholarly consensus.',
      )}
    </aside>

    <section aria-label={t('Hasil pembacaan akar', 'Root reading results')} className="mt-8">
      <p className="mb-3 text-sm text-ink-secondary" aria-live="polite">
        {total === 0
          ? t('Tidak ada entri yang cocok.', 'No matching entries.')
          : t(`Menampilkan ${offset + 1}–${end} dari ${total} entri`, `Showing ${offset + 1}–${end} of ${total} entries`)}
      </p>
      <div className="divide-y divide-hairline border-y border-hairline">
        {readings.map((reading) => <article key={`${reading.racine}-${reading.categorie}`} className="py-5">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h2 lang="ar" dir="rtl" className="font-arabic text-3xl leading-relaxed text-ink-primary">{reading.racine}</h2>
            <span className="text-sm text-ink-secondary">
              {reading.occurrences} {t('kemunculan menurut sumber', 'occurrences in source')}
            </span>
          </div>
          <div className="mt-2 max-w-3xl">
            <AlQuranReadingText text={reading.definition_en.split(/\n\s*\*\*Uses\*\*/)[0]} />
          </div>
          <details className="mt-2">
            <summary className="min-h-11 cursor-pointer py-2 text-sm font-medium text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">
              {t('Baca contoh dan catatan sumber', 'Read examples and source notes')}
            </summary>
            <div className="max-w-3xl space-y-4 py-2">
              <AlQuranReadingText text={reading.definition_en.split(/\n\s*\*\*Uses\*\*/)[1] ? `**Uses**${reading.definition_en.split(/\n\s*\*\*Uses\*\*/)[1]}` : reading.definition_en} />
              <AlQuranReadingText text={reading.definition_ar} language="ar" />
            </div>
          </details>
        </article>)}
      </div>

      {total > pageSize && <nav aria-label={t('Navigasi halaman hasil', 'Result page navigation')} className="mt-6 flex items-center justify-between gap-4">
        {offset > 0
          ? <Link rel="prev" href={pageHref(query, Math.max(0, offset - pageSize))} className="inline-flex min-h-11 items-center text-base text-primary underline underline-offset-4">{t('Sebelumnya', 'Previous')}</Link>
          : <span />}
        {end < total && <Link rel="next" href={pageHref(query, offset + pageSize)} className="inline-flex min-h-11 items-center text-base text-primary underline underline-offset-4">{t('Berikutnya', 'Next')}</Link>}
      </nav>}
    </section>

    <footer className="mt-8 border-t border-hairline pt-5 text-sm leading-relaxed text-ink-secondary">
      <p>{t('Sumber dan atribusi:', 'Source and attribution:')} <a className="text-primary underline underline-offset-4" href="https://www.al-quran.fr/downloads.php" target="_blank" rel="noreferrer">al-Quran.fr, Edition 1.6 · CC BY 4.0</a>.</p>
      <p className="mt-2">{language === 'en' ? 'The English text is kept as published.' : 'Teks English dipertahankan sebagaimana diterbitkan.'}</p>
    </footer>
  </main>;
}
