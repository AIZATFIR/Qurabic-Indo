import { parseLexiconSenseTokens } from '@/lib/lexicon/lexicon-formatter';

/** Render upstream markdown-like source text as plain, safe React text. */
export function AlQuranReadingText({ text, language = 'en' }: { text: string; language?: 'en' | 'ar' }) {
  const source = text.replace(/<\/?mark>/g, '').trim();
  const blocks = source.split(/\n\s*\n/).filter(Boolean);

  return <div lang={language} dir={language === 'ar' ? 'rtl' : 'auto'} className="space-y-3">
    {blocks.map((block, index) => {
      const heading = block.match(/^\*\*(.+?)\*\*\s*\n?([\s\S]*)$/);
      const body = heading ? heading[2].trim() : block;
      return <div key={index}>
        {heading && <h4 className="mb-1 text-base font-semibold text-ink-primary">{heading[1]}</h4>}
        {body && <p className="whitespace-pre-line text-base leading-relaxed text-ink-primary">
          {parseLexiconSenseTokens(body).map((token, tokenIndex) => token.type === 'arabic'
            ? <bdi key={tokenIndex} lang="ar" dir="rtl" className="font-arabic text-lg">{token.content}</bdi>
            : <span key={tokenIndex}>{token.content}</span>)}
        </p>}
      </div>;
    })}
  </div>;
}
