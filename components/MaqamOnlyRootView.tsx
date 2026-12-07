'use client';

import Link from 'next/link';
import { ExternalLink } from 'lucide-react';
import { useLanguage } from '@/lib/context/LanguageContext';
import { SOURCES_REGISTRY } from '@/lib/data/sources';
import type { MaqamOnlyRoot as MaqamOnlyRootEntry } from '@/lib/data/maqam-only-roots';
import { LaneSourceNote, LaneSourceText } from '@/components/LaneSourceText';
import { AlQuranReadingText } from '@/components/AlQuranReadingText';
import TajRootFormsPanel from '@/components/TajRootFormsPanel';
import type { LaneRootLexicon } from '@/lib/lexicon/types';
import type { MaqamRootFamilyLemma } from '@/lib/lexicon/maqam';
import type { AlQuranReading } from '@/lib/lexicon/al-quran-root-readings';
import type { ArramoozForm } from '@/lib/lexicon/arramooz-shared';
import { useCallback, useEffect, useRef, useState } from 'react';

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

export default function MaqamOnlyRootView({ root, family, laneRoot, quranRootReading }: { root: MaqamOnlyRootEntry; family: MaqamRootFamilyLemma[]; laneRoot?: LaneRootLexicon | null; quranRootReading?: AlQuranReading | null }) {
  const { language, t } = useLanguage();
  const english = language === 'en';
  const hasLaneDefinition = Boolean(laneRoot?.entries.some((entry) => entry.senses.some((sense) => sense.englishText || sense.text)));
  const [arramoozOpen, setArramoozOpen] = useState(false);
  const [arramoozForms, setArramoozForms] = useState<ArramoozForm[]>([]);
  const [arramoozState, setArramoozState] = useState<'loading' | 'done' | 'error'>('loading');
  const [arramoozOffset, setArramoozOffset] = useState(0);
  const [arramoozHasMore, setArramoozHasMore] = useState(false);
  const [arramoozLoadingMore, setArramoozLoadingMore] = useState(false);
  const [arramoozMoreError, setArramoozMoreError] = useState(false);
  const [arramoozRetry, setArramoozRetry] = useState(0);
  const arramoozController = useRef<AbortController | null>(null);
  useEffect(() => {
    if (hasLaneDefinition && !arramoozOpen) return;
    const controller = new AbortController();
    arramoozController.current = controller;
    setArramoozForms([]);
    setArramoozOffset(0);
    setArramoozHasMore(false);
    setArramoozState('loading');
    fetch(`/api/arramooz/search?root=${encodeURIComponent(root.rootArabic)}&offset=0`, { signal: controller.signal })
      .then((response) => response.ok ? response.json() : Promise.reject(new Error('Arramooz request failed')))
      .then((payload) => {
        const group = payload.groups?.[0];
        const forms: ArramoozForm[] = Array.isArray(group?.forms) ? group.forms : [];
        setArramoozForms(forms.filter((form) => typeof form.definition === 'string' && form.definition.trim()));
        setArramoozOffset(forms.length);
        setArramoozHasMore(group?.hasMore === true);
        setArramoozState('done');
      })
      .catch((error) => { if (error?.name !== 'AbortError') setArramoozState('error'); });
    return () => { controller.abort(); if (arramoozController.current === controller) arramoozController.current = null; };
  }, [hasLaneDefinition, arramoozOpen, root.rootArabic, arramoozRetry]);
  const loadMoreArramooz = useCallback(async () => {
    if (!arramoozHasMore || arramoozLoadingMore) return;
    const controller = new AbortController();
    arramoozController.current = controller;
    setArramoozLoadingMore(true);
    setArramoozMoreError(false);
    try {
      const response = await fetch(`/api/arramooz/search?root=${encodeURIComponent(root.rootArabic)}&offset=${arramoozOffset}`, { signal: controller.signal });
      if (!response.ok) throw new Error('Arramooz request failed');
      const payload = await response.json();
      const group = payload.groups?.[0];
      const forms: ArramoozForm[] = Array.isArray(group?.forms) ? group.forms : [];
      const definitions = forms.filter((form) => typeof form.definition === 'string' && form.definition.trim());
      setArramoozForms((current) => [...current, ...definitions]);
      setArramoozOffset(arramoozOffset + forms.length);
      setArramoozHasMore(group?.hasMore === true);
    } catch (error) {
      if ((error as Error)?.name !== 'AbortError') setArramoozMoreError(true);
    } finally {
      if (arramoozController.current === controller) arramoozController.current = null;
      setArramoozLoadingMore(false);
    }
  }, [arramoozHasMore, arramoozLoadingMore, arramoozOffset, root.rootArabic]);
  const laneEntries = laneRoot?.entries.flatMap((entry) => entry.senses
    .filter((sense) => Boolean(sense.englishText || sense.text))
    .map((sense) => ({ headwordArabic: entry.headwordArabic, text: sense.englishText || sense.text }))) || [];
  const firstLaneEntry = laneEntries[0];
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
    {firstLaneEntry && laneRoot && <section id="lane-heading" aria-labelledby="lane-root-heading" className="space-y-4 border-b border-hairline pb-8">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 id="lane-root-heading" className="text-2xl font-semibold text-ink-primary">Lane’s Arabic-English Lexicon</h2>
        <span className="text-sm text-ink-secondary">{laneRoot.sourceCitation}</span>
      </div>
      <p className="max-w-3xl text-base leading-relaxed text-ink-secondary">{t('Kutipan asli Lane ditampilkan dalam bahasa Inggris. Satu akar dapat mencakup beberapa bentuk dan makna; kutipan akar tidak otomatis menjelaskan setiap bentuk MAQAM.', 'Lane’s original English entries are shown here. One root can include several forms and senses; a root excerpt does not automatically define every MAQAM form.')}</p>
      <LaneSourceNote language={language} className="max-w-3xl" />
      <div className="border-s-2 border-primary/40 ps-4">
        <p className="text-sm font-medium text-ink-secondary"><bdi lang="ar" dir="rtl" className="font-arabic text-lg">{firstLaneEntry.headwordArabic}</bdi> · {t('kutipan asli · belum diterjemahkan', 'original excerpt · not translated')}</p>
        <LaneSourceText text={firstLaneEntry.text.slice(0, 760)} className="mt-2 text-base leading-relaxed text-ink-primary" />
      </div>
      <details>
        <summary className="min-h-11 cursor-pointer py-2 text-base font-medium text-primary focus-visible:outline-primary">{t(`Baca seluruh entri Lane (${laneEntries.length})`, `Read all Lane entries (${laneEntries.length})`)}</summary>
        <div className="space-y-5 py-3">
          {laneEntries.map((entry, index) => <article key={`${entry.headwordArabic}:${index}`} className="border-t border-hairline pt-4">
            <p className="text-sm font-medium text-ink-secondary"><bdi lang="ar" dir="rtl" className="font-arabic text-lg">{entry.headwordArabic}</bdi> · Lane · {laneRoot.sourceCitation}</p>
            <LaneSourceText text={entry.text} className="mt-2 text-base leading-relaxed text-ink-primary" />
          </article>)}
        </div>
      </details>
    </section>}
    {quranRootReading && <section aria-labelledby="quran-reading-title" className="max-w-4xl space-y-3 border-b border-hairline pb-8">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h2 id="quran-reading-title" className="text-2xl font-semibold text-ink-primary">{t('Pembacaan akar dalam Al-Qur’an', 'A Quran-based root reading')}</h2>
        <a href={SOURCES_REGISTRY.quranRootReading.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-primary underline underline-offset-4">al-quran.fr <ExternalLink aria-hidden="true" className="h-4 w-4" /></a>
      </div>
      <AlQuranReadingText text={quranRootReading.definition_en.split(/\n\s*\*\*Uses\*\*/)[0]} />
      <p className="text-sm leading-relaxed text-ink-secondary">{t('Teks asli berbahasa Inggris. Penerbit menyatakan AI membantu draf dan kritik; penulis manusia meninjau serta menetapkan tiap entri. Ini pembacaan pemakaian Al-Qur’an, bukan kamus klasik.', 'Original English. The publisher says AI assisted drafting and critique; a human author reviews and decides each entry. This is a reading based on Quranic usage, not a classical dictionary.')}</p>
      <details><summary className="min-h-11 cursor-pointer py-2 text-base font-medium text-primary">{t('Contoh dan teks sumber Arab', 'Examples and original Arabic')}</summary><div className="space-y-4 py-2"><AlQuranReadingText text={quranRootReading.definition_en.split(/\n\s*\*\*Uses\*\*/)[1] ? `**Uses**${quranRootReading.definition_en.split(/\n\s*\*\*Uses\*\*/)[1]}` : quranRootReading.definition_en} /><AlQuranReadingText text={quranRootReading.definition_ar} language="ar" /></div></details>
    </section>}
    <section aria-labelledby="arramooz-root-title" className="max-w-4xl space-y-4 border-b border-hairline pb-8">
      <div className="flex flex-wrap items-baseline justify-between gap-3"><h2 id="arramooz-root-title" className="text-2xl font-semibold text-ink-primary">Arramooz</h2><a href="https://github.com/linuxscout/arramooz" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-primary underline underline-offset-4">GPL-2 <ExternalLink aria-hidden="true" className="h-4 w-4" /></a></div>
      <p className="text-base leading-relaxed text-ink-secondary">{t('Bentuk kamus ini mencakup kata di luar Al-Qur’an. Definisi Arramooz tetap dalam bahasa Arab asli; padanan Lane berbahasa Inggris hanya muncul jika bentuknya cocok persis.', 'These dictionary forms include words outside the Quran. Arramooz definitions stay in original Arabic; English Lane senses appear only for exact headword matches.')}</p>
      {hasLaneDefinition && <button type="button" aria-expanded={arramoozOpen} onClick={() => setArramoozOpen((open) => !open)} className="min-h-11 text-base font-medium text-primary underline">{arramoozOpen ? t('Sembunyikan bentuk Arab tambahan', 'Hide additional Arabic forms') : t('Tampilkan bentuk Arab tambahan', 'Show additional Arabic forms')}</button>}
      {(!hasLaneDefinition || arramoozOpen) && <>
        {arramoozState === 'loading' && <p role="status" className="text-base text-ink-secondary">{t('Memuat definisi kamus…', 'Loading dictionary entries…')}</p>}
        {arramoozState === 'error' && <div className="flex items-center gap-3"><p role="alert" className="text-base text-ink-secondary">{t('Definisi kamus belum termuat.', 'Dictionary entries could not be loaded.')}</p><button type="button" onClick={() => setArramoozRetry((n) => n + 1)} className="min-h-11 text-primary underline">{t('Coba lagi', 'Retry')}</button></div>}
        {arramoozState === 'done' && arramoozForms.length > 0 && <ul className="divide-y divide-hairline border-y border-hairline">{arramoozForms.map((form, index) => <li key={`${form.unvocalized}:${index}`} className="space-y-2 py-4"><div className="flex flex-wrap items-baseline gap-x-4"><bdi lang="ar" dir="rtl" className="font-arabic text-2xl leading-relaxed text-ink-primary">{form.arabic}</bdi><span className="text-sm text-ink-secondary">{form.pos === 'verb' ? t('Kata kerja', 'Verb') : t('Nomina', 'Noun')}{form.wazn ? ` · ${form.wazn}` : ''}</span></div>{form.definition && <p lang="ar" dir="rtl" className="font-arabic text-lg leading-relaxed text-ink-primary">{form.definition}</p>}{form.laneEnglishDefinitions && <div className="space-y-2 border-s-2 border-primary/40 ps-3"><p className="text-sm font-medium text-primary">{t('Kutipan Lane (Inggris)', 'Lane excerpts (English)')}</p>{form.laneEnglishDefinitions.map((sense, senseIndex) => <div key={`${sense.sourceCitation}-${senseIndex}`} className="space-y-1"><p lang="en" className="text-base leading-relaxed text-ink-primary">{sense.text}</p><cite className="block text-sm not-italic text-ink-secondary">{sense.sourceCitation}</cite></div>)}</div>}</li>)}</ul>}
        {arramoozState === 'done' && arramoozForms.length === 0 && !arramoozHasMore && <p className="text-base text-ink-secondary">{t('Belum ada definisi Arramooz untuk akar ini.', 'No Arramooz definitions are indexed for this root.')}</p>}
        {arramoozMoreError && <p role="alert" className="text-base text-ink-secondary">{t('Definisi berikutnya belum termuat.', 'The next definitions could not be loaded.')}</p>}
        {arramoozHasMore && <button type="button" disabled={arramoozLoadingMore} onClick={loadMoreArramooz} className="min-h-11 text-base font-medium text-primary underline disabled:opacity-60">{arramoozLoadingMore ? t('Memuat definisi…', 'Loading definitions…') : arramoozMoreError ? t('Coba muat lagi', 'Retry definitions') : t('Muat definisi berikutnya', 'Load more definitions')}</button>}
      </>}
    </section>
    <TajRootFormsPanel rootArabic={root.rootArabic} />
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
