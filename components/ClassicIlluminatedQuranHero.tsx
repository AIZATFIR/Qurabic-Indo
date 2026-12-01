'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Search } from 'lucide-react';
import { useLanguage } from '@/lib/context/LanguageContext';

interface IlluminatedQuranHeroProps {
  onOpenSearch: () => void;
  lastSearch?: string;
}

export default function ClassicIlluminatedQuranHero({ onOpenSearch, lastSearch }: IlluminatedQuranHeroProps) {
  const { t } = useLanguage();

  return (
    <header className="relative isolate flex min-h-[34rem] items-center overflow-hidden bg-[#12231c] text-white sm:min-h-[40rem]">
      <Image src="/images/quran.jpg" alt="" fill priority sizes="100vw" className="-z-20 object-cover object-[50%_35%]" />
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(8,20,15,0.9)_0%,rgba(8,20,15,0.72)_48%,rgba(8,20,15,0.22)_100%),linear-gradient(0deg,rgba(8,20,15,0.32),transparent_48%)]" aria-hidden="true" />
      <div className="mx-auto w-full max-w-7xl px-5 py-20 sm:px-8 lg:px-12">
        <div className="max-w-3xl">
          <h1 className="max-w-3xl font-sans text-4xl font-semibold leading-[1.08] tracking-tight sm:text-6xl lg:text-7xl">
            {t("Baca Al-Qur'an. Pelajari katanya.", 'Read the Quran. Explore every word.')}
          </h1>
          <p className="mt-6 max-w-2xl font-sans text-base leading-relaxed text-white/85 sm:text-lg">
            {t('Telusuri akar kata, bentuknya di dalam ayat, dan rujukan leksikon klasik.', 'Explore word roots, their forms in context, and classical lexicon sources.')}
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3 sm:gap-4">
            <Link href="/baca" className="inline-flex min-h-12 items-center gap-3 rounded-md bg-[#d9c18a] px-6 py-3 font-sans text-base font-semibold text-[#1b2c22] transition-colors hover:bg-[#ead8ad] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#12231c]">
              {t("Buka Al-Qur'an", 'Open the Quran')}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <button type="button" onClick={onOpenSearch} className="inline-flex min-h-12 items-center gap-3 border border-white/50 px-6 py-3 font-sans text-base font-semibold text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
              <Search className="h-4 w-4" aria-hidden="true" /> {t('Cari kata atau akar', 'Find a word or root')}
            </button>
          </div>
          {lastSearch && <p className="mt-5 font-sans text-sm text-white/80">
            {t('Pencarian terakhir:', 'Last search:')}{' '}
            <button type="button" onClick={onOpenSearch} className="underline underline-offset-4">{lastSearch}</button>
          </p>}
        </div>
      </div>
    </header>
  );
}
