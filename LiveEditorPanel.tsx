import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bold,
  Calendar,
  Check,
  Cloud,
  ImagePlus,
  Italic,
  Lock,
  Music2,
  Trash2,
} from 'lucide-react';
import type { LetterState } from '../types';
import { parseMediaUrl, sanitizeUrl } from '../utils/mediaParser';
import { MediaEmbed } from './MediaEmbed';

interface LiveEditorPanelProps {
  state: LetterState;
  saveStatus: 'idle' | 'saving' | 'saved' | 'error';
  saveError: string | null;
  syncSource: 'cloud' | 'local';
  cloudEndpointUrl: string;
  onDraftChange: (next: LetterState) => void;
  onDoneEditing: () => Promise<void>;
}

export function LiveEditorPanel({
  state,
  saveStatus,
  saveError,
  syncSource,
  cloudEndpointUrl,
  onDraftChange,
  onDoneEditing,
}: LiveEditorPanelProps) {
  const [newImageUrl, setNewImageUrl] = useState('');
  const [imageError, setImageError] = useState('');
  const [isClosing, setIsClosing] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const parsedMedia = useMemo(
    () => parseMediaUrl(state.mediaUrl, false),
    [state.mediaUrl]
  );

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.max(300, el.scrollHeight)}px`;
  }, [state.letterText]);

  function applyWrapFormat(marker: '**' | '*') {
    const el = textareaRef.current;
    if (!el) return;

    const start = el.selectionStart;
    const end = el.selectionEnd;
    const currentText = state.letterText;
    const selected = currentText.slice(start, end) || 'text';
    const nextText =
      currentText.slice(0, start) +
      marker +
      selected +
      marker +
      currentText.slice(end);

    onDraftChange({
      ...state,
      letterText: nextText,
    });

    window.requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(
        start + marker.length,
        start + marker.length + selected.length
      );
    });
  }

  function handleAddImage(event: React.FormEvent) {
    event.preventDefault();
    const safe = sanitizeUrl(newImageUrl);
    if (!safe) {
      setImageError('Please paste a valid https:// or http:// image link.');
      return;
    }

    onDraftChange({
      ...state,
      imageUrls: [...state.imageUrls, safe],
    });
    setNewImageUrl('');
    setImageError('');
  }

  function handleRemoveImage(indexToRemove: number) {
    onDraftChange({
      ...state,
      imageUrls: state.imageUrls.filter((_, idx) => idx !== indexToRemove),
    });
  }

  async function handleFinish() {
    if (isClosing) return;
    setIsClosing(true);
    await onDoneEditing();
    setIsClosing(false);
  }

  return (
    <div className="space-y-7">
      {/* Developer Settings Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-[#EAE2D6]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#B96B5E]">
            Developer Settings
          </p>
          <p className="text-xs text-[#78716A] mt-0.5">
            {saveStatus === 'saving'
              ? 'Syncing changes...'
              : saveStatus === 'error'
                ? saveError || 'Saved locally (cloud endpoint not active yet)'
                : saveStatus === 'saved'
                  ? syncSource === 'cloud'
                    ? 'Synced globally to cloud storage'
                    : 'Saved locally in this browser'
                  : 'Changes auto-save every 1.5s while you type'}
          </p>
        </div>

        <button
          type="button"
          onClick={handleFinish}
          disabled={isClosing}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[14px] bg-[#2D2A26] hover:bg-[#3F3B36] text-[#FFFDF9] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Lock className="w-3.5 h-3.5 text-[#D98A7C]" aria-hidden="true" />
          <span>{isClosing ? 'Locking...' : 'Done Editing'}</span>
        </button>
      </div>

      {/* Customizable Date, Envelope Texts & Greeting */}
      <div className="space-y-4 pb-6 border-b border-[#EAE2D6]">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#2D2A26]">
          <Calendar className="w-3.5 h-3.5 text-[#D98A7C]" aria-hidden="true" />
          <span>Starting Screen &amp; Heading</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label
              htmlFor="dev-letter-date"
              className="block text-xs font-medium text-[#78716A] mb-1.5"
            >
              Starting Screen Date
            </label>
            <input
              id="dev-letter-date"
              type="text"
              value={state.letterDate}
              onChange={(e) =>
                onDraftChange({ ...state, letterDate: e.target.value })
              }
              placeholder="December 2, 2026"
              className="w-full rounded-[14px] bg-[#FAF7F2] border border-[#EAE2D6] px-4 py-2.5 text-sm text-[#2D2A26] placeholder:text-[#78716A]/60 focus:outline-none focus:border-[#D98A7C] transition-colors"
            />
          </div>

          <div>
            <label
              htmlFor="dev-letter-greeting"
              className="block text-xs font-medium text-[#78716A] mb-1.5"
            >
              Letter Greeting (optional)
            </label>
            <input
              id="dev-letter-greeting"
              type="text"
              value={state.letterGreeting}
              onChange={(e) =>
                onDraftChange({ ...state, letterGreeting: e.target.value })
              }
              placeholder="Hey,"
              className="w-full rounded-[14px] bg-[#FAF7F2] border border-[#EAE2D6] px-4 py-2.5 text-sm text-[#2D2A26] placeholder:text-[#78716A]/60 focus:outline-none focus:border-[#D98A7C] transition-colors"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label
              htmlFor="dev-envelope-title"
              className="block text-xs font-medium text-[#78716A] mb-1.5"
            >
              Envelope Headline
            </label>
            <input
              id="dev-envelope-title"
              type="text"
              value={state.envelopeTitle}
              onChange={(e) =>
                onDraftChange({ ...state, envelopeTitle: e.target.value })
              }
              placeholder="For Your Eyes Only"
              className="w-full rounded-[14px] bg-[#FAF7F2] border border-[#EAE2D6] px-4 py-2.5 text-sm text-[#2D2A26] placeholder:text-[#78716A]/60 focus:outline-none focus:border-[#D98A7C] transition-colors"
            />
          </div>

          <div>
            <label
              htmlFor="dev-envelope-subtitle"
              className="block text-xs font-medium text-[#78716A] mb-1.5"
            >
              Envelope Subtitle
            </label>
            <input
              id="dev-envelope-subtitle"
              type="text"
              value={state.envelopeSubtitle}
              onChange={(e) =>
                onDraftChange({ ...state, envelopeSubtitle: e.target.value })
              }
              placeholder="A quiet note waiting for you — tap to open."
              className="w-full rounded-[14px] bg-[#FAF7F2] border border-[#EAE2D6] px-4 py-2.5 text-sm text-[#2D2A26] placeholder:text-[#78716A]/60 focus:outline-none focus:border-[#D98A7C] transition-colors"
            />
          </div>
        </div>
      </div>

      {/* Media URL Editor + Live Preview */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="editor-media-url"
            className="inline-flex items-center gap-2 text-xs font-semibold text-[#2D2A26]"
          >
            <Music2 className="w-3.5 h-3.5 text-[#D98A7C]" aria-hidden="true" />
            <span>Spotify or YouTube Link</span>
          </label>
          {state.mediaUrl.trim() && parsedMedia.provider === 'invalid' && (
            <span className="text-xs text-[#B94A3E]">
              Unrecognized Spotify/YouTube URL
            </span>
          )}
        </div>

        <input
          id="editor-media-url"
          type="url"
          value={state.mediaUrl}
          onChange={(e) =>
            onDraftChange({
              ...state,
              mediaUrl: e.target.value,
            })
          }
          placeholder="https://open.spotify.com/track/... or https://youtu.be/..."
          className="w-full rounded-[14px] bg-[#FAF7F2] border border-[#EAE2D6] px-4 py-2.5 text-sm text-[#2D2A26] placeholder:text-[#78716A]/65 focus:outline-none focus:border-[#D98A7C] transition-colors"
        />

        {parsedMedia.provider !== 'invalid' && (
          <div className="pt-1">
            <MediaEmbed mediaUrl={state.mediaUrl} autoplay={false} />
          </div>
        )}
      </div>

      {/* Letter Body Editor */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor="editor-letter-text"
            className="text-xs font-semibold text-[#2D2A26]"
          >
            Letter Message
          </label>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => applyWrapFormat('**')}
              title="Bold (**text**)"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[10px] bg-[#FAF7F2] border border-[#EAE2D6] text-xs font-medium text-[#2D2A26] hover:border-[#D98A7C] transition-colors cursor-pointer"
            >
              <Bold className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Bold</span>
            </button>
            <button
              type="button"
              onClick={() => applyWrapFormat('*')}
              title="Italic (*text*)"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[10px] bg-[#FAF7F2] border border-[#EAE2D6] text-xs font-medium text-[#2D2A26] hover:border-[#D98A7C] transition-colors cursor-pointer"
            >
              <Italic className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Italic</span>
            </button>
          </div>
        </div>

        <textarea
          ref={textareaRef}
          id="editor-letter-text"
          value={state.letterText}
          onChange={(e) =>
            onDraftChange({
              ...state,
              letterText: e.target.value,
            })
          }
          placeholder="Write your letter here... Separate paragraphs with a blank line."
          className="w-full min-h-[300px] rounded-[16px] bg-[#FAF7F2] border border-[#EAE2D6] p-4 sm:p-5 text-[15.5px] leading-[1.8] text-[#2D2A26] placeholder:text-[#78716A]/60 focus:outline-none focus:border-[#D98A7C] transition-colors resize-y"
        />
      </div>

      {/* Image Links Manager */}
      <div className="space-y-4 pt-4 border-t border-[#EAE2D6]">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#2D2A26]">
            <ImagePlus className="w-3.5 h-3.5 text-[#D98A7C]" aria-hidden="true" />
            <span>Polaroid Photo Links ({state.imageUrls.length})</span>
          </span>
        </div>

        <form onSubmit={handleAddImage} className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="url"
            value={newImageUrl}
            onChange={(e) => {
              setNewImageUrl(e.target.value);
              if (imageError) setImageError('');
            }}
            placeholder="Paste direct image URL..."
            className="flex-1 rounded-[14px] bg-[#FAF7F2] border border-[#EAE2D6] px-4 py-2.5 text-sm text-[#2D2A26] placeholder:text-[#78716A]/65 focus:outline-none focus:border-[#D98A7C] transition-colors"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-[14px] bg-[#D98A7C] hover:bg-[#C87A6C] text-[#FFFDF9] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Check className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Add Photo</span>
          </button>
        </form>

        {imageError && <p className="text-xs text-[#B94A3E]">{imageError}</p>}

        {state.imageUrls.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
            {state.imageUrls.map((url, idx) => (
              <div
                key={`${url}-${idx}`}
                className="flex items-center gap-3 p-2.5 rounded-[14px] bg-[#FAF7F2] border border-[#EAE2D6]"
              >
                <img
                  src={url}
                  alt={`Preview ${idx + 1}`}
                  referrerPolicy="no-referrer"
                  className="w-14 h-14 rounded-[10px] object-cover bg-[#EAE2D6]/40 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-[#2D2A26]">
                    Photo {idx + 1}
                  </p>
                  <p className="text-[11px] text-[#78716A] truncate">{url}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemoveImage(idx)}
                  aria-label={`Remove photo ${idx + 1}`}
                  className="w-8 h-8 rounded-[10px] text-[#78716A] hover:text-[#B94A3E] hover:bg-[#FFFDF9] flex items-center justify-center transition-colors cursor-pointer shrink-0"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Cloud Sync Diagnostics (Visible only inside Developer Settings) */}
      <div className="pt-4 border-t border-[#EAE2D6] flex items-start gap-2.5 text-xs text-[#78716A]">
        <Cloud className="w-4 h-4 text-[#D98A7C] shrink-0 mt-0.5" aria-hidden="true" />
        <p className="leading-relaxed">
          Sync endpoint: <code className="text-[#2D2A26]">{cloudEndpointUrl || 'localStorage'}</code> ({syncSource === 'cloud' ? 'connected to cloud/Workers KV' : 'browser preview cache'}). On Cloudflare Pages, bind a KV namespace named <code className="text-[#2D2A26]">LETTER_KV</code> so edits persist globally across refreshes.
        </p>
      </div>
    </div>
  );
}
