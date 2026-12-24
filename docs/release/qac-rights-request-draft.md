# Draft: Quranic Arabic Corpus use clarification

**Status:** draft only; not sent. The public contact page directs correspondence to Kais Dukes at the University of Leeds: [QAC contact](https://corpus.quran.com/contact.jsp).

**Subject:** Permission and license clarification for Quranic Arabic Corpus use in Qurabic

Dear Dr. Dukes,

I maintain Qurabic, a free Indonesian and English Quran-reading and Arabic-study service for the web and Android. We are preparing a Google Play release. The current Android candidate is a WebView that loads Qurabic's reader from our own site. This candidate does not include the AdMob/UMP runtime or production ad IDs. We may consider monetization later, but it is not enabled in this candidate.

Qurabic currently reads the Quranic Arabic Corpus v0.4 morphology file on the application server. The raw source file is kept unchanged and is attributed and linked. For display, the app parses its rows, converts Buckwalter transliteration to Arabic script, groups records by root, lemma, and word location, and derives brief Indonesian grammar labels from source tags. The records appear in online root, word-study, concordance, and morphology views. They are not included in the user's offline text package. The app's parser and display code are publicly available in our repository.

We see that the download terms permit use in a website or application with attribution, while the FAQ limits downloaded annotations to non-commercial research use. Could you clarify in writing:

1. Whether this free public learning service and Google Play distribution are permitted under the current QAC terms, and whether this use qualifies as non-commercial research.
2. Whether parsing rows, converting Buckwalter forms to Arabic script, grouping records, and deriving short grammatical labels are permitted, or whether the annotation must be shown only verbatim.
3. Whether the current online delivery through our own site and Android WebView is permitted, including the root and word-study views described above.
4. Whether future advertising, donations, or paid features would change the permission, and which of these uses would require separate written approval.
5. Which exact license version, attribution/citation, source-link, copyright-notice, and source-code obligations apply to our app and repository.
6. Whether a user-requested offline copy would be permitted in the future, or should remain excluded.
7. QUL's current [Word root resource licence page](https://qul.tarteel.ai/resources/morphology/quran-word-roots?tab=licence) describes the resource as GNU GPL plus Quranic Arabic Corpus terms, says app use is allowed with credit and a link, and says derived work must use GNU GPL. Does this accurately state the current terms for QAC v0.4, and what exactly counts as a derived work here: the transformed annotation data, the parser/display source code, the full application, or some combination? Does QUL's summary resolve the FAQ's non-commercial research wording for this free public learning app?

We will keep the QAC data attributed and will not add offline QAC data. We will not present morphology tags as dictionary definitions or claim that every root profile is a scholarly lexical consensus. We are seeking to follow the source's terms before submitting the app.

Thank you for your time and for maintaining this resource.

Sincerely,

Qurabic maintainer
