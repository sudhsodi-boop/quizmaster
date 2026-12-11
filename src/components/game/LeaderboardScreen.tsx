import React, { useEffect, useState } from 'react';
import { LeaderboardEntry, GameSession } from '../../types/game';
import { FullBodyKahootCharacter } from '../common/FullBodyKahootCharacter';
import { ChevronRight, Flame, Rocket, Award, SlidersHorizontal, Plus, Minus, PanelRightOpen, MonitorPlay, Eye, EyeOff } from 'lucide-react';
import { EndGameControl } from '../host/EndGameControl';

interface LeaderboardScreenProps {
  leaderboard: LeaderboardEntry[];
  onNext: () => void;
  isLastQuestion: boolean;
  onAdjustScore?: (playerId: string, delta: number) => void;
  onOpenConsole?: () => void;
  sessionPin?: string;
  leaderboardVisible?: boolean;
  onToggleLeaderboard?: () => void;
  roundSummary?: GameSession['lastRoundSummary'];
  onEndGame?: () => void;
}

export const LeaderboardScreen: React.FC<LeaderboardScreenProps> = ({
  leaderboard,
  onNext,
  isLastQuestion,
  onAdjustScore,
  onOpenConsole,
  sessionPin,
  leaderboardVisible,
  onToggleLeaderboard,
  roundSummary,
  onEndGame,
}) => {
  const [visible, setVisible] = useState<boolean[]>([]);
  const [showHostControls, setShowHostControls] = useState(false);
  const [showRoundPanel, setShowRoundPanel] = useState(true);

  useEffect(() => {
    setVisible([]);
    const timers: ReturnType<typeof setTimeout>[] = [];
    leaderboard.slice(0, 5).forEach((_, i) => {
      timers.push(
        setTimeout(() => {
          setVisible((prev) => {
            const next = [...prev];
            next[i] = true;
            return next;
          });
        }, i * 150 + 100)
      );
    });
    return () => timers.forEach(clearTimeout);
  }, [leaderboard]);

  const top5 = leaderboard.slice(0, 5);

  return (
    <div className="min-h-screen bg-[#46178F] text-white flex flex-col justify-between font-sans select-none overflow-x-hidden">
      {/* TOP HEADER */}
      <div className="px-8 pt-6 pb-3 text-center relative">
        <div className="inline-flex items-center space-x-2 px-5 py-1.5 bg-[#381174] rounded-full border border-purple-500/30 text-xs font-black uppercase tracking-widest text-amber-300 mb-2 shadow-md">
          <Award className="w-4 h-4 text-amber-300" />
          <span>Scoreboard</span>
        </div>
        <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight drop-shadow-md">
          Leaderboard
        </h2>
      </div>

      {/* ROUND SUMMARY */}
      {roundSummary && (
        <div className="px-6 max-w-3xl mx-auto w-full -mt-1 mb-1">
          <div className="rounded-2xl bg-[#381174]/85 border border-amber-400/40 p-3 shadow-lg">
            <div className="flex items-center justify-between gap-3">
              <span className="text-[0.6875rem] font-black uppercase tracking-widest text-amber-300">
                {roundSummary.round} complete — round points
              </span>
              <button
                type="button"
                onClick={() => setShowRoundPanel((v) => !v)}
                className="text-[0.625rem] font-black uppercase tracking-widest text-purple-200 hover:text-white cursor-pointer"
              >
                {showRoundPanel ? 'Hide' : 'Show'}
              </button>
            </div>
            {showRoundPanel && (
              <div className="mt-2 grid grid-cols-3 gap-2">
                {roundSummary.entries.slice(0, 3).map((e) => (
                  <div key={e.playerId} className="rounded-xl bg-white/10 px-2 py-1.5 text-center min-w-0">
                    <div className="text-[0.625rem] font-black text-purple-200 truncate">{e.nickname}</div>
                    <div className="text-sm font-black text-amber-300 font-mono">
                      +{e.roundPoints.toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* STAGGERED LEADERBOARD ROWS */}
      <div className="flex-1 flex flex-col justify-center gap-4 px-6 max-w-3xl mx-auto w-full py-4 overflow-visible">
        {top5.map((entry, i) => {
          const isVisible = !!visible[i];

          return (
            <div
              key={entry.playerId}
              className={`
                flex items-center justify-between px-6 py-3 rounded-2xl overflow-visible
                bg-white text-slate-900 shadow-xl border-b-4 border-slate-300
                transition-all duration-500 ease-out
                ${entry.rank === 1 ? 'ring-4 ring-amber-300/80' : ''}
                ${isVisible ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-6 scale-95'}
              `}
            >
              {/* Left: Rank + Avatar + Name */}
              <div className="flex items-center space-x-4 overflow-visible">
                <div className={`w-10 h-10 rounded-xl font-black text-lg flex items-center justify-center shrink-0 shadow-sm ${
                  entry.rank === 1 ? 'bg-amber-400 text-slate-950' : 'bg-[#46178F] text-white'
                }`}>
                  {entry.rank}
                </div>
                {/* Full body character in cheering celebratory victory pose */}
                <div className="shrink-0 -my-3 overflow-visible">
                  <FullBodyKahootCharacter 
                    avatarKey={entry.avatar} 
                    size="md" 
                    animate={true} 
                    pose="cheer" 
                  />
                </div>
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                      {entry.nickname}
                    </span>
                    {entry.isOnFire && (
                      <span className="flex items-center px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 text-xs font-black space-x-0.5 border border-amber-300">
                        <Flame className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                        <span>{entry.streak}</span>
                      </span>
                    )}
                    {entry.isHighestClimber && (
                      <span className="flex items-center px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 text-xs font-black space-x-0.5 border border-indigo-300">
                        <Rocket className="w-3.5 h-3.5 text-indigo-600" />
                        <span>Climber</span>
                      </span>
                    )}
                  </div>
                  {entry.rankDelta > 0 && (
                    <span className="text-xs font-bold text-emerald-600">
                      ▲ Up {entry.rankDelta} place{entry.rankDelta > 1 ? 's' : ''}
                    </span>
                  )}
                </div>
              </div>

              {/* Right: Score + Optional Host Score Controls */}
              <div className="flex items-center space-x-3">
                {showHostControls && onAdjustScore && (
                  <div className="flex items-center space-x-1">
                    <button
                      type="button"
                      onClick={() => onAdjustScore(entry.playerId, -100)}
                      title="Subtract 100 pts"
                      className="px-2 py-1 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-700 font-black text-xs flex items-center cursor-pointer"
                    >
                      <Minus className="w-3 h-3 mr-0.5" />100
                    </button>
                    <button
                      type="button"
                      onClick={() => onAdjustScore(entry.playerId, 100)}
                      title="Add 100 pts"
                      className="px-2 py-1 rounded-lg bg-emerald-100 hover:bg-emerald-200 text-emerald-700 font-black text-xs flex items-center cursor-pointer"
                    >
                      <Plus className="w-3 h-3 mr-0.5" />100
                    </button>
                  </div>
                )}
                <div className="text-right">
                  <span className="text-xl sm:text-2xl font-black text-slate-900 font-mono">
                    {entry.score.toLocaleString()}
                  </span>
                  <span className="text-xs font-extrabold text-slate-400 block -mt-1">
                    pts
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* FOOTER */}
      <footer className="px-4 sm:px-8 py-4 sm:py-5 bg-[#381174]/95 border-t border-purple-800/40 flex flex-wrap items-center justify-between gap-3 shadow-2xl">
        {onAdjustScore ? (
          <button
            type="button"
            onClick={() => setShowHostControls((prev) => !prev)}
            className={`px-4 py-2.5 rounded-xl font-black text-xs transition flex items-center space-x-2 border cursor-pointer ${
              showHostControls
                ? 'bg-amber-400 text-slate-950 border-amber-300'
                : 'bg-white/10 hover:bg-white/20 text-purple-200 border-white/20'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>{showHostControls ? 'Done Editing Scores' : 'Host Score Controls'}</span>
          </button>
        ) : (
          <div />
        )}

        <div className="flex flex-wrap items-center justify-end gap-2">
          {onOpenConsole && (
            <button
              onClick={onOpenConsole}
              className="px-3 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-purple-200 hover:text-white text-xs font-black transition flex items-center gap-1.5 border border-white/20"
              title="Open private host console"
            >
              <PanelRightOpen className="w-4 h-4" /> Console
            </button>
          )}
          {sessionPin && (
            <button
              onClick={() => window.open(`${window.location.origin}/?display=${sessionPin}`, '_blank', 'noopener')}
              className="px-3 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-purple-200 hover:text-white text-xs font-black transition flex items-center gap-1.5 border border-white/20"
              title="Open the read-only projector screen"
            >
              <MonitorPlay className="w-4 h-4" /> Projector
            </button>
          )}
          {onToggleLeaderboard && (
            <button
              onClick={onToggleLeaderboard}
              className={`px-3 py-2.5 rounded-xl text-xs font-black transition flex items-center gap-1.5 border ${
                leaderboardVisible !== false
                  ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200'
                  : 'bg-white/10 hover:bg-white/20 text-purple-200 border-white/20'
              }`}
              title="Broadcast the leaderboard on the projector"
            >
              {leaderboardVisible !== false ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
              {leaderboardVisible !== false ? 'Shown' : 'Hidden'}
            </button>
          )}
          {onEndGame && <EndGameControl onEndGame={onEndGame} />}
        </div>

        <button
          onClick={onNext}
          className="px-8 py-3.5 bg-white hover:bg-slate-100 active:scale-95 text-[#46178F] font-black text-base rounded-2xl shadow-xl transition flex items-center space-x-2 cursor-pointer border-b-4 border-slate-300"
        >
          <span>{isLastQuestion ? 'Go to Podium' : 'Next Question'}</span>
          <ChevronRight className="w-5 h-5 stroke-[3]" />
        </button>
      </footer>
    </div>
  );
};
