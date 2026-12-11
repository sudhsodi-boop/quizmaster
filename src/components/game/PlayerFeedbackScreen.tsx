import React, { useState, useEffect, useRef } from 'react';
import { PlayerFeedback } from '../../types/game';
import { Question } from '../../types/quiz';
import { sfx } from '../../services/audio';

interface PlayerFeedbackScreenProps {
  feedback: PlayerFeedback;
  question: Question;
  onContinue: () => void;
}

function ordinalSuffix(n: number): string {
  if (n >= 11 && n <= 13) return `${n}th`;
  switch (n % 10) {
    case 1: return `${n}st`;
    case 2: return `${n}nd`;
    case 3: return `${n}rd`;
    default: return `${n}th`;
  }
}

export const PlayerFeedbackScreen: React.FC<PlayerFeedbackScreenProps> = ({
  feedback,
  question,
  onContinue,
}) => {
  const [displayedPoints, setDisplayedPoints] = useState(0);
  const hasPlayedRef = useRef(false);

  const bgClass = feedback.isPoll
    ? 'bg-[#46178F]'
    : feedback.isCorrect
    ? 'bg-emerald-500'
    : 'bg-rose-600';

  // Play sound on mount
  useEffect(() => {
    if (!hasPlayedRef.current) {
      hasPlayedRef.current = true;
      if (feedback.isPoll || feedback.isCorrect) {
        sfx.playCorrect();
      } else {
        sfx.playIncorrect();
      }
    }
  }, [feedback.isCorrect, feedback.isPoll]);

  // Animate points counter
  useEffect(() => {
    if (feedback.pointsAwarded === 0) {
      setDisplayedPoints(0);
      return;
    }
    let start = 0;
    const target = feedback.pointsAwarded;
    const duration = 800;
    const stepMs = 16;
    const steps = duration / stepMs;
    const increment = target / steps;

    const id = setInterval(() => {
      start += increment;
      if (start >= target) {
        setDisplayedPoints(target);
        clearInterval(id);
      } else {
        setDisplayedPoints(Math.round(start));
      }
    }, stepMs);

    return () => clearInterval(id);
  }, [feedback.pointsAwarded]);

  // Auto-transition hint after 4 seconds
  useEffect(() => {
    const timer = setTimeout(() => {
      onContinue();
    }, 4000);
    return () => clearTimeout(timer);
  }, [onContinue]);

  return (
    <div className={`fb-root fixed inset-0 ${bgClass} flex flex-col items-center justify-between py-8 px-6 text-white overflow-y-auto`}>
      {/* TOP: Check/X icon */}
      <div className="fb-main flex flex-col items-center space-y-4 flex-1 justify-center max-w-md w-full">
        <div
          className="fb-icon text-8xl animate-bounce-short"
          style={{ animation: 'scaleIn 0.4s cubic-bezier(0.34,1.56,0.64,1) forwards' }}
        >
          {feedback.isPoll ? '✓' : feedback.isCorrect ? '✓' : '✗'}
        </div>

        <h2 className="fb-title text-4xl font-black tracking-tight text-center">
          {feedback.isPoll ? 'Vote Recorded!' : feedback.isCorrect ? 'Correct!' : 'Wrong!'}
        </h2>

        {/* Points counter */}
        {!feedback.isPoll && feedback.pointsAwarded > 0 && (
          <div className="fb-points qm-points-pop text-5xl font-black text-white drop-shadow-lg">
            +{displayedPoints} pts
          </div>
        )}
        {!feedback.isPoll && !feedback.isCorrect && (
          <div className="fb-zero text-lg font-semibold opacity-80">
            +0 pts
          </div>
        )}

        {/* Streak display */}
        {!feedback.isPoll && feedback.activeStreak >= 2 && (
          <div className="fb-streak text-2xl font-extrabold bg-white/20 rounded-2xl px-6 py-2">
            🔥 {feedback.activeStreak} streak!
          </div>
        )}

        {/* Learning Explanation Note */}
        {question?.explanation && (
          <div className="fb-explain w-full bg-black/25 border border-white/20 rounded-2xl px-4 py-3 text-center mt-2">
            <p className="text-[0.6875rem] font-black uppercase tracking-wider text-white/70 mb-1">
              Did you know?
            </p>
            <p className="text-sm font-bold text-white leading-snug">
              {question.explanation}
            </p>
          </div>
        )}
      </div>

      {/* BOTTOM: Rank info */}
      <div className="fb-side w-full max-w-sm space-y-3 pt-4">
        <div className="fb-rank bg-white/20 rounded-2xl p-4 text-center space-y-1">
          <p className="text-base font-bold opacity-80">You are in</p>
          <p className="text-3xl font-black">{ordinalSuffix(feedback.currentRank)} place</p>
          {feedback.rankDelta > 0 && (
            <p className="text-sm font-bold text-white/90">⬆ +{feedback.rankDelta} place{feedback.rankDelta !== 1 ? 's' : ''}!</p>
          )}
          {feedback.rankDelta < 0 && (
            <p className="text-sm font-bold text-white/70">⬇ {Math.abs(feedback.rankDelta)} place{Math.abs(feedback.rankDelta) !== 1 ? 's' : ''}</p>
          )}
          <p className="text-sm font-semibold opacity-70">
            Total: {feedback.totalScore.toLocaleString()} pts
          </p>
        </div>
        <p className="fb-wait text-center text-sm font-semibold opacity-60 animate-pulse">
          Waiting for host...
        </p>
      </div>

      <style>{`
        @keyframes scaleIn {
          from { transform: scale(0); opacity: 0; }
          to { transform: scale(1); opacity: 1; }
        }
      `}</style>
    </div>
  );
};
