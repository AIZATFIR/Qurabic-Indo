import fs from 'fs';
import path from 'path';

console.log('Checking legal and source transparency routes...');

const projectRoot = process.cwd();

// Test 1: Verify the bilingual terms page and its source boundaries
const termsPath = path.join(projectRoot, 'app/terms/page.tsx');
if (!fs.existsSync(termsPath)) {
  throw new Error('Terms page missing at app/terms/page.tsx');
}
const termsPage = fs.readFileSync(termsPath, 'utf8');
const termsContent = fs.readFileSync(path.join(projectRoot, 'app/terms/TermsContent.tsx'), 'utf8');
if (!termsPage.includes('TermsContent')
  || !termsContent.includes('Ketentuan penggunaan')
  || !termsContent.includes('Terms of use')
  || !termsContent.includes('Quranic Arabic Corpus')
  || !termsContent.includes('Quran Foundation · Developer Terms')
  || !termsContent.includes('not a claim that Qurabic independently verified every record')) {
  throw new Error('Terms page is missing bilingual copy or accurate source boundaries');
}
console.log('Passed: /terms includes bilingual copy and named source boundaries');

// Test 2: Verify /privacy page exists and has content
const privacyPath = path.join(projectRoot, 'app/privacy/page.tsx');
if (!fs.existsSync(privacyPath)) {
  throw new Error('Privacy Policy page missing at app/privacy/page.tsx');
}
const privacyPage = fs.readFileSync(privacyPath, 'utf8');
const privacyContent = fs.readFileSync(path.join(projectRoot, 'app/privacy/PrivacyPolicyContent.tsx'), 'utf8');
if (!privacyPage.includes('PrivacyPolicyContent')
  || !privacyContent.includes('Informasi yang disimpan di perangkat')
  || !privacyContent.includes('Information stored on your device')
  || !privacyContent.includes('tidak disinkronkan ke akun Qurabic')) {
  throw new Error('Privacy Policy is missing bilingual local-storage disclosures');
}
console.log('Passed: /privacy documents local storage in Indonesian and English');
if (!privacyContent.includes('Server memakai Quran Foundation Search API jika jalur yang dilindungi tersedia')
  || !privacyContent.includes('The server uses Quran Foundation Search API when its protected route is available')
  || !privacyContent.includes('fallback ini mengirim frasa langsung dari browser ke Quran.com')
  || !privacyContent.includes('that fallback sends the phrase directly from your browser to Quran.com')) {
  throw new Error('Privacy Policy does not describe both English search routes and their query recipients');
}
console.log('Passed: /privacy describes protected Quran Foundation search and direct Quran.com fallback in both languages');
if (!privacyContent.includes('On both Android and web, built-in Al-Afasy recitation streams from Quran Foundation/Quran.com audio hosts; the other built-in Arabic reciters and the live full-surah catalog stream from MP3Quran')
  || !privacyContent.includes('Di Android dan web, tilawah Al-Afasy bawaan diputar dari Quran Foundation/host audio Quran.com; qari Arab bawaan lainnya dan katalog surat penuh memakai MP3Quran')) {
  throw new Error('Privacy Policy must identify the shared audio providers on Android and web');
}
console.log('Passed: /privacy identifies shared audio providers on Android and web');
if (!privacyContent.includes('The current Android release build contains no AdMob or UMP code')
  || !privacyContent.includes('Build Android saat ini tidak menyertakan kode AdMob atau UMP')) {
  throw new Error('Privacy Policy must describe the no-ads Android release accurately in both languages');
}
console.log('Passed: /privacy distinguishes the current no-ads release from a future AdMob build');
if (!privacyContent.includes("title: 'Retensi dan penghapusan'")
  || !privacyContent.includes("title: 'Retention and deletion'")
  || !privacyContent.includes('Paket Vercel yang dipakai proyek ini belum dikonfirmasi')
  || !privacyContent.includes('This project’s Vercel plan has not been confirmed')
  || !privacyContent.includes('https://vercel.com/docs/logs/runtime')
  || !privacyContent.includes('https://vercel.com/legal/privacy-notice')) {
  throw new Error('Privacy Policy is missing bilingual Vercel log retention disclosure or primary-source links');
}
console.log('Passed: /privacy discloses plan-dependent log retention and exact-plan uncertainty in both languages');

// Test 3: Verify /tentang page exists and has dependencies table
const tentangPath = path.join(projectRoot, 'app/tentang/page.tsx');
if (!fs.existsSync(tentangPath)) {
  throw new Error('About & Methodology page missing at app/tentang/page.tsx');
}
const tentangContent = fs.readFileSync(tentangPath, 'utf8');
if (!tentangContent.includes('THIRD_PARTY_DEPENDENCIES') || !tentangContent.includes('React Virtuoso')) {
  throw new Error('About page missing software attribution list');
}
if (!tentangContent.includes('https://corpus.quran.com/download/')
  || !tentangContent.includes('https://corpus.quran.com/faq.jsp')
  || !tentangContent.includes('termasuk aplikasi gratis')
  || !tentangContent.includes('including free apps')) {
  throw new Error('About page must disclose both QAC terms and the unresolved scope for Play Store distribution');
}
console.log('Passed: /tentang includes software source acknowledgements');

console.log('Legal and source transparency checks passed.');
