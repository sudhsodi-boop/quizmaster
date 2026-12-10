import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { LogOut, AlertTriangle } from 'lucide-react';

interface EndGameControlProps {
  onEndGame: () => void;
  /** 'icon' renders a compact icon-only button, 'labeled' shows the text. */
  variant?: 'labeled' | 'icon';
  /** Extra classes for the trigger button. */
  className?: string;
  /** Optional label override for the trigger. */
  label?: string;
  /** Stretch the control to the full width of its container. */
  block?: boolean;
}

/**
 * Host "End game" control with a confirmation step.
 *
 * Rendered on every host screen so the host can always leave a running game
 * and return to the dashboard, no matter which stage they are on.
 *
 * The confirmation is a portal-rendered fixed modal rather than an absolutely
 * positioned popover. Host screens put the control inside a header that is a
 * flex item carrying `z-index`, which creates its own stacking context; a
 * popover nested inside it got painted underneath the page body (the white
 * join banner card covered it completely) and could not be clicked.
 */
export const EndGameControl: React.FC<EndGameControlProps> = ({
  onEndGame,
  variant = 'labeled',
  className = '',
  label = 'End game',
  block = false,
}) => {
  const [confirming, setConfirming] = useState(false);
  const keepPlayingRef = useRef<HTMLButtonElement | null>(null);

  // Escape closes the dialog, and focus lands on the safe choice rather than
  // the destructive one.
  useEffect(() => {
    if (!confirming) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setConfirming(false);
      }
    };
    document.addEventListener('keydown', onKey, true);
    const t = window.setTimeout(() => keepPlayingRef.current?.focus(), 30);
    return () => {
      document.removeEventListener('keydown', onKey, true);
      window.clearTimeout(t);
    };
  }, [confirming]);

  const confirm = () => {
    setConfirming(false);
    onEndGame();
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setConfirming(true)}
        title="End the game and return to the dashboard"
        aria-haspopup="dialog"
        aria-expanded={confirming}
        className={`flex items-center justify-center gap-1.5 rounded-xl font-black transition border border-rose-400/40 bg-rose-500/20 text-rose-100 hover:bg-rose-500/30 active:scale-95 ${
          variant === 'icon' ? 'p-2.5' : 'px-3 py-2 text-xs min-h-[38px]'
        } ${block ? 'w-full justify-center' : ''} ${className}`}
      >
        <LogOut className={variant === 'icon' ? 'w-5 h-5' : 'w-4 h-4'} />
        {variant === 'labeled' && <span>{label}</span>}
      </button>

      {confirming &&
        createPortal(
          <div
            className="fixed inset-0 z-[999] flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) setConfirming(false);
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Confirm ending the game"
              className="w-full max-w-sm rounded-2xl bg-slate-900 border border-rose-400/40 shadow-2xl p-5 text-left"
            >
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-rose-500/20">
                  <AlertTriangle className="h-5 w-5 text-amber-300" />
                </span>
                <div>
                  <p className="text-base font-black text-white">End the game for everyone?</p>
                  <p className="mt-1 text-xs font-semibold text-slate-300">
                    All players are disconnected and the game is closed. You return to the
                    dashboard and cannot resume this game.
                  </p>
                </div>
              </div>
              <div className="mt-5 flex items-center gap-2">
                <button
                  ref={keepPlayingRef}
                  type="button"
                  onClick={() => setConfirming(false)}
                  className="flex-1 px-3 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-slate-100 text-sm font-black transition focus:outline-none focus:ring-2 focus:ring-white/40"
                >
                  Keep playing
                </button>
                <button
                  type="button"
                  onClick={confirm}
                  className="flex-1 px-3 py-2.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-sm font-black transition focus:outline-none focus:ring-2 focus:ring-rose-300"
                >
                  Yes, end game
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};
