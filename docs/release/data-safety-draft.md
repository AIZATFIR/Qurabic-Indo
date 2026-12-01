# Draf Google Play Data safety

Status: draf berbasis inspeksi kode, belum untuk dikirim. Google Play meminta deklarasi mencakup data yang dikirim oleh aplikasi, WebView yang dikendalikan aplikasi, serta SDK pihak ketiga. Cocokkan kembali dengan APK release dan traffic perangkat sebelum mengisi Play Console.

## Pemeriksaan artefak lokal

Pada 1 Desember 2026, APK release kandidat 1.0.2/code 3 berukuran 3.199.810 byte (SHA-256 `2e74b7b71142be4e54662750f203705dd25d5ec49dc70b14cad34b3fef1ae2e3`), cocok dengan AAB kandidat code 3. `aapt dump permissions` dan `apkanalyzer manifest permissions` menunjukkan `INTERNET`, `ACCESS_NETWORK_STATE`, `WAKE_LOCK`, serta permission receiver internal `com.qurabic.indo.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION`. Tidak ada permission lokasi, kamera, mikrofon, penyimpanan eksternal, atau advertising ID. Pemindaian kelas DEX dengan `apkanalyzer dex packages --defined-only` tidak menemukan kelas AdMob/Google Ads, UMP, Firebase, Analytics, atau Crashlytics pada APK release ini. Ini membuktikan isi artefak saat ini saja; aplikasi memuat UI dari Vercel melalui WebView, sehingga permintaan jaringan nyata, log hosting, dan pemrosesan oleh penyedia tetap perlu diperiksa sebelum formulir Data safety diajukan.

Build release ini tidak dikonfigurasi dengan ID iklan produksi dan tidak memuat kelas SDK iklan yang disebut di atas. Jika AdMob diaktifkan untuk rilis berikutnya, ulangi audit manifest dan DEX serta masukkan praktik pengumpulan SDK ke deklarasi. APK debug bukan pengganti audit artefak release. Tidak ada traffic dari perangkat Android yang direkam dalam pemeriksaan ini.

## Alur yang terlihat di kode

| Alur | Data yang meninggalkan perangkat | Penerima / tujuan | Bukti dan batas |
|---|---|---|---|
| Pencarian ayat, kata, akar, dan partikel | Pencarian Indonesian dikirim ke Qurabic/Vercel. Pencarian English dikirim ke Qurabic/Vercel lebih dulu; jika jalur Quran Foundation gagal dan tidak ada paket offline lengkap, browser meminta Saheeh International ke Quran.com API v4. | Qurabic/Vercel; Quran Foundation bila jalur terlindungi tersedia; Quran.com bila fallback browser dipakai | Kueri tercantum di URL permintaan dan dapat masuk ke log Vercel saat melewati server; fallback langsung mengirim kueri ke Quran.com. Vercel memublikasikan retensi runtime log berdasarkan paket: Hobby 1 jam, Pro 1 hari, Enterprise 3 hari, dan hingga 30 hari pada Observability Plus. Paket project ini belum terkonfirmasi, jadi masa simpan aktual belum diketahui. Referensi API v4 lama tanpa autentikasi hanya dipakai sebagai fallback sementara; migrasi resmi Quran Foundation mengarahkan integrasi baru ke API berautentikasi. |
| Baca surah, buka studi kata, akar, ayat acak, atau English reader | Surah/bahasa yang dipilih; koordinat ayat/kata; permintaan glos dan terjemahan | Qurabic/Vercel lalu Quran.com; jika fallback terjemahan Indonesia aktif, eQuran.id, Gading Quran API, atau AlQuran Cloud | Hanya saat pengguna membuka/memuat data; belum diuji melalui traffic perangkat. |
| Buka tafsir Indonesia | Nomor surah dan ayat | Server Qurabic/Vercel lalu mirror GitHub yang dipatok | Hak teks sumber masih perlu klarifikasi; ini bukan alur akun. |
| Simpan/perbarui paket offline | Filter resource dan token ketika Content Sync dipakai; jika gate/layanan itu tidak tersedia pada unduhan manual, permintaan berikutnya hanya mengambil file snapshot Tanzil/QuranEnc tetap dari domain Qurabic | Qurabic/Vercel; Quran Foundation hanya saat Content Sync aktif | Snapshot statis diperiksa terhadap manifest hash sebelum disimpan; jalur tersebut tidak mengirim data paket ke Quran Foundation. Otomatisasi refresh QF tetap menunggu limiter dan credentials production. |
| Putar tilawah pada build production | Permintaan file audio dari perangkat | Host audio resmi Quran Foundation | Katalog resmi per qari; jalur offline Al-Afasy disimpan di storage privat aplikasi. Handsfree terjemahan lisan dinonaktifkan di production sampai haknya diverifikasi. |
| Tampilkan iklan Android | Consent/device/ad request metadata yang dikelola SDK | Google AdMob/UMP | Permintaan iklan hanya setelah status UMP mengizinkan. Konfigurasi pesan UMP dan traffic produksi belum diuji. |
| Video kajian | Permintaan pemutar YouTube | Google/YouTube | Hanya ketika pengguna membuka video. |

## Kandidat pengisian Play Console

- **Data dikumpulkan:** jangan pilih “tidak ada” sebelum inspeksi APK dan pengujian traffic. Pencarian dan koordinat ayat memang keluar dari perangkat. Google menyatakan transmisi oleh WebView/SDK juga perlu dinilai, termasuk pemrosesan sementara.
- **Data dibagikan:** belum dapat diputuskan dari repo saja. Quran.com, Quran Foundation, hosting, penyedia audio/video, serta AdMob menerima permintaan layanan. Klasifikasi “shared” bergantung pada definisi Google dan peran pemroses masing-masing.
- **Data tersimpan lokal:** preferensi, riwayat pencarian lokal, akar tersimpan, paket teks/terjemahan, dan audio yang dipilih pengguna berada di storage browser atau privat aplikasi. Ini bukan bukti bahwa data tersebut dikirim ke server.
- **Akun:** tidak ada route atau komponen aplikasi yang memasang `GoogleAuthModal`; modul Firebase Auth hanya dipakai oleh modal yang saat ini tidak dirujuk dari aplikasi. Login dan sinkronisasi akun tidak tersedia pada alur produk aktif. Dependency Firebase tetap ada di manifest proyek; pastikan bundler mengeluarkannya dari artefak release sebelum menyatakan data akun tidak dikumpulkan.
- **Keamanan:** endpoint yang diperiksa memakai HTTPS. Jangan centang deklarasi enkripsi menyeluruh sampai semua host produksi, redirect, dan traffic SDK diuji.
- **Penghapusan akun/data:** tidak ada akun Qurabic untuk dihapus. Sediakan instruksi hapus data lokal melalui pengaturan Android/browser; konfirmasi pertanyaan Data deletion Play Console berdasarkan jawaban akun dan data aktual.

## Sebelum mengirim formulir

1. Bangun APK/AAB release yang sama dengan artifact yang akan diunggah; inventarisasi semua SDK dan manifest merger.
2. Rekam traffic saat pencarian, buka root/tafsir, sinkron offline, audio, YouTube, consent ditolak/diterima, dan iklan diminta.
3. Pastikan paket Vercel yang benar, pengaturan log, dan perjanjian penyedia sebelum mengirim formulir. Batas yang dipublikasikan Vercel bukan bukti konfigurasi project; jangan menyimpulkan “ephemeral” hanya dari tidak adanya tabel database.
4. Lengkapi kategori dan tujuan data menurut formulir Play Console terkini, lalu cocokkan ringkasannya dengan kebijakan privasi.

Rujukan: [Google Play Data safety](https://support.google.com/googleplay/android-developer/answer/10787469?hl=en), [Google Play User Data and SDK requirements](https://support.google.com/googleplay/android-developer/answer/18265346?hl=en), [UMP Android](https://developers.google.com/admob/android/privacy), [Quran Foundation migration guide](https://api-docs.quran.com/docs/quickstart/migration/), kebijakan privasi Qurabic di `app/privacy/PrivacyPolicyContent.tsx`.
