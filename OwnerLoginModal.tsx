import { useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, Settings2, X } from 'lucide-react';

interface OwnerLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthenticate: (password: string) => boolean;
}

export function OwnerLoginModal({
  isOpen,
  onClose,
  onAuthenticate,
}: OwnerLoginModalProps) {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setPassword('');
    setError('');
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 60);

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose();
      }
    }
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!password.trim()) {
      setError('Please enter the developer password.');
      return;
    }

    const valid = onAuthenticate(password);
    if (!valid) {
      setError('Incorrect password.');
      return;
    }

    setPassword('');
    setError('');
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="developer-login-title"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-[#2D2A26]/45 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[380px] rounded-[20px] bg-[#FFFDF9] border border-[#EAE2D6] shadow-[0_20px_50px_rgba(45,42,38,0.16)] p-6"
      >
        <div className="flex items-start justify-between gap-4 mb-4">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-[#D98A7C]/15 text-[#B96B5E]">
              <Settings2 className="w-4 h-4" aria-hidden="true" />
            </span>
            <div>
              <h2
                id="developer-login-title"
                className="text-base font-semibold text-[#2D2A26]"
              >
                Developer Settings
              </h2>
              <p className="text-xs text-[#78716A]">
                Enter password to edit everything live
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close developer login"
            className="w-8 h-8 rounded-full text-[#78716A] hover:text-[#2D2A26] hover:bg-[#FAF7F2] flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="developer-password-input"
              className="block text-xs font-medium text-[#78716A] mb-1.5"
            >
              Developer Password
            </label>
            <div className="relative">
              <input
                ref={inputRef}
                id="developer-password-input"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError('');
                }}
                autoComplete="current-password"
                placeholder="Enter password..."
                className="w-full rounded-[14px] bg-[#FAF7F2] border border-[#EAE2D6] pl-4 pr-11 py-2.5 text-sm text-[#2D2A26] placeholder:text-[#78716A]/60 focus:outline-none focus:border-[#D98A7C] transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-[#78716A] hover:text-[#2D2A26] cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Eye className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            </div>
            {error && (
              <p role="alert" className="text-xs text-[#B94A3E] mt-1.5">
                {error}
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-[12px] text-xs font-medium text-[#78716A] hover:text-[#2D2A26] hover:bg-[#FAF7F2] transition-colors cursor-pointer whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-[12px] bg-[#D98A7C] hover:bg-[#C87A6C] text-[#FFFDF9] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              Open Settings
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
