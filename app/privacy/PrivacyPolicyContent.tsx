'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowLeft, Database, ExternalLink, LockKeyhole, Network } from 'lucide-react';
import { useLanguage } from '@/lib/context/LanguageContext';
import { hasAdPrivacyOptions, isNativeApp, showAdPrivacyOptions } from '@/lib/ads/admob';

export default function PrivacyPolicyContent() {
  const { language, t } = useLanguage();
  const [adPrivacyOptionsAvailable, setAdPrivacyOptionsAvailable] = useState(false);
  const [adPrivacyMessage, setAdPrivacyMessage] = useState('');

  useEffect(() => {
    if (!isNativeApp()) return;
    let active = true;
    void hasAdPrivacyOptions().then((available) => {
      if (active) setAdPrivacyOptionsAvailable(available);
    });
    return () => { active = false; };
  }, []);

  const sections = language === 'en'
    ? [
        {
          title: 'Information stored on your device',
          body: 'Qurabic stores reading preferences, language and theme choices, saved roots, recent searches, and audio settings in your browser or the app’s private storage. When you choose to download the offline pack, Quran text and the Indonesian Kemenag RI and English Saheeh International translations are also stored on your device. If Quran Foundation Content Sync is available, Indonesian and English word-by-word meanings are stored in the same offline pack. After the reader loads online, it also caches cited root readings, previously opened root-study pages, and their available word-family and verse-occurrence data in a bounded service-worker cache for offline use. In a browser, saved audio stays in browser storage. On Android, downloaded recitations are kept in Qurabic’s private app storage and are removed when the app is uninstalled. Qurabic does not sync this local data to a Qurabic account.',
        },
        {
          title: 'Requests to Qurabic',
          body: 'When you search verse text, an Arabic root, word, or particle, the search term is sent to a Qurabic API to find matching content. Verse searches sent from the app use a JSON request body; some root, word, and particle lookups or search links may include terms in the URL. Vercel processes requests and standard technical metadata under its own policies. Qurabic does not provide an account service or maintain a separate server-side search history.',
        },
        {
          title: 'External services',
          body: 'When you search English verse translations, the phrase is first sent to the Qurabic server. The server uses Quran Foundation Search API when its protected route is available. If that route is unavailable, the app checks a complete offline pack and then searches Quran.com’s public legacy API v4 for Saheeh International (resource 20); that fallback sends the phrase directly from your browser to Quran.com. If neither online source is available, the search only works when a complete offline pack is saved. Indonesian verse searches are sent to the Qurabic server and matched against its corpus. If online search fails and a complete Indonesian offline pack is available, the app can search it locally. When you view a root entry, word study, or random verse, Qurabic’s server requests contextual word-by-word glosses from Quran.com API v4 for the displayed verse and word coordinates. In English mode, visible verse keys are also sent in small batches to Qurabic’s server to request Saheeh International translation resource 20 from Quran.com. When you open a surah, Qurabic’s server requests its Arabic text, translation, and word-by-word data from Quran.com API v4 using the selected surah and language. If that service does not provide the translation, Indonesian data may be requested from eQuran.id, Gading’s Quran API, or AlQuran Cloud; the English fallback may be requested from AlQuran Cloud. Surah requests include the surah and language; word-gloss requests include verse and word coordinates. These requests do not include account details or verse-search phrases unless you are searching English verse translations, which may send the phrase to Quran Foundation through Qurabic or directly to Quran.com through the browser fallback described above. When you open Indonesian tafsir, Qurabic’s server requests the selected verse from a pinned public quran-json archive on GitHub; that request contains the surah and ayah numbers. When you download or update the offline pack, Qurabic’s server requests Quran text, verse translations, Indonesian and English word-by-word translations (resources 100 and 59), and Al-Afasy recitation metadata through Quran Foundation Content Sync. If that sync is unavailable, the app can save Tanzil Uthmani text and QuranEnc translation snapshots served by Qurabic: the Indonesian Ministry of Religious Affairs edition v1.0.1 and the English edition published by Noor International Center v1.1.2. Their source, version, and translation footnotes remain with the saved pack. These requests contain resource or static-file information, not your email, profile, or verse-search phrase. On both Android and web, built-in Al-Afasy recitation streams from Quran Foundation/Quran.com audio hosts; the other built-in Arabic reciters and the live full-surah catalog stream from MP3Quran. EveryAyah is not used for Arabic recitation. Audio hosts receive the audio request and ordinary connection data such as your IP address and user agent. Qurabic does not bundle streamed recordings. On Android, users may save a selected MP3Quran full-surah recording to private app storage; untimed recordings still play as a single surah. On the web, MP3Quran audio streams only. Al-Afasy verse audio can also be saved for offline playback after Quran Foundation metadata has synced; Android uses private app storage and the web uses browser CacheStorage. EveryAyah English translation recordings remain disabled in public builds pending rights confirmation. Spoken translation audio is disabled in public builds until its recording and distribution rights are verified. Opening a study video loads an embedded YouTube player. Opening an official reciter-channel link sends a request to YouTube from your browser or device; Google may receive connection data such as your IP address and browser/device information. The current Android release build contains no AdMob or UMP code and no production ad ID, so it does not request AdMob ads. If a future Android build enables AdMob, Google UMP will check consent information on app launch. If consent is required, its form appears before an eligible ad request; if ads are not allowed, Qurabic does not request them. Interstitials may appear after a completed quiz or when an eligible non-reading dialog closes. Qurabic blocks ads throughout Quran reading, word/root study, morphology, dictionary, verse search, random verse, and reflection routes. AdMob initializes only after consent allows ads and an ad is requested. Google may process device, usage, consent, and advertising data under its own policies. Other listed providers may process connection, device, or usage data under their own policies.',
        },
        {
          title: 'Retention and deletion',
          body: 'Qurabic does not keep a separate server-side search history. Verse-search phrases sent from the app are in the request body; search links and some root, word, and particle lookups can include terms in request URLs and may be processed in Vercel runtime logs. Vercel lists runtime log retention as Hobby: 1 hour, Pro: 1 day, Enterprise: 3 days, and up to 30 days with Observability Plus. This project’s Vercel plan has not been confirmed, so its exact log-retention period is unknown. See Vercel’s runtime log documentation and Privacy Notice. To remove data stored on your device, follow Your choices and deletion below.',
        },
        {
          title: 'Your choices and deletion',
          body: 'You can clear saved searches in the search window and remove saved recitation audio by verse or surah from the audio player settings. You can also remove local preferences and all saved app data by clearing Qurabic’s site data in your browser or the app’s storage in Android settings. To ask a question about this policy, contact the project maintainer through the repository link below; please do not post private information in a public issue.',
        },
      ]
    : [
        {
          title: 'Informasi yang disimpan di perangkat',
          body: 'Qurabic menyimpan preferensi membaca, pilihan bahasa dan tema, akar kata tersimpan, pencarian terakhir, serta pengaturan audio di browser atau penyimpanan privat aplikasi. Jika Anda memilih mengunduh paket offline, teks Al-Qur’an beserta terjemahan Kemenag RI dan Saheeh International juga disimpan di perangkat. Jika Quran Foundation Content Sync tersedia, arti kata per kata bahasa Indonesia dan English ikut disimpan dalam paket yang sama. Setelah pembaca dimuat online, cache service worker yang dibatasi juga menyimpan bacaan akar bersumber, halaman bedah akar yang pernah dibuka, serta data keluarga kata dan ayat yang tersedia di dalamnya untuk penggunaan offline. Di browser, audio tersimpan di penyimpanan browser. Di Android, rekaman yang diunduh disimpan di penyimpanan privat Qurabic dan terhapus saat aplikasi di-uninstall. Data lokal ini tidak disinkronkan ke akun Qurabic.',
        },
        {
          title: 'Permintaan ke Qurabic',
          body: 'Saat mencari teks ayat, akar kata, kata Arab, atau partikel, istilah pencarian dikirim ke API Qurabic untuk menemukan konten yang cocok. Pencarian ayat dari aplikasi memakai body permintaan JSON; pencarian akar kata, kata, partikel, atau tautan pencarian tertentu dapat mencantumkan istilah di URL. Vercel memproses permintaan dan metadata teknis standar sesuai kebijakannya. Qurabic tidak menyediakan akun atau membuat riwayat pencarian server tersendiri.',
        },
        {
          title: 'Layanan pihak ketiga',
          body: 'Saat mencari terjemahan ayat berbahasa Inggris, frasa pencarian terlebih dahulu dikirim ke server Qurabic. Server memakai Quran Foundation Search API jika jalur yang dilindungi tersedia. Jika tidak, aplikasi memeriksa paket offline lengkap lalu mencari Saheeh International (resource 20) melalui API v4 publik lama milik Quran.com; fallback ini mengirim frasa langsung dari browser ke Quran.com. Jika kedua sumber online tidak tersedia, pencarian hanya berfungsi bila paket offline lengkap sudah tersimpan. Pencarian ayat berbahasa Indonesia dikirim ke server Qurabic dan dicocokkan dengan korpusnya. Jika pencarian online gagal dan paket offline Indonesia lengkap tersedia, aplikasi dapat mencari paket itu secara lokal. Saat membuka entri akar, bedah kata, atau ayat acak, server Qurabic meminta glos kontekstual per kata dari Quran.com API v4 berdasarkan koordinat ayat dan kata yang ditampilkan. Dalam mode English, kunci ayat yang terlihat juga dikirim secara berkelompok ke server Qurabic untuk meminta terjemahan Saheeh International resource 20 dari Quran.com. Saat Anda membuka surah, server Qurabic meminta teks Arab, terjemahan, dan data kata per kata dari Quran.com API v4 dengan nomor surah dan bahasa yang dipilih. Jika layanan itu tidak menyediakan terjemahan, data Indonesia dapat diminta dari eQuran.id, Quran API milik Gading, atau AlQuran Cloud; cadangan English dapat diminta dari AlQuran Cloud. Permintaan surah memuat nomor surah dan bahasa; permintaan glos kata memuat koordinat ayat dan kata. Permintaan tersebut tidak memuat detail akun atau frasa pencarian ayat, kecuali saat mencari terjemahan English yang dapat mengirim frasa ke Quran Foundation melalui server Qurabic atau langsung ke Quran.com melalui fallback browser seperti dijelaskan di atas. Saat membuka tafsir Indonesia, server Qurabic meminta teks ayat terpilih dari arsip publik quran-json yang dipatok versinya di GitHub; permintaan tersebut hanya memuat nomor surah dan ayat. Saat mengunduh atau memperbarui paket offline, server Qurabic meminta teks Al-Qur’an, terjemahan ayat, arti kata per kata bahasa Indonesia dan English (resource 100 dan 59), serta metadata tilawah Al-Afasy melalui Quran Foundation Content Sync. Jika sinkronisasi itu tidak tersedia, aplikasi dapat menyimpan teks Uthmani dari Tanzil serta snapshot QuranEnc yang disajikan oleh Qurabic: edisi Kementerian Agama RI v1.0.1 dan edisi English terbitan Noor International Center v1.1.2. Sumber, versi, dan catatan kaki terjemahan tetap disimpan bersama paket. Permintaan ini hanya memuat informasi resource atau berkas statis, bukan email, profil, atau frasa pencarian ayat Anda. Di Android dan web, tilawah Al-Afasy bawaan diputar dari Quran Foundation/host audio Quran.com; qari Arab bawaan lainnya dan katalog surat penuh memakai MP3Quran. EveryAyah tidak digunakan untuk tilawah Arab. Host audio menerima permintaan serta data koneksi seperti alamat IP dan user-agent. Qurabic tidak membundel rekaman streaming. Pada Android, pengguna dapat menyimpan rekaman MP3Quran satu surah yang dipilih ke penyimpanan privat aplikasi; rekaman tanpa timing tetap diputar sebagai satu surah. Di web, audio MP3Quran hanya diputar streaming. Audio ayat Al-Afasy juga dapat disimpan untuk diputar offline setelah metadata Quran Foundation tersinkron; Android memakai penyimpanan privat aplikasi dan web memakai CacheStorage browser. Audio terjemahan English dari EveryAyah tetap nonaktif di build publik sampai haknya terkonfirmasi. Audio terjemahan lisan dinonaktifkan di build publik sampai rekaman dan hak distribusinya terverifikasi. Membuka video kajian akan memuat pemutar YouTube. Membuka tautan kanal resmi qari mengirim permintaan ke YouTube dari browser atau perangkat Anda; Google dapat menerima data koneksi seperti alamat IP dan informasi browser/perangkat. Build Android saat ini tidak menyertakan kode AdMob atau UMP dan tidak memiliki ID iklan produksi, sehingga tidak meminta iklan AdMob. Jika build Android berikutnya mengaktifkan AdMob, Google UMP akan memeriksa status persetujuan saat aplikasi dibuka. Jika persetujuan diperlukan, formulirnya muncul sebelum iklan yang memenuhi syarat diminta; jika iklan tidak diizinkan, Qurabic tidak meminta iklan. Iklan interstitial dapat muncul setelah kuis selesai atau saat dialog non-baca yang memenuhi syarat ditutup. Qurabic memblokir iklan di seluruh rute baca Al-Qur’an, studi kata/akar, morfologi, kamus, pencarian ayat, ayat acak, dan refleksi. AdMob hanya diinisialisasi setelah persetujuan mengizinkan iklan dan iklan diminta. Google dapat memproses data perangkat, penggunaan, persetujuan, dan iklan sesuai kebijakannya. Penyedia lain yang disebutkan juga dapat memproses data koneksi, perangkat, atau penggunaan sesuai kebijakan mereka.',
        },
        {
          title: 'Retensi dan penghapusan',
          body: 'Qurabic tidak menyimpan riwayat pencarian tersendiri di server. Pencarian ayat dari aplikasi dikirim dalam body permintaan; tautan pencarian dan beberapa pencarian akar, kata, atau partikel dapat mencantumkan istilah di URL dan diproses dalam log runtime Vercel. Vercel mencantumkan masa simpan log runtime: Hobby: 1 jam, Pro: 1 hari, Enterprise: 3 hari, dan hingga 30 hari dengan Observability Plus. Paket Vercel yang dipakai proyek ini belum dikonfirmasi, jadi masa simpan log yang tepat belum diketahui. Lihat dokumentasi log runtime dan Pemberitahuan Privasi Vercel. Untuk menghapus data di perangkat, ikuti bagian Pilihan dan penghapusan data di bawah.',
        },
        {
          title: 'Pilihan dan penghapusan data',
          body: 'Anda dapat menghapus pencarian tersimpan dari jendela pencarian serta menghapus rekaman tilawah offline per ayat atau per surah melalui pengaturan pemutar audio. Preferensi lokal dan seluruh data tersimpan juga dapat dihapus dengan membersihkan data situs Qurabic di browser atau penyimpanan aplikasi di pengaturan Android. Untuk bertanya tentang kebijakan ini, hubungi pengelola melalui tautan repositori di bawah; jangan kirim informasi pribadi melalui issue publik.',
        },
      ];

  const providers = [
    { name: t('Vercel · hosting dan privasi', 'Vercel · hosting and privacy'), href: 'https://vercel.com/legal/privacy-notice' },
    { name: t('Vercel · masa simpan log', 'Vercel · runtime log retention'), href: 'https://vercel.com/docs/logs/runtime' },
    { name: t('Quran Foundation · ketentuan developer', 'Quran Foundation · Developer Terms'), href: 'https://api-docs.quran.com/legal/developer-terms/' },
    { name: t('Quran.com / Quran Foundation · privasi', 'Quran.com / Quran Foundation · privacy'), href: 'https://quran.com/privacy' },
    { name: t('EveryAyah · audio terjemahan English (nonaktif)', 'EveryAyah · English translation audio (disabled)'), href: 'https://everyayah.com/recitations_ayat.html' },
    { name: t('MP3Quran · audio dan hak cipta', 'MP3Quran · audio and copyright'), href: 'https://www.mp3quran.net/eng/privacy' },
    { name: t('eQuran.id · ketentuan API', 'eQuran.id · API terms'), href: 'https://equran.id/terms' },
    { name: t('Gading · Quran API', 'Gading · Quran API'), href: 'https://github.com/gadingnst/quran-api' },
    { name: t('AlQuran Cloud · ketentuan dan privasi', 'AlQuran Cloud · terms and privacy'), href: 'https://alquran.cloud/terms-and-conditions' },
    { name: t('GitHub · kebijakan privasi', 'GitHub · privacy statement'), href: 'https://docs.github.com/en/site-policy/privacy-policies/github-privacy-statement' },
    { name: t('Google · AdMob dan YouTube', 'Google · AdMob and YouTube'), href: 'https://policies.google.com/privacy' },
    { name: t('Kontak · repositori Qurabic', 'Contact · Qurabic repository'), href: 'https://github.com/AIZATFIR/Qurabic-Indo/issues' },
  ];

  return (
    <main className="mx-auto max-w-3xl px-5 pb-20 pt-8 font-sans sm:px-8 sm:pt-12">
      <Link href="/" className="mb-8 inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-control)] px-2 text-sm text-ink-secondary hover:bg-canvas-soft hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        {t('Kembali ke beranda', 'Back to home')}
      </Link>

      <header className="border-b border-hairline pb-6">
        <p className="mb-3 inline-flex items-center gap-2 text-sm font-medium text-primary">
          <LockKeyhole className="h-4 w-4" aria-hidden="true" />
          {t('Informasi privasi', 'Privacy information')}
        </p>
        <h1 className="text-3xl font-semibold text-ink-primary sm:text-4xl">{t('Kebijakan Privasi', 'Privacy Policy')}</h1>
        <p className="mt-3 text-sm text-ink-secondary">
          {t('Terakhir diperbarui 3 Desember 2026', 'Last updated 3 December 2026')}
        </p>
      </header>

      <section className="mt-7 rounded-[var(--radius-surface)] border border-hairline bg-canvas-surface p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <Database className="mt-1 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
          <div>
            <h2 className="text-lg font-semibold text-ink-primary">{sections[0].title}</h2>
            <p className="mt-2 text-base leading-relaxed text-ink-secondary">{sections[0].body}</p>
          </div>
        </div>
      </section>

      <div className="divide-y divide-hairline">
        {sections.slice(1).map((section, index) => (
          <section key={section.title} className="py-6">
            <div className="flex items-start gap-3">
              {index === 0
                ? <Network className="mt-1 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
                : <LockKeyhole className="mt-1 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />}
              <div>
                <h2 className="text-lg font-semibold text-ink-primary">{section.title}</h2>
                <p className="mt-2 text-base leading-relaxed text-ink-secondary">{section.body}</p>
              </div>
            </div>
          </section>
        ))}
      </div>

      <nav aria-label={t('Kebijakan layanan terkait', 'Related service policies')} className="border-t border-hairline pt-5">
        <h2 className="mb-3 text-base font-semibold text-ink-primary">{t('Kebijakan layanan terkait dan kontak', 'Related service policies and contact')}</h2>
        <ul className="space-y-2">
          {providers.map((provider) => (
            <li key={provider.href}>
              <a href={provider.href} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-2 text-base text-primary underline decoration-primary/40 underline-offset-4 hover:decoration-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                {provider.name}<ExternalLink className="h-4 w-4" aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
      </nav>
      {adPrivacyOptionsAvailable && (
        <section className="mt-6 border-t border-hairline pt-5">
          <h2 className="text-base font-semibold text-ink-primary">
            {t('Pilihan privasi iklan', 'Ad privacy choices')}
          </h2>
          <p className="mt-2 text-base leading-relaxed text-ink-secondary">
            {t('Ubah pilihan persetujuan iklan untuk aplikasi Android ini.', 'Update your ad consent choices for this Android app.')}
          </p>
          <button
            type="button"
            onClick={() => {
              setAdPrivacyMessage('');
              void showAdPrivacyOptions().then((opened) => {
                if (!opened) setAdPrivacyMessage(t('Pilihan privasi iklan tidak dapat dibuka. Coba lagi nanti.', 'Ad privacy options could not be opened. Try again later.'));
              });
            }}
            className="mt-2 inline-flex min-h-11 items-center text-base text-primary underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
          >
            {t('Kelola pilihan iklan', 'Manage ad choices')}
          </button>
          {adPrivacyMessage && <p role="status" className="text-sm text-ink-secondary">{adPrivacyMessage}</p>}
        </section>
      )}
    </main>
  );
}
