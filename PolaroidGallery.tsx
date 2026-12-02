import { useEffect, useState } from 'react';
import { ImageOff, X } from 'lucide-react';
import { sanitizeUrl } from '../utils/mediaParser';

interface PolaroidGalleryProps {
  imageUrls: string[];
}

interface PolaroidCardProps {
  url: string;
  index: number;
  onSelect: (url: string) => void;
}

function PolaroidCard({ url, index, onSelect }: PolaroidCardProps) {
  const [hasError, setHasError] = useState(false);
  const safeUrl = sanitizeUrl(url);

  useEffect(() => {
    setHasError(false);
  }, [url]);

  if (!safeUrl) {
    return null;
  }

  const tiltClass =
    index % 3 === 0
      ? '-rotate-[0.8deg] hover:rotate-0'
      : index % 3 === 1
        ? 'rotate-[0.9deg] hover:rotate-0'
        : '-rotate-[0.4deg] hover:rotate-0';

  return (
    <figure
      className={`group bg-[#FFFFFF] rounded-[20px] p-3 pb-5 border border-[#EAE2D6] shadow-[0_8px_24px_rgba(45,42,38,0.06)] transition-transform duration-200 ${tiltClass}`}
    >
      {hasError ? (
        <div className="aspect-[4/3] w-full rounded-[12px] bg-[#FAF7F2] border border-[#EAE2D6] flex flex-col items-center justify-center px-4 text-center">
          <ImageOff className="w-6 h-6 text-[#D98A7C] mb-2" aria-hidden="true" />
          <span className="text-xs font-medium text-[#78716A]">
            Photo couldn&apos;t load
          </span>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => onSelect(safeUrl)}
          className="block w-full aspect-[4/3] overflow-hidden rounded-[12px] bg-[#FAF7F2] cursor-zoom-in focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D98A7C]"
          aria-label={`View keepsake photo ${index + 1}`}
        >
          <img
            src={safeUrl}
            alt={`Memory snapshot ${index + 1}`}
            referrerPolicy="no-referrer"
            loading="lazy"
            onError={() => setHasError(true)}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
        </button>
      )}
      <figcaption className="mt-3 px-1 flex items-center justify-between text-xs text-[#78716A]">
        <span className="font-hand text-lg text-[#2D2A26]/85 leading-none">
          Memory {String(index + 1).padStart(2, '0')}
        </span>
      </figcaption>
    </figure>
  );
}

export function PolaroidGallery({ imageUrls }: PolaroidGalleryProps) {
  const [activeImage, setActiveImage] = useState<string | null>(null);

  const validUrls = imageUrls.filter((u) => Boolean(sanitizeUrl(u)));

  useEffect(() => {
    if (!activeImage) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setActiveImage(null);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeImage]);

  if (validUrls.length === 0) {
    return null;
  }

  return (
    <>
      <section aria-label="Attached photos" className="mt-10 pt-8 border-t border-[#EAE2D6]">
        <p className="font-hand text-2xl font-semibold text-[#2D2A26] mb-5">
          Little snapshots
        </p>

        <div
          className={`grid gap-5 ${
            validUrls.length === 1
              ? 'grid-cols-1 max-w-md mx-auto'
              : 'grid-cols-1 sm:grid-cols-2'
          }`}
        >
          {validUrls.map((url, index) => (
            <PolaroidCard
              key={`${url}-${index}`}
              url={url}
              index={index}
              onSelect={setActiveImage}
            />
          ))}
        </div>
      </section>

      {activeImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Expanded photo view"
          onClick={() => setActiveImage(null)}
          className="fixed inset-0 z-50 bg-[#2D2A26]/75 backdrop-blur-sm flex items-center justify-center p-4 sm:p-8"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-3xl w-full bg-[#FFFFFF] rounded-[20px] p-3 sm:p-4 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setActiveImage(null)}
              aria-label="Close photo"
              className="absolute top-5 right-5 z-10 w-10 h-10 rounded-full bg-[#2D2A26]/80 text-[#FFFDF9] hover:bg-[#2D2A26] flex items-center justify-center cursor-pointer transition-colors"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
            <img
              src={activeImage}
              alt="Expanded memory snapshot"
              referrerPolicy="no-referrer"
              className="w-full max-h-[80vh] object-contain rounded-[14px] bg-[#FAF7F2]"
            />
          </div>
        </div>
      )}
    </>
  );
}
