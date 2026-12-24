# Play Store listing draft

Draft for localized English (United States) and Indonesian listings. Google Play currently allows 30 characters for the title, 80 for the short description, and 4,000 for the full description. Keep separate screenshots for each language when the images contain text. See Google's [listing setup](https://support.google.com/googleplay/android-developer/answer/9859152) and [localization guidance](https://support.google.com/googleplay/android-developer/answer/9844778).

This is the single current copy draft; [play-listing-draft.md](play-listing-draft.md) is archived for comparison. Local grapheme counts are English title 24/30, short description 74/80, full description 1,231/4,000; Indonesian title 26/30, short description 73/80, full description 1,298/4,000. Recheck the Play Console counters before submission.

## Submission status: hold

Reviewed 4 December 2026. The production reader was opened in Playwright at a phone viewport; Bookpaper now renders its central reading surface as `rgb(251, 244, 232)` with texture. The same-origin MP3Quran endpoint returns 213 complete-surah recordings, alongside Qurabic's built-in reciters; this is a streaming catalogue, not audio bundled in the app. Playwright has verified the web selector and one timed recording, not Android playback. Quran Foundation's protected recitation/search routes have returned `EDGE_RATE_LIMIT_REQUIRED`. Keep this listing on hold until rights for distributed source material, Play Console declarations, and physical-device behavior are confirmed.

The production site can currently save the complete offline text pack from hash-verified, first-party Tanzil and QuranEnc snapshots when the Content Sync gate is unavailable. Do not add this offline claim to the Play listing until the same flow has passed on a physical Android device. Do not claim recitation downloads until storage and playback have passed a physical Android test and the source rights are confirmed.

## Listing assets

- Feature graphics are prepared in both locales: [English 1024×500](assets/qurabic-feature-en.png) and [Indonesian 1024×500](assets/qurabic-feature-id.png). The [512×512 Play icon](assets/qurabic-play-icon.png) is also ready.
- Final phone screenshots are still missing. Capture them from the signed Android build after device testing; the feature graphics do not replace screenshots.

## English (United States)

**Title**

Qurabic — Quran & Arabic

**Short description**

Read the Quran, listen to recitation, and explore word meanings and roots.

**Full description**

Read the Quran with room to pause, listen, and explore its Arabic.

Qurabic brings verse-by-verse reading together with human recitation, bilingual translations, and word study. Choose a paper tone and text size, or use Focus mode to keep attention on the ayah.

Explore a word in context:

• See Quran.com word-by-word glosses when connected.
• Follow Quranic roots, forms, and occurrences across the corpus.
• Open cited passages from Edward William Lane’s Arabic-English Lexicon when indexed.
• See Quranic Arabic Corpus morphology and grammar labels with their source identified.

Listen and review:

• Listen to human Al-Afasy recitation and browse full-surah recordings from MP3Quran while online.
• Continue to the next ayah or repeat a verse when the selected recitation provides verse timing. Untimed recordings play as a complete surah.

Some particle explanations are AI-assisted study notes. They are labeled as unreviewed and are not presented as dictionary quotations or religious rulings. Source availability varies by entry; a missing source is not replaced with an invented citation.

Qurabic is a reading and language-learning aid. For religious guidance, consult qualified teachers and the cited primary sources.

## Bahasa Indonesia

**Judul**

Qurabic — Al-Qur’an & Arab

**Deskripsi singkat**

Baca Al-Qur’an, dengarkan tilawah, dan telusuri makna kata serta akarnya.

**Deskripsi lengkap**

Baca Al-Qur’an dengan ruang untuk berhenti, menyimak, dan mengenali bahasa Arabnya.

Qurabic memadukan bacaan per ayat, tilawah manusia, terjemahan Indonesia dan Inggris, serta kajian kata. Pilih warna kertas dan ukuran teks, atau gunakan Mode Fokus agar perhatian tetap pada ayat.

Telusuri kata dalam konteks:

• Lihat glos kata per kata dari Quran.com saat tersambung ke internet.
• Ikuti akar, bentuk kata, dan kemunculannya dalam korpus.
• Buka kutipan Edward William Lane, *An Arabic-English Lexicon*, jika tersedia untuk entri tersebut.
• Lihat label morfologi dan tata bahasa Quranic Arabic Corpus dengan sumbernya.

Dengarkan dan ulangi:

• Dengarkan tilawah manusia Al-Afasy dan jelajahi rekaman surat penuh MP3Quran saat online.
• Lanjut otomatis atau ulangi ayat jika rekaman yang dipilih memiliki penanda waktu ayat. Rekaman tanpa penanda diputar sebagai satu surat penuh.

Sebagian penjelasan partikel merupakan catatan belajar berbantuan AI. Catatan itu diberi label belum ditelaah dan tidak disajikan sebagai kutipan kamus atau fatwa. Ketersediaan sumber berbeda pada tiap entri; sumber yang tidak tersedia tidak diganti dengan kutipan rekaan.

Qurabic adalah alat bantu membaca dan belajar bahasa. Untuk bimbingan agama, rujuk guru yang kompeten dan sumber primer yang dicantumkan.

## Release checks before publishing

- Recheck character counts in Play Console after localization; punctuation and Quranic characters count toward the limits.
- Add a public support email in Play Console. Google requires this email on the store listing; the current GitHub issues link is not a substitute. Add the Qurabic website as the recommended contact site. See [Google Play contact details](https://support.google.com/googleplay/android-developer/answer/9859152).
- Verify every listed feature against the signed build, production API access, and a physical Android device.
- Replace browser-captured phone screenshots with captures from the final Android build. Do not use screenshots from the currently deployed site as evidence for a different build.
- Keep this draft unpublished until rights, source disclosures, account declarations, signing, and closed testing are verified in Play Console.
