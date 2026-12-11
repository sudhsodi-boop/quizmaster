import React, { useState, useEffect, useMemo, useRef } from 'react';
import { ChallengeSession, ChallengeEntry } from '../../types/game';
import { gameEngine } from '../../services/gameEngine';
import { sfx } from '../../services/audio';
import {
  FullBodyKahootCharacter,
  BASE_CHARACTERS,
  HEADWEAR_OPTIONS,
  formatFullBodyAvatar,
} from '../common/FullBodyKahootCharacter';
import { FullBodyCharacterModal } from '../common/FullBodyCharacterModal';
import confetti from 'canvas-confetti';
import { Shuffle, ArrowRight, CheckCircle2, XCircle, Trophy, Send, ArrowUp, ArrowDown, Clock, AlertTriangle } from 'lucide-react';

// Deterministic PRNG so a player gets the same shuffled order every time they resume.
function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(a: number): () => number {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleWith<T>(arr: T[], rnd: () => number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

interface SelfPacedQuizScreenProps {
  challenge: ChallengeSession;
  onExit: () => void;
}

const OPTION_STYLES = [
  'bg-[#E21B3C] hover:bg-[#c81633] shadow-[0_5px_0_#990F24]',
  'bg-[#1368CE] hover:bg-[#0f58b0] shadow-[0_5px_0_#0A3B7A]',
  'bg-[#FFA602] hover:bg-[#e09200] shadow-[0_5px_0_#B36F00]',
  'bg-[#26890C] hover:bg-[#1f7209] shadow-[0_5px_0_#144D06]',
];

export const SelfPacedQuizScreen: React.FC<SelfPacedQuizScreenProps> = ({ challenge: initialChallenge, onExit }) => {
  const [challenge, setChallenge] = useState<ChallengeSession>(initialChallenge);
  const [phase, setPhase] = useState<'join' | 'question' | 'feedback' | 'leaderboard'>('join');

  // Player info
  const [nickname, setNickname] = useState('');
  const [avatarKey, setAvatarKey] = useState(() =>
    formatFullBodyAvatar({ character: 'mouse', accessory: 'flower-crown' })
  );
  const [isCustomizerOpen, setIsCustomizerOpen] = useState(false);

  // Quiz progress
  const [qIndex, setQIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [questionStartMs, setQuestionStartMs] = useState(Date.now());

  // Question inputs
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [typedAnswer, setTypedAnswer] = useState('');
  const [sliderValue, setSliderValue] = useState(50);
  const [puzzleOrder, setPuzzleOrder] = useState<string[]>([]);

  // Feedback
  const [lastCorrect, setLastCorrect] = useState(false);
  const [lastPoints, setLastPoints] = useState(0);

  // Timer / attempt state
  const [remainingSec, setRemainingSec] = useState<number | null>(null);
  const [startError, setStartError] = useState<string | null>(null);
  const autoSubmittedRef = useRef(false);

  const timerEnabled = !!challenge.settings?.timerEnabled;
  const attemptLimit = Number(challenge.settings?.attemptLimit) || 0;

  const questions = useMemo(() => {
    const settings = challenge.settings || {};
    const seed = hashSeed(challenge.id + '|' + nickname.trim().toLowerCase());
    const rnd = mulberry32(seed);
    let qs = [...challenge.quiz.questions];
    if (settings.randomizeQuestions) qs = shuffleWith(qs, rnd);
    if (settings.randomizeAnswers) {
      qs = qs.map((q) =>
        q.type === 'PUZZLE' ? q : { ...q, options: shuffleWith(q.options, rnd) }
      );
    }
    return qs;
  }, [challenge.id, challenge.quiz.questions, challenge.settings, nickname]);

  const currentQ = questions[qIndex];
  const isExpired = challenge.expiresAt ? Date.now() > challenge.expiresAt : false;

  useEffect(() => {
    if (phase === 'question' && currentQ) {
      autoSubmittedRef.current = false;
      setSelectedIds([]);
      setTypedAnswer('');
      setQuestionStartMs(Date.now());
      if (currentQ.type === 'SLIDER') {
        const cfg = currentQ.sliderConfig || { min: 0, max: 100, step: 1, correctValue: 50, tolerance: 5 };
        setSliderValue(Math.round((cfg.min + cfg.max) / 2));
      }
      if (currentQ.type === 'PUZZLE') {
        const ids = currentQ.options.map((o) => o.id);
        const shuffled = [...ids].sort(() => Math.random() - 0.5);
        setPuzzleOrder(shuffled);
      }
    }
  }, [phase, qIndex, currentQ?.id]);

  const handleShuffleAvatar = () => {
    const randChar = BASE_CHARACTERS[Math.floor(Math.random() * BASE_CHARACTERS.length)].id;
    const randHead = HEADWEAR_OPTIONS[Math.floor(Math.random() * HEADWEAR_OPTIONS.length)].id;
    setAvatarKey(formatFullBodyAvatar({ character: randChar, accessory: randHead }));
    sfx.playTick(1.2);
  };

  const handleStart = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nickname.trim()) return;
    setStartError(null);

    const nameKey = nickname.trim().toLowerCase();
    const attemptKey = `qm_attempts_${challenge.id}_${nameKey}`;
    const attempts = Number(localStorage.getItem(attemptKey) || 0);
    if (attemptLimit > 0 && attempts >= attemptLimit) {
      setStartError(
        `You have used all ${attemptLimit} allowed attempt${attemptLimit !== 1 ? 's' : ''} for this quiz.`
      );
      return;
    }

    sfx.playCorrect();
    localStorage.setItem(attemptKey, String(attempts + 1));

    // Resume saved progress for this player, if any
    const progressKey = `qm_progress_${challenge.id}_${nameKey}`;
    try {
      const raw = localStorage.getItem(progressKey);
      if (raw) {
        const p = JSON.parse(raw) as { qIndex: number; score: number; streak: number; correctCount: number };
        if (p && p.qIndex > 0 && p.qIndex < questions.length) {
          setQIndex(p.qIndex);
          setScore(p.score || 0);
          setStreak(p.streak || 0);
          setCorrectCount(p.correctCount || 0);
          setPhase('question');
          return;
        }
      }
    } catch {
      // Ignore malformed progress
    }

    setQIndex(0);
    setScore(0);
    setStreak(0);
    setCorrectCount(0);
    setPhase('question');
  };

  // Countdown timer (optional per assignment)
  useEffect(() => {
    if (phase !== 'question' || !currentQ || !timerEnabled) {
      setRemainingSec(null);
      return;
    }
    const limit = currentQ.timeLimit || 20;
    const tick = () => {
      const elapsed = (Date.now() - questionStartMs) / 1000;
      const rem = Math.max(0, limit - elapsed);
      setRemainingSec(rem);
      if (rem <= 0 && !autoSubmittedRef.current) {
        autoSubmittedRef.current = true;
        if (currentQ.type === 'PUZZLE') evaluateAnswer(puzzleOrder);
        else if (currentQ.type === 'SLIDER') evaluateAnswer([], sliderValue);
        else if (currentQ.type === 'TYPE_ANSWER') evaluateAnswer([], typedAnswer);
        else evaluateAnswer(selectedIds);
      }
    };
    tick();
    const id = setInterval(tick, 200);
    return () => clearInterval(id);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, qIndex, questionStartMs, timerEnabled, currentQ?.id]);

  // Persist progress after every answered question
  useEffect(() => {
    if (phase !== 'question' && phase !== 'feedback') return;
    if (!nickname.trim()) return;
    const key = `qm_progress_${challenge.id}_${nickname.trim().toLowerCase()}`;
    try {
      localStorage.setItem(key, JSON.stringify({ qIndex, score, streak, correctCount }));
    } catch {
      // Ignore quota errors
    }
  }, [phase, qIndex, score, streak, correctCount, challenge.id, nickname]);

  const evaluateAnswer = (optionIds: string[], rawAnswer?: string | number) => {
    if (!currentQ) return;
    const elapsedMs = Date.now() - questionStartMs;
    const timeLimitMs = (currentQ.timeLimit || 20) * 1000;
    const clampedElapsed = Math.min(elapsedMs, timeLimitMs);

    const correctOptionIds = currentQ.options.filter((o) => o.isCorrect).map((o) => o.id);
    let isCorrect = false;
    let multiplier = 1;

    if (currentQ.type === 'POLL' || currentQ.type === 'BUZZ') {
      isCorrect = true;
      multiplier = currentQ.type === 'POLL' ? 0 : 1;
    } else if (currentQ.type === 'TYPE_ANSWER') {
      const txt = String(rawAnswer ?? '').trim().toLowerCase();
      const accepted = (currentQ.acceptableAnswers?.length
        ? currentQ.acceptableAnswers
        : currentQ.options.filter((o) => o.isCorrect).map((o) => o.text)
      ).map((a) => a.trim().toLowerCase());
      isCorrect = txt.length > 0 && accepted.includes(txt);
    } else if (currentQ.type === 'PUZZLE') {
      const expected = currentQ.options.map((o) => o.id);
      isCorrect = optionIds.length === expected.length && expected.every((id, i) => optionIds[i] === id);
    } else if (currentQ.type === 'SLIDER') {
      const cfg = currentQ.sliderConfig || { min: 0, max: 100, step: 1, correctValue: 50, tolerance: 5 };
      const val = Number(rawAnswer ?? 0);
      const diff = Math.abs(val - cfg.correctValue);
      if (diff <= cfg.tolerance) {
        isCorrect = true;
        multiplier = diff === 0 ? 1 : Math.max(0.5, 1 - (diff / (cfg.tolerance + 1)) * 0.5);
      }
    } else if (currentQ.type === 'MULTI_SELECT') {
      isCorrect =
        correctOptionIds.length > 0 &&
        correctOptionIds.length === optionIds.length &&
        correctOptionIds.every((id) => optionIds.includes(id));
    } else {
      isCorrect = optionIds.length === 1 && correctOptionIds.includes(optionIds[0]);
    }

    let pts = 0;
    if (isCorrect && currentQ.points > 0 && multiplier > 0) {
      pts = Math.round((1 - clampedElapsed / (2 * timeLimitMs)) * currentQ.points * multiplier);
      pts = Math.max(pts, Math.round(currentQ.points * 0.1));
    }

    if (isCorrect) {
      sfx.playCorrect();
      setScore((s) => s + pts);
      setStreak((st) => st + 1);
      if (currentQ.type !== 'POLL') setCorrectCount((c) => c + 1);
    } else {
      sfx.playIncorrect();
      setStreak(0);
    }

    setLastCorrect(isCorrect);
    setLastPoints(pts);
    setPhase('feedback');
  };

  const handleNextQuestion = async () => {
    if (qIndex + 1 < questions.length) {
      setQIndex((i) => i + 1);
      setPhase('question');
    } else {
      const gradedTotal = questions.filter((q) => q.type !== 'POLL').length;
      const accuracyPct = gradedTotal > 0 ? Math.round((correctCount / gradedTotal) * 100) : 100;
      const entry: ChallengeEntry = {
        playerId: 'ch_' + Math.random().toString(36).substring(2, 9),
        nickname: nickname.trim(),
        avatar: avatarKey,
        score,
        correctCount,
        totalQuestions: questions.length,
        accuracyPct,
        completedAt: Date.now(),
      };
      const updated = await gameEngine.submitChallengeEntry(challenge.id, entry);
      if (updated) setChallenge(updated);
      try {
        localStorage.removeItem(`qm_progress_${challenge.id}_${nickname.trim().toLowerCase()}`);
      } catch {
        // Ignored
      }
      setPhase('leaderboard');
      sfx.playFanfare();
      try {
        confetti({ particleCount: 120, spread: 80, origin: { y: 0.6 } });
      } catch {
        // Ignored
      }
    }
  };

  // PHASE 1: JOIN SELF-PACED CHALLENGE
  if (phase === 'join') {
    if (isExpired) {
      return (
        <div className="fixed inset-0 bg-[#46178F] text-white flex flex-col items-center justify-center p-6 select-none overflow-y-auto">
          <div className="w-full max-w-md bg-white text-slate-900 rounded-3xl p-6 sm:p-8 shadow-2xl border-b-4 border-slate-300 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
              <Clock className="w-7 h-7" />
            </div>
            <div>
              <span className="text-[0.6875rem] font-black uppercase tracking-widest text-rose-700 bg-rose-100 px-3 py-1 rounded-full">
                Challenge Expired
              </span>
              <h1 className="text-2xl font-black text-slate-900 mt-2">{challenge.quizTitle}</h1>
              <p className="text-xs font-bold text-slate-500 mt-2">
                This quiz reached its deadline on {new Date(challenge.expiresAt!).toLocaleString()} and is no longer accepting new attempts.
              </p>
            </div>
            {challenge.entries.length > 0 && (
              <button
                type="button"
                onClick={() => setPhase('leaderboard')}
                className="w-full py-3 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-900 font-bold text-xs transition"
              >
                View Final Leaderboard ({challenge.entries.length} participants)
              </button>
            )}
            <button
              type="button"
              onClick={onExit}
              className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white font-black text-sm rounded-xl transition"
            >
              Back to Home
            </button>
          </div>
        </div>
      );
    }
    return (
      <div className="fixed inset-0 bg-[#46178F] text-white flex flex-col items-center justify-center p-6 select-none overflow-y-auto">
        <div className="w-full max-w-md bg-white text-slate-900 rounded-3xl p-6 sm:p-8 shadow-2xl border-b-4 border-slate-300 text-center space-y-5">
          <div>
            <span className="text-[0.6875rem] font-black uppercase tracking-widest text-purple-700 bg-purple-100 px-3 py-1 rounded-full">
              Self-Paced Quiz
            </span>
            <h1 className="text-2xl font-black text-slate-900 mt-2">{challenge.quizTitle}</h1>
            <p className="text-xs font-bold text-slate-500 mt-1">
              {questions.length} questions • Play at your own pace
            </p>
            {challenge.expiresAt && (
              <p className="text-[0.6875rem] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-3 py-1 rounded-xl mt-2 inline-flex items-center space-x-1">
                <Clock className="w-3.5 h-3.5 shrink-0" />
                <span>Expires: {new Date(challenge.expiresAt).toLocaleString()}</span>
              </p>
            )}
          </div>

          <div className="flex flex-col items-center">
            <div
              onClick={() => setIsCustomizerOpen(true)}
              className="w-36 h-36 rounded-2xl bg-[#0E3156] flex items-center justify-center cursor-pointer shadow-lg hover:scale-105 transition"
            >
              <FullBodyKahootCharacter avatarKey={avatarKey} size="md" animate={true} />
            </div>
            <div className="flex items-center space-x-2 mt-2">
              <button
                type="button"
                onClick={handleShuffleAvatar}
                className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 flex items-center space-x-1"
              >
                <Shuffle className="w-3.5 h-3.5" />
                <span>Shuffle</span>
              </button>
              <button
                type="button"
                onClick={() => setIsCustomizerOpen(true)}
                className="px-3 py-1.5 rounded-xl bg-purple-100 hover:bg-purple-200 text-xs font-bold text-purple-800"
              >
                Customize
              </button>
            </div>
          </div>

          <form onSubmit={handleStart} className="space-y-3">
            {startError && (
              <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold rounded-xl px-3 py-2 flex items-start gap-1.5">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{startError}</span>
              </div>
            )}
            <input
              type="text"
              maxLength={20}
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="Enter your nickname..."
              autoFocus
              className="w-full text-center text-lg font-black py-3 px-4 rounded-xl border-2 border-slate-300 focus:border-[#46178F] focus:outline-none"
            />
            <button
              type="submit"
              disabled={!nickname.trim()}
              className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white font-black text-base rounded-xl shadow-lg border-b-4 border-emerald-800 transition cursor-pointer"
            >
              Start Quiz
            </button>
          </form>
        </div>

        {isCustomizerOpen && (
          <FullBodyCharacterModal
            isOpen={isCustomizerOpen}
            onClose={() => setIsCustomizerOpen(false)}
            avatarKey={avatarKey}
            onSaveAvatar={setAvatarKey}
          />
        )}
      </div>
    );
  }

  // PHASE 2: ACTIVE QUESTION
  if (phase === 'question' && currentQ) {
    const sliderCfg = currentQ.sliderConfig || { min: 0, max: 100, step: 1, correctValue: 50, tolerance: 5 };
    return (
      <div className="fixed inset-0 bg-[#381174] text-white flex flex-col justify-between p-4 sm:p-6 overflow-y-auto select-none">
        <div className="max-w-3xl mx-auto w-full space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <span className="text-xs font-black uppercase tracking-widest text-purple-200">
                Question {qIndex + 1} / {questions.length}
              </span>
              {currentQ.round && (
                <span className="text-[0.6875rem] font-black px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950">
                  {currentQ.round}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {timerEnabled && remainingSec !== null && (
                <span
                  className={`px-3 py-1 rounded-xl font-mono font-black text-sm ${
                    remainingSec <= 5 ? 'bg-rose-500 text-white animate-pulse' : 'bg-black/30 text-cyan-300'
                  }`}
                >
                  {Math.ceil(remainingSec)}s
                </span>
              )}
              <span className="px-3 py-1 rounded-xl bg-black/30 text-amber-300 font-mono font-black text-sm">
                {score.toLocaleString()} pts
              </span>
            </div>
          </div>

          <div className="bg-white text-slate-900 rounded-2xl p-5 shadow-xl border-b-4 border-slate-300 text-center">
            <h2 className="text-xl sm:text-2xl font-black leading-snug">{currentQ.title}</h2>
            {currentQ.imageUrl && (
              <img src={currentQ.imageUrl} alt="Question" className="max-h-48 mx-auto mt-3 rounded-xl object-contain" />
            )}
          </div>
        </div>

        <div className="max-w-3xl mx-auto w-full flex-1 flex flex-col justify-center py-4">
          {currentQ.type === 'TYPE_ANSWER' && (
            <div className="space-y-3 max-w-md mx-auto w-full">
              <input
                type="text"
                value={typedAnswer}
                onChange={(e) => setTypedAnswer(e.target.value)}
                placeholder="Type your answer..."
                className="w-full px-4 py-3.5 rounded-2xl bg-white text-slate-900 font-black text-lg text-center"
              />
              <button
                onClick={() => evaluateAnswer([], typedAnswer)}
                disabled={!typedAnswer.trim()}
                className="w-full py-3.5 rounded-2xl bg-emerald-500 text-white font-black text-base flex items-center justify-center gap-2 disabled:opacity-40"
              >
                <Send className="w-5 h-5" />
                <span>Submit</span>
              </button>
            </div>
          )}

          {currentQ.type === 'SLIDER' && (
            <div className="space-y-4 max-w-md mx-auto w-full text-center">
              <div className="text-4xl font-black text-amber-300 font-mono">{sliderValue}</div>
              <input
                type="range"
                min={sliderCfg.min}
                max={sliderCfg.max}
                step={sliderCfg.step || 1}
                value={sliderValue}
                onChange={(e) => setSliderValue(Number(e.target.value))}
                className="w-full accent-amber-400"
              />
              <button
                onClick={() => evaluateAnswer([], sliderValue)}
                className="w-full py-3.5 rounded-2xl bg-emerald-500 text-white font-black text-base"
              >
                Submit {sliderValue}
              </button>
            </div>
          )}

          {currentQ.type === 'PUZZLE' && (
            <div className="space-y-2.5 max-w-lg mx-auto w-full">
              {puzzleOrder.map((id, idx) => {
                const opt = currentQ.options.find((o) => o.id === id);
                if (!opt) return null;
                return (
                  <div key={id} className="bg-white/15 rounded-xl px-4 py-3 flex items-center justify-between gap-2">
                    <span className="font-mono font-black text-amber-300">#{idx + 1}</span>
                    <span className="flex-1 font-bold">{opt.text}</span>
                    <div className="flex gap-1">
                      <button
                        onClick={() => {
                          if (idx === 0) return;
                          const next = [...puzzleOrder];
                          [next[idx], next[idx - 1]] = [next[idx - 1], next[idx]];
                          setPuzzleOrder(next);
                        }}
                        className="p-1.5 bg-black/25 rounded-lg"
                      >
                        <ArrowUp className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => {
                          if (idx === puzzleOrder.length - 1) return;
                          const next = [...puzzleOrder];
                          [next[idx], next[idx + 1]] = [next[idx + 1], next[idx]];
                          setPuzzleOrder(next);
                        }}
                        className="p-1.5 bg-black/25 rounded-lg"
                      >
                        <ArrowDown className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
              <button
                onClick={() => evaluateAnswer(puzzleOrder)}
                className="w-full py-3.5 rounded-2xl bg-emerald-500 text-white font-black text-base mt-2"
              >
                Submit Order
              </button>
            </div>
          )}

          {currentQ.type !== 'TYPE_ANSWER' && currentQ.type !== 'SLIDER' && currentQ.type !== 'PUZZLE' && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {currentQ.options.slice(0, 4).map((opt, idx) => {
                  const isSel = selectedIds.includes(opt.id);
                  return (
                    <button
                      key={opt.id}
                      onClick={() => {
                        if (currentQ.type === 'MULTI_SELECT') {
                          setSelectedIds((prev) =>
                            prev.includes(opt.id) ? prev.filter((x) => x !== opt.id) : [...prev, opt.id]
                          );
                        } else {
                          evaluateAnswer([opt.id]);
                        }
                      }}
                      className={`${OPTION_STYLES[idx % 4]} rounded-2xl p-5 font-black text-white text-left flex items-center justify-between transition active:translate-y-1 cursor-pointer ${
                        isSel ? 'ring-4 ring-white' : ''
                      }`}
                    >
                      <span className="text-base sm:text-lg">{opt.text}</span>
                      {currentQ.type === 'MULTI_SELECT' && isSel && <CheckCircle2 className="w-6 h-6 shrink-0" />}
                    </button>
                  );
                })}
              </div>
              {currentQ.type === 'MULTI_SELECT' && (
                <button
                  onClick={() => evaluateAnswer(selectedIds)}
                  disabled={selectedIds.length === 0}
                  className="w-full py-3.5 rounded-2xl bg-white text-[#46178F] font-black text-base disabled:opacity-40 cursor-pointer"
                >
                  Submit ({selectedIds.length} selected)
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  // PHASE 3: QUESTION FEEDBACK
  if (phase === 'feedback' && currentQ) {
    return (
      <div
        className={`fixed inset-0 ${
          lastCorrect ? 'bg-emerald-600' : 'bg-rose-600'
        } text-white flex flex-col items-center justify-center p-6 text-center select-none`}
      >
        <div className="max-w-md w-full space-y-5">
          {lastCorrect ? (
            <CheckCircle2 className="w-20 h-20 mx-auto text-white" />
          ) : (
            <XCircle className="w-20 h-20 mx-auto text-white" />
          )}
          <h2 className="text-4xl font-black">{lastCorrect ? 'Correct!' : 'Incorrect!'}</h2>
          <p className="text-2xl font-mono font-black">+{lastPoints} pts</p>
          {streak >= 2 && (
            <div className="inline-block px-4 py-1.5 rounded-full bg-white/20 font-black text-sm">
              🔥 {streak} streak!
            </div>
          )}
          {currentQ.explanation && (
            <div className="bg-black/25 rounded-2xl p-4 text-sm font-bold">
              {currentQ.explanation}
            </div>
          )}
          <button
            onClick={handleNextQuestion}
            className="w-full py-4 bg-white text-slate-900 font-black text-base rounded-2xl shadow-xl flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>{qIndex + 1 < questions.length ? 'Next Question' : 'See Final Scoreboard'}</span>
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      </div>
    );
  }

  // PHASE 4: CHALLENGE LEADERBOARD
  return (
    <div className="min-h-screen bg-[#46178F] text-white flex flex-col items-center py-8 px-6 select-none">
      <div className="max-w-2xl w-full space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center space-x-2 px-4 py-1.5 bg-[#381174] rounded-full text-amber-300 text-xs font-black uppercase tracking-widest">
            <Trophy className="w-4 h-4" />
            <span>Offline Challenge Complete</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black">{challenge.quizTitle}</h1>
          <p className="text-purple-200 font-bold text-sm">
            Your Score: <strong className="text-amber-300 font-mono">{score.toLocaleString()} pts</strong>
          </p>
        </div>

        <div className="space-y-2.5">
          {challenge.entries.map((entry, idx) => (
            <div
              key={entry.playerId}
              className="bg-white text-slate-900 rounded-2xl px-5 py-3 flex items-center justify-between shadow-lg border-b-4 border-slate-300"
            >
              <div className="flex items-center space-x-3">
                <span className="w-8 h-8 rounded-lg bg-[#46178F] text-white font-black flex items-center justify-center">
                  {idx + 1}
                </span>
                <div className="-my-2">
                  <FullBodyKahootCharacter avatarKey={entry.avatar} size="sm" animate={true} pose="cheer" />
                </div>
                <div>
                  <p className="font-black text-base">{entry.nickname}</p>
                  <p className="text-xs font-bold text-slate-500">{entry.accuracyPct}% accuracy</p>
                </div>
              </div>
              <span className="text-xl font-black font-mono text-slate-900">
                {entry.score.toLocaleString()} pts
              </span>
            </div>
          ))}
        </div>

        <div className="text-center pt-2">
          <button
            onClick={onExit}
            className="px-8 py-3.5 bg-white text-[#46178F] font-black rounded-2xl shadow-xl border-b-4 border-slate-300 cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
