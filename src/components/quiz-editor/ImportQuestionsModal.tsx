import React, { useMemo, useRef, useState } from 'react';
import { Question } from '../../types/quiz';
import {
  AnswerDetectionMode,
  parseQuestionsFromText,
  parseWordQuizFile,
} from '../../utils/wordQuizParser';
import {
  FileUp,
  X,
  Sparkles,
  FileText,
  CheckCircle2,
  AlertCircle,
  Eye,
  ArrowLeft,
  ListChecks,
} from 'lucide-react';

interface ImportQuestionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImport: (result: { title: string; questions: Question[]; rounds: string[]; fileName?: string }) => void;
  modeLabel?: 'create' | 'append';
}

type ParsedResult = { title: string; questions: Question[]; rounds: string[] };
type AnswerStyle = 'auto' | 'single' | 'multi';

const DETECTION_MODES: { value: AnswerDetectionMode; label: string; hint: string }[] = [
  { value: 'auto', label: 'Auto (keys, checkmarks & formatting)', hint: 'Detects Answer:, *, ✓, bold, highlighted, and colored text' },
  { value: 'keys_only', label: 'Explicit keys / checkmarks only', hint: 'Uses Answer: A, Answers: A, C, Answer key:, *, or ✓' },
  { value: 'bold', label: 'Bold options (.docx)', hint: 'Treats bolded option text in Word as correct' },
  { value: 'highlighted', label: 'Highlighted options (.docx)', hint: 'Treats highlighted/background-shaded options as correct' },
  { value: 'colored', label: 'Colored text (.docx)', hint: 'Treats non-black colored option text as correct' },
];

function applyAnswerStyle(questions: Question[], style: AnswerStyle): Question[] {
  if (style === 'auto') return questions;
  return questions.map((q) => {
    if (q.type !== 'MULTI_SELECT' && q.type !== 'MULTIPLE_CHOICE') return q;
    const correct = q.options.filter((o) => o.isCorrect);
    if (style === 'single') {
      const keepId = correct[0]?.id;
      return {
        ...q,
        type: 'MULTIPLE_CHOICE',
        options: q.options.map((o) => ({ ...o, isCorrect: o.id === keepId })),
      };
    }
    return correct.length > 1 ? { ...q, type: 'MULTI_SELECT' } : { ...q, type: 'MULTIPLE_CHOICE' };
  });
}

function questionWarnings(q: Question, index: number): string[] {
  const warnings: string[] = [];
  if (!q.title.trim()) warnings.push(`Question ${index + 1} has no prompt.`);
  if (q.type !== 'BUZZ' && q.options.length < 2) warnings.push(`Question ${index + 1} has fewer than 2 options.`);
  if (q.type !== 'POLL' && q.type !== 'BUZZ' && !q.options.some((o) => o.isCorrect)) {
    warnings.push(`Question ${index + 1} has no correct answer marked.`);
  }
  if (q.options.some((o) => !o.text.trim())) warnings.push(`Question ${index + 1} has an empty option.`);
  return warnings;
}

export const ImportQuestionsModal: React.FC<ImportQuestionsModalProps> = ({
  isOpen,
  onClose,
  onImport,
  modeLabel = 'append',
}) => {
  const [detectionMode, setDetectionMode] = useState<AnswerDetectionMode>('auto');
  const [answerStyle, setAnswerStyle] = useState<AnswerStyle>('auto');
  const [pastedText, setPastedText] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [parsed, setParsed] = useState<(ParsedResult & { fileName?: string }) | null>(null);
  const [reviewConfirmed, setReviewConfirmed] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const styledParsed = useMemo(
    () => (parsed ? { ...parsed, questions: applyAnswerStyle(parsed.questions, answerStyle) } : null),
    [parsed, answerStyle]
  );

  const warnings = useMemo(() => {
    if (!styledParsed) return [];
    return styledParsed.questions.flatMap((q, i) => questionWarnings(q, i));
  }, [styledParsed]);

  if (!isOpen) return null;

  const reset = () => {
    setParsed(null);
    setReviewConfirmed(false);
    setSelectedFile(null);
    setPastedText('');
    setError(null);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setSelectedFile(f);
    setError(null);
    setParsed(null);
    setReviewConfirmed(false);
    e.target.value = '';
  };

  const handleParse = async () => {
    setError(null);
    if (!selectedFile && !pastedText.trim()) {
      setError('Please upload a .docx / .txt file or paste questions below.');
      return;
    }

    setLoading(true);
    try {
      let result: ParsedResult;
      if (selectedFile) {
        if (/\.pdf$/i.test(selectedFile.name)) {
          setError(
            'PDF import is not available in this build. Please export the PDF to .docx or .txt (or paste the text) and try again.'
          );
          return;
        }
        result = await parseWordQuizFile(selectedFile, detectionMode);
      } else {
        result = parseQuestionsFromText(pastedText, detectionMode, 'Imported Quiz');
      }

      if (result.questions.length === 0) {
        setError(
          'No valid questions with multiple-choice options (A, B, C, D) were detected. Check your formatting and try again.'
        );
        return;
      }

      setParsed({ ...result, fileName: selectedFile?.name });
      setReviewConfirmed(false);
    } catch (err) {
      console.error('Import error:', err);
      setError('Could not read the document. Make sure it is a valid .docx or .txt file.');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmImport = () => {
    if (!styledParsed || !reviewConfirmed) return;
    onImport(styledParsed);
    reset();
    onClose();
  };

  const livePreview = !selectedFile && pastedText.trim()
    ? parseQuestionsFromText(pastedText, detectionMode)
    : null;

  // ------------------------------------------------------------------
  // REVIEW STEP
  // ------------------------------------------------------------------
  if (styledParsed) {
    return (
      <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl shadow-2xl max-w-3xl w-full p-6 space-y-4 border border-slate-200 max-h-[92dvh] flex flex-col">
          <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-3 shrink-0">
            <div>
              <div className="flex items-center space-x-2">
                <span className="px-2.5 py-0.5 rounded-full text-[0.6875rem] font-extrabold bg-amber-100 text-amber-800">
                  Review before importing
                </span>
              </div>
              <h2 className="text-xl font-black text-slate-900 mt-1">
                {styledParsed.questions.length} question{styledParsed.questions.length !== 1 ? 's' : ''} detected
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {styledParsed.fileName ? `${styledParsed.fileName} • ` : ''}
                {styledParsed.rounds.length || 1} round{(styledParsed.rounds.length || 1) !== 1 ? 's' : ''} • Check the answer key below.
              </p>
            </div>
            <button
              onClick={() => {
                setParsed(null);
                setReviewConfirmed(false);
              }}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
              title="Back to import options"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          </div>

          {warnings.length > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3 max-h-24 overflow-y-auto shrink-0">
              <div className="flex items-center gap-1.5 text-[0.6875rem] font-black uppercase tracking-wider text-amber-800 mb-1">
                <AlertCircle className="w-3.5 h-3.5" /> {warnings.length} thing{warnings.length !== 1 ? 's' : ''} to check
              </div>
              <ul className="text-[0.6875rem] font-semibold text-amber-800 space-y-0.5 list-disc pl-4">
                {warnings.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex-1 overflow-y-auto space-y-2 pr-1">
            {styledParsed.questions.map((q, i) => (
              <div key={q.id} className="border border-slate-200 rounded-2xl p-3 bg-slate-50/60">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-[0.625rem] font-black text-slate-400 uppercase tracking-wider">
                    Q{i + 1} • {q.round || 'Round 1'} • {q.type.replace('_', ' ')}
                  </span>
                  {q.options.some((o) => o.isCorrect) ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-amber-500" />
                  )}
                </div>
                <p className="text-sm font-bold text-slate-900">{q.title || '(no prompt)'}</p>
                <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {q.options.map((o, oi) => (
                    <div
                      key={o.id}
                      className={`flex items-start gap-1.5 rounded-lg px-2 py-1 text-[0.6875rem] font-semibold ${
                        o.isCorrect ? 'bg-emerald-100 text-emerald-800' : 'bg-white text-slate-600 border border-slate-200'
                      }`}
                    >
                      <span className="font-black shrink-0">{String.fromCharCode(65 + oi)}.</span>
                      <span className="break-words">{o.text || '(empty)'}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="shrink-0 space-y-3 border-t border-slate-100 pt-3">
            <div className="flex flex-wrap items-center gap-2">
              <label className="text-[0.6875rem] font-bold text-slate-700">Answer style:</label>
              {(['auto', 'single', 'multi'] as AnswerStyle[]).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setAnswerStyle(s)}
                  className={`px-2.5 py-1 rounded-lg text-[0.6875rem] font-black border transition ${
                    answerStyle === s
                      ? 'bg-purple-700 text-white border-purple-700'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {s === 'auto' ? 'Keep detected' : s === 'single' ? 'Single answer' : 'Multi-select'}
                </button>
              ))}
            </div>

            <label className="flex items-start gap-2 text-xs font-bold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={reviewConfirmed}
                onChange={(e) => setReviewConfirmed(e.target.checked)}
                className="mt-0.5 rounded text-purple-600"
              />
              <span>I have reviewed the questions and the highlighted correct answers above.</span>
            </label>

            <div className="flex items-center justify-end space-x-2.5">
              <button
                type="button"
                onClick={() => {
                  setParsed(null);
                  setReviewConfirmed(false);
                }}
                className="px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-600 transition"
              >
                Back
              </button>
              <button
                type="button"
                disabled={!reviewConfirmed}
                onClick={handleConfirmImport}
                className="px-5 py-2.5 rounded-xl bg-[#46178F] hover:bg-purple-800 disabled:opacity-40 text-white text-xs font-black flex items-center space-x-1.5 shadow-md transition active:scale-95"
              >
                <ListChecks className="w-4 h-4" />
                <span>
                  {modeLabel === 'create'
                    ? `Create quiz with ${styledParsed.questions.length} questions`
                    : `Add ${styledParsed.questions.length} questions to quiz`}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ------------------------------------------------------------------
  // IMPORT OPTIONS STEP
  // ------------------------------------------------------------------
  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full p-6 space-y-5 border border-slate-200 max-h-[90dvh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-0.5 rounded-full text-[0.6875rem] font-extrabold bg-purple-100 text-purple-700">
                Smart Importer
              </span>
            </div>
            <h2 className="text-xl font-black text-slate-900 mt-1">
              Import Questions (.docx, .txt, or Paste)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Supports rounds, single or multi-select answers, bold/highlighted/colored formatting, and answer keys.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="bg-rose-50 border border-rose-200 rounded-2xl p-3 flex items-start space-x-2 text-xs font-semibold text-rose-700">
            <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1.5">
            Correct Answer Detection Mode
          </label>
          <select
            value={detectionMode}
            onChange={(e) => setDetectionMode(e.target.value as AnswerDetectionMode)}
            className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-purple-500/30"
          >
            {DETECTION_MODES.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
          <p className="text-[0.6875rem] text-slate-400 mt-1">
            {DETECTION_MODES.find((m) => m.value === detectionMode)?.hint}
          </p>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1.5">
            Option 1: Upload Word (.docx) or Text (.txt) File
          </label>
          <div
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-2xl p-4 text-center cursor-pointer transition ${
              selectedFile
                ? 'border-purple-400 bg-purple-50/60'
                : 'border-slate-200 hover:border-purple-300 hover:bg-slate-50'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".docx,.txt"
              className="hidden"
              onChange={handleFileChange}
            />
            {selectedFile ? (
              <div className="flex items-center justify-center space-x-2 text-purple-800">
                <FileText className="w-5 h-5 text-purple-600" />
                <span className="text-xs font-extrabold">{selectedFile.name}</span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedFile(null);
                  }}
                  className="ml-2 px-2 py-0.5 rounded-lg bg-purple-200/70 hover:bg-purple-300 text-[0.6875rem] font-bold"
                >
                  Clear
                </button>
              </div>
            ) : (
              <div className="flex flex-col items-center space-y-1 text-slate-500">
                <FileUp className="w-6 h-6 text-purple-500" />
                <span className="text-xs font-bold text-slate-700">
                  Click to choose a <span className="text-purple-700">.docx</span> or <span className="text-purple-700">.txt</span> file
                </span>
                <span className="text-[0.6875rem] text-slate-400">
                  Bold, highlighted, or colored options in Word are detected automatically
                </span>
              </div>
            )}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-xs font-bold text-slate-700">
              Option 2: Or Paste Questions Directly
            </label>
            {livePreview && livePreview.questions.length > 0 && (
              <span className="text-[0.6875rem] font-bold text-emerald-600 flex items-center space-x-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>
                  Detected {livePreview.questions.length} question{livePreview.questions.length !== 1 ? 's' : ''} in{' '}
                  {livePreview.rounds.length || 1} round{(livePreview.rounds.length || 1) !== 1 ? 's' : ''}
                </span>
              </span>
            )}
          </div>
          <textarea
            rows={7}
            value={pastedText}
            disabled={!!selectedFile}
            onChange={(e) => setPastedText(e.target.value)}
            placeholder={`Title: Science & History Trivia\nRound 1: Space\n1. Which planet is closest to the Sun?\nA) Venus\nB) Mercury *\nC) Mars\nD) Earth\n\n2. Which planets have rings?\nA) Saturn\nB) Uranus\nC) Mars\nAnswers: A, B`}
            className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-purple-500/30 disabled:bg-slate-100 disabled:text-slate-400"
          />
        </div>

        <div className="flex items-center justify-end space-x-2.5 pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-600 transition"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={handleParse}
            className="px-5 py-2.5 rounded-xl bg-[#46178F] hover:bg-purple-800 disabled:opacity-50 text-white text-xs font-black flex items-center space-x-1.5 shadow-md transition active:scale-95"
          >
            {loading ? <Sparkles className="w-4 h-4 animate-pulse" /> : <Eye className="w-4 h-4" />}
            <span>{loading ? 'Parsing...' : 'Review parsed questions'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
