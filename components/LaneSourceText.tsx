import { parseLexiconSenseTokens } from '@/lib/lexicon/lexicon-formatter';

export function LaneSourceText({ text, className }: { text: string; className: string }) {
  return (
    <p lang="en" className={className}>
      {parseLexiconSenseTokens(text).map((token, index) => token.type === 'arabic'
        ? <bdi key={index} lang="ar" dir="rtl" className="font-arabic text-xl align-baseline">{token.content}</bdi>
        : <span key={index}>{token.content}</span>)}
    </p>
  );
}
