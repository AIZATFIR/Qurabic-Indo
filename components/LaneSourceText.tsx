import { parseLexiconSenseTokens } from '@/lib/lexicon/lexicon-formatter';
import { SOURCES_REGISTRY } from '@/lib/data/sources';

export function LaneSourceText({ text, className }: { text: string; className: string }) {
  return (
    <p lang="en" className={className}>
      {parseLexiconSenseTokens(text).map((token, index) => token.type === 'arabic'
        ? <bdi key={index} lang="ar" dir="rtl" className="font-arabic text-xl align-baseline">{token.content}</bdi>
        : <span key={index}>{token.content}</span>)}
    </p>
  );
}

export function LaneSourceNote({ language, className = '' }: { language: 'id' | 'en'; className?: string }) {
  const english = language === 'en';
  return (
    <p lang={language} className={`text-sm leading-relaxed text-ink-secondary ${className}`}>
      {english
        ? 'Digitized by Perseus and corrected by Alpheios. Transcription and root matching may be imperfect; not every sense applies to this form.'
        : 'Didigitalkan Perseus dan dikoreksi Alpheios. Transkripsi dan pencocokan akar dapat keliru; tidak semua sense berlaku untuk bentuk ini.'}{' '}
      <a href={SOURCES_REGISTRY.laneLexicon.url} target="_blank" rel="noopener noreferrer" className="font-medium text-primary underline underline-offset-4">
        Perseus / Alpheios
      </a>
    </p>
  );
}
