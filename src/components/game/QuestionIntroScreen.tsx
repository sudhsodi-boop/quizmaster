import React, { useState, useEffect, useRef } from 'react';
import { sfx } from '../../services/audio';
import { FullBodyKahootCharacter } from '../common/FullBodyKahootCharacter';

interface QuestionIntroScreenProps {
  questionIndex: number;
  totalQuestions: number;
  questionTitle: string;
  isHost: boolean;
  avatarKeys?: string[];
  roundAnnouncement?: string | null;
  onIntroComplete: () => void;
}

export const QuestionIntroScreen: React.FC<QuestionIntroScreenProps> = ({
  questionIndex,
  totalQuestions,
  questionTitle,
  isHost,
  avatarKeys = [],
  roundAnnouncement,
  onIntroComplete,
}) => {
  const [count, setCount] = useState(3);
  const [animating, setAnimating] = useState(true);
  const doneRef = useRef(false);

  const countColors: Record<number, string> = {
    3: 'text-cyan-300',
    2: 'text-amber-300',
    1: 'text-rose-400',
  };

  useEffect(() => {
    doneRef.current = false;
    setCount(3);
    setAnimating(true);
    sfx.playTick();

    const intervals: ReturnType<typeof setTimeout>[] = [];

    intervals.push(setTimeout(() => {
      setCount(2);
      setAnimating(false);
      setTimeout(() => setAnimating(true), 50);
      sfx.playTick();
    }, 1000));

    intervals.push(setTimeout(() => {
      setCount(1);
      setAnimating(false);
      setTimeout(() => setAnimating(true), 50);
      sfx.playTick();
    }, 2000));

    intervals.push(setTimeout(() => {
      if (!doneRef.current) {
        doneRef.current = true;
        onIntroComplete();
      }
    }, 3500));

    return () => {
      intervals.forEach(clearTimeout);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [questionIndex]);

  const colorClass = countColors[count] || 'text-white';
  const showcaseAvatars = avatarKeys.slice(0, isHost ? 5 : 1);

  return (
    <div className="fixed inset-0 bg-[#46178F] z-50 select-none overflow-y-auto overscroll-contain px-4 safe-x">
      {/* Background festive glow. Fixed (not absolute) so its oversized blurred
          circles are clipped to the viewport instead of adding dead scroll
          space to the container below. */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none opacity-25">
        <div className="absolute top-1/4 left-1/4 w-80 h-80 bg-purple-400 rounded-full blur-[110px]" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-amber-400 rounded-full blur-[120px]" />
      </div>

      {/* Centred when it fits, scrollable when it does not, so a 280px-tall
          landscape phone can still read the question. */}
      <div className="relative min-h-full w-full flex flex-col items-center justify-center py-4">

      {/* Question counter */}
      <div className="intro-badge z-10 px-5 py-1.5 rounded-full bg-[#381174] border border-purple-400/30 text-amber-300 text-xs sm:text-sm font-black uppercase tracking-widest mb-4 shadow-md">
        Question {questionIndex + 1} of {totalQuestions}
      </div>

      {/* Round announcement */}
      {roundAnnouncement && (
        <div className="intro-announce z-10 mb-3 px-6 py-2 rounded-2xl bg-amber-400 text-[#381174] font-black text-sm sm:text-lg uppercase tracking-widest shadow-xl border-b-4 border-amber-600 animate-pulse">
          {roundAnnouncement}
        </div>
      )}

      {/* Spirit of the Quiz Character Lineup */}
      {showcaseAvatars.length > 0 && (
        <div className="intro-art z-10 flex items-end justify-center gap-2 sm:gap-4 mb-2">
          {showcaseAvatars.map((key, idx) => (
            <div key={idx} className="transform transition-transform">
              <FullBodyKahootCharacter
                avatarKey={key}
                size={isHost ? 'md' : 'lg'}
                animate={true}
                pose="spirit"
              />
            </div>
          ))}
        </div>
      )}

      {/* Giant countdown number */}
      <div
        key={count}
        className={`intro-count z-10 font-black text-8xl sm:text-9xl leading-none transition-all duration-100 ${colorClass} ${
          animating ? 'scale-100 opacity-100' : 'scale-50 opacity-0'
        }`}
        style={{ textShadow: '0 0 60px currentColor' }}
      >
        {count}
      </div>

      {/* Below: host sees question title + spirit banner, player sees Get Ready */}
      <div className="intro-body z-10 mt-6 text-center max-w-2xl px-6 space-y-2">
        {isHost ? (
          <>
            <p className="text-amber-300 text-xs font-black uppercase tracking-widest animate-pulse">
              Get Ready — Ready to Play!
            </p>
            <div className="intro-body-card bg-white text-slate-900 rounded-2xl px-6 py-4 shadow-2xl border-b-4 border-slate-300">
              <p className="text-lg sm:text-2xl font-black leading-snug">
                {questionTitle}
              </p>
            </div>
          </>
        ) : (
          <p className="text-white text-2xl sm:text-3xl font-black animate-pulse drop-shadow-md">
            Get Ready!
          </p>
        )}
      </div>
      </div>
    </div>
  );
};
