import React, { useState, useEffect, useCallback } from 'react';
import { GameSession, Participant, PlayerFeedback } from '../../types/game';
import { gameEngine } from '../../services/gameEngine';
import { sfx } from '../../services/audio';
import { Check, ArrowUp, ArrowDown, Send, Bell, Music } from 'lucide-react';
import { ReactionBar } from '../common/Reactions';

interface PlayerQuestionScreenProps {
  session: GameSession;
  participant: Participant;
  onAnswerSubmitted: (feedback: PlayerFeedback) => void;
}

const OPTION_STYLES = [
  {
    bg: 'bg-[#E21B3C] active:bg-[#B8142E]',
    shadow: 'shadow-[0_6px_0_#990F24]',
    icon: (
      <svg viewBox="0 0 48 48" className="w-10 h-10 sm:w-12 sm:h-12 shrink-0 drop-shadow-md" fill="white">
        <polygon points="24,5 45,43 3,43" />
      </svg>
    ),
  },
  {
    bg: 'bg-[#1368CE] active:bg-[#0D4FA3]',
    shadow: 'shadow-[0_6px_0_#0A3B7A]',
    icon: (
      <svg viewBox="0 0 48 48" className="w-10 h-10 sm:w-12 sm:h-12 shrink-0 drop-shadow-md" fill="white">
        <polygon points="24,4 44,24 24,44 4,24" />
      </svg>
    ),
  },
  {
    bg: 'bg-[#FFA602] active:bg-[#D98700]',
    shadow: 'shadow-[0_6px_0_#B36F00]',
    icon: (
      <svg viewBox="0 0 48 48" className="w-10 h-10 sm:w-12 sm:h-12 shrink-0 drop-shadow-md" fill="white">
        <circle cx="24" cy="24" r="20" />
      </svg>
    ),
  },
  {
    bg: 'bg-[#26890C] active:bg-[#1C6908]',
    shadow: 'shadow-[0_6px_0_#144D06]',
    icon: (
      <svg viewBox="0 0 48 48" className="w-10 h-10 sm:w-12 sm:h-12 shrink-0 drop-shadow-md" fill="white">
        <rect x="6" y="6" width="36" height="36" rx="5" />
      </svg>
    ),
  },
];

export const PlayerQuestionScreen: React.FC<PlayerQuestionScreenProps> = ({
  session: initialSession,
  participant,
  onAnswerSubmitted,
}) => {
  const [session, setSession] = useState<GameSession>(initialSession);
  const [selectedOptionIds, setSelectedOptionIds] = useState<string[]>([]);
  const [typedAnswer, setTypedAnswer] = useState('');
  const [sliderValue, setSliderValue] = useState<number>(50);
  const [puzzleOrder, setPuzzleOrder] = useState<string[]>([]);
  const [submitted, setSubmitted] = useState(false);
  const [timeProgress, setTimeProgress] = useState(1);

  const question = session.quiz.questions[session.currentQuestionIndex];
  const duration = session.currentQuestionDuration || question?.timeLimit || 20;

  // Reset per-question inputs when question changes
  useEffect(() => {
    setSelectedOptionIds([]);
    setTypedAnswer('');
    setSubmitted(false);
    if (question?.type === 'SLIDER') {
      const cfg = question.sliderConfig || { min: 0, max: 100, step: 1, correctValue: 50, tolerance: 5 };
      setSliderValue(Math.round((cfg.min + cfg.max) / 2));
    }
    if (question?.type === 'PUZZLE') {
      const ids = question.options.map((o) => o.id);
      const shuffled = [...ids];
      for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
      }
      // Avoid already-solved shuffle if > 1 item
      if (shuffled.length > 1 && shuffled.every((id, idx) => id === ids[idx])) {
        [shuffled[0], shuffled[1]] = [shuffled[1], shuffled[0]];
      }
      setPuzzleOrder(shuffled);
    }
  }, [question?.id, session.currentQuestionIndex]);

  // Timer progress bar (frozen while the host is still revealing the question)
  useEffect(() => {
    if (session.optionsVisible === false) {
      setTimeProgress(1);
      return;
    }
    const startTime = session.questionStartTime || Date.now();
    const tick = () => {
      const elapsed = (Date.now() - startTime) / 1000;
      const pct = Math.max(1 - elapsed / duration, 0);
      setTimeProgress(pct);
    };
    tick();
    const id = setInterval(tick, 100);
    return () => clearInterval(id);
  }, [session.questionStartTime, duration, session.optionsVisible]);

  // Subscribe to session updates
  useEffect(() => {
    const unsub = gameEngine.subscribe(session.pin, (_event, updatedSession) => {
      if (updatedSession) setSession(updatedSession);
    });
    return () => unsub();
  }, [session.pin]);

  const submitFinal = (optionIds: string[], rawAnswer?: string | number | string[]) => {
    if (submitted) return;
    setSubmitted(true);

    const result = gameEngine.submitAnswer(
      session.pin,
      participant.id,
      session.currentQuestionIndex,
      optionIds,
      rawAnswer
    );

    if (result.success && result.feedback) {
      onAnswerSubmitted(result.feedback);
    }
  };

  const handleSelectOption = (optionId: string) => {
    if (submitted || !question) return;
    if (question.type === 'MULTI_SELECT') {
      setSelectedOptionIds((prev) =>
        prev.includes(optionId) ? prev.filter((id) => id !== optionId) : [...prev, optionId]
      );
      return;
    }
    setSelectedOptionIds([optionId]);
    submitFinal([optionId]);
  };

  const movePuzzleItem = (index: number, dir: -1 | 1) => {
    if (submitted) return;
    const target = index + dir;
    if (target < 0 || target >= puzzleOrder.length) return;
    const next = [...puzzleOrder];
    [next[index], next[target]] = [next[target], next[index]];
    setPuzzleOrder(next);
  };

  const handleBuzzIn = useCallback(() => {
    if (!question || question.type !== 'BUZZ') return;
    const queue = session.buzzQueue?.[session.currentQuestionIndex] || [];
    if (queue.some((b) => b.playerId === participant.id)) return;
    sfx.playBuzz();
    gameEngine.buzzIn(session.pin, participant.id, session.currentQuestionIndex);
    const updated = gameEngine.getSession(session.pin);
    if (updated) setSession(updated);
  }, [question, session.buzzQueue, session.currentQuestionIndex, session.pin, participant.id]);

  // Allow pressing Spacebar to buzz in on Music Buzz rounds
  useEffect(() => {
    if (question?.type !== 'BUZZ') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        handleBuzzIn();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [question?.type, handleBuzzIn]);

  if (!question) return null;

  const options = question.options.slice(0, 4);
  const optionsHidden = session.optionsVisible === false && question.type !== 'BUZZ';
  const sliderCfg = question.sliderConfig || { min: 0, max: 100, step: 1, correctValue: 50, tolerance: 5 };
  const buzzQueue = session.buzzQueue?.[session.currentQuestionIndex] || [];
  const myBuzzIndex = buzzQueue.findIndex((b) => b.playerId === participant.id);
  const myBuzz = myBuzzIndex >= 0 ? buzzQueue[myBuzzIndex] : null;
  const activeWaitingId = buzzQueue.find((b) => b.status === 'WAITING')?.playerId;

  const headerHint = () => {
    if (question.type === 'BUZZ') {
      if (myBuzz) {
        if (myBuzz.status === 'CORRECT') return 'Correct!';
        if (myBuzz.status === 'WRONG') return 'Missed This Round';
        if (activeWaitingId === participant.id) return 'Your Turn to Answer!';
        return `Buzzed #${myBuzzIndex + 1}`;
      }
      return 'Listen & Buzz First!';
    }
    if (submitted) return 'Answer Sent!';
    switch (question.type) {
      case 'MULTI_SELECT':
        return 'Select All That Apply';
      case 'TYPE_ANSWER':
        return 'Type Your Answer';
      case 'PUZZLE':
        return 'Arrange in Order';
      case 'SLIDER':
        return 'Slide to Answer';
      case 'POLL':
        return 'Vote in Poll';
      default:
        return 'Tap an Answer!';
    }
  };

  return (
    <div className="fixed inset-0 bg-[#381174] flex flex-col justify-between overflow-y-auto overscroll-contain select-none font-sans">
      {/* TOP HEADER */}
      <div className="pq-header px-4 pt-3 pb-2 shrink-0 bg-[#250854]/90 border-b border-purple-800/40 shadow-md">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-black text-purple-200 uppercase tracking-widest">
            Question {session.currentQuestionIndex + 1} of {session.quiz.questions.length}
          </span>
          {participant.streak >= 2 && (
            <span className="ml-2 text-[0.625rem] font-black text-amber-300 bg-amber-950/60 px-2 py-0.5 rounded-full border border-amber-500/40">
              🔥 {participant.streak}
            </span>
          )}
          {submitted ? (
            <span className="text-xs font-black text-emerald-400 bg-emerald-950/60 px-2.5 py-0.5 rounded-full border border-emerald-500/40 animate-pulse">
              {headerHint()}
            </span>
          ) : (
            <span className="text-xs font-black text-amber-300 bg-amber-950/60 px-2.5 py-0.5 rounded-full border border-amber-500/40">
              {headerHint()}
            </span>
          )}
        </div>

        {/* PROMPT BANNER FOR PARTICIPANT */}
        <div className="pq-banner bg-white text-slate-900 rounded-xl px-4 py-2.5 shadow-md border-b-2 border-slate-300 text-center mb-2">
          <h3 className="text-sm sm:text-base font-black tracking-tight leading-snug line-clamp-2">
            {question.title}
          </h3>
          {question.imageUrl && (
            <div className="mt-1 max-h-24 overflow-hidden flex justify-center">
              <img src={question.imageUrl} alt="Question" className="max-h-24 object-contain rounded" />
            </div>
          )}
        </div>

        {/* Time progress bar */}
        <div className="w-full h-2.5 bg-black/40 rounded-full overflow-hidden p-0.5 border border-white/10">
          <div
            className="h-full rounded-full transition-all duration-100 shadow-sm"
            style={{
              width: `${timeProgress * 100}%`,
              backgroundColor: timeProgress > 0.5 ? '#8B5CF6' : timeProgress > 0.25 ? '#FFA602' : '#E21B3C',
            }}
          />
        </div>
      </div>

      {/* HOST IS STILL REVEALING THE QUESTION */}
      {optionsHidden && (
        <div className="flex-1 flex flex-col items-center justify-center p-8 gap-4 text-center max-w-md mx-auto w-full">
          <div className="w-20 h-20 rounded-full bg-white/10 border-2 border-white/25 flex items-center justify-center animate-pulse">
            <Bell className="w-9 h-9 text-amber-300" />
          </div>
          <h2 className="text-xl font-black text-white tracking-tight">Get Ready…</h2>
          <p className="text-sm font-bold text-purple-200/80 leading-relaxed">
            The host is reading the question. Answer options will appear on your screen when they are revealed.
          </p>
          <span className="text-[0.6875rem] font-black uppercase tracking-widest text-purple-300/60">
            {session.quiz.questions.length} questions in this quiz
          </span>
        </div>
      )}

      {/* BUZZ (MUSIC / INSTRUMENTAL RECOGNITION) UI */}
      {question.type === 'BUZZ' && (
        <div className="flex-1 flex flex-col items-center justify-center p-6 gap-5 max-w-md mx-auto w-full text-center">
          {!myBuzz ? (
            <>
              <div className="flex items-center space-x-2 text-purple-200 text-xs font-black uppercase tracking-widest">
                <Music className="w-4 h-4 text-amber-300 animate-bounce" />
                <span>Tap or Press Spacebar When You Know It!</span>
              </div>
              <button
                onClick={handleBuzzIn}
                className="buzz-circle w-44 h-44 sm:w-56 sm:h-56 md:w-64 md:h-64 rounded-full bg-gradient-to-b from-[#FF2A4B] to-[#C8102E] hover:brightness-110 active:scale-95 active:translate-y-2 text-white font-black shadow-[0_14px_0_#7F0A1D,0_24px_50px_rgba(226,27,60,0.5)] border-8 border-amber-300/90 flex flex-col items-center justify-center gap-2 transition-all cursor-pointer select-none animate-pulse"
              >
                <Bell className="w-16 h-16 sm:w-20 sm:h-20 fill-amber-200 text-amber-200 drop-shadow-md" />
                <span className="text-3xl sm:text-4xl tracking-wider drop-shadow-md">BUZZ!</span>
              </button>
              <span className="text-xs font-bold text-purple-300/80">
                {buzzQueue.length} {buzzQueue.length === 1 ? 'player has' : 'players have'} buzzed so far
              </span>
            </>
          ) : (
            <div
              className={`w-full rounded-3xl p-6 border-4 shadow-2xl space-y-3 ${
                myBuzz.status === 'CORRECT'
                  ? 'bg-emerald-500 border-emerald-200 text-white'
                  : myBuzz.status === 'WRONG'
                  ? 'bg-rose-700/80 border-rose-300/50 text-white'
                  : activeWaitingId === participant.id
                  ? 'bg-amber-400 border-white text-slate-950 animate-pulse'
                  : 'bg-white/15 border-white/30 text-white'
              }`}
            >
              <div className="text-5xl font-black font-mono">
                #{myBuzzIndex + 1}
              </div>
              <h3 className="text-2xl font-black tracking-tight">
                {myBuzz.status === 'CORRECT'
                  ? 'Nailed It! Points Awarded!'
                  : myBuzz.status === 'WRONG'
                  ? 'Not Quite — Waiting for Next Round'
                  : activeWaitingId === participant.id
                  ? 'YOU ARE UP! Tell the Host Your Answer!'
                  : `You Buzzed #${myBuzzIndex + 1}! Wait Your Turn...`}
              </h3>
              <p className="text-xs font-bold opacity-80 font-mono">
                Reaction time: {(myBuzz.reactionMs / 1000).toFixed(2)}s
              </p>
            </div>
          )}
        </div>
      )}

      {/* TYPE_ANSWER UI */}
      {!optionsHidden && question.type === 'TYPE_ANSWER' && (
        <div className="flex-1 flex flex-col items-center justify-center p-5 gap-4 max-w-lg mx-auto w-full">
          <input
            type="text"
            value={typedAnswer}
            onChange={(e) => setTypedAnswer(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && typedAnswer.trim() && !submitted) {
                submitFinal([], typedAnswer.trim());
              }
            }}
            disabled={submitted}
            placeholder="Type your answer..."
            autoFocus
            className="w-full px-5 py-4 rounded-2xl bg-white text-slate-900 font-black text-xl text-center shadow-xl border-b-4 border-slate-300 focus:outline-none focus:ring-4 focus:ring-amber-300"
          />
          <button
            onClick={() => submitFinal([], typedAnswer.trim())}
            disabled={submitted || !typedAnswer.trim()}
            className="w-full py-4 rounded-2xl bg-emerald-500 hover:bg-emerald-600 disabled:opacity-40 text-white font-black text-lg shadow-[0_6px_0_#065F46] active:translate-y-1 transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <Send className="w-5 h-5" />
            <span>Submit Answer</span>
          </button>
        </div>
      )}

      {/* SLIDER UI */}
      {!optionsHidden && question.type === 'SLIDER' && (
        <div className="flex-1 flex flex-col items-center justify-center p-5 gap-6 max-w-lg mx-auto w-full">
          <div className="bg-white/10 border border-white/20 rounded-3xl px-8 py-5 text-center shadow-xl">
            <span className="text-xs font-bold uppercase tracking-widest text-purple-200 block mb-1">
              Your Estimate
            </span>
            <span className="text-5xl font-black text-amber-300 font-mono">
              {sliderValue}
              {sliderCfg.unit ? ` ${sliderCfg.unit}` : ''}
            </span>
          </div>

          <div className="w-full space-y-2">
            <input
              type="range"
              min={sliderCfg.min}
              max={sliderCfg.max}
              step={sliderCfg.step || 1}
              value={sliderValue}
              disabled={submitted}
              onChange={(e) => setSliderValue(Number(e.target.value))}
              className="w-full accent-amber-400 h-4 cursor-pointer"
            />
            <div className="flex justify-between text-xs font-black text-purple-200 font-mono">
              <span>{sliderCfg.min}{sliderCfg.unit ? ` ${sliderCfg.unit}` : ''}</span>
              <span>{sliderCfg.max}{sliderCfg.unit ? ` ${sliderCfg.unit}` : ''}</span>
            </div>
          </div>

          <button
            onClick={() => submitFinal([], sliderValue)}
            disabled={submitted}
            className="w-full py-4 rounded-2xl bg-emerald-500 hover:bg-emerald-600 disabled:opacity-40 text-white font-black text-lg shadow-[0_6px_0_#065F46] active:translate-y-1 transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <Send className="w-5 h-5" />
            <span>Lock In {sliderValue}</span>
          </button>
        </div>
      )}

      {/* PUZZLE UI */}
      {!optionsHidden && question.type === 'PUZZLE' && (
        <div className="flex-1 flex flex-col justify-between p-4 gap-3 max-w-xl mx-auto w-full overflow-y-auto">
          <div className="space-y-2.5 flex-1 flex flex-col justify-center">
            {puzzleOrder.map((optId, idx) => {
              const opt = question.options.find((o) => o.id === optId);
              if (!opt) return null;
              const origIdx = question.options.findIndex((o) => o.id === optId);
              const style = OPTION_STYLES[(origIdx >= 0 ? origIdx : idx) % 4];

              return (
                <div
                  key={opt.id}
                  className={`${style.bg} ${style.shadow} rounded-2xl px-4 py-3 flex items-center gap-3 text-white font-black border-2 border-white/20`}
                >
                  <span className="w-8 h-8 rounded-xl bg-black/25 flex items-center justify-center text-sm font-mono shrink-0">
                    {idx + 1}
                  </span>
                  <span className="flex-1 text-sm sm:text-base leading-snug">{opt.text}</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => movePuzzleItem(idx, -1)}
                      disabled={submitted || idx === 0}
                      className="p-2 rounded-xl bg-black/25 hover:bg-black/40 disabled:opacity-25 cursor-pointer"
                      aria-label="Move up"
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => movePuzzleItem(idx, 1)}
                      disabled={submitted || idx === puzzleOrder.length - 1}
                      className="p-2 rounded-xl bg-black/25 hover:bg-black/40 disabled:opacity-25 cursor-pointer"
                      aria-label="Move down"
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <button
            onClick={() => submitFinal(puzzleOrder, puzzleOrder)}
            disabled={submitted}
            className="w-full py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-600 disabled:opacity-40 text-white font-black text-base shadow-[0_6px_0_#065F46] active:translate-y-1 transition flex items-center justify-center gap-2 cursor-pointer shrink-0"
          >
            <Send className="w-5 h-5" />
            <span>Submit Order</span>
          </button>
        </div>
      )}

      {/* STANDARD / TRUE_FALSE / MULTI_SELECT / IMAGE_CHOICE / POLL 2x2 CARDS */}
      {!optionsHidden &&
        (question.type === 'MULTIPLE_CHOICE' ||
        question.type === 'TRUE_FALSE' ||
        question.type === 'MULTI_SELECT' ||
        question.type === 'IMAGE_CHOICE' ||
        question.type === 'POLL') && (
        <div className="flex-1 flex flex-col p-3 gap-3 min-h-0">
          <div className="pq-grid flex-1 grid grid-cols-2 gap-3">
            {options.map((opt, i) => {
              const style = OPTION_STYLES[i % 4];
              const isSelected = selectedOptionIds.includes(opt.id);
              const isOther = submitted && !isSelected;

              return (
                <button
                  key={opt.id}
                  onClick={() => handleSelectOption(opt.id)}
                  disabled={submitted}
                  className={`
                    ${style.bg} ${style.shadow}
                    pq-option rounded-2xl flex flex-col items-center justify-center gap-2 p-3 sm:p-5 relative
                    font-black text-white border-2 border-white/20
                    transition-all duration-150 active:translate-y-1
                    ${isSelected ? 'ring-4 ring-white scale-[0.97] brightness-110' : ''}
                    ${isOther ? 'opacity-30 grayscale' : ''}
                    ${!submitted ? 'cursor-pointer hover:brightness-110 active:scale-95' : 'cursor-default'}
                  `}
                >
                  {question.type === 'MULTI_SELECT' && (
                    <span
                      className={`absolute top-2.5 right-2.5 w-7 h-7 rounded-lg border-2 flex items-center justify-center transition ${
                        isSelected
                          ? 'bg-white text-emerald-600 border-white shadow-md'
                          : 'bg-black/25 border-white/50 text-transparent'
                      }`}
                    >
                      <Check className="w-5 h-5 stroke-[3]" />
                    </span>
                  )}
                  {style.icon}
                  <span className="text-sm sm:text-base md:text-lg font-black text-center leading-snug drop-shadow-md line-clamp-3">
                    {opt.text}
                  </span>
                </button>
              );
            })}
          </div>

          {question.type === 'MULTI_SELECT' && (
            <button
              onClick={() => submitFinal(selectedOptionIds)}
              disabled={submitted || selectedOptionIds.length === 0}
              className="w-full py-3.5 rounded-2xl bg-white text-[#46178F] hover:bg-slate-100 disabled:opacity-40 font-black text-base shadow-xl border-b-4 border-slate-300 active:translate-y-0.5 transition flex items-center justify-center gap-2 cursor-pointer shrink-0"
            >
              <Send className="w-5 h-5" />
              <span>Submit ({selectedOptionIds.length} selected)</span>
            </button>
          )}
        </div>
      )}

      {/* Emoji reactions */}
      {!optionsHidden && (
        <div className="pq-reactions shrink-0 bg-[#250854]/80 border-t border-purple-800/40">
          <ReactionBar
            onReact={(emoji) => gameEngine.sendReaction(session.pin, participant.id, emoji)}
          />
        </div>
      )}
    </div>
  );
};
