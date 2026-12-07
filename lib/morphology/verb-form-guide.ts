export const TRILITERAL_VERB_FORM_SOURCE = {
  title: "William Wright, A Grammar of the Arabic Language, vol. I",
  citationId: 'Bagian II, §§ 39–65, hlm. 31–45',
  citationEn: 'Part II, §§ 39–65, pp. 31–45',
  url: 'https://www.wilbourhall.org/pdfs/wrightarabicgrammarvolume_i.pdf#page=54',
} as const;

export const TRILITERAL_VERB_FORM_GUIDE = [
  { form: 'I', pattern: 'فَعَلَ · فَعِلَ · فَعُلَ', id: 'Pola dasar; makna akar dan pola mudhāri‘ beragam.', en: 'Basic stem; root meaning and imperfect pattern vary.' },
  { form: 'II', pattern: 'فَعَّلَ', id: 'Tasydid radikal kedua; sering intensif atau kausatif, tetapi tidak selalu.', en: 'Doubled second radical; often intensive or causative, but not always.' },
  { form: 'III', pattern: 'فَاعَلَ', id: 'Alif setelah radikal pertama; sering melibatkan pihak lain, bukan selalu timbal balik.', en: 'Long ā after the first radical; often involves another participant, not always reciprocal.' },
  { form: 'IV', pattern: 'أَفْعَلَ', id: 'Hamzah di awal; sering kausatif, deklaratif, atau berfungsi khusus menurut lema.', en: 'Initial hamza; often causative or declarative, with lexeme-specific uses.' },
  { form: 'V', pattern: 'تَفَعَّلَ', id: 'Awalan ta dan tasydid; sering refleksif atau medio-pasif terkait Form II.', en: 'Prefix ta plus doubling; often reflexive or middle in relation to Form II.' },
  { form: 'VI', pattern: 'تَفَاعَلَ', id: 'Awalan ta dan alif; sering timbal balik atau refleksif terkait Form III.', en: 'Prefix ta plus long ā; often reciprocal or reflexive in relation to Form III.' },
  { form: 'VII', pattern: 'اِنْفَعَلَ', id: 'Awalan in; sering medio-pasif atau resultatif dari Form I; bukan pola timbal balik.', en: 'Initial in-; often middle or resultative relative to Form I; not reciprocal.' },
  { form: 'VIII', pattern: 'اِفْتَعَلَ', id: 'Sisipan ta; makna beragam, termasuk refleksif, resultatif, dan timbal balik.', en: 'Infix t; meanings vary and may be reflexive, resultative, or reciprocal.' },
  { form: 'IX', pattern: 'اِفْعَلَّ', id: 'Pola jarang, umumnya untuk warna atau ciri fisik.', en: 'Rare pattern, generally used for colors or physical qualities.' },
  { form: 'X', pattern: 'اِسْتَفْعَلَ', id: 'Awalan ist; dapat bermakna mencari/meminta, menganggap, atau refleksif.', en: 'Prefix ista; may express seeking/requesting, considering, or reflexive meaning.' },
] as const;
