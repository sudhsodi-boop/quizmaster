import React, { useEffect, useState } from 'react';
import { GameSession, QuestionResults } from '../../types/game';
import { Question } from '../../types/quiz';
import { ChevronRight, CheckCircle2, HelpCircle, Bell, Music, XCircle, PanelRightOpen, MonitorPlay, Eye, EyeOff } from 'lucide-react';
import { FullBodyKahootCharacter } from '../common/FullBodyKahootCharacter';
import { gameEngine } from '../../services/gameEngine';
import { EndGameControl } from '../host/EndGameControl';

interface QuestionResultsScreenProps {
  session: GameSession;
  results: QuestionResults;
  question: Question;
  onNext: () => void;
  onSkipLeaderboard?: () => void;
  onOpenConsole?: () => void;
  onEndGame?: () => void;
}

const OPTION_THEMES = [
  {
    bg: 'bg-[#E21B3C]',
    border: 'border-[#B8142E]',
    icon: (
      <svg viewBox="0 0 48 48" className="w-5 h-5 shrink-0" fill="white">
        <polygon points="24,5 45,43 3,43" />
      </svg>
    ),
  },
  {
    bg: 'bg-[#1368CE]',
    border: 'border-[#0D4FA3]',
    icon: (
      <svg viewBox="0 0 48 48" className="w-5 h-5 shrink-0" fill="white">
        <polygon points="24,4 44,24 24,44 4,24" />
      </svg>
    ),
  },
  {
    bg: 'bg-[#FFA602]',
    border: 'border-[#D98700]',
    icon: (
      <svg viewBox="0 0 48 48" className="w-5 h-5 shrink-0" fill="white">
        <circle cx="24" cy="24" r="20" />
      </svg>
    ),
  },
  {
    bg: 'bg-[#26890C]',
    border: 'border-[#1C6908]',
    icon: (
      <svg viewBox="0 0 48 48" className="w-5 h-5 shrink-0" fill="white">
        <rect x="6" y="6" width="36" height="36" rx="5" />
      </svg>
    ),
  },
  {
    bg: 'bg-[#8B5CF6]',
    border: 'border-[#5B21B6]',
    icon: (
      <svg viewBox="0 0 48 48" className="w-5 h-5 shrink-0" fill="white">
        <polygon points="24,5 45,43 3,43" />
      </svg>
    ),
  },
  {
    bg: 'bg-[#EC4899]',
    border: 'border-[#9D174D]',
    icon: (
      <svg viewBox="0 0 48 48" className="w-5 h-5 shrink-0" fill="white">
        <polygon points="24,4 44,24 24,44 4,24" />
      </svg>
    ),
  },
];

export const QuestionResultsScreen: React.FC<QuestionResultsScreenProps> = ({
  session,
  results,
  question,
  onNext,
  onSkipLeaderboard,
  onOpenConsole,
  onEndGame,
}) => {
  const [animatedHeights, setAnimatedHeights] = useState<number[]>([]);

  const counts = question.options.map((opt) => results.answerDistribution[opt.id] || 0);
  const maxCount = Math.max(...counts, 1);
  const correctCount = question.options
    .filter((opt) => results.correctOptionIds.includes(opt.id))
    .reduce((sum, opt) => sum + (results.answerDistribution[opt.id] || 0), 0);

  useEffect(() => {
    // Animate bars upward
    const timer = setTimeout(() => {
      setAnimatedHeights(
        question.options.map((opt) => {
          const count = results.answerDistribution[opt.id] || 0;
          return maxCount > 0 ? (count / maxCount) * 100 : 0;
        })
      );
    }, 100);
    return () => clearTimeout(timer);
  }, [results, question.options, maxCount]);

  const correctPct =
    results.totalPlayers > 0 ? Math.round((correctCount / results.totalPlayers) * 100) : 0;

  return (
    <div className="min-h-screen bg-[#46178F] text-white flex flex-col justify-between font-sans select-none overflow-x-hidden">
      {/* TOP: Question title banner */}
      <div className="px-4 sm:px-6 pt-4 sm:pt-5 pb-2">
        <div className="max-w-4xl mx-auto bg-white text-slate-900 rounded-2xl shadow-xl px-5 sm:px-8 py-3 sm:py-4 border-b-4 border-slate-300 text-center">
          <p className="text-xs font-black uppercase tracking-wider text-purple-700 mb-1">
            Question {results.questionIndex + 1} Answers
          </p>
          <h2 className="text-xl sm:text-2xl md:text-3xl font-black tracking-tight leading-snug">
            {question.title}
          </h2>
        </div>
      </div>

      {/* CENTER: Results Breakdown based on question type */}
      <div className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 flex flex-col justify-center py-4 min-h-[min(45dvh,13.75rem)] sm:min-h-[min(45dvh,18.75rem)]">
        {/* TYPE_ANSWER RESULTS LIST */}
        {question.type === 'TYPE_ANSWER' && results.textAnswers && (
          <div className="max-w-2xl mx-auto w-full space-y-2.5">
            <h4 className="text-xs font-black uppercase tracking-widest text-purple-300 mb-2 text-center">
              Player Responses ({results.textAnswers.length} unique)
            </h4>
            <div className="max-h-64 overflow-y-auto space-y-2 p-1">
              {results.textAnswers.map((ans, idx) => (
                <div
                  key={idx}
                  className={`px-4 py-3 rounded-2xl flex items-center justify-between font-black border-2 ${
                    ans.isCorrect
                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                      : 'bg-white/10 border-white/20 text-white'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {ans.isCorrect && <CheckCircle2 className="w-5 h-5 fill-emerald-500 text-white" />}
                    <span className="text-base sm:text-lg">{ans.text}</span>
                  </div>
                  <span className="text-sm font-mono bg-black/30 px-2.5 py-1 rounded-full">
                    {ans.count} {ans.count === 1 ? 'vote' : 'votes'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SLIDER RESULTS DISPLAY */}
        {question.type === 'SLIDER' && (
          <div className="max-w-xl mx-auto w-full bg-white/10 border-2 border-white/20 rounded-3xl p-6 text-center space-y-4">
            <span className="text-xs font-black uppercase tracking-widest text-purple-200">
              Target Value vs Player Average
            </span>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-emerald-500/20 border-2 border-emerald-400 rounded-2xl p-4">
                <span className="text-xs font-bold text-emerald-300 uppercase block mb-1">Target Answer</span>
                <span className="text-4xl font-black text-white font-mono">
                  {question.sliderConfig?.correctValue ?? 0}
                  {question.sliderConfig?.unit ? ` ${question.sliderConfig.unit}` : ''}
                </span>
                <span className="text-[0.6875rem] text-emerald-300/80 block mt-1">
                  ±{question.sliderConfig?.tolerance ?? 0} tolerance
                </span>
              </div>
              <div className="bg-amber-400/20 border-2 border-amber-300 rounded-2xl p-4">
                <span className="text-xs font-bold text-amber-300 uppercase block mb-1">Player Average</span>
                <span className="text-4xl font-black text-white font-mono">
                  {results.averageSliderValue ?? '—'}
                  {question.sliderConfig?.unit ? ` ${question.sliderConfig.unit}` : ''}
                </span>
                <span className="text-[0.6875rem] text-amber-200/80 block mt-1">
                  {results.totalAnswered} answered
                </span>
              </div>
            </div>
          </div>
        )}

        {/* PUZZLE RESULTS DISPLAY */}
        {question.type === 'PUZZLE' && (
          <div className="max-w-xl mx-auto w-full space-y-3">
            <div className="text-center mb-2">
              <span className="text-xs font-black uppercase tracking-widest text-purple-200">
                Correct Ordering ({results.puzzleCorrectCount ?? 0} got it right)
              </span>
            </div>
            {question.options.map((opt, i) => {
              const theme = OPTION_THEMES[i % 4];
              return (
                <div
                  key={opt.id}
                  className={`${theme.bg} rounded-2xl px-5 py-3 flex items-center gap-3 font-black text-white border-2 border-white/20 shadow-lg`}
                >
                  <span className="w-8 h-8 rounded-xl bg-black/25 flex items-center justify-center text-sm font-mono">
                    {i + 1}
                  </span>
                  <span className="flex-1 text-base">{opt.text}</span>
                  <CheckCircle2 className="w-5 h-5 text-white" />
                </div>
              );
            })}
          </div>
        )}

        {/* MUSIC / INSTRUMENTAL BUZZ RESULTS DISPLAY */}
        {question.type === 'BUZZ' && (
          <div className="max-w-2xl mx-auto w-full space-y-4">
            {results.buzzWinner ? (
              <div className="bg-emerald-500/20 border-2 border-emerald-400 rounded-3xl p-5 flex items-center justify-between gap-4 shadow-2xl">
                <div className="flex items-center space-x-4">
                  <div className="-my-2 shrink-0">
                    <FullBodyKahootCharacter
                      avatarKey={results.buzzWinner.avatar}
                      size="md"
                      animate={true}
                      pose="cheer"
                    />
                  </div>
                  <div>
                    <span className="text-[0.6875rem] font-black uppercase tracking-widest text-emerald-300 block">
                      Fastest Correct Buzz!
                    </span>
                    <h3 className="text-2xl sm:text-3xl font-black text-white">
                      {results.buzzWinner.nickname}
                    </h3>
                    <span className="text-xs font-mono font-bold text-emerald-200">
                      Buzzed at {(results.buzzWinner.reactionMs / 1000).toFixed(2)}s
                    </span>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-2xl sm:text-3xl font-black text-amber-300 font-mono">
                    +{results.buzzWinner.pointsAwarded}
                  </span>
                  <span className="text-xs font-bold text-emerald-200 block">pts</span>
                </div>
              </div>
            ) : (
              <div className="bg-white/10 border-2 border-white/20 rounded-3xl p-6 text-center">
                <Bell className="w-10 h-10 text-purple-300 mx-auto mb-2" />
                <p className="text-lg font-black text-white">Round Ended — No Points Awarded</p>
              </div>
            )}

            {/* Optional Song Title Reveal */}
            {(question.acceptableAnswers?.[0] || question.options[0]?.text) && (
              <div className="bg-white text-slate-900 rounded-2xl px-5 py-3 flex items-center justify-center gap-2.5 shadow-xl border-b-4 border-slate-300">
                <Music className="w-5 h-5 text-[#46178F]" />
                <span className="text-xs font-black uppercase tracking-wider text-purple-700">Answer:</span>
                <span className="text-base sm:text-lg font-black">
                  {question.acceptableAnswers?.[0] || question.options[0]?.text}
                </span>
              </div>
            )}

            {/* Full Buzz Order Queue */}
            {results.buzzQueue && results.buzzQueue.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs font-black uppercase tracking-widest text-purple-300 text-center">
                  Buzz Order ({results.buzzQueue.length})
                </p>
                <div className="max-h-40 overflow-y-auto space-y-1.5 p-1">
                  {results.buzzQueue.map((b, idx) => (
                    <div
                      key={b.playerId}
                      className={`px-4 py-2 rounded-xl flex items-center justify-between text-xs sm:text-sm font-black border ${
                        b.status === 'CORRECT'
                          ? 'bg-emerald-500/25 border-emerald-400 text-white'
                          : b.status === 'WRONG'
                          ? 'bg-rose-500/20 border-rose-400/50 text-rose-200'
                          : 'bg-white/10 border-white/20 text-purple-100'
                      }`}
                    >
                      <div className="flex items-center space-x-2">
                        <span className="font-mono text-amber-300">#{idx + 1}</span>
                        <span>{b.nickname}</span>
                      </div>
                      <div className="flex items-center space-x-2 font-mono">
                        <span>{(b.reactionMs / 1000).toFixed(2)}s</span>
                        {b.status === 'CORRECT' && <CheckCircle2 className="w-4 h-4 text-emerald-300" />}
                        {b.status === 'WRONG' && <XCircle className="w-4 h-4 text-rose-300" />}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* STANDARD 4-BAR HISTOGRAM (MULTIPLE_CHOICE, TRUE_FALSE, MULTI_SELECT, IMAGE_CHOICE, POLL) */}
        {question.type !== 'TYPE_ANSWER' &&
          question.type !== 'SLIDER' &&
          question.type !== 'PUZZLE' &&
          question.type !== 'BUZZ' && (
            <div className="flex items-end justify-center gap-4 sm:gap-6 py-2">
              {question.options.map((opt, i) => {
                const count = results.answerDistribution[opt.id] || 0;
                const isCorrect = results.correctOptionIds.includes(opt.id);
                const heightPct = animatedHeights[i] ?? 0;
                const theme = OPTION_THEMES[i % 4];

                return (
                  <div
                    key={opt.id}
                    className={`flex-1 flex flex-col items-center justify-end h-full max-w-[12.5rem] transition-all duration-300 ${
                      !isCorrect && !results.isPoll ? 'opacity-50' : 'opacity-100 scale-105'
                    }`}
                  >
                    {/* Count and correctness badge */}
                    <div className="mb-2 flex flex-col items-center">
                      {isCorrect && !results.isPoll && (
                        <div className="w-8 h-8 rounded-full bg-white text-emerald-600 flex items-center justify-center mb-1 shadow-lg animate-bounce">
                          <CheckCircle2 className="w-6 h-6 fill-emerald-500 text-white" />
                        </div>
                      )}
                      <span className="text-2xl sm:text-3xl font-black text-white font-mono drop-shadow-md">
                        {count}
                      </span>
                    </div>

                    {/* Animated Column Bar */}
                    <div className="w-full bg-black/25 rounded-2xl p-1.5 flex flex-col justify-end h-52 border-2 border-white/20 shadow-inner">
                      <div
                        className={`w-full ${theme.bg} rounded-xl transition-all duration-700 ease-out flex items-center justify-center shadow-lg`}
                        style={{ height: `${Math.max(heightPct, 12)}%` }}
                      >
                        {theme.icon}
                      </div>
                    </div>

                    {/* Option label underneath */}
                    <div className="mt-3 text-center px-1">
                      <span className="text-xs sm:text-sm font-extrabold text-white line-clamp-2 leading-tight">
                        {opt.text}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

        {/* Learning Explanation Note */}
        {question.explanation && (
          <div className="max-w-2xl mx-auto w-full mt-4 bg-white/10 border border-white/20 rounded-2xl px-5 py-3 flex items-start gap-3 shadow-lg">
            <HelpCircle className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
            <div>
              <p className="text-[0.6875rem] font-black uppercase tracking-wider text-amber-300">
                Explanation & Learning Note
              </p>
              <p className="text-xs sm:text-sm font-bold text-white leading-relaxed mt-0.5">
                {question.explanation}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* BOTTOM FOOTER: Stats and Next Button */}
      <footer className="sticky bottom-0 safe-bottom px-3 sm:px-8 py-3 sm:py-4 bg-[#381174]/95 border-t border-purple-800/40 flex flex-wrap items-center justify-between gap-3 shadow-2xl shrink-0">
        <div className="flex items-center gap-2 sm:gap-3 overflow-x-auto scrollbar-none md:flex-wrap md:overflow-visible w-full md:w-auto">
          {onOpenConsole && (
            <button
              onClick={onOpenConsole}
              className="px-3 py-2 bg-white/10 hover:bg-white/20 text-purple-200 hover:text-white rounded-xl text-xs font-black transition flex items-center gap-1.5 border border-white/20"
              title="Open private host console"
            >
              <PanelRightOpen className="w-4 h-4" /> Console
            </button>
          )}
          <button
            onClick={() => window.open(`${window.location.origin}/?display=${session.pin}`, '_blank', 'noopener')}
            className="px-3 py-2 bg-white/10 hover:bg-white/20 text-purple-200 hover:text-white rounded-xl text-xs font-black transition flex items-center gap-1.5 border border-white/20"
            title="Open the read-only projector screen"
          >
            <MonitorPlay className="w-4 h-4" /> Projector
          </button>
          <button
            onClick={() => gameEngine.setLeaderboardVisible(session.pin, !(session.leaderboardVisible !== false))}
            className={`px-3 py-2 rounded-xl text-xs font-black transition flex items-center gap-1.5 border ${
              session.leaderboardVisible !== false
                ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200'
                : 'bg-white/10 hover:bg-white/20 text-purple-200 border-white/20'
            }`}
            title="Broadcast the leaderboard on the projector"
          >
            {session.leaderboardVisible !== false ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
            {session.leaderboardVisible !== false ? 'Leaderboard shown' : 'Show leaderboard'}
          </button>
          {onEndGame && <EndGameControl onEndGame={onEndGame} />}
          <div className="px-4 py-2 bg-white/10 rounded-xl border border-white/20 text-xs font-bold text-purple-200">
            {results.isBuzz ? (
              <span>
                <strong className="text-white font-black">{results.totalAnswered}</strong> of{' '}
                <strong className="text-white font-black">{results.totalPlayers}</strong> players buzzed in
              </span>
            ) : results.isPoll ? (
              <span>
                <strong className="text-white font-black">{results.totalAnswered}</strong> of{' '}
                <strong className="text-white font-black">{results.totalPlayers}</strong> players voted
              </span>
            ) : (
              <span>
                <strong className="text-white font-black">{correctCount}</strong> of{' '}
                <strong className="text-white font-black">{results.totalPlayers}</strong> got it right (
                <strong className="text-emerald-400 font-black">{correctPct}%</strong>)
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3">
          {onSkipLeaderboard && (
            <button
              onClick={onSkipLeaderboard}
              className="px-5 py-3.5 bg-white/15 hover:bg-white/25 active:scale-95 text-white font-black text-sm rounded-2xl transition cursor-pointer border border-white/20"
            >
              Skip Leaderboard
            </button>
          )}
          <button
            onClick={onNext}
            className="px-8 py-3.5 bg-white hover:bg-slate-100 active:scale-95 text-[#46178F] font-black text-base rounded-2xl shadow-xl transition flex items-center space-x-2 cursor-pointer border-b-4 border-slate-300"
          >
            <span>Leaderboard</span>
            <ChevronRight className="w-5 h-5 stroke-[3]" />
          </button>
        </div>
      </footer>
    </div>
  );
};
