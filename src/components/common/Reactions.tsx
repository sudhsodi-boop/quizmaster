import React, { useEffect, useState } from 'react';

export const REACTION_EMOJIS = ['👍', '❤️', '😂', '🎉', '😮', '🔥'];

interface ReactionBarProps {
  onReact: (emoji: string) => void;
  disabled?: boolean;
}

export const ReactionBar: React.FC<ReactionBarProps> = ({ onReact, disabled }) => {
  const [cooldown, setCooldown] = useState(false);

  const handle = (emoji: string) => {
    if (disabled || cooldown) return;
    onReact(emoji);
    setCooldown(true);
    setTimeout(() => setCooldown(false), 900);
  };

  return (
    <div className="qm-reactions flex items-center justify-center gap-1.5 px-3 py-1.5">
      {REACTION_EMOJIS.map((emoji) => (
        <button
          key={emoji}
          type="button"
          onClick={() => handle(emoji)}
          disabled={disabled || cooldown}
          aria-label={`React with ${emoji}`}
          className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/25 active:scale-90 disabled:opacity-40 text-lg flex items-center justify-center transition border border-white/15"
        >
          {emoji}
        </button>
      ))}
    </div>
  );
};

export interface FloatingReaction {
  id: string;
  playerId: string;
  nickname: string;
  emoji: string;
  at: number;
}

interface ReactionOverlayProps {
  reactions?: FloatingReaction[];
  /** How long a reaction stays on screen (ms). */
  lifetimeMs?: number;
}

function offsetFor(id: string): number {
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) % 1000;
  return 6 + (hash % 88); // 6% – 94%
}

export const ReactionOverlay: React.FC<ReactionOverlayProps> = ({
  reactions = [],
  lifetimeMs = 6000,
}) => {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, []);

  const visible = reactions.filter((r) => now - r.at < lifetimeMs).slice(-12);
  if (visible.length === 0) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-40 overflow-hidden" aria-hidden="true">
      {visible.map((r) => (
        <div
          key={r.id}
          className="absolute bottom-24 qm-reaction-float flex flex-col items-center"
          style={{ left: `${offsetFor(r.id)}%` }}
        >
          <span className="text-4xl sm:text-5xl drop-shadow-lg">{r.emoji}</span>
          <span className="text-[0.625rem] font-black text-white/80 bg-black/30 px-1.5 rounded-full mt-0.5 max-w-[5.625rem] truncate">
            {r.nickname}
          </span>
        </div>
      ))}
    </div>
  );
};
