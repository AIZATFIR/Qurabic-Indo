'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, BookMarked, Search } from 'lucide-react';
import { useTheme } from '@/lib/context/ThemeContext';
import { useLanguage } from '@/lib/context/LanguageContext';

interface IlluminatedQuranHeroProps {
  onOpenSearch: () => void;
  lastSearch?: string;
}

export default function ClassicIlluminatedQuranHero({ onOpenSearch, lastSearch }: IlluminatedQuranHeroProps) {
  const { theme } = useTheme();
  const { t } = useLanguage();
  const modern = theme === 'modern';

  return (
    <header className="relative isolate flex min-h-[34rem] items-center justify-center overflow-hidden border-b border-hairline text-center sm:min-h-[40rem]">
      <Image src="/images/quran-hero.jpg" alt="" fill priority sizes="100vw" className="absolute inset-0 z-0 object-cover object-[50%_42%]" />
      <div aria-hidden="true" className="absolute inset-0 z-10" style={{ background: modern
        ? 'radial-gradient(ellipse 90% 82% at 50% 42%, rgba(7,22,16,.76), rgba(7,22,16,.9) 72%, #071610)'
        : 'radial-gradient(ellipse 90% 78% at 50% 40%, rgba(249,246,239,.28), rgba(249,246,239,.58) 67%, var(--bg-page))' }} />
      <div className="relative z-20 mx-auto w-full max-w-5xl px-5 py-20 sm:px-8 sm:py-24">
        <div className="mx-auto max-w-4xl">
          <h1 className={`font-sans text-4xl font-normal leading-[1.12] sm:text-5xl lg:text-[3.5rem] ${modern ? 'text-white' : 'text-ink-primary'}`}>
            {t('Dari ayat, telusuri', 'From each verse, trace')}<br />
            <span className="font-medium text-primary">{t('akar katanya.', 'the words to their roots.')}</span>
          </h1>
          <p className={`mx-auto mt-5 max-w-2xl font-sans text-base leading-7 sm:text-lg ${modern ? 'text-white/85' : 'text-ink-secondary'}`}>
            {t('Baca Al-Qur’an, pelajari makna kata dalam konteks, lalu periksa akar dan rujukan kamusnya.', 'Read the Quran, study each word in context, then explore its root and dictionary references.')}
          </p>
          <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link href="/baca" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-[var(--radius-control)] bg-primary px-5 py-3 font-sans text-base font-medium text-white shadow-subtle transition-colors hover:bg-primary-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2">
              <BookMarked className="h-4 w-4" aria-hidden="true" />
              <span>{t('Mulai membaca', 'Start reading')}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <button type="button" onClick={onOpenSearch} className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-[var(--radius-control)] border px-5 py-3 font-sans text-base font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${modern ? 'border-white/40 bg-white/10 text-white hover:bg-white/20' : 'border-hairline bg-canvas-surface/85 text-ink-primary hover:bg-canvas-surface'}`}>
              <Search className="h-4 w-4 text-primary" aria-hidden="true" />
              <span>{t('Cari kata atau akar', 'Find a word or root')}</span>
            </button>
          </div>
          {lastSearch && <p className={`mt-5 font-sans text-sm ${modern ? 'text-white/85' : 'text-ink-secondary'}`}>
            {t('Pencarian terakhir:', 'Last search:')}{' '}
            <button type="button" onClick={onOpenSearch} className={`font-medium underline underline-offset-4 ${modern ? 'text-white' : 'text-primary'}`}>{lastSearch}</button>
          </p>}
        </div>
      </div>
    </header>
  );
}
