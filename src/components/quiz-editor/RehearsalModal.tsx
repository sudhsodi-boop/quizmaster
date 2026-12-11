import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  ChevronLeft,
  ChevronRight,
  Play,
  Pause,
  Eye,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Smartphone,
  MonitorPlay,
  ClipboardCheck,
} from 'lucide-react';
import { Quiz, Question } from '../../types/quiz';

interface RehearsalModalProps {
  quiz: Quiz;
  isOpen: boolean;
  onClose: () => void;
}

interface PreflightIssue {
  level: 'error' | 'warning';
  questionIndex: number | null;
  message: string;
}

const OPTION_COLORS = [
  'bg-[#E21B3C] shadow-[0_5px_0_#990F24]',
  'bg-[#1368CE] shadow-[0_5px_0_#0A3B7A]',
  'bg-[#FFA602] shadow-[0_5px_0_#B36F00]',
  'bg-[#26890C] shadow-[0_5px_0_#144D06]',
  'bg-[#8B5CF6] shadow-[0_5px_0_#5B21B6]',
  'bg-[#0E7490] shadow-[0_5px_0_#155E75]',
];

const OPTION_NEEDED = new Set([
  'MULTIPLE_CHOICE',
  'TRUE_FALSE',
  'MULTI_SELECT',
  'IMAGE_CHOICE',
  'POLL',
  'PUZZLE',
]);

const GRADED = new Set([
  'MULTIPLE_CHOICE',
  'TRUE_FALSE',
  'MULTI_SELECT',
  'IMAGE_CHOICE',
  'TYPE_ANSWER',
  'PUZZLE',
  'SLIDER',
  'BUZZ',
]);

export const RehearsalModal: React.FC<RehearsalModalProps> = ({ quiz, isOpen, onClose }) => {
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [running, setRunning] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [showPreflight, setShowPreflight] = useState(true);

  const questions = quiz.questions;
  const question: Question | undefined = questions[index];

  // Preflight checks
  const issues = useMemo<PreflightIssue[]>(() => {
    const found: PreflightIssue[] = [];
    if (questions.length === 0) {
      found.push({ level: 'error', questionIndex: null, message: 'This quiz has no questions yet.' });
    }
    questions.forEach((q, i) => {
      const label = `Q${i + 1}`;
      if (!q.title?.trim()) {
        found.push({ level: 'error', questionIndex: i, message: `${label}: question text is empty.` });
      }
      if (OPTION_NEEDED.has(q.type)) {
        if (!q.options || q.options.length < 2) {
          found.push({ level: 'error', questionIndex: i, message: `${label}: needs at least 2 answer options.` });
        }
        if (q.options?.some((o) => !o.text?.trim())) {
          found.push({ level: 'warning', questionIndex: i, message: `${label}: has an empty answer option.` });
        }
      }
      if (GRADED.has(q.type) && q.type !== 'TYPE_ANSWER' && q.type !== 'SLIDER') {
        if (!q.options?.some((o) => o.isCorrect)) {
          found.push({ level: 'error', questionIndex: i, message: `${label}: no correct answer is marked.` });
        }
      }
      if (q.type === 'TYPE_ANSWER' && (!q.acceptableAnswers || q.acceptableAnswers.length === 0)) {
        found.push({ level: 'warning', questionIndex: i, message: `${label}: no accepted typed answers set.` });
      }
      if (q.type === 'SLIDER' && !q.sliderConfig) {
        found.push({ level: 'warning', questionIndex: i, message: `${label}: slider range is not configured.` });
      }
      if (q.type === 'BUZZ' && !q.audioUrl) {
        found.push({ level: 'warning', questionIndex: i, message: `${label}: buzz question has no audio clip.` });
      }
      if (q.imageUrl && !/^(https?:|data:|blob:|\/)/i.test(q.imageUrl)) {
        found.push({ level: 'warning', questionIndex: i, message: `${label}: image URL looks invalid.` });
      }
      const limit = q.timeLimit ?? 20;
      if (limit <= 0 || limit > 300) {
        found.push({ level: 'warning', questionIndex: i, message: `${label}: timer is ${limit}s (expected 1–300s).` });
      }
    });
    return found;
  }, [questions]);

  const errorCount = issues.filter((i) => i.level === 'error').length;
  const warningCount = issues.filter((i) => i.level === 'warning').length;

  // Reset when opening / changing question
  useEffect(() => {
    if (!isOpen) return;
    setIndex(0);
    setRevealed(false);
    setSelected([]);
    setRunning(false);
  }, [isOpen, quiz.id]);

  useEffect(() => {
    setRevealed(false);
    setSelected([]);
    setRunning(false);
    setSecondsLeft(question?.timeLimit ?? 20);
  }, [index, question?.timeLimit]);

  // Countdown
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          setRunning(false);
          setRevealed(true);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running]);

  if (!isOpen) return null;

  const correctIds = question?.options?.filter((o) => o.isCorrect).map((o) => o.id) ?? [];
  const isSelectedCorrect =
    selected.length > 0 &&
    selected.length === correctIds.length &&
    selected.every((id) => correctIds.includes(id));

  const toggleOption = (id: string) => {
    if (revealed) return;
    if (question?.type === 'MULTI_SELECT') {
      setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
    } else {
      setSelected([id]);
    }
  };

  const go = (delta: number) => {
    setIndex((i) => Math.min(Math.max(i + delta, 0), Math.max(questions.length - 1, 0)));
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex flex-col">
      {/* Header */}
      <div className="shrink-0 bg-slate-900 border-b border-slate-700 px-5 py-3 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0">
            <ClipboardCheck className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-white font-black text-sm sm:text-base truncate">
              Rehearsal — {quiz.title}
            </h2>
            <p className="text-[0.6875rem] font-bold text-slate-400">
              {questions.length} questions · {errorCount} error{errorCount === 1 ? '' : 's'} ·{' '}
              {warningCount} warning{warningCount === 1 ? '' : 's'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowPreflight((v) => !v)}
            className={`px-3 py-2 rounded-xl text-xs font-black transition border ${
              showPreflight
                ? 'bg-amber-400 text-slate-950 border-amber-300'
                : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
            }`}
          >
            Preflight
          </button>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
            aria-label="Close rehearsal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
        {/* Host stage */}
        <div className="flex-1 min-h-0 overflow-y-auto bg-[#46178F] p-4 sm:p-6">
          <div className="max-w-3xl mx-auto w-full space-y-4">
            <div className="flex items-center justify-between text-white">
              <span className="text-xs font-black uppercase tracking-widest text-purple-200">
                Host stage · Question {index + 1} of {Math.max(questions.length, 1)}
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => go(-1)}
                  disabled={index === 0}
                  className="p-2 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-30 text-white transition"
                  aria-label="Previous question"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  onClick={() => go(1)}
                  disabled={index >= questions.length - 1}
                  className="p-2 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-30 text-white transition"
                  aria-label="Next question"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            </div>

            {!question ? (
              <div className="bg-white/10 border border-white/20 rounded-2xl p-8 text-center text-white">
                No questions to rehearse yet.
              </div>
            ) : (
              <>
                <div className="bg-white rounded-2xl p-5 shadow-xl border-b-4 border-slate-300">
                  <div className="flex items-center justify-between gap-3 mb-2">
                    <span className="text-[0.625rem] font-black uppercase tracking-widest text-slate-400">
                      {question.type.replace(/_/g, ' ')}
                      {question.round ? ` · ${question.round}` : ''}
                    </span>
                    <span
                      className={`text-xs font-black font-mono px-2.5 py-1 rounded-lg ${
                        secondsLeft <= 5 ? 'bg-rose-100 text-rose-700 animate-pulse' : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {secondsLeft}s
                    </span>
                  </div>
                  <h3 className="text-lg sm:text-2xl font-black text-slate-900 leading-snug">
                    {question.title || <span className="text-rose-500">(empty question)</span>}
                  </h3>
                  {question.imageUrl && (
                    <img
                      src={question.imageUrl}
                      alt="Question media"
                      className="mt-3 max-h-48 rounded-xl object-contain mx-auto"
                    />
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {question.options.map((opt, i) => (
                    <div
                      key={opt.id}
                      className={`rounded-xl p-3 text-white font-black text-sm flex items-center gap-2 ${
                        OPTION_COLORS[i % OPTION_COLORS.length]
                      } ${revealed && opt.isCorrect ? 'ring-4 ring-emerald-300' : ''} ${
                        revealed && !opt.isCorrect ? 'opacity-50' : ''
                      }`}
                    >
                      <span className="w-6 h-6 rounded-md bg-black/25 flex items-center justify-center text-[0.6875rem] font-mono shrink-0">
                        {String.fromCharCode(65 + i)}
                      </span>
                      <span className="leading-snug">{opt.text || <em className="opacity-70">(empty)</em>}</span>
                      {revealed && opt.isCorrect && <CheckCircle2 className="w-4 h-4 ml-auto shrink-0" />}
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => {
                      setRunning((r) => !r);
                      setRevealed(false);
                    }}
                    className="px-4 py-2.5 rounded-xl bg-white text-[#46178F] font-black text-xs flex items-center gap-2 hover:bg-slate-100 transition"
                  >
                    {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                    {running ? 'Pause timer' : 'Start timer'}
                  </button>
                  <button
                    onClick={() => setRevealed(true)}
                    className="px-4 py-2.5 rounded-xl bg-amber-400 text-slate-950 font-black text-xs flex items-center gap-2 hover:bg-amber-300 transition"
                  >
                    <Eye className="w-4 h-4" />
                    Reveal answer
                  </button>
                  <button
                    onClick={() => {
                      setRevealed(false);
                      setSelected([]);
                      setRunning(false);
                      setSecondsLeft(question.timeLimit ?? 20);
                    }}
                    className="px-4 py-2.5 rounded-xl bg-white/10 text-white font-black text-xs flex items-center gap-2 hover:bg-white/20 transition border border-white/20"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Reset
                  </button>
                </div>

                {revealed && (
                  <div className="rounded-2xl bg-white/10 border border-white/20 p-4 text-white text-sm">
                    <p className="font-black text-amber-300 mb-1 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" /> Correct answer
                    </p>
                    <p className="font-bold">
                      {question.type === 'TYPE_ANSWER'
                        ? (question.acceptableAnswers || []).join(', ') || '(none set)'
                        : question.type === 'SLIDER'
                        ? `≈ ${question.sliderConfig?.correctValue ?? '?'} ± ${question.sliderConfig?.tolerance ?? '?'}`
                        : question.options
                            .filter((o) => o.isCorrect)
                            .map((o) => o.text)
                            .join(', ') || '(none marked)'}
                    </p>
                    {question.explanation && (
                      <p className="mt-2 text-purple-200/90 text-xs leading-relaxed">{question.explanation}</p>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* Simulated phone */}
        <div className="shrink-0 lg:w-[22.5rem] bg-slate-900 border-t lg:border-t-0 lg:border-l border-slate-700 p-4 flex flex-col items-center gap-3 overflow-y-auto">
          <div className="flex items-center gap-2 text-slate-400 text-[0.6875rem] font-black uppercase tracking-widest">
            <Smartphone className="w-4 h-4" /> Player preview
          </div>
          <div className="w-full max-w-[min(85vw,18.75rem)] rounded-[2rem] border-4 border-slate-700 bg-[#381174] shadow-2xl overflow-hidden">
            <div className="h-5 bg-slate-800 flex items-center justify-center">
              <div className="w-16 h-1.5 rounded-full bg-slate-600" />
            </div>
            <div className="p-3 min-h-[min(55dvh,23.75rem)] flex flex-col gap-2">
              <div className="flex items-center justify-between text-[0.5625rem] font-black text-purple-200 uppercase tracking-widest">
                <span>
                  Q{index + 1}/{Math.max(questions.length, 1)}
                </span>
                <span className={secondsLeft <= 5 ? 'text-rose-400' : 'text-amber-300'}>{secondsLeft}s</span>
              </div>
              <div className="bg-white rounded-lg px-2.5 py-2 text-slate-900 text-[0.6875rem] font-black leading-snug line-clamp-3">
                {question?.title || '(empty question)'}
              </div>
              <div className="flex-1 grid grid-cols-2 gap-1.5 content-start">
                {(question?.options || []).map((opt, i) => {
                  const isSel = selected.includes(opt.id);
                  const showCorrect = revealed && opt.isCorrect;
                  const showWrong = revealed && isSel && !opt.isCorrect;
                  return (
                    <button
                      key={opt.id}
                      onClick={() => toggleOption(opt.id)}
                      className={`rounded-lg p-2 text-white text-[0.625rem] font-black leading-tight min-h-[52px] transition ${
                        OPTION_COLORS[i % OPTION_COLORS.length]
                      } ${isSel ? 'ring-2 ring-white brightness-110' : ''} ${
                        showCorrect ? 'ring-4 ring-emerald-300' : ''
                      } ${showWrong ? 'opacity-40 grayscale' : ''}`}
                    >
                      {opt.text || '—'}
                    </button>
                  );
                })}
              </div>
              <div className="text-center text-[0.625rem] font-black text-purple-200">
                {revealed
                  ? isSelectedCorrect
                    ? 'Correct!'
                    : selected.length === 0
                    ? 'No answer selected'
                    : 'Not quite'
                  : selected.length > 0
                  ? 'Answer selected'
                  : 'Tap an answer'}
              </div>
            </div>
          </div>
          <div className="w-full max-w-[min(85vw,18.75rem)] flex items-center justify-center gap-2 text-[0.625rem] font-bold text-slate-500">
            <MonitorPlay className="w-3.5 h-3.5" /> Simulated player — nothing is saved
          </div>
        </div>

        {/* Preflight panel */}
        {showPreflight && (
          <div className="shrink-0 lg:w-[20rem] bg-slate-900 border-t lg:border-t-0 lg:border-l border-slate-700 p-4 overflow-y-auto">
            <h3 className="text-white font-black text-xs uppercase tracking-widest mb-3 flex items-center gap-2">
              <ClipboardCheck className="w-4 h-4 text-amber-300" /> Preflight checklist
            </h3>
            {issues.length === 0 ? (
              <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/30 p-3 text-emerald-300 text-xs font-bold flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                Looks good — no problems detected.
              </div>
            ) : (
              <ul className="space-y-2">
                {issues.map((issue, i) => (
                  <li
                    key={i}
                    className={`rounded-xl p-2.5 text-[0.6875rem] font-bold flex items-start gap-2 border ${
                      issue.level === 'error'
                        ? 'bg-rose-500/10 border-rose-400/30 text-rose-200'
                        : 'bg-amber-500/10 border-amber-400/30 text-amber-200'
                    }`}
                  >
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <button
                      className="text-left hover:underline"
                      onClick={() => issue.questionIndex !== null && setIndex(issue.questionIndex)}
                    >
                      {issue.message}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
