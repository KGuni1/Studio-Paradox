import { useState } from 'react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  onModalToggle?: (open: boolean) => void;
}

export function PWAInstallButton({ onModalToggle }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled || import.meta.env.VITE_PORTAL_BUILD === 'true') {
    return null;
  }

  const toggleGuide = (open: boolean) => {
    setShowIOSGuide(open);
    onModalToggle?.(open);
  };

  if (isInstallable) {
    return (
      <button
        type="button"
        data-testid="pwa-install-btn"
        onClick={(e) => {
          e.currentTarget.blur();
          void install();
        }}
        className="pointer-events-auto inline-flex items-center gap-1.5 h-11 px-3.5 rounded-xl bg-[#101D30]/95 hover:bg-[#1B2D47] active:scale-95 border border-[#5EEAD4]/45 text-[#FFFDF7] font-display font-bold text-xs sm:text-sm shadow-[0_6px_18px_rgba(8,15,28,0.45)] transition-transform cursor-pointer whitespace-nowrap"
      >
        <svg
          className="w-4 h-4 text-[#5EEAD4] shrink-0"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2.2"
            d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
          />
        </svg>
        <span>Install</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          data-testid="pwa-install-ios-btn"
          onClick={(e) => {
            e.currentTarget.blur();
            toggleGuide(true);
          }}
          className="pointer-events-auto inline-flex items-center gap-1.5 h-11 px-3.5 rounded-xl bg-[#101D30]/95 hover:bg-[#1B2D47] active:scale-95 border border-[#5EEAD4]/45 text-[#FFFDF7] font-display font-bold text-xs sm:text-sm shadow-[0_6px_18px_rgba(8,15,28,0.45)] transition-transform cursor-pointer whitespace-nowrap"
        >
          <svg
            className="w-4 h-4 text-[#5EEAD4] shrink-0"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2.2"
              d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
            />
          </svg>
          <span>Install</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 bg-[#08101D]/78 flex items-center justify-center p-4 pointer-events-auto"
            role="dialog"
            aria-modal="true"
            aria-label="Install Crater Drop on iOS"
          >
            <div className="w-full max-w-sm rounded-2xl bg-[#101D30] border border-white/15 p-6 shadow-[0_20px_54px_rgba(4,9,18,0.82)]">
              <h3 className="font-display font-extrabold text-xl text-[#FFFDF7]">
                Install on iPhone / iPad
              </h3>
              <p className="mt-2.5 text-sm text-slate-300 leading-relaxed">
                1. Tap the <strong className="text-[#FFFDF7]">Share</strong> button in Safari&apos;s toolbar.
                <br />
                2. Scroll down and tap <strong className="text-[#FFFDF7]">Add to Home Screen</strong> to play full-screen offline.
              </p>
              <button
                type="button"
                onClick={() => toggleGuide(false)}
                className="mt-5 w-full py-3 rounded-xl bg-[#F59E0B] hover:bg-[#FBBF24] text-[#0B1524] font-display font-extrabold text-sm cursor-pointer"
              >
                Got It
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 inline-flex items-center gap-2 rounded-xl bg-[#101D30]/95 border border-[#F59E0B]/55 px-3 py-1.5 text-xs font-semibold text-[#FEF3C7] shadow-[0_6px_18px_rgba(4,9,18,0.55)]"
    >
      <span className="h-2 w-2 rounded-full bg-[#F59E0B]" aria-hidden="true" />
      <span>Offline Mode</span>
    </div>
  );
}
