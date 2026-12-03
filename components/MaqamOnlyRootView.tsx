'use client';

import Link from 'next/link';
import { ExternalLink } from 'lucide-react';
import { useLanguage } from '@/lib/context/LanguageContext';
import { SOURCES_REGISTRY } from '@/lib/data/sources';
import type { MaqamOnlyRoot as MaqamOnlyRootEntry } from '@/lib/data/maqam-only-roots';
import type { MaqamRootFamilyLemma } from '@/lib/lexicon/maqam';

function posLabel(pos: string, english: boolean): string {
  if (pos.startsWith('verb')) return english ? 'Verb' : 'Kata kerja';
  if (pos.startsWith('noun')) return english ? 'Noun' : 'Nomina';
  if (pos.startsWith('adj')) return english ? 'Adjective' : 'Sifat';
  if (pos.startsWith('prep')) return english ? 'Preposition' : 'Harf jar';
  if (pos.startsWith('pron')) return english ? 'Pronoun' : 'Kata ganti';
  if (pos.startsWith('conj')) return english ? 'Conjunction' : 'Kata sambung';
  if (pos.startsWith('part')) return english ? 'Particle' : 'Harf';
  if (pos.startsWith('adv')) return english ? 'Adverb' : 'Keterangan';
  return pos;
}

export default function MaqamOnlyRootView({ root, family }: { root: MaqamOnlyRootEntry; family: MaqamRootFamilyLemma[] }) {
  const { language, t } = useLanguage();
  const english = language === 'en';
  return <div className="mx-auto max-w-5xl space-y-10 px-4 py-10 sm:px-6">
    <header className="space-y-4 border-b border-hairline pb-8">
      <p className="text-sm font-medium text-primary">MAQAM · CC BY 4.0</p>
      <h1 className="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-ink-primary">
        <bdi lang="ar" dir="rtl" className="font-arabic text-5xl leading-relaxed">{root.rootArabic}</bdi>
        <span className="text-lg text-ink-secondary">{root.rootLatin}</span>
      </h1>
      <p className="text-base text-ink-secondary">{root.totalOccurrences.toLocaleString(english ? 'en-US' : 'id-ID')} {t('kemunculan berakar dalam MAQAM', 'root-assigned occurrences in MAQAM')}</p>
      <p className="max-w-3xl text-base leading-relaxed text-ink-secondary">{t('Halaman ini menyajikan pengelompokan bentuk menurut anotasi MAQAM. MAQAM tidak memberi definisi kamus klasik untuk akar ini, jadi arti akar tidak disimpulkan dari glos kata.', 'This page shows forms grouped by MAQAM annotations. MAQAM does not provide a classical dictionary definition for this root, so a root meaning is not inferred from word glosses.')}</p>
      <a href={SOURCES_REGISTRY.maqamGloss.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center text-sm font-medium text-primary underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">{t('Sumber dan metodologi MAQAM', 'MAQAM source and method')} <ExternalLink className="ml-1.5 h-4 w-4" aria-hidden="true" /></a>
    </header>
    <section aria-labelledby="maqam-root-family-title" className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 id="maqam-root-family-title" className="text-2xl font-semibold text-ink-primary">{t('Bentuk dalam Al-Qur’an', 'Quranic forms')}</h2>
        <span className="text-sm text-ink-secondary">{family.length} {t('lema', 'lemmas')}</span>
      </div>
      <ul className="divide-y divide-hairline border-y border-hairline">
        {family.map((item) => <li key={`${item.pos}:${item.lemma}`}>
          <Link href={`/kata/${encodeURIComponent(item.lemma)}?location=${encodeURIComponent(item.coordinate)}`} className="flex min-h-16 flex-wrap items-center gap-x-4 gap-y-1 py-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
            <bdi lang="ar" dir="rtl" className="min-w-28 font-arabic text-2xl leading-relaxed text-ink-primary">{item.lemma}</bdi>
            <span className="text-sm text-ink-secondary">{posLabel(item.pos, english)} · {item.count.toLocaleString(english ? 'en-US' : 'id-ID')}×</span>
            <span lang="en" className="min-w-40 flex-1 text-base text-ink-secondary">{item.gloss}</span>
            <span className="text-sm text-primary">{t('Buka bentuk', 'Open form')} <span aria-hidden="true">→</span></span>
          </Link>
        </li>)}
      </ul>
    </section>
  </div>;
}
