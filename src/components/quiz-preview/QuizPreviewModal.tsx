import React, { useState, useEffect, useRef } from 'react';
import { Quiz, Question, AnswerOption } from '../../types/quiz';
import { sfx } from '../../services/audio';
import confetti from 'canvas-confetti';
import { 
  X, 
  RotateCcw, 
  ArrowRight, 
  Clock, 
  Award, 
  CheckCircle2, 
  XCircle, 
  Trophy, 
  Flame,
  HelpCircle,
  Volume2,
  Sparkles
} from 'lucide-react';

interface QuizPreviewModalProps {
  quiz: Quiz;
  isOpen: boolean;
  onClose: () => void;
}

export const QuizPreviewModal: React.FC<QuizPreviewModalProps> = ({
  quiz,
  isOpen,
  onClose,
}) => {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [phase, setPhase] = useState<'intro' | 'active' | 'feedback' | 'summary'>('intro');
  const [timeLeft, setTimeLeft] = useState(20);
  const [selectedOptionIds, setSelectedOptionIds] = useState<string[]>([]);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [lastRoundPoints, setLastRoundPoints] = useState(0);
  const [isLastCorrect, setIsLastCorrect] = useState(false);

  const currentQ: Question | undefined = quiz.questions[currentIdx];
  const timerRef = useRef<number | null>(null);

  // Initialize question intro & timer
  useEffect(() => {
    if (!isOpen || !currentQ) return;

    // Reset round state
    setSelectedOptionIds([]);
    setTimeLeft(currentQ.timeLimit || 20);
    setPhase('intro');

    // 2-second intro screen, then transition to active
    const introTimeout = setTimeout(() => {
      setPhase('active');
    }, 2000);

    return () => clearTimeout(introTimeout);
  }, [currentIdx, isOpen]);

  // Countdown clock during 'active' phase
  useEffect(() => {
    if (phase !== 'active' || !currentQ) return;

    timerRef.current = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current!);
          handleTimeExpire();
          return 0;
        }
        // Play tick sound with pitch ramp in final 5 seconds
        if (prev <= 6) {
          sfx.playTick(1.3);
        } else {
          sfx.playTick(1.0);
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [phase, currentQ]);

  // Time expired handler
  const handleTimeExpire = () => {
    sfx.playTimeUp();
    setPhase('feedback');
    setIsLastCorrect(false);
    setLastRoundPoints(0);
    setStreak(0);
  };

  // Submit Answer handler
  const handleSelectOption = (optId: string) => {
    if (phase !== 'active' || !currentQ) return;

    if (currentQ.type === 'MULTI_SELECT') {
      // Toggle in array
      setSelectedOptionIds((prev) =>
        prev.includes(optId) ? prev.filter((id) => id !== optId) : [...prev, optId]
      );
      return;
    }

    // Single choice lock-in
    submitAnswer([optId]);
  };

  // Evaluate submission
  const submitAnswer = (selectedIds: string[]) => {
    if (!currentQ) return;
    if (timerRef.current) clearInterval(timerRef.current);

    // Calculate correctness
    let correct = false;
    if (currentQ.type === 'BUZZ' || currentQ.type === 'POLL') {
      correct = true;
    } else if (currentQ.type === 'MULTI_SELECT') {
      const correctIds = currentQ.options.filter((o) => o.isCorrect).map((o) => o.id);
      correct =
        selectedIds.length === correctIds.length &&
        selectedIds.every((id) => correctIds.includes(id));
    } else {
      const selected = currentQ.options.find((o) => o.id === selectedIds[0]);
      correct = !!selected?.isCorrect;
    }

    // Calculate score using canonical Kahoot formula:
    // Score = round((1 - (elapsed / (timeLimit * 2))) * maxPoints)
    let roundPoints = 0;
    if (correct && currentQ.points > 0) {
      const timeElapsed = (currentQ.timeLimit || 20) - timeLeft;
      const decayFraction = timeElapsed / ((currentQ.timeLimit || 20) * 2);
      roundPoints = Math.round((1 - decayFraction) * currentQ.points);
      sfx.playCorrect();
      setStreak((prev) => prev + 1);
    } else {
      sfx.playIncorrect();
      setStreak(0);
    }

    setIsLastCorrect(correct);
    setLastRoundPoints(roundPoints);
    setScore((prev) => prev + roundPoints);
    setPhase('feedback');
  };

  // Move to next question or summary
  const handleNext = () => {
    if (currentIdx < quiz.questions.length - 1) {
      setCurrentIdx((prev) => prev + 1);
    } else {
      setPhase('summary');
      sfx.playFanfare();
      try {
        confetti({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.6 },
        });
      } catch {
        // Ignored
      }
    }
  };

  // Reset preview simulation
  const handleRestart = () => {
    setCurrentIdx(0);
    setScore(0);
    setStreak(0);
    setPhase('intro');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-2 sm:p-6 overflow-y-auto">
      <div className="relative w-full max-w-4xl bg-slate-900 rounded-3xl shadow-2xl border border-slate-800 text-white overflow-hidden flex flex-col min-h-[min(80dvh,26.25rem)] sm:min-h-[min(80dvh,37.5rem)] animate-in zoom-in-95 duration-200">
        {/* Top Control Bar */}
        <div className="px-6 py-4 bg-slate-900/90 border-b border-slate-800/80 flex items-center justify-between z-10">
          <div className="flex items-center space-x-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-brand-500/20 text-brand-400 border border-brand-500/30">
              Interactive Preview Mode
            </span>
            <span className="text-xs text-slate-400 hidden sm:inline">
              Testing as Player • {quiz.title}
            </span>
          </div>

          <div className="flex items-center space-x-3">
            <div className="flex items-center space-x-1.5 px-3 py-1 rounded-xl bg-slate-800 text-xs font-bold text-amber-400">
              <Award className="w-3.5 h-3.5" />
              <span>{score.toLocaleString()} pts</span>
            </div>

            {streak >= 2 && (
              <div className="flex items-center space-x-1 px-2.5 py-1 rounded-xl bg-orange-500/20 text-orange-400 text-xs font-bold border border-orange-500/30 animate-pulse">
                <Flame className="w-3.5 h-3.5 fill-current" />
                <span>Streak {streak}</span>
              </div>
            )}

            <button
              onClick={handleRestart}
              title="Restart Quiz"
              className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Phase 1: Question Intro ("Get Ready!") */}
        {phase === 'intro' && currentQ && (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center animate-in fade-in duration-300">
            <span className="text-xs font-extrabold uppercase tracking-widest text-brand-400 bg-brand-950/60 px-3 py-1 rounded-full border border-brand-800/60 mb-3">
              Question {currentIdx + 1} of {quiz.questions.length}
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white max-w-2xl leading-tight mb-6">
              {currentQ.title}
            </h2>
            <div className="w-16 h-16 rounded-full border-4 border-brand-500 border-t-transparent animate-spin mb-4" />
            <p className="text-sm font-bold text-slate-400 animate-pulse">Get ready to answer!</p>
          </div>
        )}

        {/* Phase 2: Active Question Play with Countdown */}
        {phase === 'active' && currentQ && (
          <div className="flex-1 flex flex-col justify-between p-6 sm:p-8">
            {/* Question Prompt & Timer */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-400">
                  Question {currentIdx + 1} of {quiz.questions.length}
                </span>

                {/* Animated Circular Timer Badge */}
                <div
                  className={`w-12 h-12 rounded-full border-4 flex items-center justify-center text-sm font-extrabold transition-colors ${
                    timeLeft <= 5
                      ? 'border-rose-500 text-rose-400 bg-rose-950/40 animate-pulse-fast'
                      : 'border-brand-500 text-white bg-slate-800'
                  }`}
                >
                  {timeLeft}
                </div>
              </div>

              <h2 className="text-xl sm:text-2xl font-extrabold text-white text-center py-2">
                {currentQ.title}
              </h2>

              {/* Optional Question Image */}
              {currentQ.imageUrl && (
                <div className="h-44 sm:h-52 max-w-lg mx-auto rounded-2xl overflow-hidden bg-slate-950 border border-slate-800 flex items-center justify-center">
                  <img
                    src={currentQ.imageUrl}
                    alt="Question Prompt"
                    className="w-full h-full object-contain"
                  />
                </div>
              )}
            </div>

            {/* Answer Choices Grid */}
            {currentQ.type === 'SLIDER' && (
              <div className="bg-slate-800/80 rounded-2xl p-6 text-center space-y-4">
                <span className="text-sm font-bold text-slate-300">Target Value: {currentQ.sliderConfig?.correctValue ?? 50}</span>
                <input
                  type="range"
                  min={currentQ.sliderConfig?.min ?? 0}
                  max={currentQ.sliderConfig?.max ?? 100}
                  defaultValue={currentQ.sliderConfig?.correctValue ?? 50}
                  className="w-full accent-amber-400"
                />
                <button
                  onClick={() => submitAnswer([String(currentQ.sliderConfig?.correctValue ?? 50)])}
                  className="px-6 py-2.5 rounded-xl bg-emerald-500 font-bold text-white"
                >
                  Submit Slider Value
                </button>
              </div>
            )}

            {currentQ.type === 'TYPE_ANSWER' && (
              <div className="bg-slate-800/80 rounded-2xl p-6 text-center space-y-4">
                <input
                  type="text"
                  placeholder="Type sample answer..."
                  id="preview-typed-input"
                  className="px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white font-bold w-full max-w-sm mx-auto block"
                />
                <button
                  onClick={() => {
                    const el = document.getElementById('preview-typed-input') as HTMLInputElement;
                    const val = el?.value || currentQ.acceptableAnswers?.[0] || currentQ.options[0]?.text || '';
                    submitAnswer([val]);
                  }}
                  className="px-6 py-2.5 rounded-xl bg-emerald-500 font-bold text-white"
                >
                  Submit Text Answer
                </button>
              </div>
            )}

            {currentQ.type === 'BUZZ' && (
              <div className="bg-slate-800/80 rounded-2xl p-8 text-center space-y-4">
                <p className="text-xs font-bold uppercase tracking-widest text-amber-400">
                  Music / Instrumental Recognition Buzz
                </p>
                <button
                  onClick={() => {
                    sfx.playBuzz();
                    submitAnswer(['buzz']);
                  }}
                  className="w-40 h-40 rounded-full bg-rose-600 hover:bg-rose-500 active:scale-95 text-white font-black text-2xl shadow-2xl border-4 border-amber-300 mx-auto flex items-center justify-center transition cursor-pointer"
                >
                  BUZZ!
                </button>
              </div>
            )}

            {currentQ.type !== 'SLIDER' && currentQ.type !== 'TYPE_ANSWER' && currentQ.type !== 'BUZZ' && (
              <div className="mt-6 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {currentQ.options.map((opt) => {
                    const isSelected = selectedOptionIds.includes(opt.id);
                    const colorBg = {
                      red: 'bg-[#E21B3C] hover:bg-[#c41331]',
                      blue: 'bg-[#1368CE] hover:bg-[#0f54a8]',
                      yellow: 'bg-[#D89E00] hover:bg-[#b88600]',
                      green: 'bg-[#26890C] hover:bg-[#1e6f0a]',
                    }[opt.color] || 'bg-brand-600';

                    return (
                      <button
                        key={opt.id}
                        onClick={() => handleSelectOption(opt.id)}
                        className={`p-4 rounded-2xl text-left font-bold text-white transition-all transform active:scale-95 flex items-center space-x-3.5 shadow-lg ${colorBg} ${
                          isSelected ? 'ring-4 ring-white shadow-2xl scale-[1.02]' : ''
                        }`}
                      >
                        <span className="w-8 h-8 rounded-xl bg-black/25 flex items-center justify-center text-sm shrink-0">
                          {opt.shape === 'triangle' && '▲'}
                          {opt.shape === 'diamond' && '◆'}
                          {opt.shape === 'circle' && '●'}
                          {opt.shape === 'square' && '■'}
                        </span>
                        <span className="text-sm sm:text-base flex-1 line-clamp-2">
                          {opt.text}
                        </span>
                        {currentQ.type === 'MULTI_SELECT' && (
                          <div
                            className={`w-5 h-5 rounded-md border-2 border-white flex items-center justify-center ${
                              isSelected ? 'bg-white text-slate-900' : ''
                            }`}
                          >
                            {isSelected && '✓'}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>

                {currentQ.type === 'MULTI_SELECT' && (
                  <button
                    onClick={() => submitAnswer(selectedOptionIds)}
                    disabled={selectedOptionIds.length === 0}
                    className="w-full py-3 rounded-2xl bg-white text-slate-900 font-black text-sm shadow-xl hover:bg-slate-100 disabled:opacity-40 transition"
                  >
                    Submit Multi-Select ({selectedOptionIds.length} chosen)
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Phase 3: Immediate Answer Feedback Screen */}
        {phase === 'feedback' && currentQ && (
          <div
            className={`flex-1 flex flex-col items-center justify-center p-8 text-center animate-in zoom-in-95 duration-200 ${
              isLastCorrect ? 'bg-emerald-950/60' : 'bg-rose-950/60'
            }`}
          >
            <div className="w-20 h-20 rounded-full flex items-center justify-center mb-4 shadow-xl">
              {isLastCorrect ? (
                <CheckCircle2 className="w-20 h-20 text-emerald-400 fill-emerald-500/20" />
              ) : (
                <XCircle className="w-20 h-20 text-rose-400 fill-rose-500/20" />
              )}
            </div>

            <h2 className="text-3xl sm:text-4xl font-extrabold mb-1">
              {isLastCorrect ? 'Correct Answer!' : timeLeft === 0 ? "Time's Up!" : 'Incorrect!'}
            </h2>

            <p className="text-sm font-semibold text-slate-300 mb-4">
              {isLastCorrect
                ? `+${lastRoundPoints} points awarded based on speed!`
                : 'Better luck on the next question!'}
            </p>

            {/* Answer Key Highlight */}
            <div className="bg-slate-900/80 p-4 rounded-2xl border border-slate-800 max-w-md w-full mb-6 text-left space-y-2">
              <span className="text-[0.6875rem] font-bold uppercase text-slate-400">Correct Answer:</span>
              {currentQ.options
                .filter((o) => o.isCorrect)
                .map((o) => (
                  <div key={o.id} className="text-sm font-bold text-emerald-400 flex items-center space-x-2">
                    <span>✓</span>
                    <span>{o.text}</span>
                  </div>
                ))}

              {currentQ.explanation && (
                <p className="text-xs text-slate-400 pt-2 border-t border-slate-800 italic">
                  "{currentQ.explanation}"
                </p>
              )}
            </div>

            <button
              onClick={handleNext}
              className="px-8 py-3 bg-white text-slate-950 font-extrabold rounded-2xl shadow-xl hover:bg-slate-100 flex items-center space-x-2 transition active:scale-95"
            >
              <span>{currentIdx < quiz.questions.length - 1 ? 'Next Question' : 'See Final Results'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Phase 4: Final Summary Podium */}
        {phase === 'summary' && (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center animate-in zoom-in-95 duration-300">
            <div className="w-24 h-24 rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center mb-4 shadow-2xl">
              <Trophy className="w-12 h-12 fill-current" />
            </div>

            <span className="text-xs font-bold uppercase tracking-wider text-amber-400">
              Quiz Completed!
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold mt-1 mb-2">
              Final Score: {score.toLocaleString()} pts
            </h2>
            <p className="text-sm text-slate-400 max-w-md mb-8">
              You tested all {quiz.questions.length} questions in this quiz. Real-time scoring, timer mechanics, and sound triggers executed successfully!
            </p>

            <div className="flex items-center space-x-4">
              <button
                onClick={handleRestart}
                className="px-6 py-3 rounded-2xl border border-slate-700 hover:bg-slate-800 text-sm font-bold flex items-center space-x-2 transition"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Test Again</span>
              </button>

              <button
                onClick={onClose}
                className="px-6 py-3 rounded-2xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-bold shadow-lg shadow-brand-500/20 transition"
              >
                Return to Editor
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
