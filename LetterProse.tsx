import { Fragment } from 'react';

interface LetterProseProps {
  text: string;
}

/**
 * Safely renders inline **bold** and *italic* spans using React nodes (no raw HTML injection).
 */
function renderInlineTokens(line: string) {
  const tokenRegex = /(\*\*[^*]+\*\*|\*[^*]+\*)/g;
  const segments = line.split(tokenRegex);

  return segments.map((segment, idx) => {
    if (segment.startsWith('**') && segment.endsWith('**') && segment.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-[#2D2A26]">
          {segment.slice(2, -2)}
        </strong>
      );
    }
    if (segment.startsWith('*') && segment.endsWith('*') && segment.length > 2) {
      return (
        <em key={idx} className="italic text-[#2D2A26]/90">
          {segment.slice(1, -1)}
        </em>
      );
    }
    return <Fragment key={idx}>{segment}</Fragment>;
  });
}

export function LetterProse({ text }: LetterProseProps) {
  const paragraphs = text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  if (paragraphs.length === 0) {
    return (
      <p className="text-[15.5px] leading-[1.85] text-[#78716A] italic">
        Waiting for the next words...
      </p>
    );
  }

  return (
    <div className="space-y-5 text-[15.5px] sm:text-[16px] leading-[1.85] text-[#2D2A26]">
      {paragraphs.map((paragraph, pIdx) => {
        const lines = paragraph.split('\n');
        return (
          <p key={pIdx} className="break-words">
            {lines.map((line, lIdx) => (
              <Fragment key={lIdx}>
                {renderInlineTokens(line)}
                {lIdx < lines.length - 1 && <br />}
              </Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}
