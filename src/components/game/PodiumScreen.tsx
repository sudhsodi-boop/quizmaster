import React, { useEffect, useState } from 'react';
import { PodiumEntry, LeaderboardEntry } from '../../types/game';
import { FullBodyKahootCharacter } from '../common/FullBodyKahootCharacter';
import { sfx } from '../../services/audio';
import confetti from 'canvas-confetti';
import { Trophy, ArrowRight, Sparkles } from 'lucide-react';

interface PodiumScreenProps {
  podium: PodiumEntry[];
  allPlayers: LeaderboardEntry[];
  onFinish: () => void;
  onViewReport?: () => void;
}

export const PodiumScreen: React.FC<PodiumScreenProps> = ({
  podium,
  allPlayers,
  onFinish,
  onViewReport,
}) => {
  const [reveal, setReveal] = useState<Record<number, boolean>>({});

  const getEntry = (rank: 1 | 2 | 3) => podium.find((p) => p.rank === rank);

  useEffect(() => {
    // 3rd place: 600ms
    const t3 = setTimeout(() => {
      setReveal((prev) => ({ ...prev, 3: true }));
      sfx.playTick(1.2);
    }, 600);

    // 2nd place: 2200ms
    const t2 = setTimeout(() => {
      setReveal((prev) => ({ ...prev, 2: true }));
      sfx.playTick(1.5);
    }, 2200);

    // 1st place: 4000ms + fanfare + confetti shower
    const t1 = setTimeout(() => {
      setReveal((prev) => ({ ...prev, 1: true }));
      sfx.playFanfare();
      confetti({
        particleCount: 200,
        spread: 90,
        origin: { y: 0.55 },
        colors: ['#E21B3C', '#1368CE', '#FFA602', '#26890C', '#8B5CF6'],
      });
    }, 4000);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, []);

  const runners = allPlayers.slice(3, 5); // 4th and 5th places

  return (
    <div className="min-h-screen bg-[#46178F] text-white flex flex-col justify-between py-6 sm:py-8 px-4 sm:px-6 font-sans select-none overflow-x-hidden overflow-y-auto relative">
      {/* Background glow bursts */}
      <div className="absolute inset-0 pointer-events-none opacity-20">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-amber-400 rounded-full blur-[100px]" />
      </div>

      {/* HEADER */}
      <div className="text-center z-10">
        <div className="inline-flex items-center space-x-2 px-4 py-1.5 bg-[#381174] rounded-full border border-purple-400/30 text-amber-300 text-xs font-black uppercase tracking-widest mb-2 shadow-md">
          <Sparkles className="w-4 h-4 fill-amber-300" />
          <span>Final Podium</span>
        </div>
        <h1 className="text-4xl sm:text-6xl font-black text-white tracking-tight drop-shadow-lg">
          Game Over!
        </h1>
      </div>

      {/* PODIUM STAGE (Kahoot 3-Step Pedestal) */}
      <div className="flex-1 flex items-end justify-center gap-3 sm:gap-6 max-w-4xl mx-auto w-full pb-4 z-10">
        {/* 2ND PLACE (Left of center, medium height) */}
        <div className="flex-1 max-w-[12.5rem] flex flex-col items-center">
          {getEntry(2) && (
            <div
              className={`flex flex-col items-center transition-all duration-700 ease-out ${
                reveal[2] ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-12 scale-90'
              }`}
            >
              <div className="mb-2">
                <FullBodyKahootCharacter avatarKey={getEntry(2)!.avatar} size="md" animate={true} pose="cheer" />
              </div>
              <div className="bg-white text-slate-900 rounded-xl px-3 py-1 shadow-md font-black text-sm mb-2 text-center max-w-full truncate border-b-2 border-slate-300">
                {getEntry(2)!.nickname}
              </div>
              <span className="text-xs font-extrabold text-purple-200 font-mono mb-2">
                {getEntry(2)!.totalScore.toLocaleString()} pts
              </span>
            </div>
          )}
          <div className="w-full h-40 bg-gradient-to-b from-slate-300 to-slate-400 rounded-t-2xl shadow-2xl flex flex-col items-center justify-start pt-3 border-t-4 border-white/40">
            <span className="text-4xl font-black text-slate-700 font-mono">2</span>
            <span className="text-[0.6875rem] font-bold text-slate-600 uppercase tracking-wider">Silver</span>
          </div>
        </div>

        {/* 1ST PLACE (Center, tallest) */}
        <div className="flex-1 max-w-[15rem] flex flex-col items-center">
          {getEntry(1) && (
            <div
              className={`flex flex-col items-center transition-all duration-700 ease-out ${
                reveal[1] ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-16 scale-90'
              }`}
            >
              <div className="w-12 h-12 rounded-full bg-amber-400 text-amber-950 flex items-center justify-center mb-1 shadow-lg animate-bounce">
                <Trophy className="w-7 h-7 fill-current" />
              </div>
              <div className="mb-2">
                <FullBodyKahootCharacter avatarKey={getEntry(1)!.avatar} size="lg" animate={true} pose="cheer" />
              </div>
              <div className="bg-amber-300 text-slate-950 rounded-xl px-4 py-1.5 shadow-xl font-black text-base mb-2 text-center max-w-full truncate border-b-4 border-amber-500">
                {getEntry(1)!.nickname}
              </div>
              <span className="text-sm font-black text-amber-300 font-mono mb-2 drop-shadow-md">
                {getEntry(1)!.totalScore.toLocaleString()} pts
              </span>
            </div>
          )}
          <div className="w-full h-56 bg-gradient-to-b from-amber-400 to-amber-500 rounded-t-3xl shadow-2xl flex flex-col items-center justify-start pt-4 border-t-4 border-white/50">
            <span className="text-5xl font-black text-amber-900 font-mono">1</span>
            <span className="text-xs font-black text-amber-900 uppercase tracking-widest mt-1">
              Champion
            </span>
          </div>
        </div>

        {/* 3RD PLACE (Right of center, shortest) */}
        <div className="flex-1 max-w-[12.5rem] flex flex-col items-center">
          {getEntry(3) && (
            <div
              className={`flex flex-col items-center transition-all duration-700 ease-out ${
                reveal[3] ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-10 scale-90'
              }`}
            >
              <div className="mb-2">
                <FullBodyKahootCharacter avatarKey={getEntry(3)!.avatar} size="md" animate={true} pose="cheer" />
              </div>
              <div className="bg-white text-slate-900 rounded-xl px-3 py-1 shadow-md font-black text-sm mb-2 text-center max-w-full truncate border-b-2 border-slate-300">
                {getEntry(3)!.nickname}
              </div>
              <span className="text-xs font-extrabold text-purple-200 font-mono mb-2">
                {getEntry(3)!.totalScore.toLocaleString()} pts
              </span>
            </div>
          )}
          <div className="w-full h-28 bg-gradient-to-b from-amber-700 to-amber-800 rounded-t-2xl shadow-2xl flex flex-col items-center justify-start pt-3 border-t-4 border-white/30">
            <span className="text-4xl font-black text-amber-300 font-mono">3</span>
            <span className="text-[0.6875rem] font-bold text-amber-200 uppercase tracking-wider">Bronze</span>
          </div>
        </div>
      </div>

      {/* RUNNERS UP (4th & 5th place) */}
      {runners.length > 0 && (
        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-bold text-purple-200 py-2 z-10">
          <span className="uppercase tracking-widest text-[0.625rem] text-purple-400">Runners Up:</span>
          {runners.map((r) => (
            <span key={r.playerId} className="bg-black/20 px-3 py-1 rounded-full border border-white/10">
              #{r.rank} {r.nickname} ({r.score.toLocaleString()} pts)
            </span>
          ))}
        </div>
      )}

      {/* FINISH BUTTONS */}
      <footer className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-3 z-10">
        {onViewReport && (
          <button
            onClick={onViewReport}
            className="w-full sm:w-auto px-6 py-3.5 bg-purple-600 hover:bg-purple-700 active:scale-95 text-white font-black text-base rounded-2xl shadow-2xl transition flex items-center justify-center space-x-2 border-b-4 border-purple-800 cursor-pointer"
          >
            <Trophy className="w-5 h-5" />
            <span>View Full Report</span>
          </button>
        )}
        <button
          onClick={onFinish}
          className="w-full sm:w-auto px-8 py-3.5 bg-white hover:bg-slate-100 active:scale-95 text-[#46178F] font-black text-base rounded-2xl shadow-2xl transition flex items-center justify-center space-x-2 border-b-4 border-slate-300 cursor-pointer"
        >
          <span>Return to Dashboard</span>
          <ArrowRight className="w-5 h-5 stroke-[3]" />
        </button>
      </footer>
    </div>
  );
};
