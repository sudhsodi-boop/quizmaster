import React, { useEffect, useRef, useState } from 'react';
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
 * Host "End game" control with an inline confirmation step.
 *
 * Rendered on every host screen so the host can always leave a running game
 * and return to the dashboard, no matter which stage they are on.
 */
export const EndGameControl: React.FC<EndGameControlProps> = ({
  onEndGame,
  variant = 'labeled',
  className = '',
  label = 'End game',
  block = false,
}) => {
  const [confirming, setConfirming] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  // Close the confirmation when clicking elsewhere or pressing Escape.
  useEffect(() => {
    if (!confirming) return;
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setConfirming(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setConfirming(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [confirming]);

  return (
    <div ref={wrapRef} className={`relative ${block ? 'flex w-full' : 'inline-flex'}`}>
      <button
        type="button"
        onClick={() => setConfirming((v) => !v)}
        title="End the game and return to the dashboard"
        aria-haspopup="dialog"
        aria-expanded={confirming}
        className={`flex items-center gap-1.5 rounded-xl font-black transition border border-rose-400/40 bg-rose-500/20 text-rose-100 hover:bg-rose-500/30 active:scale-95 ${
          variant === 'icon' ? 'p-2' : 'px-3 py-1.5 text-xs'
        } ${block ? 'w-full justify-center' : ''} ${className}`}
      >
        <LogOut className={variant === 'icon' ? 'w-5 h-5' : 'w-4 h-4'} />
        {variant === 'labeled' && <span>{label}</span>}
      </button>

      {confirming && (
        <div
          role="dialog"
          aria-label="Confirm ending the game"
          className="absolute right-0 top-full mt-2 z-50 w-60 rounded-2xl bg-slate-900 border border-rose-400/40 shadow-2xl p-3 text-left"
        >
          <div className="flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-black text-white">End the game for everyone?</p>
              <p className="text-[11px] font-semibold text-slate-300 mt-0.5">
                Players are disconnected and you return to the dashboard.
              </p>
            </div>
          </div>
          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setConfirming(false);
                onEndGame();
              }}
              className="flex-1 px-3 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-400 text-white text-xs font-black transition"
            >
              End game
            </button>
            <button
              type="button"
              onClick={() => setConfirming(false)}
              className="flex-1 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 text-xs font-black transition"
            >
              Keep playing
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
