import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { createStorageAdapter, normalizeLetterState } from './storageConfig.js';
import type { LetterConfig, LetterState } from './types';
import { EnvelopeLanding } from './components/EnvelopeLanding';
import { MediaEmbed } from './components/MediaEmbed';
import { LetterProse } from './components/LetterProse';
import { PolaroidGallery } from './components/PolaroidGallery';
import { OwnerLoginModal } from './components/OwnerLoginModal';
import { LiveEditorPanel } from './components/LiveEditorPanel';

/**
 * ============================================================================
 * CONFIG — Edit these values before pushing to GitHub & Cloudflare Pages
 * ============================================================================
 */
const CONFIG: LetterConfig = {
  // 1. Cloud / Worker API Endpoint:
  //    "/api/letter" automatically connects to /functions/api/letter.ts when
  //    deployed to Cloudflare Pages with a KV binding named `LETTER_KV`.
  //    You can also paste your own external Worker or Cloud Server URL here.
  cloudEndpointUrl: '/api/letter',

  // 2. Optional Server-Sent Events (SSE) endpoint URL for instant push updates.
  sseEndpointUrl: '',

  // 3. HTTP method used when saving updates ('PUT' or 'POST').
  saveMethod: 'PUT',

  // 4. How often (in ms) open tabs check for live Google Docs-style updates.
  pollIntervalMs: 2000,

  // 5. Developer Settings Password (also set OWNER_PASSWORD in Cloudflare env vars).
  ownerPassword: 'lloyd2026',

  // 6. Local fallback cache key (used during local preview before KV is bound).
  localStorageKey: 'digital_letter_state_v2',

  // 7. Pre-loaded Default Content (editable anytime via triple-click Developer Settings).
  defaultState: {
    envelopeTitle: 'For Your Eyes Only',
    envelopeSubtitle: 'A quiet note waiting for you — tap to open.',
    letterDate: 'December 2, 2026',
    letterGreeting: 'Hey,',
    letterText: `If you're reading this right now, it probably means it's late, medyo tahimik na ang paligid, and you finally had a moment to breathe after a long day.

I wanted to make something small and quiet for you — hindi yung maingay or overwhelming, just a little corner on the internet that feels warm to open on a December night. Kahit gaano ka-busy lately, I hope you know that I appreciate every little thing you do, even the days na pagod ka na and tahimik ka lang.

Take your time reading, listen to the music if I attached a song, and don't worry about anything else right now.`,
    mediaUrl: '',
    imageUrls: [],
    lastUpdated: '2026-12-02T07:15:00.000Z',
    isEditing: false,
  },
};

export default function App() {
  const storage = useMemo(() => createStorageAdapter(CONFIG), []);

  const [isOpened, setIsOpened] = useState(false);
  const [autoplayTriggered, setAutoplayTriggered] = useState(false);

  const [letterState, setLetterState] = useState<LetterState>(() =>
    normalizeLetterState(CONFIG.defaultState, CONFIG.defaultState)
  );
  const [syncSource, setSyncSource] = useState<'cloud' | 'local'>('local');

  // Hidden developer authentication & live editor state
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [isEditorMode, setIsEditorMode] = useState(false);
  const [ownerPasscode, setOwnerPasscode] = useState('');
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [saveError, setSaveError] = useState<string | null>(null);

  const isEditorModeRef = useRef(isEditorMode);
  isEditorModeRef.current = isEditorMode;

  const ownerPasscodeRef = useRef(ownerPasscode);
  ownerPasscodeRef.current = ownerPasscode;

  const debounceTimerRef = useRef<number | null>(null);
  const latestDraftRef = useRef<LetterState>(letterState);

  // Triple-click / triple-tap counter on the bottom watermark
  const clickCountRef = useRef(0);
  const clickResetTimerRef = useRef<number | null>(null);

  // Initial load + real-time Google Docs-style sync subscription
  useEffect(() => {
    let active = true;

    storage.readState().then((result) => {
      if (!active) return;
      setLetterState(result.state);
      latestDraftRef.current = result.state;
      setSyncSource(result.source);
    });

    const unsubscribe = storage.subscribeToUpdates({
      onUpdate: (incomingState, source) => {
        if (!active) return;
        setSyncSource(source);
        if (!isEditorModeRef.current) {
          setLetterState(incomingState);
          latestDraftRef.current = incomingState;
        }
      },
      onConnectionChange: (_connected, source) => {
        if (!active) return;
        setSyncSource(source);
      },
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [storage]);

  // Keyboard shortcut fallback (Ctrl/Cmd + Shift + L) for Developer Settings
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (
        (event.metaKey || event.ctrlKey) &&
        event.shiftKey &&
        event.key.toLowerCase() === 'l'
      ) {
        event.preventDefault();
        if (isEditorModeRef.current) return;
        setShowLoginModal(true);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  const persistState = useCallback(
    async (nextState: LetterState, passwordToUse: string) => {
      setSaveStatus('saving');
      setSaveError(null);

      const result = await storage.writeState(nextState, passwordToUse);
      if (result.ok) {
        setSaveStatus('saved');
        setSyncSource(result.source);
      } else {
        setSaveStatus('error');
        setSaveError(result.error || 'Saved locally only');
        if (result.unauthorized) {
          setIsEditorMode(false);
          setShowLoginModal(true);
        }
      }
      return result;
    },
    [storage]
  );

  function handleOpenEnvelope() {
    setAutoplayTriggered(true);
    setIsOpened(true);
  }

  function handleWatermarkTrigger() {
    clickCountRef.current += 1;

    if (clickResetTimerRef.current !== null) {
      window.clearTimeout(clickResetTimerRef.current);
    }

    if (clickCountRef.current >= 3) {
      clickCountRef.current = 0;
      if (!isEditorMode) {
        setShowLoginModal(true);
      }
      return;
    }

    clickResetTimerRef.current = window.setTimeout(() => {
      clickCountRef.current = 0;
    }, 700);
  }

  function handleAuthenticate(password: string): boolean {
    if (!storage.verifyOwnerPassword(password)) {
      return false;
    }

    setOwnerPasscode(password);
    setShowLoginModal(false);
    setIsOpened(true);
    setIsEditorMode(true);
    setSaveStatus('idle');

    const editingState: LetterState = {
      ...latestDraftRef.current,
      isEditing: true,
    };
    setLetterState(editingState);
    latestDraftRef.current = editingState;
    void persistState(editingState, password);

    return true;
  }

  function handleDraftChange(nextDraft: LetterState) {
    const withEditingFlag: LetterState = {
      ...nextDraft,
      isEditing: true,
    };

    setLetterState(withEditingFlag);
    latestDraftRef.current = withEditingFlag;
    setSaveStatus('saving');

    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = window.setTimeout(() => {
      void persistState(latestDraftRef.current, ownerPasscodeRef.current);
    }, 1500);
  }

  async function handleDoneEditing() {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }

    const finalizedState: LetterState = {
      ...latestDraftRef.current,
      isEditing: false,
    };

    setLetterState(finalizedState);
    latestDraftRef.current = finalizedState;
    await persistState(finalizedState, ownerPasscodeRef.current);
    setIsEditorMode(false);
  }

  return (
    <div className="min-h-screen w-full paper-grain relative flex flex-col justify-between">
      <AnimatePresence mode="wait">
        {!isOpened ? (
          <motion.div
            key="envelope-screen"
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="flex-1 flex flex-col"
          >
            <EnvelopeLanding
              envelopeTitle={letterState.envelopeTitle}
              envelopeSubtitle={letterState.envelopeSubtitle}
              letterDate={letterState.letterDate}
              letterGreeting={letterState.letterGreeting}
              onOpen={handleOpenEnvelope}
            />
          </motion.div>
        ) : (
          <motion.main
            key="letter-reader"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="flex-1 w-full max-w-[740px] mx-auto px-4 sm:px-6 pt-10 sm:pt-16 pb-20"
          >
            {/* Read-Only Keepsake Letter Card (or Developer Settings when unlocked) */}
            <article className="rounded-[20px] bg-[#FFFDF9]/95 backdrop-blur-md border border-[#EAE2D6] shadow-[0_12px_40px_rgba(45,42,38,0.05)] p-6 sm:p-10 md:p-12">
              {isEditorMode ? (
                <LiveEditorPanel
                  state={letterState}
                  saveStatus={saveStatus}
                  saveError={saveError}
                  syncSource={syncSource}
                  cloudEndpointUrl={CONFIG.cloudEndpointUrl}
                  onDraftChange={handleDraftChange}
                  onDoneEditing={handleDoneEditing}
                />
              ) : (
                <>
                  {/* Compact Autoplay Music/Video Player */}
                  <MediaEmbed
                    mediaUrl={letterState.mediaUrl}
                    autoplay={autoplayTriggered}
                  />

                  {/* Optional Customizable Greeting */}
                  {letterState.letterGreeting.trim() && (
                    <div className="mb-7 pb-5 border-b border-[#EAE2D6]">
                      <h1 className="font-hand text-4xl sm:text-[2.75rem] font-semibold text-[#2D2A26] leading-tight text-balance">
                        {letterState.letterGreeting}
                      </h1>
                    </div>
                  )}

                  {/* Letter Body */}
                  <LetterProse text={letterState.letterText} />

                  {/* Polaroid Memories */}
                  <PolaroidGallery imageUrls={letterState.imageUrls} />

                  {/* Discreet Envelope Return Action (No signature) */}
                  <div className="mt-10 pt-5 border-t border-[#EAE2D6]/70 flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        setIsOpened(false);
                        setAutoplayTriggered(false);
                      }}
                      className="text-xs text-[#78716A] hover:text-[#2D2A26] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Close envelope
                    </button>
                  </div>
                </>
              )}
            </article>
          </motion.main>
        )}
      </AnimatePresence>

      {/* Fixed Tiny Bottom Watermark + Hidden Triple-Click Developer Trigger */}
      <footer className="fixed bottom-3 inset-x-0 z-30 pointer-events-none flex justify-center px-4">
        <button
          type="button"
          onClick={handleWatermarkTrigger}
          className="pointer-events-auto select-none px-2.5 py-1 rounded-md text-[11px] text-[#78716A]/65 hover:text-[#78716A] transition-colors cursor-default bg-[#FAF7F2]/75 backdrop-blur-xs"
          aria-label="App made by lloyd."
        >
          App made by lloyd.
        </button>
      </footer>

      {/* Hidden Developer Settings Login Modal */}
      <OwnerLoginModal
        isOpen={showLoginModal}
        onClose={() => setShowLoginModal(false)}
        onAuthenticate={handleAuthenticate}
      />
    </div>
  );
}
