import React, { useState, useEffect, useRef, useCallback } from 'react';
import { GameSession, QuestionResults } from '../../types/game';
import { gameEngine } from '../../services/gameEngine';
import { sfx } from '../../services/audio';
import { FullBodyKahootCharacter } from '../common/FullBodyKahootCharacter';
import { ReactionOverlay } from '../common/Reactions';
import { EndGameControl } from '../host/EndGameControl';
import { Volume2, VolumeX, FastForward, CheckCircle2, XCircle, RotateCcw, Bell, Music, Eye, Maximize2, PanelRightOpen } from 'lucide-react';

interface HostQuestionScreenProps {
  session: GameSession;
  onQuestionEnd: (results: QuestionResults) => void;
  onMuteToggle?: () => void;
  isMuted?: boolean;
  onOpenConsole?: () => void;
  onEndGame?: () => void;
}

const SHAPES = [
  {
    label: 'triangle',
    bg: 'bg-[#E21B3C]',
    border: 'border-[#B8142E]',
    shadow: 'shadow-[0_6px_0_#990F24]',
    icon: (
      <svg viewBox="0 0 48 48" className="w-8 h-8 drop-shadow-md shrink-0" fill="white">
        <polygon points="24,5 45,43 3,43" />
      </svg>
    ),
  },
  {
    label: 'diamond',
    bg: 'bg-[#1368CE]',
    border: 'border-[#0D4FA3]',
    shadow: 'shadow-[0_6px_0_#0A3B7A]',
    icon: (
      <svg viewBox="0 0 48 48" className="w-8 h-8 drop-shadow-md shrink-0" fill="white">
        <polygon points="24,4 44,24 24,44 4,24" />
      </svg>
    ),
  },
  {
    label: 'circle',
    bg: 'bg-[#FFA602]',
    border: 'border-[#D98700]',
    shadow: 'shadow-[0_6px_0_#B36F00]',
    icon: (
      <svg viewBox="0 0 48 48" className="w-8 h-8 drop-shadow-md shrink-0" fill="white">
        <circle cx="24" cy="24" r="20" />
      </svg>
    ),
  },
  {
    label: 'square',
    bg: 'bg-[#26890C]',
    border: 'border-[#1C6908]',
    shadow: 'shadow-[0_6px_0_#144D06]',
    icon: (
      <svg viewBox="0 0 48 48" className="w-8 h-8 drop-shadow-md shrink-0" fill="white">
        <rect x="6" y="6" width="36" height="36" rx="5" />
      </svg>
    ),
  },
];

export const HostQuestionScreen: React.FC<HostQuestionScreenProps> = ({
  session: initialSession,
  onQuestionEnd,
  onMuteToggle,
  isMuted,
  onOpenConsole,
  onEndGame,
}) => {
  const [session, setSession] = useState<GameSession>(initialSession);
  const [remaining, setRemaining] = useState<number>(0);
  const [ended, setEnded] = useState(false);
  const [results, setResults] = useState<QuestionResults | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const endedRef = useRef(false);
  const lastTickRef = useRef(-1);
  const customAudioRef = useRef<HTMLAudioElement | null>(null);

  const question = session.quiz.questions[session.currentQuestionIndex];
  const duration = session.currentQuestionDuration || question?.timeLimit || 20;
  const optionsVisible = session.optionsVisible !== false;
  const totalPlayers = Object.keys(session.participants).length;
  const answeredCount =
    question?.type === 'BUZZ'
      ? (session.buzzQueue?.[session.currentQuestionIndex] || []).length
      : Object.keys(session.questionAnswers?.[session.currentQuestionIndex] || {}).length;

  const handleEnd = useCallback(() => {
    if (endedRef.current) return;
    endedRef.current = true;
    setEnded(true);
    sfx.stopMusic();
    sfx.playTimeUp();
    const r = gameEngine.endQuestion(session.pin);
    if (r) {
      setResults(r);
      onQuestionEnd(r);
    }
  }, [session.pin, onQuestionEnd]);

  // Timer logic
  useEffect(() => {
    endedRef.current = false;
    setEnded(false);
    setResults(null);
    lastTickRef.current = -1;

    const tick = () => {
      if (session.optionsVisible === false) {
        setRemaining(duration);
        return;
      }
      const startTime = session.questionStartTime || Date.now();
      const elapsed = (Date.now() - startTime) / 1000;
      const rem = Math.max(duration - elapsed, 0);
      setRemaining(rem);

      // Tick sound for last 5 seconds (skipped on BUZZ so host music isn't interrupted)
      const remFloor = Math.floor(rem);
      if (question?.type !== 'BUZZ' && remFloor <= 5 && remFloor > 0 && remFloor !== lastTickRef.current) {
        lastTickRef.current = remFloor;
        sfx.playTick(1.5);
      }

      if (rem <= 0 && !endedRef.current) {
        handleEnd();
      }
    };

    if (session.optionsVisible === false) {
      setRemaining(duration);
    } else {
      tick();
      intervalRef.current = setInterval(tick, 100);
    }
    const customAudioSrc = question?.audioUrl || (question?.type !== 'BUZZ' ? session.quiz.backgroundMusicUrl : undefined);
    if (customAudioSrc && !isMuted) {
      sfx.stopMusic();
      const audioEl = new Audio(customAudioSrc);
      audioEl.loop = !question?.audioUrl;
      audioEl.volume = 0.6;
      audioEl.play().catch(() => {});
      customAudioRef.current = audioEl;
    } else if (question?.type !== 'BUZZ') {
      sfx.startQuestionMusic();
    } else {
      sfx.stopMusic();
    }

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      if (customAudioRef.current) {
        customAudioRef.current.pause();
        customAudioRef.current = null;
      }
      sfx.stopMusic();
    };
  }, [session.questionStartTime, duration, handleEnd, question?.type, question?.audioUrl, session.quiz.backgroundMusicUrl, isMuted, session.optionsVisible]);

  // Subscribe to real-time updates and auto-advance if all answered
  useEffect(() => {
    const unsub = gameEngine.subscribe(session.pin, (event, updatedSession) => {
      if (event.type === 'PLAYER_BUZZED') {
        sfx.playBuzz();
      }
      if (updatedSession) {
        setSession(updatedSession);
        const q = updatedSession.quiz.questions[updatedSession.currentQuestionIndex];
        const curAnswered = Object.keys(
          updatedSession.questionAnswers?.[updatedSession.currentQuestionIndex] || {}
        ).length;
        const totalP = Object.keys(updatedSession.participants).length;

        // Auto finish if 100% of participants answered (not for BUZZ where host adjudicates)
        if (q?.type !== 'BUZZ' && totalP > 0 && curAnswered >= totalP && !endedRef.current) {
          setTimeout(() => {
            handleEnd();
          }, 400);
        }
      }
    });
    return () => unsub();
  }, [session.pin, handleEnd]);

  const handleJudgeBuzz = (playerId: string, isCorrect: boolean) => {
    gameEngine.judgeBuzz(session.pin, session.currentQuestionIndex, playerId, isCorrect);
    const updated = gameEngine.getSession(session.pin);
    if (updated) setSession(updated);
    if (isCorrect) {
      sfx.playCorrect();
      endedRef.current = true;
      setEnded(true);
      const r = gameEngine.endQuestion(session.pin);
      if (r) {
        setResults(r);
        onQuestionEnd(r);
      }
    } else {
      sfx.playIncorrect();
    }
  };

  const handleResetBuzzers = () => {
    gameEngine.resetBuzzQueue(session.pin, session.currentQuestionIndex);
    const updated = gameEngine.getSession(session.pin);
    if (updated) setSession(updated);
  };

  if (!question) return null;

  const pct = duration > 0 ? remaining / duration : 0;
  const circumference = 2 * Math.PI * 42;
  const strokeDash = circumference * (1 - pct);
  const timerColor = pct > 0.5 ? '#8B5CF6' : pct > 0.25 ? '#FFA602' : '#E21B3C';

  const optionCards = question.options.slice(0, 4).map((opt, i) => {
    const shape = SHAPES[i % 4];
    const isCorrect = results ? results.correctOptionIds.includes(opt.id) : false;
    const dimmed = !!results && !isCorrect;
    return { opt, shape, isCorrect, dimmed };
  });

  return (
    <div className="min-h-screen bg-[#46178F] text-white flex flex-col justify-between select-none relative overflow-x-hidden font-sans">
      {/* Background festive floating shapes */}
      <div className="absolute inset-0 pointer-events-none opacity-10">
        <div className="absolute top-10 left-10 w-40 h-40 bg-pink-500 rounded-full blur-3xl" />
        <div className="absolute bottom-10 right-10 w-60 h-60 bg-blue-500 rounded-full blur-3xl" />
      </div>

      {/* TOP BAR */}
      <header className="px-4 sm:px-8 py-3 bg-[#381174]/90 backdrop-blur-md border-b border-purple-800/40 flex flex-wrap items-center justify-between gap-2 shrink-0 z-10 shadow-md">
        <div className="flex items-center space-x-3 min-w-0">
          <span className="w-3 h-3 rounded-full bg-emerald-400 animate-pulse shrink-0" />
          <span className="text-sm font-black tracking-wide text-white uppercase truncate max-w-[38vw]">
            {session.quizTitle}
          </span>
        </div>
        <div className="px-4 py-1 bg-white/10 rounded-full font-black text-sm tracking-wider text-purple-200 border border-white/20">
          Question {session.currentQuestionIndex + 1} of {session.quiz.questions.length}
        </div>
        <div className="flex items-center justify-end gap-2 overflow-x-auto scrollbar-none md:flex-wrap md:overflow-visible">
          {session.revealMode && !optionsVisible && (
            <button
              onClick={() => {
                gameEngine.revealOptions(session.pin);
                const updated = gameEngine.getSession(session.pin);
                if (updated) setSession(updated);
              }}
              className="px-4 py-2 sm:py-1.5 tap-target bg-amber-400 hover:bg-amber-300 active:scale-95 text-slate-950 text-xs font-black rounded-xl transition flex items-center space-x-1.5 shadow-md animate-pulse"
            >
              <Eye className="w-4 h-4" />
              <span>Reveal Options</span>
            </button>
          )}
          {onOpenConsole && (
            <button
              onClick={onOpenConsole}
              className="px-3 py-2 sm:py-1.5 tap-target bg-white/15 hover:bg-white/25 active:scale-95 text-white text-xs font-black rounded-xl transition flex items-center space-x-1.5 border border-white/20"
              title="Open private host console"
            >
              <PanelRightOpen className="w-4 h-4" />
              <span className="hidden sm:inline">Console</span>
            </button>
          )}
          <button
            onClick={() => {
              if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
              else document.exitFullscreen?.().catch(() => {});
            }}
            className="p-2 tap-target rounded-xl bg-white/10 hover:bg-white/20 transition text-purple-200 hover:text-white"
            title="Toggle fullscreen"
          >
            <Maximize2 className="w-5 h-5" />
          </button>
          {/* Skip / End Question Early button */}
          <button
            onClick={handleEnd}
            disabled={ended}
            className="px-4 py-2 sm:py-1.5 tap-target bg-white/15 hover:bg-white/25 active:scale-95 text-white text-xs font-black rounded-xl transition flex items-center space-x-1.5 border border-white/20 shadow-sm"
            title="Skip to results immediately"
          >
            <FastForward className="w-4 h-4 fill-current" />
            <span>Skip / End Round</span>
          </button>
          <button
            onClick={onMuteToggle}
            className="p-2 tap-target rounded-xl bg-white/10 hover:bg-white/20 transition text-purple-200 hover:text-white"
          >
            {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
          </button>
          {onEndGame && <EndGameControl onEndGame={onEndGame} />}
        </div>
      </header>

      {/* QUESTION PROMPT CARD (Signature Kahoot White Banner) */}
      <div className="px-6 pt-5 pb-2 z-10 space-y-2">
        <div className="max-w-5xl mx-auto bg-white text-slate-900 rounded-2xl shadow-2xl px-8 py-5 border-b-4 border-slate-300 text-center">
          <h2 className="qm-question-text-sm font-black tracking-tight">
            {question.title}
          </h2>
        </div>
        {question.hostNotes && (
          <div className="max-w-3xl mx-auto bg-amber-400/20 border border-amber-300/40 text-amber-100 rounded-xl px-4 py-1.5 text-xs font-bold text-center">
            Host Note: {question.hostNotes}
          </div>
        )}
      </div>

      {/* CENTER STAGE: Timer (Left) + Media Image (Center) + Counter (Right) */}
      <div className="flex-1 flex items-center justify-between px-8 md:px-16 py-2 max-w-6xl mx-auto w-full z-10">
        {/* Kahoot Circular Countdown Ring (Left) */}
        <div className="flex flex-col items-center">
          <div className="relative w-24 h-24 md:w-28 md:h-28 bg-[#381174] rounded-full p-2 shadow-2xl border-4 border-purple-900/60 flex items-center justify-center">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="42" fill="none" stroke="#250854" strokeWidth="10" />
              <circle
                cx="50"
                cy="50"
                r="42"
                fill="none"
                stroke={timerColor}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDash}
                style={{ transition: 'stroke-dashoffset 0.1s linear, stroke 0.3s' }}
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-3xl md:text-4xl font-black text-white font-mono">
                {Math.ceil(remaining)}
              </span>
            </div>
          </div>
          <span className="text-[0.6875rem] font-black uppercase tracking-wider text-purple-300 mt-2">
            Seconds
          </span>
        </div>

        {/* Center Media Image / Illustration */}
        <div className="flex-1 max-w-md h-40 md:h-48 flex items-center justify-center px-4">
          {question.imageUrl ? (
            <img
              src={question.imageUrl}
              alt="Question Visual"
              className="max-h-full max-w-full object-contain rounded-2xl shadow-2xl border-4 border-white/20"
            />
          ) : (
            <div className="w-36 h-36 rounded-3xl bg-white/10 border-2 border-dashed border-white/20 flex flex-col items-center justify-center text-white/50 space-y-1">
              <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center">
                <span className="text-xl font-black">?</span>
              </div>
              <span className="text-[0.625rem] font-bold uppercase tracking-wider">QuizMaster</span>
            </div>
          )}
        </div>

        {/* Answered Response Counter (Right) */}
        <div className="flex flex-col items-center">
          <div className="w-24 h-24 md:w-28 md:h-28 bg-[#381174] rounded-full p-2 shadow-2xl border-4 border-purple-900/60 flex flex-col items-center justify-center">
            <span className="text-3xl md:text-4xl font-black text-white font-mono leading-none">
              {answeredCount}
            </span>
            <span className="text-[0.6875rem] font-bold text-purple-300 mt-0.5">
              of {totalPlayers}
            </span>
          </div>
          <span className="text-[0.6875rem] font-black uppercase tracking-wider text-purple-300 mt-2">
            {question.type === 'BUZZ' ? 'Buzzes' : 'Answers'}
          </span>
        </div>
      </div>

      {/* BOTTOM STAGE: Music Buzz Queue & Host Adjudication OR 2x2 Signature Cards */}
      {question.type === 'BUZZ' ? (
        (() => {
          const buzzQueue = session.buzzQueue?.[session.currentQuestionIndex] || [];
          const activeBuzzer = buzzQueue.find((b) => b.status === 'WAITING');
          const awardPts = question.points > 0 ? question.points : 1000;

          return (
            <div className="px-6 pb-6 pt-2 max-w-5xl mx-auto w-full z-10 space-y-4">
              {/* Highlighted First Waiting Buzzer Card */}
              <div className="bg-[#250854]/90 border-2 border-amber-400/50 rounded-3xl p-5 shadow-2xl">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center space-x-2 text-amber-300 text-xs font-black uppercase tracking-widest">
                    <Music className="w-4 h-4 animate-bounce" />
                    <span>Play Instrumental Track • Host Calls On First Buzzer</span>
                  </div>
                  <button
                    onClick={handleResetBuzzers}
                    disabled={buzzQueue.length === 0}
                    className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-40 text-xs font-black text-purple-200 flex items-center space-x-1.5 transition cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset Buzzers</span>
                  </button>
                </div>

                {activeBuzzer ? (
                  <div className="bg-white text-slate-900 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xl border-b-4 border-slate-300">
                    <div className="flex items-center space-x-4">
                      <span className="px-3 py-1 rounded-xl bg-amber-400 text-slate-950 font-black text-sm shadow-sm">
                        #1 UP NOW
                      </span>
                      <div className="-my-2 shrink-0">
                        <FullBodyKahootCharacter
                          avatarKey={activeBuzzer.avatar}
                          size="md"
                          animate={true}
                          pose="spirit"
                        />
                      </div>
                      <div>
                        <h3 className="text-2xl font-black text-slate-900 leading-tight">
                          {activeBuzzer.nickname}
                        </h3>
                        <p className="text-xs font-bold text-slate-500 font-mono">
                          Buzzed at {(activeBuzzer.reactionMs / 1000).toFixed(2)}s
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center space-x-2.5 w-full sm:w-auto">
                      <button
                        onClick={() => handleJudgeBuzz(activeBuzzer.playerId, true)}
                        className="flex-1 sm:flex-initial px-5 py-3 bg-emerald-500 hover:bg-emerald-600 active:scale-95 text-white font-black text-sm rounded-xl shadow-[0_4px_0_#047857] transition flex items-center justify-center space-x-1.5 cursor-pointer"
                      >
                        <CheckCircle2 className="w-5 h-5" />
                        <span>Correct (+{awardPts})</span>
                      </button>
                      <button
                        onClick={() => handleJudgeBuzz(activeBuzzer.playerId, false)}
                        className="flex-1 sm:flex-initial px-5 py-3 bg-rose-500 hover:bg-rose-600 active:scale-95 text-white font-black text-sm rounded-xl shadow-[0_4px_0_#9F1239] transition flex items-center justify-center space-x-1.5 cursor-pointer"
                      >
                        <XCircle className="w-5 h-5" />
                        <span>Wrong (Next)</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="py-6 text-center bg-black/20 rounded-2xl border border-dashed border-white/20">
                    <Bell className="w-8 h-8 text-amber-300 mx-auto mb-2 animate-pulse" />
                    <p className="text-base font-black text-white">
                      {buzzQueue.length === 0
                        ? 'Waiting for the first participant to buzz in...'
                        : 'All buzzers have been judged! Reset buzzers or Skip / End Round.'}
                    </p>
                  </div>
                )}

                {/* Full Chronological Buzz Queue */}
                {buzzQueue.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {buzzQueue.map((entry, idx) => (
                      <div
                        key={entry.playerId}
                        className={`px-3 py-1.5 rounded-xl text-xs font-black flex items-center space-x-2 border ${
                          entry.status === 'CORRECT'
                            ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                            : entry.status === 'WRONG'
                            ? 'bg-rose-500/20 border-rose-400/50 text-rose-200 line-through opacity-70'
                            : entry.playerId === activeBuzzer?.playerId
                            ? 'bg-amber-400 text-slate-950 border-amber-300'
                            : 'bg-white/10 border-white/20 text-white'
                        }`}
                      >
                        <span className="font-mono">#{idx + 1}</span>
                        <span>{entry.nickname}</span>
                        <span className="opacity-75 font-mono">{(entry.reactionMs / 1000).toFixed(2)}s</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })()
      ) : (
        <div className="px-6 pb-6 pt-2 max-w-6xl mx-auto w-full z-10">
          {!optionsVisible ? (
            <div className="min-h-[13.75rem] flex flex-col items-center justify-center gap-3 bg-white/5 border-2 border-dashed border-white/25 rounded-3xl">
              <Eye className="w-10 h-10 text-amber-300 animate-pulse" />
              <p className="text-lg font-black text-white">Answer options are hidden</p>
              <p className="text-xs font-bold text-purple-300">
                Click <span className="text-amber-300">Reveal Options</span> to show them and start the clock.
              </p>
              <button
                onClick={() => {
                  gameEngine.revealOptions(session.pin);
                  const updated = gameEngine.getSession(session.pin);
                  if (updated) setSession(updated);
                }}
                className="mt-1 px-6 py-3 bg-amber-400 hover:bg-amber-300 active:scale-95 text-slate-950 font-black rounded-2xl shadow-xl transition flex items-center gap-2"
              >
                <Eye className="w-5 h-5" /> Reveal Options
              </button>
            </div>
          ) : (
          <div className="grid grid-cols-2 gap-3 md:gap-4 min-h-[13.75rem]">
            {optionCards.map(({ opt, shape, isCorrect, dimmed }) => (
              <div
                key={opt.id}
                className={`
                  ${shape.bg} ${shape.shadow}
                  rounded-2xl flex items-center gap-4 px-6 py-4
                  font-black text-white text-lg md:text-xl
                  border-2 border-white/20 relative transition-all duration-300
                  ${dimmed ? 'opacity-35 scale-95' : 'opacity-100'}
                `}
              >
                {shape.icon}
                <span className="qm-answer-text flex-1 drop-shadow-sm font-extrabold line-clamp-2">
                  {opt.text}
                </span>
                {results && isCorrect && (
                  <div className="w-8 h-8 rounded-full bg-white text-emerald-600 flex items-center justify-center shrink-0 shadow-lg">
                    <CheckCircle2 className="w-6 h-6 fill-emerald-500 text-white" />
                  </div>
                )}
              </div>
            ))}
          </div>
          )}
        </div>
      )}

      <ReactionOverlay reactions={session.reactions} />
    </div>
  );
};
