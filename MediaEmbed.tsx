import { useMemo, useState } from 'react';
import { ExternalLink, Minimize2, Maximize2, Music2 } from 'lucide-react';
import { parseMediaUrl } from '../utils/mediaParser';

interface MediaEmbedProps {
  mediaUrl: string;
  autoplay: boolean;
}

export function MediaEmbed({ mediaUrl, autoplay }: MediaEmbedProps) {
  const [compact, setCompact] = useState(false);

  const parsed = useMemo(() => parseMediaUrl(mediaUrl, autoplay), [mediaUrl, autoplay]);

  if (!mediaUrl.trim() || parsed.provider === 'invalid' || !parsed.embedUrl) {
    return null;
  }

  const isSpotify = parsed.provider === 'spotify';

  return (
    <section
      aria-label="Embedded music or video player"
      className="rounded-[20px] bg-[#FAF7F2]/85 backdrop-blur-md border border-[#EAE2D6] p-3.5 sm:p-4 mb-8"
    >
      <div className="flex items-center justify-between gap-4 mb-3">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-[#D98A7C]/15 text-[#B96B5E] shrink-0">
            <Music2 className="w-3.5 h-3.5" aria-hidden="true" />
          </span>
          <span className="text-xs font-medium text-[#78716A] truncate">
            {isSpotify ? 'Soundtrack on Spotify' : 'Playing from YouTube'}
          </span>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <a
            href={parsed.originalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-medium text-[#78716A] hover:text-[#2D2A26] transition-colors whitespace-nowrap"
          >
            <span>Open</span>
            <ExternalLink className="w-3 h-3" aria-hidden="true" />
          </a>
          <button
            type="button"
            onClick={() => setCompact((prev) => !prev)}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#78716A] hover:text-[#2D2A26] transition-colors cursor-pointer whitespace-nowrap"
            aria-label={compact ? 'Expand player' : 'Compact player'}
          >
            {compact ? (
              <>
                <Maximize2 className="w-3 h-3" aria-hidden="true" />
                <span>Expand</span>
              </>
            ) : (
              <>
                <Minimize2 className="w-3 h-3" aria-hidden="true" />
                <span>Compact</span>
              </>
            )}
          </button>
        </div>
      </div>

      {isSpotify ? (
        <div className="overflow-hidden rounded-[14px] bg-[#282828]">
          <iframe
            src={parsed.embedUrl}
            title="Spotify embedded track"
            width="100%"
            height={compact ? 80 : 152}
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            loading="eager"
            className="block w-full border-0 transition-all duration-200"
          />
        </div>
      ) : (
        <div
          className={`overflow-hidden rounded-[14px] bg-[#1C1917] transition-all duration-200 ${
            compact ? 'h-[64px]' : 'aspect-video'
          }`}
        >
          <iframe
            src={parsed.embedUrl}
            title="YouTube embedded player"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            loading="eager"
            className="block w-full h-full border-0"
          />
        </div>
      )}
    </section>
  );
}
