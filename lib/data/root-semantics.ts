import { QuranicUsagePattern } from '../types/morphology';
import { ROOT_DATABASE } from './roots';
import { getLaneRootRecord } from '../lexicon/lane-loader';
import qbqRootsData from './quran-bil-quran-roots.json';

interface QBQRootItem {
  rootArabic: string;
  meaningEn: string;
  family: string;
  frequency: number;
  mufradatArabic: string;
}

const QBQ_ROOTS: Record<string, QBQRootItem> = (qbqRootsData as unknown) as Record<string, QBQRootItem>;

const normalizeArabicRoot = (root: string) => root.replace(/\s+/g, '').replace(/[أإآٱ]/g, 'ا');
const QBQ_ROOTS_NORMALIZED = new Map<string, QBQRootItem>();
const AMBIGUOUS_QBQ_ROOTS = new Set<string>();
for (const item of Object.values(QBQ_ROOTS)) {
  const key = normalizeArabicRoot(item.rootArabic);
  if (QBQ_ROOTS_NORMALIZED.has(key)) AMBIGUOUS_QBQ_ROOTS.add(key);
  else QBQ_ROOTS_NORMALIZED.set(key, item);
}
for (const key of AMBIGUOUS_QBQ_ROOTS) QBQ_ROOTS_NORMALIZED.delete(key);

export function getQbqRootEntry(rootArabic: string): QBQRootItem | undefined {
  const cleanKey = rootArabic.replace(/\s+/g, '');
  return QBQ_ROOTS[cleanKey] || QBQ_ROOTS_NORMALIZED.get(normalizeArabicRoot(cleanKey));
}

export interface RootSemanticProfile {
  titleIndo: string;
  rootArabicDisplay?: string;
  coreMeaning: string;
  coreMeaningEnglish?: string;
  classicalArabicExcerpt?: string;
  usagePatterns: QuranicUsagePattern[];
  contextualNote?: string;
  meaningsIndonesian: string[];
  meaningSource?: {
    id: 'qac';
    name: string;
    url: string;
    noteIndonesian: string;
    noteEnglish: string;
    relatedSourceName?: string;
    relatedSourceUrl?: string;
    relatedSourceLabelIndonesian?: string;
    relatedSourceLabelEnglish?: string;
  };
}

/**
 * Legacy semantic profiles for selected roots. Provenance and review status
 * vary by entry; use explicit source metadata before presenting a profile as
 * a dictionary definition. Root membership alone is not lexical evidence.
 */
export const CURATED_ROOT_SEMANTICS: Record<string, RootSemanticProfile> = {
  // 1. q-w-l (ق و ل) - Dominant Quranic Speech Root
  'q-w-l': {
    titleIndo: 'Berkata / Mengucapkan / Perkataan / Qaul',
    coreMeaning:
      'Akar ق و ل berkaitan dengan tindakan mengucapkan, menyatakan, atau menyampaikan sesuatu melalui perkataan. Dalam Al-Qur\'an, akar ini menjadi salah satu pilar leksikal terbesar yang mengabadikan firman Allah, dialog para nabi, bantahan kaum ingkar, seruan tauhid, serta adab tutur kata antar-manusia.',
    usagePatterns: [
      {
        title: 'Ucapan dan Perkataan Verbal (Qala / Yaqulu / Qul)',
        description: 'Bentuk verba yang digunakan untuk menyampaikan firman, perintah risalah (Qul), jawaban, dan dialog langsung.',
        examples: ['قَالَ', 'يَقُولُونَ', 'قُلْ', 'قِيلَ']
      },
      {
        title: 'Isi Perkataan & Pernyataan (Qaul)',
        description: 'Bentuk nomina (qaul) yang merujuk pada ucapan berbobot, ketetapan firman, atau anjuran tutur kata yang santun (qaulan layyina).',
        examples: ['قَوْلًا سَدِيدًا', 'قَوْلًا لَّيِّنًا', 'قَوْلُ الْحَقِّ']
      },
      {
        title: 'Pihak Penutur / Yang Berkata (Qa\'il)',
        description: 'Bentuk isim fa\'il untuk menunjuk seseorang yang mengutarakan perkataan atau pertanyaan dalam peristiwa dialog.',
        examples: ['قَالَ قَائِلٌ مِّنْهُمْ']
      },
      {
        title: 'Perkataan yang Dibuat-buat (Taqawwala)',
        description: 'Bentuk verba Form V (taqawwala) untuk menggambarkan tindakan mengada-adakan atau mereka-reka perkataan palsu atas nama Allah.',
        examples: ['وَلَوْ تَقَوَّلَ عَلَيْنَا بَعْضَ الْأَقَاوِيلِ']
      }
    ],
    contextualNote:
      'Perintah "Qul" (Katakanlah!) dalam Al-Qur\'an menegaskan integritas wahyu, di mana Rasulullah saw bertindak sebagai penyampai amanah ilahi persis sebagaimana yang diturunkan.',
    meaningsIndonesian: [
      'Tindakan berbicara, mengucapkan, dan menyampaikan pesan',
      'Isi perkataan, pernyataan, dan ketetapan firman (qaul)',
      'Perintah dakwah dan penegasan wahyu (Qul)',
      'Dialog, perbantahan, dan kesaksian lisan di akhirat'
    ]
  },

  // 2. s-m-w (س م و) - Reference Root
  's-m-w': {
    titleIndo: 'Tinggi / Menjulang / Nama / Penamaan',
    coreMeaning:
      'Akar س م و berkaitan dengan gagasan tinggi, menjulang, atau berada di atas. Dari akar yang sama berkembang penggunaan yang berkaitan dengan nama/penamaan (ism), karena nama mengangkat dan meninggikan penyebutan suatu entitas sehingga dikenal dan dibedakan dari yang lain.',
    usagePatterns: [
      {
        title: 'Langit / Sesuatu yang tinggi',
        description: 'Digunakan untuk menunjuk benda alamiah di atas bumi (as-sama\'), cakrawala, dan alam ketinggian tempat turunnya berkah dan ketetapan Ilahi.',
        examples: ['السَّمَاء', 'السَّمَاوَات']
      },
      {
        title: 'Nama dan Penamaan',
        description: 'Muncul dalam bentuk isim (اسْم) untuk menyebut asma Allah, nama manusia, atau sebutan pengenal.',
        examples: ['بِسْمِ اللَّهِ', 'اسْمُهُ أَحْمَدُ', 'أَسْمَاءً سَمَّيْتُمُوهَا']
      },
      {
        title: 'Penamaan / Tindakan Memberi Nama',
        description: 'Bentuk verbal (سَمَّىٰ / يُسَمُّونَ) digunakan dalam konteks tindakan menetapkan nama atau memberi sebutan.',
        examples: ['سَمَّيْتُهَا مَرْيَمَ', 'إِنَّ الَّذِينَ لَا يُؤْمِنُونَ بِالْآخِرَةِ لَيُسَمُّونَ الْمَلَائِكَةَ']
      },
      {
        title: 'Sesuatu yang Dinamai / Ditetapkan',
        description: 'Bentuk turunan musamma (مُسَمًّى) merujuk pada batas waktu (ajal), jangka waktu, atau perjanjian yang telah ditentukan secara pasti.',
        examples: ['أَجَلٌ مُسَمًّى', 'إِلَىٰ أَجَلٍ مُسَمًّى']
      }
    ],
    contextualNote:
      'Kesamaan akar tidak berarti seluruh turunannya memiliki arti yang identik. Hubungan akar menunjukkan keterkaitan leksikal dasar (ketinggian & pengenalan), sedangkan makna aktual ditentukan oleh bentuk kata (sharaf) dan konteks pembicaraan dalam ayat.',
    meaningsIndonesian: [
      'Ketinggian dan keluhuran derajat',
      'Langit dan alam atas semesta (as-sama\')',
      'Nama dan penyebutan pengenal (ism)',
      'Penetapan sebutan dan pemberian nama (tasmiyah)',
      'Batas ketetapan yang telah ditentukan (musamma)'
    ]
  },

  // 3. E-f-w (ع ف و) - Forgiveness & Pardoning
  'E-f-w': {
    titleIndo: 'Memaafkan / Menghapus Kesalahan / Kelapangan',
    coreMeaning:
      'Akar ع ف و secara etimologi merujuk pada tindakan melenyapkan atau menghapus bekas tapak hingga tiada bersisa. Dalam Al-Qur\'an, \'afw adalah kerelaan hati untuk memaafkan kesalahan dan dosa tanpa meninggalkan dendam, hukuman, maupun celaan.',
    usagePatterns: [
      {
        title: 'Pemaafan Allah atas Dosa Hamba (Al-\'Afuww)',
        description: 'Sifat kemurahan Allah yang senang menghapus dosa dan membebaskan hamba dari catatan kesalahan.',
        examples: ['إِنَّ اللَّهَ كَانَ عَفُوًّا غَفُورًا', 'وَيَعْفُو عَنْ كَثِيرٍ']
      },
      {
        title: 'Sikap Pemaaf Antar-Sesama',
        description: 'Anjuran akhlak mulia untuk berlapang dada, mengabaikan perlakuan buruk, dan memberi maaf.',
        examples: ['خُذِ الْعَفْوَ وَأْمُرْ بِالْعُرْفِ', 'وَأَنْ تَعْفُوا أَقْرَبُ لِلتَّقْوَىٰ']
      },
      {
        title: 'Kelapangan / Harta Berlebih',
        description: 'Kelebihan rezeki setelah tercukupinya kebutuhan pokok yang disalurkan untuk infak.',
        examples: ['وَيَسْأَلُونَكَ مَاذَا يُنْفِقُونَ قُلِ الْعَفْوَ']
      }
    ],
    contextualNote:
      'Tingkatan \'afw (memaafkan) lebih luhur daripada sekadar menahan amarah (kazhm al-ghaizh), karena \'afw melenyapkan sisa kebencian di dalam hati.',
    meaningsIndonesian: [
      'Menghapus dosa dan memaafkan tanpa membalas',
      'Kelapangan hati dalam memaklumi kekurangan sesama',
      'Kelebihan rezeki yang dinafkahkan di jalan kebaikan'
    ]
  },

  // 4. x-w-f (خ و ف) - Golden Benchmark Root
  'x-w-f': {
    titleIndo: 'Rasa Takut / Kekhawatiran / Kewaspadaan / Khauf',
    coreMeaning:
      'Akar خ و ف berkaitan dengan gagasan rasa takut, kekhawatiran batin, kegentaran, atau kecemasan terhadap sesuatu yang dibenci yang diperkirakan akan terjadi di masa depan.',
    usagePatterns: [
      {
        title: 'Takut kepada Allah (Khauf Ibadah)',
        description: 'Sikap batin orang beriman yang gentar akan keagungan, ancaman, dan hisab Allah sehingga terdorong untuk taat dan menjauhi maksiat.',
        examples: ['فَلَا تَخَافُوهُمْ وَخَافُونِ', 'يَخَافُونَ رَبَّهُمْ']
      },
      {
        title: 'Takut Alami / Manusiawi',
        description: 'Kekhawatiran naluriah manusia terhadap bahaya musuh, ancaman fisik, atau ketidakpastian.',
        examples: ['فَأَوْجَسَ فِي نَفْسِهِ خِيفَةً', 'خَوْفًا وَطَمَعًا']
      },
      {
        title: 'Ancaman / Menakut-nakuti',
        description: 'Bentuk verba transitif (khawwafa) untuk menakut-nakuti hamba melalui tanda-tanda kekuasaan atau bisikan setan.',
        examples: ['وَمَا نُرْسِلُ بِالْآيَاتِ إِلَّا تَخْوِيفًا', 'الشَّيْطَانُ يُخَوِّفُ أَوْلِيَاءَهُ']
      },
      {
        title: 'Rasa Takut yang Dilenyapkan',
        description: 'Ketiadaan rasa takut dan kesedihan bagi para kekasih Allah dan orang-orang beriman di akhirat.',
        examples: ['فَلَا خَوْفٌ عَلَيْهِمْ وَلَا هُمْ يَحْزَنُونَ']
      }
    ],
    contextualNote:
      'Dalam Al-Qur\'an, rasa takut terpuji (khauf kepada Allah) berpasangan dengan rasa harap (thama\'/raja\'), melahirkan keseimbangan jiwa yang senantiasa waspada dan optimis.',
    meaningsIndonesian: [
      'Rasa takut dan kegentaran hati kepada Allah',
      'Kekhawatiran manusiawi terhadap bahaya',
      'Peringatan ancaman siksa dan hisab',
      'Kewaspadaan batin dalam memelihara ketaatan'
    ]
  },

  // 5. S-b-r (ص ب ر)
  'S-b-r': {
    titleIndo: 'Sabar / Menahan Diri / Keteguhan Hati',
    coreMeaning:
      'Akar ص ب ر berkaitan dengan gagasan menahan, mengikat, atau membatasi diri. Dalam konteks Qur\'ani, sabar adalah keteguhan jiwa dalam memegang ketaatan, menahan diri dari dorongan hawa nafsu, serta ketabahan saat menghadapi cobaan dan takdir yang berat.',
    usagePatterns: [
      {
        title: 'Sabar dalam Menjalankan Ketaatan',
        description: 'Keteguhan dan konsistensi dalam beribadah dan menegakkan kebenaran tanpa putus asa.',
        examples: ['وَاصْطَبِرْ عَلَيْهَا', 'وَاصْبِرْ لِحُكْمِ رَبِّكَ']
      },
      {
        title: 'Sabar Menghadapi Ujian & Musibah',
        description: 'Ketenangan batin dan sikap ridha tanpa keluh kesah saat ditimpa kesulitan hidup.',
        examples: ['الصَّابِرِينَ فِي الْبَأْسَاءِ وَالضَّرَّاءِ', 'إِنَّمَا يُوَفَّى الصَّابِرُونَ أَجْرَهُم']
      },
      {
        title: 'Sabar Menahan Diri dari Kezaliman',
        description: 'Kemampuan menahan amarah dan tidak membalas kejahatan dengan kejahatan serupa.',
        examples: ['وَلَمَنْ صَبَرَ وَغَفَرَ إِنَّ ذَٰلِكَ لَمِنْ عَزْمِ الْأُمُورِ']
      }
    ],
    contextualNote:
      'Sabar dalam Islam bukan kepasrahan yang lemah, melainkan kekuatan aktif untuk mengendalikan diri dan bertahan di jalan kebenaran.',
    meaningsIndonesian: [
      'Ketabahan dan keteguhan hati menghadapi cobaan',
      'Kemampuan menahan diri dari hawa nafsu dan amarah',
      'Konsistensi dalam menjalankan ketaatan dan ibadah',
      'Ketenangan jiwa dan optimisme bersandar kepada Allah'
    ]
  },

  // 6. S-l-w (ص ل و)
  'S-l-w': {
    titleIndo: 'Shalat / Doa / Hubungan Spiritual / Shalawat',
    coreMeaning:
      'Akar ص ل و berkaitan dengan jalinan hubungan, penghubung (shilah), ketundukan beribadah kepada Allah (shalat), serta doa permohonan ampunan, berkah, dan rahmat (shalawat).',
    usagePatterns: [
      {
        title: 'Ibadah Shalat Fardhu & Sunnah',
        description: 'Rukun ibadah praktis yang menghubungkan hamba langsung dengan Sang Pencipta.',
        examples: ['أَقِيمُوا الصَّلَاةَ', 'الَّذِينَ هُمْ عَلَىٰ صَلَاتِهِمْ دَائِمُونَ']
      },
      {
        title: 'Shalawat Allah & Malaikat',
        description: 'Limpahan rahmat, pujian, dan ampunan dari Allah serta permohonan doa dari para malaikat bagi Nabi dan orang beriman.',
        examples: ['إِنَّ اللَّهَ وَمَلَائِكَتَهُ يُصَلُّونَ عَلَى النَّبِيِّ', 'هُوَ الَّذِي يُصَلِّي عَلَيْكُمْ']
      },
      {
        title: 'Doa Kebaikan / Keberkahan',
        description: 'Doa kebaikan yang dipanjatkan seorang rasul atau manusia bagi sesamanya.',
        examples: ['وَصَلِّ عَلَيْهِمْ إِنَّ صَلَاتَكَ سَكَنٌ لَهُمْ']
      }
    ],
    contextualNote:
      'Makna shalat mencakup dimensi ritual lahiriah dan koneksi batiniah yang mencegah perbuatan keji dan munkar.',
    meaningsIndonesian: [
      'Ibadah shalat sebagai tiang agama dan komunikasi hamba-Nya',
      'Limpahan rahmat dan pengagungan Allah (shalawat)',
      'Doa permohonan berkah, ketenangan, dan ampunan'
    ]
  },

  // 7. r-H-m (ر ح م)
  'r-H-m': {
    titleIndo: 'Rahmat / Kasih Sayang / Rahim / Kelembutan',
    coreMeaning:
      'Akar ر ح م berkaitan dengan kelembutan, kebaikan hati, dan dorongan memberi perlindungan serta anugerah. Dari akar ini lahir nama Allah Ar-Rahman dan Ar-Rahim, serta rahim seorang ibu sebagai tempat pemeliharaan janin penuh cinta.',
    usagePatterns: [
      {
        title: 'Sifat Kasih Sayang Allah yang Menyeluruh',
        description: 'Rahmat Allah yang mendahului murka-Nya dan mencakup seluruh makhluk di alam semesta.',
        examples: ['وَرَحْمَتِي وَسِعَتْ كُلَّ شَيْءٍ', 'بِسْمِ اللَّهِ الرَّحْمَـٰنِ الرَّحِيمِ']
      },
      {
        title: 'Pertalian Kerabat & Silaturrahim',
        description: 'Hubungan kekeluargaan dan kasih sayang antarsesama manusia.',
        examples: ['وَأُولُو الْأَرْحَامِ بَعْضُهُمْ أَوْلَىٰ بِبَعْضٍ']
      },
      {
        title: 'Pengampunan & Penyelamatan',
        description: 'Kasih sayang Ilahi yang membebaskan hamba dari siksaan dan mengantarkan ke surga.',
        examples: ['رَبَّنَا آتِنَا مِنْ لَدُنْكَ رَحْمَةً', 'يُدْخِلُ مَنْ يَشَاءُ فِي رَحْمَتِهِ']
      }
    ],
    contextualNote:
      'Ar-Rahman adalah kasih sayang hakiki yang meluas bagi seluruh makhluk, sedangkan Ar-Rahim adalah rahmat khusus yang abadi bagi orang-orang beriman.',
    meaningsIndonesian: [
      'Kasih sayang mutlak yang melimpah bagi seluruh alam',
      'Kelembutan, pengampunan, dan pertolongan Ilahi',
      'Ikatan persaudaraan dan kekerabatan (rahim)'
    ]
  },

  // 8. H-m-d (ح م د)
  'H-m-d': {
    titleIndo: 'Pujian / Sanjungan / Kesyukuran / Hamdalah',
    coreMeaning:
      'Akar ح م د merujuk pada sanjungan dan pujian yang tulus atas dasar cinta (mahabbah) dan pengagungan (ta\'zhim), yang ditujukan kepada Dzat yang berbuat kebaikan atas kehendak dan kesempurnaan sifat-Nya sendiri.',
    usagePatterns: [
      {
        title: 'Pujian Mutlak bagi Allah',
        description: 'Pengakuan bahwa segala ragam pujian di langit dan bumi hanya berhak dimiliki oleh Allah semata.',
        examples: ['الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ', 'وَهُوَ اللَّهُ لَا إِلَـٰهَ إِلَّا هُوَ لَهُ الْحَمْدُ']
      },
      {
        title: 'Kedudukan Terpuji (Maqam Mahmud)',
        description: 'Derajat kemuliaan tertinggi yang dianugerahkan Allah kepada Nabi Muhammad saw di akhirat.',
        examples: ['عَسَىٰ أَنْ يَبْعَثَكَ رَبُّكَ مَقَامًا مَحْمُودًا']
      },
      {
        title: 'Pujian Alam Semesta',
        description: 'Seluruh makhluk bertasbih dan memuji kesucian Sang Pencipta.',
        examples: ['وَإِنْ مِنْ شَيْءٍ إِلَّا يُسَبِّحُ بِحَمْدِهِ']
      }
    ],
    contextualNote:
      'Hamd lebih tinggi dari madah (pujian fisik) dan syukr (terima kasih atas nikmat), karena hamd memuji keindahan Dzat dan kesempurnaan perbuatan sekaligus.',
    meaningsIndonesian: [
      'Segala puji dan sanjungan sempurna bagi Allah',
      'Pujian berpadu rasa cinta dan pengagungan mutlak',
      'Derajat dan kedudukan yang terpuji di sisi-Nya'
    ]
  },

  // 9. k-Z-b (ك ذ ب)
  'k-Z-b': {
    titleIndo: 'Dusta / Kebohongan / Pendustaan Ayat',
    coreMeaning:
      'Akar ك ذ ب berkaitan dengan ketidaksesuaian antara perkataan dan kenyataan (kebohongan), serta sikap keras kepala dalam menolak dan mendustakan kebenaran wahyu, ayat, dan para rasul.',
    usagePatterns: [
      {
        title: 'Mendustakan Ayat & Hari Pembalasan',
        description: 'Penolakan kaum ingkar terhadap bukti-bukti kenabian dan kepastian akhirat.',
        examples: ['وَكَذَّبُوا بِآيَاتِنَا كِذَّابًا', 'الَّذِينَ يُكَذِّبُونَ بِيَوْمِ الدِّينِ']
      },
      {
        title: 'Mengada-adakan Kebohongan atas Nama Allah',
        description: 'Tindakan syirik dan fatwa palsu yang menisbatkan kebohongan kepada wahyu.',
        examples: ['وَيَوْمَ الْقِيَامَةِ تَرَى الَّذِينَ كَذَبُوا عَلَى اللَّهِ']
      },
      {
        title: 'Mendustakan Para Rasul',
        description: 'Sejarah umat terdahulu yang menuduh rasul mereka sebagai pembohong.',
        examples: ['فَقَدْ كُذِّبَتْ رُسُلٌ مِنْ قَبْلِكَ']
      }
    ],
    contextualNote:
      'Dalam Al-Qur\'an, kata kazdzaba (Form II) mengandung makna mendustakan atau menganggap bohong ajaran kebenaran secara aktif.',
    meaningsIndonesian: [
      'Perkataan bohong dan pemutarbalikan fakta',
      'Penolakan dan pendustaan terhadap ayat serta rasul',
      'Mengada-adakan kedustaan dalam urusan agama'
    ]
  },

  // 10. A-m-n (أ م ن)
  'A-m-n': {
    titleIndo: 'Iman / Aman / Ketenangan / Kepercayaan',
    coreMeaning:
      'Akar أ م ن berkaitan dengan rasa aman dari marabahaya, ketenangan jiwa dari ketakutan, serta kepercayaan penuh dalam membenarkan kebenaran wahyu Allah (iman).',
    usagePatterns: [
      {
        title: 'Keimanan Hati & Amal Saleh',
        description: 'Keyakinan kokoh kepada Allah, malaikat, kitab, rasul, dan hari akhir.',
        examples: ['آمَنَ الرَّسُولُ بِمَا أُنْزِلَ إِلَيْهِ', 'الَّذِينَ آمَنُوا وَعَمِلُوا الصَّالِحَاتِ']
      },
      {
        title: 'Rasa Aman & Perlindungan',
        description: 'Negeri dan jiwa yang terlindung dari kelaparan, ketakutan, dan ancaman.',
        examples: ['وَآمَنَهُمْ مِنْ خَوْفٍ', 'رَبِّ اجْعَلْ هَـٰذَا بَلَدًا آمِنًا']
      },
      {
        title: 'Amanah & Kejujuran',
        description: 'Tanggung jawab yang dipercayakan untuk dijaga dan ditunaikan dengan benar.',
        examples: ['إِنَّ اللَّهَ يَأْمُرُكُمْ أَنْ تُؤَدُّوا الْأَمَانَاتِ']
      }
    ],
    contextualNote:
      'Iman sejati melahirkan rasa aman di dalam hati dan menjamin keamanan bagi sesama manusia.',
    meaningsIndonesian: [
      'Keyakinan teguh dan ketundukan hati (iman)',
      'Perlindungan dan terbebas dari rasa takut (aman)',
      'Penjagaan janji dan kepercayaan (amanah)'
    ]
  },

  // 11. k-f-r (ك ف ر)
  'k-f-r': {
    titleIndo: 'Kafir / Mengingkari / Menutupi Kebenaran / Kufur',
    coreMeaning:
      'Akar ك ف ر secara etimologi merujuk pada tindakan menutupi sesuatu (seperti tanah yang menutupi benih). Dalam konteks Qur\'ani, kata ini digunakan untuk menggambarkan penutupan hati dari cahaya kebenaran serta pengingkaran terhadap nikmat dan keesaan Allah.',
    usagePatterns: [
      {
        title: 'Pengingkaran Akidah (Kekafiran)',
        description: 'Menolak beriman kepada Allah dan rasul-Nya.',
        examples: ['إِنَّ الَّذِينَ كَفَرُوا سَوَاءٌ عَلَيْهِمْ', 'لَمْ يَكُنِ الَّذِينَ كَفَرُوا']
      },
      {
        title: 'Mengingkari Nikmat (Kufur Nikmat)',
        description: 'Ketidaksyukuran atas karunia dan pemberian Allah.',
        examples: ['فَاذْكُرُونِي أَذْكُرْكُمْ وَاشْكُرُوا لِي وَلَا تَكْفُرُونِ']
      },
      {
        title: 'Menghapus Kesalahan (Kafarat / Menutupi Dosa)',
        description: 'Bentuk takfir (Form II) berarti Allah menutupi dan mengampuni dosa hamba-Nya.',
        examples: ['رَبَّنَا فَاغْفِرْ لَنَا ذُنُوبَنَا وَكَفِّرْ عَنَّا سَيِّئَاتِنَا']
      }
    ],
    contextualNote:
      'Konsep kufur dalam Al-Qur\'an berlawanan dengan iman dan syukur; sedangkan kafarat adalah sarana penutup kesalahan.',
    meaningsIndonesian: [
      'Menutup diri dan mengingkari kebenaran wahyu',
      'Ketidaksyukuran atas limpahan karunia (kufur nikmat)',
      'Penghapusan dan penutupan dosa (takfir/kafarat)'
    ]
  },

  // 12. E-l-m (ع ل م)
  'E-l-m': {
    titleIndo: 'Ilmu / Mengetahui / Pemahaman / Tanda Pengenal',
    coreMeaning:
      'Akar ع ل م berkaitan dengan tersingkapnya hakikat sesuatu sehingga jelas diketahui, tanda pengenal (alam), serta pengetahuan yang mendalam yang membedakan sesuatu dari keraguan.',
    usagePatterns: [
      {
        title: 'Pengetahuan Mahaluas Allah',
        description: 'Ilmu Allah yang meliputi segala sesuatu yang tampak maupun yang gaib.',
        examples: ['وَاللَّهُ بِكُلِّ شَيْءٍ عَلِيمٌ', 'عَالِمِ الْغَيْبِ وَالشَّهَادَةِ']
      },
      {
        title: 'Ilmu Wahyu & Petunjuk bagi Manusia',
        description: 'Pengetahuan yang diajarkan Allah kepada manusia agar memahami tujuan penciptaan.',
        examples: ['عَلَّمَ الْإِنْسَانَ مَا لَمْ يَعْلَمْ', 'وَقُلْ رَبِّ زِدْنِي عِلْمًا']
      },
      {
        title: 'Tanda & Batas Alam (Alam Semesta)',
        description: 'Makhluk dan alam semesta sebagai tanda nyata keagungan Sang Pencipta.',
        examples: ['الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ', 'وَعَلَامَاتٍ وَبِالنَّجْمِ هُمْ يَهْتَدُونَ']
      }
    ],
    contextualNote:
      'Ilmu dalam perspektif Qur\'ani selalu menuntut rasa takut dan tunduk kepada Allah (khasyyah).',
    meaningsIndonesian: [
      'Pengetahuan dan kearifan yang bersumber dari wahyu',
      'Ilmu Allah yang meliputi yang gaib dan nyata',
      'Tanda-tanda kebesaran Pencipta di alam semesta'
    ]
  },

  // 13. w-q-y (و ق ي)
  'w-q-y': {
    titleIndo: 'Takwa / Menjaga Diri / Perlindungan / Membentengi',
    coreMeaning:
      'Akar و ق ي berkaitan dengan gagasan menjaga, melindungi, atau membuat benteng/tameng pelindung (wiqayah) dari bahaya. Dari akar ini lahir istilah Taqwa: membentengi diri dari kemurkaan dan azab Allah dengan menjalankan perintah-Nya dan menjauhi larangan-Nya.',
    usagePatterns: [
      {
        title: 'Ketakwaan Orang Beriman',
        description: 'Sikap waspada dan taat yang menjadi bekal terbaik hamba di dunia dan akhirat.',
        examples: ['يَا أَيُّهَا الَّذِينَ آمَنُوا اتَّقُوا اللَّهَ', 'إِنَّ أَكْرَمَكُمْ عِنْدَ اللَّهِ أَتْقَاكُمْ']
      },
      {
        title: 'Perlindungan dari Azab & Bahaya',
        description: 'Pertolongan Allah yang membentengi hamba dari kehancuran dan kejahatan.',
        examples: ['فَوَقَاهُمُ اللَّهُ شَرَّ ذَٰلِكَ الْيَوْمِ', 'وَقِنَا عَذَابَ النَّارِ']
      },
      {
        title: 'Menjaga Diri dan Keluarga',
        description: 'Tanggung jawab membimbing keluarga agar terhindar dari api neraka.',
        examples: ['قُوا أَنْفُسَكُمْ وَأَهْلِيكُمْ نَارًا']
      }
    ],
    contextualNote:
      'Takwa bukan sekadar rasa takut, melainkan kesadaran aktif untuk senantiasa berjalan dalam koridor ridha Ilahi.',
    meaningsIndonesian: [
      'Ketakwaan sejati dan ketundukan menjalankan perintah Allah',
      'Membentengi diri dari azab dan murka Ilahi',
      'Perlindungan dan keselamatan dari keburukan'
    ]
  },

  // 14. k-*-b (ك ذ ب) - Lying, Falsehood, Denial of Truth
  'k-*-b': {
    titleIndo: 'Dusta / Berbohong / Mengingkari Kebenaran / Menyalahi Realitas',
    coreMeaning:
      'Akar ك ذ ب (k-dh-b) melandasi gagasan pokok tentang ketiadaan kesesuaian antara apa yang diucapkan atau diyakini dengan hakikat kenyataan yang sebenarnya (kebalikan dari ص د ق / kejujuran dan kesesuaian faktual). Dalam Al-Qur\'an, akar ini mencakup tiga dimensi: (1) kedustaan lisan terhadap Allah dan ayat-ayat-Nya, (2) kemunafikan amalan ketika lisan mengaku beriman padahal batin mengingkari, dan (3) angan-angan palsu yang memperdaya manusia.',
    usagePatterns: [
      {
        title: 'Kedustaan Lisan & Pengingkaran Wahyu (Kadzaba / Yakdzibu)',
        description: 'Bentuk verba Form I yang merujuk pada ucapan bohong atau penyampaian kabar yang bertentangan dengan kebenaran faktual.',
        examples: ['يَكْذِبُونَ', 'كَذَبُوا عَلَىٰ أَنْفُسِهِمْ', 'إِنْ كَانَ مِنَ الْكَاذِبِينَ']
      },
      {
        title: 'Mendustakan Kebenaran & Utusan Allah (Kadz-dzaba)',
        description: 'Bentuk verba Form II (intensif) yang bermakna aktif menolak, menuduh bohong, atau menyangkal kebenaran risalah rasul dan hari pembalasan.',
        examples: ['وَكَذَّبُوا بِآيَاتِنَا كِذَّابًا', 'فَكَذَّبُوهُ فَعَقَرُوهَا']
      },
      {
        title: 'Hakikat Dusta & Berita Palsu (Kadzib / Kidzb)',
        description: 'Bentuk nomina (masdar) yang merujuk pada substansi kebohongan, tuduhan palsu, atau kebatilan.',
        examples: ['وَجَاءُوا عَلَىٰ قَمِيصِهِ بِدَمٍ كَذِبٍ', 'تَفْتَرُونَ عَلَى اللَّهِ الْكَذِبَ']
      },
      {
        title: 'Pelaku Dusta yang Melampaui Batas (Kadz-dzab / Kadzib)',
        description: 'Bentuk isim fa\'il dan mubalaghah (penyengatan) untuk menyebut pembohong kronis atau pendusta ajaran wahyu.',
        examples: ['إِنَّ اللَّهَ لَا يَهْدِي مَنْ هُوَ مُسْرِفٌ كَذَّابٌ', 'كَٰذِبُونَ']
      }
    ],
    contextualNote:
      'Dalam QS. At-Taubah: 77, kata يَكْذِبُونَ menyoroti watak dasar kaum munafik yang merusak perjanjian dengan Allah karena kebiasaan berbohong yang telah mendarah daging.',
    meaningsIndonesian: [
      'Menyatakan sesuatu yang bertolak belakang dari kebenaran (dusta)',
      'Mendustakan dan menolak ayat-ayat Allah serta seruan para rasul',
      'Kemunafikan dan pengingkaran ikrar iman',
      'Kebatilan dan kepalsuan klaim sesat'
    ]
  },

  // 9. k-w-n (ك و ن) - Dominant Existential & Creation Root (1,390 Occurrences)
  'k-w-n': {
    titleIndo: 'Wujud / Keberadaan / Terjadi / Menjadi / Kepastian Ketetapan (Kāna / Kun)',
    coreMeaning:
      'Akar ك و ن melandasi gagasan penetapan wujud (al-kaun wal-wujūd), kepastian eksistensi suatu hal, peralihan keadaan (ash-shairūrah), dan kehendak penciptaan mutlak Allah melalui titah "Kun fa yakūn". Dalam bahasa Arab Al-Qur\'an, kata kerja kāna bukan sekadar predikat lampau biasa, melainkan sering berfungsi menetapkan sifat azali dan kekal bagi Allah swt.',
    usagePatterns: [
      {
        title: 'Penetapan Sifat Azali & Kekal Allah (Kāna Allāhu...)',
        description: 'Bentuk verba yang menetapkan bahwa sifat kesempurnaan Allah (Maha Pengampun, Maha Mengetahui, Maha Bijaksana) senantiasa ada dan tidak pernah terputus oleh dimensi waktu.',
        examples: ['وَكَانَ اللَّهُ غَفُورًا رَحِيمًا', 'وَكَانَ اللَّهُ عَلِيمًا حَكِيمًا', 'وَكَانَ اللَّهُ بِمَا تَعْمَلُونَ بَصِيرًا']
      },
      {
        title: 'Titah Penciptaan Mutlak (Kun fa Yakūn)',
        description: 'Bentuk fi\'il amr (perintah "Kun") yang menunjukkan keagungan kuasa Allah di mana segala sesuatu tercipta seketika tanpa perantara yang rumit saat Dia berkehendak.',
        examples: ['إِذَا قَضَىٰ أَمْرًا فَإِنَّمَا يَقُولُ لَهُ كُنْ فَيَكُونُ', 'إِنَّمَا أَمْرُهُ إِذَا أَرَادَ شَيْئًا أَنْ يَقُولَ لَهُ كُنْ فَيَكُونُ']
      },
      {
        title: 'Peristiwa Masa Lampau & Kondisi Umat Terdahulu',
        description: 'Menjelaskan sejarah, watak, dan keadaan umat manusia serta akibat dari ketaatan atau keingkaran mereka.',
        examples: ['كَانُوا لَا يَتَنَاهَوْنَ عَنْ مُنْكَرٍ فَعَلُوهُ', 'كَانَ النَّاسُ أُمَّةً وَاحِدَةً']
      },
      {
        title: 'Nomina Tempat & Kedudukan (Makān / Makānah)',
        description: 'Bentuk isim makan yang menunjukkan tempat fisik, kedudukan terhormat, atau ruang keberadaan suatu entitas.',
        examples: ['مَكَانًا شَرْقِيًّا', 'مَكَانًا عَلِيًّا', 'اعْمَلُوا عَلَىٰ مَكَانَتِكُمْ']
      }
    ],
    contextualNote:
      'Imam Ar-Raghib Al-Ashfahani dalam Al-Mufradat menjelaskan bahwa "al-kaun" adalah pemunculan sesuatu dari ketiadaan menuju keberadaan nyata, sedangkan dalam kalam Ilahi kata "kāna" menegaskan hakikat yang pasti dan tak tergoyahkan.',
    meaningsIndonesian: [
      'Penetapan keberadaan dan hakikat sifat kekal Allah (kāna Allāh)',
      'Titah penciptaan seketika dengan kehendak mutlak (Kun fa yakūn)',
      'Kondisi, tabiat, dan rekam jejak perilaku manusia (kānū)',
      'Tempat, ruang eksistensi, dan kedudukan martabat (makān)'
    ]
  },

  // 10. A-l-h (ا ل ه) - The Supreme Divine Root (2,851 Occurrences)
  'A-l-h': {
    titleIndo: 'Ketuhanan / Sembahan yang Haq / Pengagungan & Cinta Mutlak (Allāh / Ilāh)',
    coreMeaning:
      'Akar ا ل ه melandasi gagasan ketundukan batin yang disertai rasa cinta mendalam (al-mahabbah), ketakjuban, dan pengagungan mutlak kepada Dzat Yang Maha Melindungi (Al-Ma\'lūh). Dari akar inilah lahir nama agung Allah (Lafzhul Jalālah) serta kata Ilāh (Tuhan sesembahan).',
    usagePatterns: [
      {
        title: 'Lafzhul Jalālah (Allāh)',
        description: 'Nama Dzat Yang Maha Suci, poros seluruh nama-nama indah (Asmaul Husna), yang mencakup segala sifat kesempurnaan mutlak.',
        examples: ['اللَّهِ', 'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ', 'قُلْ هُوَ اللَّهُ أَحَدٌ']
      },
      {
        title: 'Konsep Ketuhanan & Pemurnian Tauhid (Ilāh)',
        description: 'Pernyataan bahwa tidak ada sesembahan yang berhak diibadahi dengan benar di alam semesta selain Dzat Yang Tunggal.',
        examples: ['وَإِلَٰهُكُمْ إِلَٰهٌ وَاحِدٌ', 'لَا إِلَٰهَ إِلَّا أَنْتَ سُبْحَانَكَ']
      }
    ],
    contextualNote:
      'Ibnu Katsir dan para ahli tafsir menegaskan bahwa nama Allah adalah al-ism al-a\'zham (nama paling agung) yang tidak boleh disematkan kepada selain Dzat Pencipta.',
    meaningsIndonesian: [
      'Dzat Yang Maha Suci, Esa, dan Satu-satunya yang berhak disembah (Allāh)',
      'Sesembahan yang ditaati dengan penuh cinta dan ketundukan batin (Ilāh)',
      'Pemurnian Tauhid dan penolakan tandingan sekutu bagi-Nya'
    ]
  },

  // 11. r-b-b (ر ب ب) - Divine Lordship & Nurturance (980 Occurrences)
  'r-b-b': {
    titleIndo: 'Pemeliharaan / Pendidik / Pemilik / Pengatur Semesta (Ar-Rabb)',
    coreMeaning:
      'Akar ر ب ب berkaitan dengan tindakan merawat, memelihara, mendidik, dan membimbing suatu ciptaan tahap demi tahap menuju kesempurnaan hakikinya (at-tarbiyah). Ar-Rabb adalah Penguasa yang mengurus seluruh kebutuhan hamba-Nya dengan penuh kasih dan hikmah.',
    usagePatterns: [
      {
        title: 'Rabb Semesta Alam (Rabbul-\'Ālamīn)',
        description: 'Gelar ketuhanan yang menegaskan bahwa seluruh galaksi, alam malaikat, jin, dan manusia berada di bawah asuhan dan pengawasan Allah.',
        examples: ['الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ', 'قَالَ فِرْعَوْنُ وَمَا رَبُّ الْعَالَمِينَ']
      },
      {
        title: 'Munajat Hamba kepada Sang Pemelihara (Rabbanā / Rabbī)',
        description: 'Seruan doa yang paling sering dipanjatkan para nabi dan orang-orang saleh saat memohon ampunan, bimbingan, dan ketabahan.',
        examples: ['رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً', 'رَبِّ اغْفِرْ لِي وَلِوَالِدَيَّ']
      }
    ],
    contextualNote:
      'Ibnu Jarir Ath-Thabari menjelaskan bahwa Ar-Rabb adalah Dzat yang memiliki hak kepemilikan mutlak (Al-Malik), yang ditaati perintah-Nya (As-Sayyid), dan yang memperbaiki urusan makhluk-Nya (Al-Mushlih).',
    meaningsIndonesian: [
      'Pemilik, Pencipta, dan Penguasa mutlak seluruh alam (Ar-Rabb)',
      'Pendidik dan pembimbing ruhani manusia tahap demi tahap (At-Tarbiyah)',
      'Tumpuan permohonan doa dan pertolongan hidup (Rabbanā)'
    ]
  },

  // 12. E-m-l (ع م ل) - Action & Moral Praxis (360 Occurrences)
  'E-m-l': {
    titleIndo: 'Amal / Bekerja / Perbuatan Nyata / Konsekuensi Moral (\'Amila / \'Amal)',
    coreMeaning:
      'Akar ع م ل merujuk pada perbuatan yang dilakukan dengan niat, kesadaran akal, dan kehendak ikhtiar manusia. Dalam Al-Qur\'an, amal saleh hampir selalu digandengkan berdampingan dengan iman sebagai pembuktian nyata dari keyakinan batin.',
    usagePatterns: [
      {
        title: 'Amal Saleh Pasangan Keimanan',
        description: 'Tindakan kebajikan yang sesuai syariat dan ikhlas karena Allah sebagai prasyarat keselamatan akhirat.',
        examples: ['الَّذِينَ آمَنُوا وَعَمِلُوا الصَّالِحَاتِ', 'فَمَنْ يَعْمَلْ مِثْقَالَ ذَرَّةٍ خَيْرًا يَرَهُ']
      },
      {
        title: 'Balasan dan Rekam Jejak Perbuatan',
        description: 'Penegasan bahwa setiap manusia akan menuai hasil amalannya secara adil tanpa ada yang dizalimi.',
        examples: ['لِيَجْزِيَ الَّذِينَ أَسَاءُوا بِمَا عَمِلُوا', 'وَوُفِّيَتْ كُلُّ نَفْسٍ مَا عَمِلَتْ']
      }
    ],
    contextualNote:
      'Al-Qur\'an menegaskan konsep integritas amaliyah: iman tanpa amal adalah kekosongan, sedangkan amal tanpa iman laksana debu yang diterbangkan angin.',
    meaningsIndonesian: [
      'Bekerja, bertindak, dan berbuat dengan niat ikhtiar (\'Amila)',
      'Amal saleh kebajikan sebagai bukti keimanan sejati',
      'Catatan dan pertanggungjawaban amalan di mahkamah Ilahi'
    ]
  },

  // 13. d-x-l (د خ ل) - Entering, Commitment & Sanctuary (126 Occurrences)
  'd-x-l': {
    titleIndo: 'Masuk / Merasuk / Menembus / Memasuki Naungan (Dakhala / Udkhulū)',
    coreMeaning:
      'Akar د خ ل berkaitan dengan tindakan masuk, melangkah ke dalam suatu ruang, kondisi, atau ikatan perlindungan (lawan dari kharaja / keluar). Dalam Al-Qur\'an, akar ini melambangkan komitmen total memasuki kepatuhan (Islam kaffah) dan anugerah memasuki surga yang penuh keselamatan.',
    usagePatterns: [
      {
        title: 'Perintah Komitmen Menyeluruh (Udkhulū fīs-Silmi)',
        description: 'Seruan kepada orang beriman untuk memasuki kedamaian Islam secara menyeluruh tanpa setengah hati.',
        examples: ['يَا أَيُّهَا الَّذِينَ آمَنُوا ادْخُلُوا فِي السِّلْمِ كَافَّةً']
      },
      {
        title: 'Memasuki Negeri Damai & Kenikmatan Surga (Jannāt)',
        description: 'Undangan kehormatan bagi jiwa yang tenang untuk melangkah masuk ke dalam surga Allah.',
        examples: ['ادْخُلُوهَا بِسَلَامٍ ذَٰلِكَ يَوْمُ الْخُلُودِ', 'فَادْخُلِي فِي عِبَادِي وَادْخُلِي جَنَّتِي']
      },
      {
        title: 'Ketaatan Berkelompok ke dalam Agama Allah',
        description: 'Menggambarkan fenomena hijrah dan masuknya manusia berbondong-bondong ke dalam naungan hidayah.',
        examples: ['وَرَأَيْتَ النَّاسَ يَدْخُلُونَ فِي دِينِ اللَّهِ أَفْوَاجًا']
      }
    ],
    contextualNote:
      'Lisan al-\'Arab menjelaskan bahwa "ad-dukhūl" adalah penembusan batas luar menuju ruang inti yang dilindungi, menggambarkan keberserahan utuh seorang hamba.',
    meaningsIndonesian: [
      'Masuk dan menembus ke dalam suatu tempat atau ruang terlindung (Dakhala)',
      'Komitmen utuh memasuki ajaran Islam secara kafah (Udkhulū)',
      'Anugerah memasuki surga keselamatan abadi di akhirat'
    ]
  },

  // 20. $-y-A (ش ي ا) - Kehendak Mutlak & Segala Sesuatu (519 occurrences)
  '$-y-A': {
    titleIndo: 'Kehendak Mutlak & Segala Sesuatu (Masyi\'ah & Syai\')',
    coreMeaning: 'Akar ش ي ا berpusat pada konsep kehendak mutlak ilahi (masyi\'ah) yang mendahului dan melandasi terciptanya segala wujud. Dari akar ini lahir kata kerja شَاءَ (berkehendak) yang menegaskan kedaulatan mutlak ketetapan Allah, serta kata benda شَىْء (sesuatu) yang merujuk pada segala entitas yang diadakan dan berada di bawah kekuasaan-Nya.',
    usagePatterns: [
      {
        title: 'Kehendak Mutlak Allah (Syaa\'a / Yasyaa\'u)',
        description: 'Bentuk verba yang menegaskan bahwa segala peristiwa di alam semesta hanya terwujud atas izin dan kehendak Allah.',
        examples: ['إِن شَآءَ ٱللَّهُ', 'يَشَآءُ مَن يَشَآءُ']
      },
      {
        title: 'Entitas Ciptaan & Segala Hal (Syai\')',
        description: 'Bentuk nomina yang mencakup seluruh wujud ciptaan yang berada dalam pemeliharaan dan pengawasan ilahi.',
        examples: ['عَلَىٰ كُلِّ شَىْءٍۢ قَدِيرٌ', 'خَالِقُ كُلِّ شَىْءٍۢ']
      }
    ],
    contextualNote: 'Ibnu Faris dalam Maqayis al-Lughah menjelaskan bahwa asal kata ini melambangkan penentuan tekad dan pewujudan wujud dari ketiadaan.',
    meaningsIndonesian: [
      'Kehendak mutlak ilahi dalam menentukan dan menetapkan peristiwa (Masyi\'ah)',
      'Segala sesuatu ciptaan dan entitas yang terwujud di alam semesta (Syai\')',
      'Kepastian berlakunya takdir dan ketetapan Allah'
    ]
  },

  // 21. A-t-y (ا ت ي) - Datang & Menganugerahkan (549 occurrences)
  'A-t-y': {
    titleIndo: 'Datang, Tiba, dan Menganugerahkan (Ityān & Ītā\')',
    coreMeaning: 'Akar ا ت ي melandasi gagasan kedatangan peristiwa dengan mudah dan pasti, serta pemberian atau penganugerahan karunia. Digunakan untuk menegaskan datangnya ketetapan Allah yang tak dapat ditolak, serta anugerah wahyu, hikmah, dan rezeki kepada hamba-hamba-Nya.',
    usagePatterns: [
      {
        title: 'Kedatangan & Terjadinya Peristiwa (Atā / Ya\'tī)',
        description: 'Kata kerja Form I yang menggambarkan tibanya perintah Allah, hari kiamat, atau kebenaran.',
        examples: ['أَتَىٰٓ أَمْرُ ٱللَّهِ', 'يَأْتِيَهُمُ ٱللَّهُ']
      },
      {
        title: 'Memberi & Menganugerahkan (Ātā / Yu\'tī)',
        description: 'Kata kerja Form IV yang digunakan khusus untuk anugerah wahyu, hikmah, kekuasaan, dan kewajiban menunaikan zakat.',
        examples: ['وَءَاتُوا۟ ٱلزَّكَوٰةَ', 'ءَاتَيْنَـٰهُمُ ٱلْكِتَـٰبَ']
      }
    ],
    contextualNote: 'Al-Mufradat mencatat bahwa "Al-Ityān" adalah kedatangan yang berlangsung secara wajar dan pasti terlaksana sesuai ketetapan waktu.',
    meaningsIndonesian: [
      'Kedatangan peristiwa, wahyu, dan ketetapan ilahi yang pasti tiba (Atā)',
      'Pemberian karunia, hikmah, dan kewajiban zakat (Ātā)',
      'Kedatangan manusia menghadap Allah pada hari hisab'
    ]
  },

  // 22. r-s-l (ر س ل) - Mengutus & Risalah Kenabian (513 occurrences)
  'r-s-l': {
    titleIndo: 'Mengutus, Risalah, dan Utusan (Irsāl & Rasūl)',
    coreMeaning: 'Akar ر س ل melambangkan tindakan melepaskan, mengalirkan dengan terarah, dan mengutus pembawa amanah. Dalam Al-Qur\'an, akar ini menjadi landasan konsep risalah kenabian (Rasul), pengutusan malaikat pembawa wahyu, hingga pengiriman angin pembawa rahmat hujan.',
    usagePatterns: [
      {
        title: 'Mengutus Para Nabi & Malaikat (Arsala)',
        description: 'Verba Form IV untuk pengutusan rasul pembawa kabar gembira dan peringatan kepada umat manusia.',
        examples: ['إِنَّآ أَرْسَلْنَـٰكَ', 'أَرْسَلْنَا رُسُلَنَا']
      },
      {
        title: 'Utusan Allah / Rasul (Rasūl / Rusul)',
        description: 'Nomina yang merujuk pada manusia pilihan penyampai wahyu dan risalah tauhid.',
        examples: ['مُّحَمَّدٌۭ رَّسُولُ ٱللَّهِ', 'رُسُلًا مُّبَشِّرِينَ']
      }
    ],
    meaningsIndonesian: [
      'Pengutusan rasul dan malaikat pembawa wahyu dan amanah (Irsāl)',
      'Sosok utusan pembimbing umat menuju kebenaran (Rasūl)',
      'Pengiriman angin dan rahmat pembawa keberkahan hujan'
    ]
  },

  // 23. A-r-D (ا ر ض) - Bumi & Hamparan Kehidupan (461 occurrences)
  'A-r-D': {
    titleIndo: 'Bumi, Hamparan Kehidupan, dan Tempat Berpijak (Ardh)',
    coreMeaning: 'Akar ا ر ض merujuk pada kerendahan, ketenangan tempat berpijak, dan hamparan alam semesta (Al-Ardh) yang disiapkan Allah bagi kelangsungan hidup makhluk. Menggambarkan bumi sebagai tempat bernaung, bercocok tanam, dan arena pembuktian amal kebajikan.',
    usagePatterns: [
      {
        title: 'Bumi Sebagai Hamparan Ciptaan (Al-Ardh)',
        description: 'Sering dipasangkan dengan langit (as-samāwāt) untuk menegaskan cakupan utuh kekuasaan Allah.',
        examples: ['ٱلسَّمَـٰوَٰتِ وَٱلْأَرْضِ', 'فِى ٱلْأَرْضِ خَلِيفَةًۭ']
      }
    ],
    meaningsIndonesian: [
      'Hamparan bumi tempat tinggal dan beribadah manusia',
      'Pasangan kosmis langit dan bumi ciptaan Allah',
      'Negeri atau wilayah kediaman suatu kaum'
    ]
  },

  // 24. y-w-m (ي و م) - Hari, Waktu & Pembalasan (405 occurrences)
  'y-w-m': {
    titleIndo: 'Hari, Babak Waktu, dan Hari Pembalasan (Yaum)',
    coreMeaning: 'Akar ي و م berkaitan dengan perputaran masa, terbitnya terang siang, dan babak-babak waktu. Penggunaan utamanya dalam Al-Qur\'an menegaskan kepastian Yaumul Qiyamah (Hari Kiamat), Yaumud Din (Hari Pembalasan), dan hari-hari penentu sejarah umat manusia.',
    usagePatterns: [
      {
        title: 'Hari Kiamat & Hari Pembalasan',
        description: 'Penegasan saat seluruh amal manusia diperlihatkan dan diadili secara adil.',
        examples: ['يَوْمِ ٱلدِّينِ', 'يَوْمَ ٱلْقِيَـٰمَةِ', 'يَوْمَئِذٍۢ']
      }
    ],
    meaningsIndonesian: [
      'Babak waktu, hari-hari dalam penciptaan dan sejarah (Yaum)',
      'Hari Kiamat dan Hari Pembalasan hakiki di akhirat',
      'Momen penentuan hisab amal seluruh manusia'
    ]
  },

  // 25. A-y-y (ا ي ي) - Tanda Kekuasaan & Ayat Wahyu (382 occurrences)
  'A-y-y': {
    titleIndo: 'Tanda Kekuasaan, Mukjizat, dan Ayat Wahyu (Āyah)',
    coreMeaning: 'Akar ا ي ي melambangkan tanda penunjuk arah yang nyata, bukti kebenaran yang tak terbantahkan, dan mukjizat kenabian. Menghubungkan fenomena alam semesta (ayat kauniyyah) dengan firman wahyu (ayat qauliyyah) sebagai penuntun tauhid.',
    usagePatterns: [
      {
        title: 'Tanda Kekuasaan di Alam Semesta',
        description: 'Fenomena pergantian siang-malam, penciptaan manusia, dan peredaran benda langit.',
        examples: ['وَمِنْ ءَايَـٰتِهِۦ', 'ءَايَـٰتٍۢ لِّقَوْمٍۢ يَتَفَكَّرُونَ']
      },
      {
        title: 'Kalimat-Kalimat Firman Al-Qur\'an',
        description: 'Satuan wahyu yang diturunkan untuk menjadi petunjuk hidup.',
        examples: ['ءَايَـٰتُ ٱلْكِتَـٰبِ', 'تِلْكَ ءَايَـٰتُ ٱللَّهِ']
      }
    ],
    meaningsIndonesian: [
      'Tanda-tanda kebesaran dan kekuasaan Allah di alam semesta',
      'Rangkaian kalimat firman wahyu Al-Qur\'an (Āyah)',
      'Mukjizat pembuktian kebenaran risalah kenabian'
    ]
  },

  // 26. k-l-l (ك ل ل) - Menyeluruh & Seluruh Ciptaan (377 occurrences)
  'k-l-l': {
    titleIndo: 'Menyeluruh, Melingkupi, dan Seluruh Entitas (Kull)',
    coreMeaning: 'Akar ك ل ل berkaitan dengan gagasan melingkupi secara sempurna, mahkota yang mengelilingi kepala (iklīl), dan keutuhan. Bentuk كُلّ (kull) menegaskan universalitas kekuasaan, pengetahuan, dan pemeliharaan Allah yang meliputi segala sesuatu tanpa terkecuali.',
    usagePatterns: [
      {
        title: 'Seluruh / Setiap Ciptaan (Kull)',
        description: 'Menegaskan bahwa tiada satu makhluk pun yang luput dari ketetapan ilahi.',
        examples: ['كُلُّ نَفْسٍۢ ذَآئِقَةُ ٱلْمَوْتِ', 'عَلَىٰ كُلِّ شَىْءٍۢ قَدِيرٌ']
      }
    ],
    meaningsIndonesian: [
      'Menyeluruh, setiap, dan segenap entitas ciptaan (Kull)',
      'Keutuhan cakupan kekuasaan dan rahmat Allah',
      'Ketetapan yang berlaku mutlak bagi seluruh jiwa'
    ]
  },

  // 27. E-*-b (ع ذ ب) - Pencegahan Dari Kelezatan & Azab (373 occurrences)
  'E-*-b': {
    titleIndo: 'Pencegahan Dari Kenikmatan, Sanksi, dan Azab (Adzāb)',
    coreMeaning: 'Akar ع ذ ب memiliki makna dasar pencegahan dan terhalangnya rasa manis kelezatan. Dari sanalah lahir konsep Azab (\'Adzāb) sebagai balasan hukum yang memutus kenikmatan bagi penentang kebenaran, menegaskan keadilan hisab ilahi.',
    usagePatterns: [
      {
        title: 'Sanksi Keadilan Ilahi (\'Adzāb)',
        description: 'Peringatan keras bagi kekufuran, kezaliman, dan pengingkaran risalah.',
        examples: ['عَذَابٌ أَلِيمٌۭ', 'عَذَابَ ٱلْقَبْرِ', 'عَذَّبْنَـٰهُمْ']
      }
    ],
    meaningsIndonesian: [
      'Pembalasan dan sanksi adil atas kezaliman (\'Adzāb)',
      'Peringatan agar manusia menjauhi perbuatan dosa',
      'Pemberian rasa manis (air tawar / \'adzb) sebagai rahmat pembanding'
    ]
  },

  // 28. E-l-w / E-l-y (ع ل ي) - Ketinggian, Keluhuran & Keagungan (215 occurrences)
  'E-l-y': {
    titleIndo: 'Ketinggian Martabat, Keluhuran Ilahi, dan Posisi di Atas (\'Uluww)',
    coreMeaning: 'Akar ع ل ي melambangkan ketinggian mutlak, kemuliaan tanpa tanding, dan posisi berada di atas. Menjadi landasan nama mulia Allah Al-\'Aliyy (Yang Maha Luhur), sifat ketinggian derajat kaum berilmu dan beriman, serta preposisi \'alā yang menunjukkan keunggulan posisi dan kepastian tanggung jawab.',
    usagePatterns: [
      {
        title: 'Kemaha-Luhuran Allah (Al-\'Aliyy / Al-A\'lā)',
        description: 'Nama dan sifat mulia Allah yang menegaskan keagungan-Nya melampaui seluruh ciptaan.',
        examples: ['وَهُوَ ٱلْعَلِىُّ ٱلْعَظِيمُ', 'سَبِّحِ ٱسْمَ رَبِّكَ ٱلْأَعْلَى']
      },
      {
        title: 'Tinggi Derajat & Keunggulan (\'Uluwwan / \'Āliyah)',
        description: 'Penggunaan untuk menggambarkan kemuliaan tempat di surga atau celaan bagi kesombongan tiran di muka bumi.',
        examples: ['فِى جَنَّةٍ عَالِيَةٍۢ', 'إِنَّ فِرْعَوْنَ عَلَا فِى ٱلْأَرْضِ']
      }
    ],
    meaningsIndonesian: [
      'Keluhuran mutlak dan ketinggian zat serta sifat Allah (Al-\'Aliyy)',
      'Ketinggian derajat surga dan orang-orang berilmu',
      'Peringatan terhadap kesombongan dan keangkuhan zalim di muka bumi'
    ]
  },
  'E-l-w': {
    titleIndo: 'Ketinggian Martabat, Keluhuran Ilahi, dan Posisi di Atas (\'Uluww)',
    coreMeaning: 'Akar ع ل و melambangkan ketinggian mutlak, kemuliaan tanpa tanding, dan posisi berada di atas. Menjadi landasan nama mulia Allah Al-\'Aliyy (Yang Maha Luhur), sifat ketinggian derajat kaum beriman, serta preposisi \'alā.',
    usagePatterns: [
      {
        title: 'Kemaha-Luhuran Allah (Al-\'Aliyy / Al-A\'lā)',
        description: 'Penegasan keagungan Allah yang Maha Tinggi atas seluruh alam semesta.',
        examples: ['وَهُوَ ٱلْعَلِىُّ ٱلْعَظِيمُ', 'سَبِّحِ ٱسْمَ رَبِّكَ ٱلْأَعْلَى']
      }
    ],
    meaningsIndonesian: [
      'Keluhuran mutlak Allah Sang Maha Tinggi',
      'Ketinggian derajat tempat kembali di akhirat',
      'Penolakan terhadap keangkuhan dan kesombongan hidup'
    ]
  },

  // 29. H-q-q (ح ق ق) - Kebenaran Hakiki & Kepastian Hukum (287 occurrences)
  'H-q-q': {
    titleIndo: 'Kebenaran Mutlak, Kepastian Hakiki, dan Keadilan (Haqq)',
    coreMeaning: 'Akar ح ق ق menunjukkan ketetapan yang tak terbantahkan, kecocokan sempurna dengan realitas hakiki, dan kepastian yang wajib dipenuhi. Al-Haqq adalah salah satu nama mulia Allah yang menegaskan bahwa seluruh firman, janji, dan ciptaan-Nya adalah kebenaran sejati.',
    usagePatterns: [
      {
        title: 'Kebenaran Wahyu & Kepastian Janji (Al-Haqq)',
        description: 'Penegasan bahwa Al-Qur\'an, hari kiamat, dan janji Allah adalah kenyataan mutlak.',
        examples: ['قَوْلُهُ ٱلْحَقُّ', 'إِنَّ وَعْدَ ٱللَّهِ حَقٌّۭ']
      }
    ],
    meaningsIndonesian: [
      'Kebenaran mutlak yang melandasi penciptaan dan syariat (Haqq)',
      'Kepastian berlakunya ketetapan dan azab bagi orang ingkar (Haqqat)',
      'Hak-hak yang wajib ditunaikan dalam keadilan antarsesama'
    ]
  },

  // 30. *-k-r (ذ ك ر) - Mengingat, Menyebut, dan Peringatan (292 occurrences)
  '*-k-r': {
    titleIndo: 'Mengingat, Menuturkan, dan Pengingat Jiwa (Dzikr)',
    coreMeaning: 'Akar ذ ك ر melambangkan kehadiran ingatan di dalam kalbu, penuturan kalimat pujian lewat lisan, serta ketinggian martabat kemuliaan. Al-Qur\'an sendiri dinamai Adz-Dzikr karena senantiasa menyadarkan manusia dari kelalaian duniawi.',
    usagePatterns: [
      {
        title: 'Zikir dan Mengingat Allah (Dzakara)',
        description: 'Perintah mengingat Allah dalam segala keadaan sebagai sumber ketenangan batin.',
        examples: ['أَلَا بِذِكْرِ ٱللَّهِ تَطْمَئِنُّ ٱلْقُلُوبُ', 'فَٱذْكُرُونِىٓ أَذْكُرْكُمْ']
      },
      {
        title: 'Al-Qur\'an Sebagai Pengingat (Adz-Dzikr)',
        description: 'Peringatan abadi yang dijaga keasliannya untuk membimbing umat manusia.',
        examples: ['إِنَّا نَحْنُ نَزَّلْنَا ٱلذِّكْرَ', 'وَهَـٰذَا ذِكْرٌۭ مُّبَارَكٌ']
      }
    ],
    meaningsIndonesian: [
      'Mengingat Allah dengan lisan dan ketulusan kalbu (Dzikrullah)',
      'Peringatan dan bimbingan wahyu Al-Qur\'an (Adz-Dzikr)',
      'Kemuliaan dan reputasi terpuji bagi orang-orang beriman'
    ]
  },

  // 31. E-t-w (ع ت و) - Kedurhakaan Ekstrem, Kebangkangan, dan Kelemahan Usia Renta (10 occurrences)
  'E-t-w': {
    titleIndo: 'Melampaui Batas / Kedurhakaan Ekstrem / Kesombongan (Etw)',
    coreMeaning: 'Akar ع ت و berpusat pada makna leksikal melampaui batas kewajaran, kedurhakaan ekstrem, dan kesombongan yang membangkang terhadap perintah Allah (عَتَوْا عَنْ أَمْرِ رَبِّهِمْ). Di samping itu, akar ini secara balaghah melukiskan dahsyatnya angin kencang yang mengamuk (عَاتِيَةٍ) serta kerapuhan fisik manusia yang telah mencapai usia teramat senja/renta (عِتِيًّا).',
    usagePatterns: [
      {
        title: 'Kebangkangan dan Kedurhakaan Melampaui Batas (Eataw / Utuw)',
        description: 'Digunakan untuk mencela sikap kaum durhaka yang menentang peringatan para rasul secara angkuh dan melampaui batas kezaliman.',
        examples: ['فَعَقَرُوا۟ ٱلنَّاقَةَ وَعَتَوْا۟ عَنْ أَمْرِ رَبِّهِمْ', 'بَل لَّجُّوا۟ فِى عُتُوٍّۢ وَنُفُورٍ']
      },
      {
        title: 'Kedahsyatan Angin yang Mengamuk (Reeyah \'Atiyah)',
        description: 'Bentuk sifat (fa\'ilah) untuk menggambarkan angin topan dingin yang bertiup kencang membinasakan kaum \'Ad.',
        examples: ['بِرِيحٍۢ صَرْصَرٍ عَاتِيَةٍۢ']
      },
      {
        title: 'Kelemahan dan Kerapuhan Usia Senja (\'Itiyya)',
        description: 'Ungkapan Nabi Zakaria \'alaihissalam ketika bermunajat memohon keturunan saat fisiknya telah mencapai usia sangat tua dan rapuh.',
        examples: ['وَقَدْ بَلَغْتُ مِنَ ٱلْكِبَرِ عِتِيًّۭا']
      }
    ],
    meaningsIndonesian: [
      'Kedurhakaan dan kesombongan yang melampaui batas (Utuw)',
      'Tindakan membangkang terhadap perintah Tuhan (Eataw)',
      'Kedahsyatan amukan angin kencang (\'Atiyah)',
      'Kerapuhan fisik di puncak usia renta (\'Itiyya)'
    ]
  }
};

/** Returns source-backed lexical data; QAC morphology alone is not a definition. */
export function getRootSemanticProfile(rootBw: string, rootArabic?: string): RootSemanticProfile | null {
  if (!rootBw) return null;

  const cleanBw = rootBw.trim();
  const normalizedId = cleanBw.replace(/-/g, '');
  const dashedId = cleanBw.includes('-') ? cleanBw : cleanBw.split('').join('-');

  // Resolve the local morphology record only to find source indexes and examples.
  const dbRoot = ROOT_DATABASE.find(r => 
    r.id === cleanBw || 
    r.id === dashedId || 
    r.rootLatin === cleanBw ||
    r.id.replace(/-/g, '').toLowerCase() === normalizedId.toLowerCase() ||
    (rootArabic && r.rootArabic.replace(/\s+/g, '') === rootArabic.replace(/\s+/g, ''))
  );

  // QAC-derived summary prose has no lexical citation, so only use the sourced indexes below.
  // Prefer Quran-bil-Quran (QBQ) and its al-Mufradat excerpt when available.
  const cleanArKey = rootArabic || dbRoot?.rootArabic || '';
  const qbqEntry = getQbqRootEntry(cleanArKey);
  const rootArDisplay = rootArabic || dbRoot?.rootArabic || cleanBw;

  const qacGlossProfile = cleanBw === 'h-m-n' || dashedId === 'h-m-n'
    ? {
        titleIndo: 'Penjaga · glos kontekstual Quran',
        coreMeaning: 'Quranic Arabic Corpus mencatat مُهَيْمِن dua kali: “seorang penjaga” (5:48) dan “Sang Penjaga” (59:23). Ini glos kontekstual bentuk, bukan definisi lengkap akar ه م ن.',
        coreMeaningEnglish: 'The Quranic Arabic Corpus records مُهَيْمِن twice: “a guardian” (5:48) and “the Guardian” (59:23). These are contextual form glosses, not a full root definition.',
        contextualNote: 'QAC classifies the form as an active participle (Form II), used once as a noun and once as an adjective.',
        meaningsIndonesian: ['Penjaga (5:48)', 'Sang Penjaga (59:23)'],
        meaningSource: {
          id: 'qac' as const,
          name: 'Quranic Arabic Corpus',
          url: 'https://corpus.quran.com/qurandictionary.jsp?q=hmn',
          noteIndonesian: 'Terjemahan QAC adalah glos singkat untuk مُهَيْمِن dalam dua konteks ayat; sumber ini tidak memberi definisi akar yang lebih luas.',
          noteEnglish: 'QAC’s translations are brief glosses for مُهَيْمِن in two verse contexts; this source does not give a broader root definition.',
        },
      }
    : cleanBw === 'h-T-E' || dashedId === 'h-T-E'
      ? {
          titleIndo: 'Bergegas · glos kontekstual Quran',
          coreMeaning: 'Quranic Arabic Corpus mencatat مُهْطِعِينَ tiga kali: “bergegas” (14:43 dan 54:8) serta “(mereka) bergegas” (70:36). Ini glos kontekstual bentuk, bukan definisi lengkap akar ه ط ع.',
          coreMeaningEnglish: 'The Quranic Arabic Corpus records مُهْطِعِينَ three times: “Racing ahead” (14:43 and 54:8) and “(they) hasten” (70:36). These are contextual form glosses, not a full root definition.',
          contextualNote: 'QAC classifies مُهْطِعِينَ as a Form IV active participle. The separate Arabic excerpt below is attributed to al-Rāghib’s al-Mufradāt in the source dataset.',
          meaningsIndonesian: ['Bergegas (14:43, 54:8)', 'Bergegas (70:36)'],
          classicalArabicExcerpt: qbqEntry?.mufradatArabic || undefined,
          meaningSource: {
            id: 'qac' as const,
            name: 'Quranic Arabic Corpus',
            url: 'https://corpus.quran.com/qurandictionary.jsp?q=hTE',
            noteIndonesian: 'Glos ini merangkum pemakaian مُهْطِعِينَ dalam ayat, bukan definisi lengkap akar. Kutipan Arab al-Mufradāt ditampilkan terpisah.',
            noteEnglish: 'These glosses describe مُهْطِعِينَ in its verse contexts, not the complete root definition. The al-Mufradāt Arabic excerpt is shown separately.',
          },
        }
      : cleanBw === 'n-t-q' || dashedId === 'n-t-q'
    ? {
        titleIndo: 'Mengangkat · bentuk Quran 7:171',
        coreMeaning: 'Quranic Arabic Corpus mencatat satu bentuk I نَتَقْنَا, “Kami mengangkat”, pada QS 7:171. Ini glos bentuk dalam konteks ayat, bukan definisi lengkap akar.',
        coreMeaningEnglish: 'The Quranic Arabic Corpus records one Form I form, نَتَقْنَا, “We raised,” at 7:171. This is a verse-form gloss, not a full root definition.',
        contextualNote: 'The corpus assigns this single Quranic form to ن ت ق; its dictionary page explicitly presents the translation as a brief guide to meaning.',
        meaningsIndonesian: ['Mengangkat (7:171)'],
        meaningSource: {
          id: 'qac' as const,
          name: 'Quranic Arabic Corpus',
          url: 'https://corpus.quran.com/qurandictionary.jsp?q=ntq',
          noteIndonesian: 'Glos “mengangkat” menjelaskan نَتَقْنَا dalam konteks ayat 7:171. Sumber ini tidak menyediakan definisi akar yang lebih luas.',
          noteEnglish: 'The gloss “We raised” explains نَتَقْنَا in verse 7:171. This source does not provide a broader root definition.',
        },
      }
    : cleanBw === 'n-w-s' || dashedId === 'n-w-s'
    ? {
        titleIndo: 'Orang-orang / Manusia',
        coreMeaning: 'Dalam Quranic Arabic Corpus, nās (النَّاس) berarti “orang-orang” atau “manusia” dan muncul 241 kali.',
        coreMeaningEnglish: 'In the Quranic Arabic Corpus, nās (النَّاس) means “the people” or “mankind” and occurs 241 times.',
        contextualNote: 'Lane notes that نَاسٌ can refer to humans and jinn, with its predominant use referring to humans.',
        meaningsIndonesian: ['Orang-orang', 'Manusia'],
        meaningSource: {
          id: 'qac' as const,
          name: 'Quranic Arabic Corpus',
          url: 'https://corpus.quran.com/qurandictionary.jsp?q=nws',
          noteIndonesian: 'Glos QAC merupakan panduan singkat, bukan definisi lengkap. Lane mencatat نَاسٌ dapat merujuk pada manusia dan jin, tetapi lebih umum digunakan untuk manusia.',
          noteEnglish: 'QAC’s gloss is a brief guide, not a full definition. Lane notes that نَاسٌ can refer to humans and jinn, but is predominantly used for humans.',
          relatedSourceName: 'Lane’s Arabic-English Lexicon',
          relatedSourceUrl: 'https://lexicon.quranic-research.net/pdf/Page_2867.pdf',
          relatedSourceLabelIndonesian: 'Lane · hlm. 2867',
          relatedSourceLabelEnglish: 'Lane · p. 2867',
        },
      }
    : cleanBw === 'T-m-n' || dashedId === 'T-m-n'
      ? {
          titleIndo: 'Tenang / Tenteram',
          coreMeaning: 'Bentuk-bentuk ط م ن dalam Quranic Arabic Corpus berkaitan dengan merasa aman, puas, atau tenteram; beberapa bentuk juga berarti menenteramkan.',
          coreMeaningEnglish: 'Quranic Arabic Corpus glosses forms of ط م ن as being secure, satisfied, or content; some forms mean to reassure or satisfy.',
          contextualNote: 'The corpus lists 13 occurrences in three derived forms. Lane’s entry طُمَأْنِينَةٌ describes stillness, rest, quietness, calmness, and tranquillity.',
          meaningsIndonesian: ['Tenang', 'Tenteram', 'Merasa aman atau puas', 'Menenteramkan'],
          meaningSource: {
            id: 'qac' as const,
            name: 'Quranic Arabic Corpus',
            url: 'https://corpus.quran.com/qurandictionary.jsp?q=Tmn',
            noteIndonesian: 'Glos QAC adalah panduan singkat. Makna bentuk berubah menurut konteks ayat: antara lain “merasa aman”, “puas”, “tenteram”, dan “menenteramkan”.',
            noteEnglish: 'QAC’s glosses are brief guides. The form’s meaning varies by verse context, including “secure,” “content,” “at rest,” and “reassure.”',
            relatedSourceName: 'Lane’s Arabic-English Lexicon',
            relatedSourceUrl: 'https://lexicon.quranic-research.net/pdf/Page_1882.pdf',
            relatedSourceLabelIndonesian: 'Lane · hlm. 1882',
            relatedSourceLabelEnglish: 'Lane · p. 1882',
          },
        }
      : cleanBw === 'm-E-n' || dashedId === 'm-E-n'
        ? {
            titleIndo: 'Kebaikan kecil / Bantuan',
            coreMeaning: 'Dalam Quranic Arabic Corpus, al-māʿūn (الْمَاعُون) diberi glos “kebaikan-kebaikan kecil”; kata ini muncul sekali, pada 107:7.',
            coreMeaningEnglish: 'In the Quranic Arabic Corpus, al-māʿūn (الْمَاعُون) is glossed as “small kindnesses”; it occurs once, in 107:7.',
            contextualNote: 'The Quranic Arabic Corpus groups the word مَاعُون under م ع ن. Lane discusses the related noun مَعُونَةٌ (“aid”) under ع و ن and notes a proposed relation to المَاعُون; the root grouping differs.',
            meaningsIndonesian: ['Kebaikan kecil', 'Bantuan sederhana'],
            meaningSource: {
              id: 'qac' as const,
              name: 'Quranic Arabic Corpus',
              url: 'https://corpus.quran.com/qurandictionary.jsp?q=mEn',
              noteIndonesian: 'QAC memberi glos singkat “small kindnesses” untuk satu pemakaian māʿūn pada 107:7. Lane membahas مَعُونَةٌ (“bantuan”) di bawah ع و ن dan mencatat dugaan kaitannya dengan المَاعُون; pengelompokan akarnya berbeda.',
              noteEnglish: 'QAC gives the brief gloss “small kindnesses” for the single occurrence of māʿūn in 107:7. Lane discusses مَعُونَةٌ (“aid”) under ع و ن and notes a proposed relation to المَاعُون; the root grouping differs.',
              relatedSourceName: 'Lane’s Arabic-English Lexicon',
              relatedSourceUrl: 'https://lexicon.quranic-research.net/data/18_E/248_Ewn.html',
              relatedSourceLabelIndonesian: 'Lane · akar terkait ع و ن',
              relatedSourceLabelEnglish: 'Lane · related root ع و ن',
            },
          }
        : cleanBw === 'n-d-w' || dashedId === 'n-d-w'
    ? {
        titleIndo: 'Memanggil / Seruan',
        coreMeaning: 'Memanggil atau menyeru. Bentuk nomina نِدَاء berarti panggilan atau seruan; bentuk-bentuk dalam Al-Qur’an juga mencakup ajakan timbal balik dan perkumpulan.',
        coreMeaningEnglish: 'Calling or calling out. Quranic forms include نَادَىٰ (to call), تَنَادَ (to call one another), and نِدَاء (a call). The corpus lists 53 occurrences across eight forms.',
        contextualNote: 'Quranic Arabic Corpus groups the Quranic forms under ن د و. Lane records نِدَاء (“raising the voice”) and نَدَى (“an assembly”) under ندى (ndy), a related but differently spelled root.',
        meaningsIndonesian: ['Memanggil atau menyeru', 'Panggilan atau seruan', 'Berkumpul atau saling memanggil'],
        meaningSource: {
          id: 'qac' as const,
          name: 'Quranic Arabic Corpus',
          url: 'https://corpus.quran.com/qurandictionary.jsp?q=ndw',
          noteIndonesian: 'Teks Indonesia ini menerjemahkan glos singkat QAC, yang merupakan panduan, bukan definisi lengkap. Lane mencatat نِدَاء (“mengangkat suara”) dan نَدَى (“perkumpulan”) di bawah ندى (ndy), ejaan akar yang berbeda dari ن د و pada QAC.',
          noteEnglish: 'The Indonesian text translates QAC’s brief glosses, which are guides rather than full dictionary definitions. Lane records نِدَاء (“raising the voice”) and نَدَى (“an assembly”) under ندى (ndy), a different root spelling from QAC’s ن د و.',
          relatedSourceName: 'Lane’s Arabic-English Lexicon',
          relatedSourceUrl: 'https://lexicon.quranic-research.net/pdf/Page_3030.pdf',
          relatedSourceLabelIndonesian: 'Lane · Part 8, hlm. 3030',
          relatedSourceLabelEnglish: 'Lane · Part 8, p. 3030',
        },
      }
    : cleanBw === 'm-r-A' || dashedId === 'm-r-A'
      ? {
          titleIndo: 'Perempuan, istri, dan laki-laki',
          rootArabicDisplay: 'م ر أ',
          coreMeaning: 'Quranic Arabic Corpus mencatat 38 kemunculan dalam enam bentuk di bawah م ر أ. Glos bentuknya mencakup “perempuan/istri”, “laki-laki/orang”, serta satu kata sifat yang diterjemahkan “mudah”. Ini ringkasan bentuk korpus, bukan satu definisi akar.',
          coreMeaningEnglish: 'The Quranic Arabic Corpus lists 38 occurrences across six forms under م ر أ. Its form glosses include “wife/woman,” “man/person,” and one adjective translated “ease.” This summarizes the corpus forms, not a single root definition.',
          contextualNote: 'The Quranic Arabic Corpus supplies brief word-form glosses; meanings vary by form. No shared root philosophy is inferred.',
          meaningsIndonesian: ['Perempuan atau istri', 'Laki-laki atau orang', 'Satu kata sifat dengan glos “mudah”'],
          meaningSource: {
            id: 'qac' as const,
            name: 'Quranic Arabic Corpus',
            url: 'https://corpus.quran.com/qurandictionary.jsp?q=mrA',
            noteIndonesian: 'Ringkasan ini mengikuti glos per bentuk dari QAC; bukan definisi kamus klasik atau satu makna dasar yang disimpulkan untuk seluruh akar.',
            noteEnglish: 'This summary follows QAC’s word-form glosses; it is not a classical dictionary entry or an inferred single core meaning for the root.',
          },
        }
      : cleanBw === 'h-A-t' || dashedId === 'h-A-t'
        ? {
            titleIndo: 'Membawa / Mengemukakan',
            rootArabicDisplay: 'ه أ ت',
            coreMeaning: 'Quranic Arabic Corpus mencatat هَاتُوا sebagai verba Form I dengan glos “bawa” atau “kemukakan” pada empat ayat.',
            coreMeaningEnglish: 'The Quranic Arabic Corpus lists هَاتُوا as a Form I verb, glossed “bring” or “bring forth,” in four Quranic occurrences.',
            contextualNote: 'This is a brief corpus reading of the Quranic form, not a full dictionary entry for the root.',
            meaningsIndonesian: ['Bawa', 'Kemukakan'],
            meaningSource: {
              id: 'qac' as const,
              name: 'Quranic Arabic Corpus',
              url: 'https://corpus.quran.com/qurandictionary.jsp?q=hAt',
              noteIndonesian: 'Glos singkat QAC merujuk pada bentuk هَاتُوا yang tercatat dalam ayat; ini bukan uraian lengkap makna akar di luar korpus.',
              noteEnglish: 'QAC’s brief gloss refers to the Quranic form هَاتُوا; it is not a full account of the root beyond the corpus.',
            },
          }
        : cleanBw === 'd-s-w' || dashedId === 'd-s-w'
          ? {
              titleIndo: 'Mengubur',
              coreMeaning: 'Quranic Arabic Corpus mencatat satu pemakaian verba دَسَّىٰ pada akar د س و dan memberi glos “mengubur” (QS 91:10).',
              coreMeaningEnglish: 'The Quranic Arabic Corpus records one occurrence of the verb دَسَّىٰ under root د س و and glosses it “bury” (91:10).',
              contextualNote: 'This describes the single Quranic form listed by QAC; it does not establish a complete dictionary definition of the root.',
              meaningsIndonesian: ['Mengubur'],
              meaningSource: {
                id: 'qac' as const,
                name: 'Quranic Arabic Corpus',
                url: 'https://corpus.quran.com/qurandictionary.jsp?q=dsw',
                noteIndonesian: 'Sumber memberi glos singkat untuk satu bentuk Al-Qur’an; makna ini dibatasi pada pemakaian yang tercatat.',
                noteEnglish: 'The source gives a brief gloss for one Quranic form; this meaning is limited to the recorded occurrence.',
              },
            }
          : cleanBw === 'l-A-l-A' || dashedId === 'l-A-l-A'
      ? {
          titleIndo: 'Mutiara',
          coreMeaning: 'Dalam Al-Qur’an, akar empat huruf ini muncul sebagai nomina لُؤْلُؤ (mutiara), enam kali. Tidak ada kata kerja dari akar ini dalam korpus Al-Qur’an.',
          coreMeaningEnglish: 'In the Quranic Arabic Corpus, this four-letter root appears six times as the noun لُؤْلُؤ, glossed “pearl” or “pearls.” No verb from this root occurs in the Quran.',
          contextualNote: 'Quranic Arabic Corpus indexes the form as ل أ ل أ. Lane’s entry لُؤْلُؤَةٌ (“a pearl”) is filed under لأ; Lane notes لُؤْلُؤ can be a collective noun. No further root philosophy is inferred here.',
          meaningsIndonesian: ['Mutiara; bentuk kolektif untuk mutiara'],
          meaningSource: {
            id: 'qac' as const,
            name: 'Quranic Arabic Corpus',
            url: 'https://corpus.quran.com/qurandictionary.jsp?q=lAlA',
            noteIndonesian: 'Teks Indonesia ini menerjemahkan glos QAC, yang menyebut enam kemunculan لُؤْلُؤ sebagai nomina “pearl”. Lane mencatat لُؤْلُؤَةٌ sebagai “a pearl” di bawah akar لأ; ejaan akarnya berbeda dari pengelompokan empat huruf QAC.',
            noteEnglish: 'The Indonesian text translates QAC’s gloss, which lists six occurrences of لُؤْلُؤ as the noun “pearl.” Lane records لُؤْلُؤَةٌ as “a pearl” under root لأ; Lane’s root spelling differs from QAC’s four-letter grouping.',
            relatedSourceName: 'Lane’s Arabic-English Lexicon',
            relatedSourceUrl: 'https://www.laneslexicon.com/word/لؤلؤة',
            relatedSourceLabelIndonesian: 'Lihat lema لُؤْلُؤَةٌ · Lane',
            relatedSourceLabelEnglish: 'Open headword لُؤْلُؤَةٌ · Lane',
          },
        }
      : undefined;

  if (qacGlossProfile) {
    return {
      ...qacGlossProfile,
      usagePatterns: [],
    };
  }

  const sampleVerbs = (dbRoot?.verbs || []).filter(v => v.arabic && !v.arabic.includes('('));
  const sampleNouns = (dbRoot?.nouns || []).filter(n => n.arabic && !n.arabic.includes('('));

  const usagePatterns: QuranicUsagePattern[] = [];
  if (sampleVerbs.length > 0) {
    usagePatterns.push({
      title: `Ragam Verba (Fi'il) dari Akar ${rootArDisplay}`,
      description: `Hadir dalam Al-Qur'an melalui konjugasi kata kerja yang menyatakan dinamika perbuatan dan ketetapan.`,
      examples: sampleVerbs.slice(0, 4).map(v => v.arabic)
    });
  }
  if (sampleNouns.length > 0) {
    usagePatterns.push({
      title: `Ragam Nomina (Isim) dari Akar ${rootArDisplay}`,
      description: `Hadir dalam Al-Qur'an sebagai kata benda substantif, konsep dasar, atau sifat.`,
      examples: sampleNouns.slice(0, 4).map(n => n.arabic)
    });
  }

  if (qbqEntry && (qbqEntry.meaningEn || qbqEntry.mufradatArabic)) {
    const cleanTitle = dbRoot?.titleIndo && !dbRoot.titleIndo.startsWith('Konsep')
      ? dbRoot.titleIndo.replace(/^Akar\s+[^\(]+\(/, '').replace(/\)$/, '').trim()
      : `Akar ${rootArDisplay}`;

    // Keep upstream English glosses out of the Indonesian field. The upstream
    // project credits its root-meaning dataset to Lane, but gives no page-level
    // citation for these concise summaries.
    const coreMeaningEnglish = qbqEntry.meaningEn || undefined;

    const contextualNote = qbqEntry.mufradatArabic
      ? 'Ringkasan Inggris berasal dari Quran bil-Quran. README proyek mengaitkan makna akar dengan Lane dan keluarga semantik dengan Lane serta Maqāyīs al-Lugha; ekspor ini tidak mencantumkan rujukan halaman per akar. Kutipan al-Mufradat al-Raghib adalah sumber terpisah.'
      : 'Ringkasan Inggris berasal dari Quran bil-Quran. README proyek mengaitkan makna akar dengan Lane dan keluarga semantik dengan Lane serta Maqāyīs al-Lugha; ekspor ini tidak mencantumkan rujukan halaman per akar.';

    return {
      titleIndo: cleanTitle,
      coreMeaning: '',
      coreMeaningEnglish,
      classicalArabicExcerpt: qbqEntry.mufradatArabic || undefined,
      usagePatterns,
      contextualNote,
      meaningsIndonesian: []
    };
  }

  // Fallback Query Lane's Arabic-English Lexicon
  const laneRoot = getLaneRootRecord(normalizedId, true) || getLaneRootRecord(cleanBw, true);

  if (laneRoot && laneRoot.entries && laneRoot.entries.length > 0) {
    const entry = laneRoot.entries[0];
    const text = entry.definition || entry.sourceDefinition || entry.senses?.[0]?.text || '';
    const m = text.match(/\b(He [a-zA-Z\s,;'\-\(\)]+?|It [a-zA-Z\s,;'\-\(\)]+|The act of [a-zA-Z\s,;'\-\(\)]+|signifies [a-zA-Z\s,;'\-\(\)]+)(?=[.;—―\n]|,\s*\([A-Z])/);
    let englishDef = m ? m[1].replace(/\([A-Z\s,]+\)/g, '').replace(/\s+/g, ' ').trim() : '';
    englishDef = englishDef.replace(/^[,\s;]+|[,\s;]+$/g, '');

    const coreMeaning = englishDef
      ? `Menurut catatan leksikografi bahasa Arab klasik (Edward William Lane, An Arabic-English Lexicon, Jilid ${laneRoot.volume}, hlm. ${laneRoot.page}, merujuk pada kamus induk Ash-Shihah & Al-Qamus Al-Muhith), pilar makna dasar akar ${rootArDisplay} berpusat pada: "${englishDef}". Dari pilar makna leksikal ini diturunkan ragam wazan sharaf yang digunakan secara presisi dalam Al-Qur'an.`
      : `Akar ${rootArDisplay} tercatat dalam leksikon bahasa Arab klasik (Edward William Lane, An Arabic-English Lexicon, Jilid ${laneRoot.volume}, hlm. ${laneRoot.page}) dengan ragam derivasi wazan sharaf yang terabadikan dalam ayat-ayat Al-Qur'an.`;

    const cleanTitle = dbRoot?.titleIndo && !dbRoot.titleIndo.startsWith('Konsep')
      ? dbRoot.titleIndo.replace(/^Akar\s+[^\(]+\(/, '').replace(/\)$/, '').trim()
      : `Akar ${rootArDisplay}`;

    const meaningsList = englishDef ? [englishDef] : [];
    sampleNouns.slice(0, 3).forEach(n => { if (n.arabic && !meaningsList.includes(n.arabic)) meaningsList.push(n.arabic); });
    sampleVerbs.slice(0, 3).forEach(v => { if (v.arabic && !meaningsList.includes(v.arabic)) meaningsList.push(v.arabic); });

    return {
      titleIndo: cleanTitle,
      coreMeaning,
      usagePatterns,
      contextualNote: `Rujukan leksikografi: Edward William Lane, An Arabic-English Lexicon, Jilid ${laneRoot.volume}, hlm. ${laneRoot.page}. Membandingkan kamus otoritatif Ash-Shihah (Al-Jauhari), Al-Qamus Al-Muhith (Al-Fairuzabadi), dan Tajul 'Arus (Az-Zabidi).`,
      meaningsIndonesian: meaningsList.length > 0 ? meaningsList : [`Akar ${rootArDisplay}`]
    };
  }

  // QAC morphology can prove which forms share a root, but it cannot define
  // that root. Leave the summary absent when no lexical source was found.
  return null;
}
