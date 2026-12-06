# Draf Google Play Data safety

Status: draf berbasis inspeksi kode, belum untuk dikirim. Google Play meminta deklarasi mencakup data yang dikirim oleh aplikasi, WebView yang dikendalikan aplikasi, serta SDK pihak ketiga. Cocokkan kembali dengan APK release dan traffic perangkat sebelum mengisi Play Console.

## Aturan Google Play yang berlaku

Google Play mendefinisikan pengumpulan sebagai transmisi data keluar dari perangkat. Data dari WebView yang kodenya dikendalikan aplikasi ikut dihitung, demikian juga data yang ditransmisikan SDK. Pemrosesan sementara tetap harus masuk dalam jawaban formulir; hanya data yang benar-benar diproses di memori untuk melayani permintaan real-time tanpa retensi atau penggunaan lanjutan yang boleh tidak ditampilkan pada label publik. Karena istilah pencarian dapat berada pada URL yang diproses atau dicatat oleh hosting, jangan tandai pencarian sebagai ephemeral sebelum konfigurasi dan retensi log project diverifikasi.

Transfer ke penyedia layanan yang bekerja atas instruksi developer dapat dikecualikan dari kategori “dibagikan”; transfer ke penyedia konten/API lain harus dinilai berdasarkan alur aktual, kontrak, dan pengecualian tindakan yang dimulai pengguna. Jangan menjawab “tidak mengumpulkan” hanya karena APK tidak memiliki analytics atau akun. Google menyatakan deklarasi akhir dan kesesuaiannya dengan kebijakan privasi menjadi tanggung jawab penerbit. [Definisi pengumpulan dan berbagi](https://support.google.com/googleplay/android-developer/answer/10787469?hl=en-en) · [Persyaratan data pengguna](https://support.google.com/googleplay/android-developer/answer/10144311)

## Pemeriksaan artefak lokal

Pada 7 Desember 2026, AAB kandidat `com.qurabic.indo` versi 1.0.5/code 6 berukuran 3.082.457 byte (SHA-256 `fee2cb274a82af37b355b6d6a151ddbc0e2213ee0b67912825334dad08b1d356`), dengan target SDK 36. Paket dan tanda tangan divalidasi oleh builder rilis pada pemeriksaan sebelumnya. Manifest bundle hanya mencantumkan `INTERNET`, `ACCESS_NETWORK_STATE`, `WAKE_LOCK`, dan permission receiver internal `com.qurabic.indo.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION`; tidak ada permission lokasi, kamera, mikrofon, storage eksternal, atau advertising ID. Pemeriksaan DEX tidak menemukan AdMob/UMP/Firebase Analytics/Crashlytics; tidak ada native `.so`. AAB menyertakan URL reader Vercel di konfigurasi Capacitor, sehingga trafik WebView dan permintaan pihak ketiga tetap masuk ke penilaian Data safety meski SDK iklan tidak ada.

AAB kandidat ini tidak meminta iklan dan tidak mentransmisikan data ke AdMob/UMP. Jangan deklarasikan praktik iklan untuk build ini hanya karena kode kondisional atau dependency pengembangan ada di repo. Jika AdMob ditambahkan ke rilis berikutnya, ulangi audit artefak dan traffic lalu perbarui deklarasi. Tidak ada traffic dari perangkat Android yang direkam.

## Alur yang terlihat di kode

| Alur | Data yang meninggalkan perangkat | Penerima / tujuan | Bukti dan batas |
|---|---|---|---|
| Pencarian ayat, kata, akar, dan partikel | Pencarian Indonesian dikirim ke Qurabic/Vercel. Pencarian English dikirim ke Qurabic/Vercel lebih dulu; jika jalur Quran Foundation gagal dan tidak ada paket offline lengkap, browser meminta Saheeh International ke Quran.com API v4. | Qurabic/Vercel; Quran Foundation bila jalur terlindungi tersedia; Quran.com bila fallback browser dipakai | Kueri tercantum di URL permintaan dan dapat masuk ke log Vercel saat melewati server; fallback langsung mengirim kueri ke Quran.com. Vercel memublikasikan retensi runtime log berdasarkan paket: Hobby 1 jam, Pro 1 hari, Enterprise 3 hari, dan hingga 30 hari pada Observability Plus. Paket project ini belum terkonfirmasi, jadi masa simpan aktual belum diketahui. Referensi API v4 lama tanpa autentikasi hanya dipakai sebagai fallback sementara; migrasi resmi Quran Foundation mengarahkan integrasi baru ke API berautentikasi. |
| Baca surah, buka studi kata, akar, ayat acak, atau English reader | Surah/bahasa yang dipilih; koordinat ayat/kata; permintaan glos dan terjemahan | Qurabic/Vercel lalu Quran.com; jika fallback terjemahan Indonesia aktif, eQuran.id, Gading Quran API, atau AlQuran Cloud | Hanya saat pengguna membuka/memuat data; belum diuji melalui traffic perangkat. |
| Buka tafsir Indonesia | Nomor surah dan ayat | Server Qurabic/Vercel lalu mirror GitHub yang dipatok | Hak teks sumber masih perlu klarifikasi; ini bukan alur akun. |
| Simpan/perbarui paket offline | Filter resource dan token ketika Content Sync dipakai; jika gate/layanan itu tidak tersedia pada unduhan manual, permintaan berikutnya hanya mengambil file snapshot Tanzil/QuranEnc tetap dari domain Qurabic | Qurabic/Vercel; Quran Foundation hanya saat Content Sync aktif | Snapshot statis diperiksa terhadap manifest hash sebelum disimpan; jalur tersebut tidak mengirim data paket ke Quran Foundation. Otomatisasi refresh QF tetap menunggu limiter dan credentials production. |
| Buka katalog qari | Permintaan katalog kepada Qurabic/Vercel; server kemudian mengambil katalog publik MP3Quran dan mengembalikan metadata rekaman penuh yang tervalidasi | Qurabic/Vercel dan MP3Quran | Produksi mengembalikan 213 rekaman surat penuh pada 4 Desember 2026. Katalog di-cache di browser/WebView untuk dipakai kembali; tidak ada kueri pencarian atau akun yang dikirim dalam permintaan katalog. IP/request metadata dapat diproses oleh hosting; retensi aktual tetap bergantung pada paket dan konfigurasi Vercel project. |
| Putar tilawah pada build production | Permintaan file audio dari perangkat | Al-Afasy memakai audio Quran Foundation/Quran.com; qari bawaan lain dan katalog tambahan memakai MP3Quran | EveryAyah tidak lagi digunakan untuk tilawah Arab. Host audio menerima permintaan serta metadata koneksi. Pengguna dapat menyimpan tilawah Al-Afasy ke storage privat aplikasi setelah data audio Quran Foundation tersinkron. Audio MP3Quran hanya streaming; penyimpanan offline jangka panjang tidak diaktifkan. Audio terjemahan lisan dinonaktifkan di production sampai haknya diverifikasi. |
| Tampilkan iklan Android | Tidak ada pada AAB kandidat yang diperiksa | Tidak ada penerima iklan untuk build ini | AAB tidak memuat AdMob/UMP, ID iklan, maupun permission advertising. Jika rilis berikutnya mengaktifkan ads, audit ulang dan isi deklarasi untuk rilis tersebut. |
| Video kajian | Permintaan pemutar YouTube | Google/YouTube | Hanya ketika pengguna membuka video. |

## Kandidat pengisian Play Console

- **Data dikumpulkan:** jangan pilih “tidak ada” sebelum inspeksi APK dan pengujian traffic. Pencarian dan koordinat ayat memang keluar dari perangkat. Google menyatakan transmisi oleh WebView/SDK juga perlu dinilai, termasuk pemrosesan sementara.
- **Data dibagikan:** belum dapat diputuskan dari repo saja. Quran.com, Quran Foundation, hosting, dan penyedia audio/video menerima permintaan layanan. AAB yang diperiksa tidak memuat AdMob/UMP; masukkan Google AdMob hanya jika rilis lain benar-benar mengaktifkannya. Klasifikasi “shared” bergantung pada definisi Google dan peran pemroses masing-masing.
- **Data tersimpan lokal:** preferensi, riwayat pencarian lokal, akar tersimpan, paket teks/terjemahan, dan audio yang dipilih pengguna berada di storage browser atau privat aplikasi. Ini bukan bukti bahwa data tersebut dikirim ke server.
- **Akun:** aplikasi tidak menyediakan pendaftaran, login, atau sinkronisasi akun. Implementasi Firebase Auth yang tidak terhubung ke layar telah dihapus dari source dan dependency manifest. Ini tidak menggantikan pemeriksaan dependency tree dan traffic pada AAB final sebelum mengisi Data safety.
- **Keamanan:** endpoint yang diperiksa memakai HTTPS. Jangan centang deklarasi enkripsi menyeluruh sampai semua host produksi, redirect, dan traffic SDK diuji.
- **Penghapusan akun/data:** tidak ada akun Qurabic untuk dihapus. Sediakan instruksi hapus data lokal melalui pengaturan Android/browser; konfirmasi pertanyaan Data deletion Play Console berdasarkan jawaban akun dan data aktual.

## Sebelum mengirim formulir

1. Bangun APK/AAB release yang sama dengan artifact yang akan diunggah; inventarisasi semua SDK dan manifest merger.
2. Rekam traffic saat pencarian, buka root/tafsir, sinkron offline, audio, dan YouTube. Rekam consent serta permintaan iklan hanya jika AAB kandidat yang akan diunggah mengaktifkan AdMob.
3. Pastikan paket Vercel yang benar, pengaturan log, dan perjanjian penyedia sebelum mengirim formulir. Batas yang dipublikasikan Vercel bukan bukti konfigurasi project; jangan menyimpulkan “ephemeral” hanya dari tidak adanya tabel database.
4. Lengkapi kategori dan tujuan data menurut formulir Play Console terkini, lalu cocokkan ringkasannya dengan kebijakan privasi.

Rujukan: [Google Play Data safety](https://support.google.com/googleplay/android-developer/answer/10787469?hl=en), [Google Play User Data and SDK requirements](https://support.google.com/googleplay/android-developer/answer/18265346?hl=en), [UMP Android](https://developers.google.com/admob/android/privacy), [Quran Foundation migration guide](https://api-docs.quran.com/docs/quickstart/migration/), kebijakan privasi Qurabic di `app/privacy/PrivacyPolicyContent.tsx`.
