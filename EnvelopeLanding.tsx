import { useState } from 'react';
import { motion } from 'motion/react';
import { MailOpen } from 'lucide-react';

interface EnvelopeLandingProps {
  envelopeTitle: string;
  envelopeSubtitle: string;
  letterDate: string;
  letterGreeting: string;
  onOpen: () => void;
}

export function EnvelopeLanding({
  envelopeTitle,
  envelopeSubtitle,
  letterDate,
  letterGreeting,
  onOpen,
}: EnvelopeLandingProps) {
  const [isOpening, setIsOpening] = useState(false);

  function handleTriggerOpen() {
    if (isOpening) return;
    setIsOpening(true);
    window.setTimeout(() => {
      onOpen();
    }, 320);
  }

  return (
    <main className="min-h-screen w-full flex flex-col items-center justify-center px-5 py-16">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-[460px] flex flex-col items-center text-center"
      >
        {letterDate.trim() && (
          <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#78716A] mb-3">
            {letterDate}
          </p>
        )}

        <h1 className="font-hand text-4xl sm:text-5xl font-semibold text-[#2D2A26] tracking-tight mb-2 text-balance">
          {envelopeTitle || 'For Your Eyes Only'}
        </h1>

        {envelopeSubtitle.trim() && (
          <p className="text-sm text-[#78716A] mb-9">{envelopeSubtitle}</p>
        )}

        {/* Interactive Tactile Envelope */}
        <motion.button
          type="button"
          onClick={handleTriggerOpen}
          whileHover={{ y: -4 }}
          whileTap={{ scale: 0.985 }}
          aria-label="Open digital letter"
          className="group relative w-full max-w-[380px] aspect-[1.45/1] rounded-[20px] bg-[#FFFDF9] border border-[#EAE2D6] shadow-[0_14px_40px_rgba(45,42,38,0.07)] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D98A7C] overflow-hidden text-left transition-shadow hover:shadow-[0_20px_48px_rgba(45,42,38,0.1)]"
        >
          {/* Inner letter peek card */}
          <motion.div
            animate={isOpening ? { y: -28, opacity: 1 } : { y: 0, opacity: 0.95 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="absolute inset-x-5 top-5 bottom-4 rounded-[14px] bg-[#FAF7F2] border border-[#EAE2D6]/80 flex flex-col items-center justify-start pt-5 px-4"
          >
            <div className="w-16 h-0.5 rounded-full bg-[#D98A7C]/45 mb-2.5" />
            <span className="font-hand text-xl text-[#2D2A26]/80 truncate max-w-full">
              {letterGreeting.trim() || 'A quiet note'}
            </span>
          </motion.div>

          {/* Envelope left & right pocket fold SVG */}
          <svg
            viewBox="0 0 380 262"
            fill="none"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="absolute inset-0 w-full h-full pointer-events-none"
          >
            <path
              d="M0 10 L190 142 L380 10 L380 262 L0 262 Z"
              fill="#FFFDF9"
              stroke="#EAE2D6"
              strokeWidth="1.2"
            />
            <path
              d="M0 262 L150 132 M380 262 L230 132"
              stroke="#EAE2D6"
              strokeWidth="1.1"
            />
          </svg>

          {/* Envelope top flap */}
          <motion.div
            style={{ transformOrigin: 'top center' }}
            animate={
              isOpening
                ? { rotateX: 165, opacity: 0.65 }
                : { rotateX: 0, opacity: 1 }
            }
            transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
            className="absolute inset-x-0 top-0 h-[56%] pointer-events-none"
          >
            <svg
              viewBox="0 0 380 148"
              fill="none"
              preserveAspectRatio="none"
              aria-hidden="true"
              className="w-full h-full drop-shadow-[0_2px_6px_rgba(45,42,38,0.04)]"
            >
              <path
                d="M0 0 L380 0 L190 142 Z"
                fill="#FDF9F3"
                stroke="#EAE2D6"
                strokeWidth="1.2"
              />
            </svg>
          </motion.div>

          {/* Terracotta Wax Seal */}
          <motion.div
            animate={
              isOpening
                ? { scale: 0.85, opacity: 0, y: -18 }
                : { scale: 1, opacity: 1, y: 0 }
            }
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="absolute left-1/2 top-[51%] -translate-x-1/2 -translate-y-1/2 w-14 h-14 rounded-full bg-[#D98A7C] shadow-[0_6px_16px_rgba(185,107,94,0.35)] border border-[#E59E92] flex items-center justify-center transition-transform duration-200 group-hover:scale-105"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
              className="w-6 h-6 text-[#FFFDF9]"
            >
              <path
                d="M12 20.25C12 20.25 4.5 15.2 4.5 9.6C4.5 7.2 6.35 5.25 8.65 5.25C10.05 5.25 11.3 5.95 12 7.05C12.7 5.95 13.95 5.25 15.35 5.25C17.65 5.25 19.5 7.2 19.5 9.6C19.5 15.2 12 20.25 12 20.25Z"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </motion.div>
        </motion.button>

        <button
          type="button"
          onClick={handleTriggerOpen}
          disabled={isOpening}
          className="mt-8 inline-flex items-center gap-2.5 px-7 py-3 rounded-[20px] bg-[#D98A7C] hover:bg-[#C87A6C] active:scale-[0.98] text-[#FFFDF9] text-sm font-semibold shadow-[0_6px_20px_rgba(217,138,124,0.28)] transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D98A7C]"
        >
          <MailOpen className="w-4 h-4" aria-hidden="true" />
          <span>{isOpening ? 'Opening...' : 'Tap to Open'}</span>
        </button>
      </motion.div>
    </main>
  );
}
