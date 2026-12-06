import React, { useState, useRef } from 'react';
import { Question } from '../../types/quiz';
import {
  AnswerDetectionMode,
  parseQuestionsFromText,
  parseWordQuizFile,
} from '../../utils/wordQuizParser';
import { FileUp, X, Sparkles, FileText, CheckCircle2, AlertCircle } from 'lucide-react';

interface ImportQuestionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImport: (result: { title: string; questions: Question[]; rounds: string[]; fileName?: string }) => void;
  modeLabel?: 'create' | 'append';
}

const DETECTION_MODES: { value: AnswerDetectionMode; label: string; hint: string }[] = [
  { value: 'auto', label: 'Auto (keys, checkmarks & formatting)', hint: 'Detects Answer:, *, ✓, bold, highlighted, and colored text' },
  { value: 'keys_only', label: 'Explicit keys / checkmarks only', hint: 'Uses Answer: A, Answers: A, C, Answer key:, *, or ✓' },
  { value: 'bold', label: 'Bold options (.docx)', hint: 'Treats bolded option text in Word as correct' },
  { value: 'highlighted', label: 'Highlighted options (.docx)', hint: 'Treats highlighted/background-shaded options as correct' },
  { value: 'colored', label: 'Colored text (.docx)', hint: 'Treats non-black colored option text as correct' },
];

export const ImportQuestionsModal: React.FC<ImportQuestionsModalProps> = ({
  isOpen,
  onClose,
  onImport,
  modeLabel = 'append',
}) => {
  const [detectionMode, setDetectionMode] = useState<AnswerDetectionMode>('auto');
  const [pastedText, setPastedText] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setSelectedFile(f);
    setError(null);
    e.target.value = '';
  };

  const handleRunImport = async () => {
    setError(null);
    if (!selectedFile && !pastedText.trim()) {
      setError('Please upload a .docx / .txt file or paste questions below.');
      return;
    }

    setLoading(true);
    try {
      let parsed: { title: string; questions: Question[]; rounds: string[] };
      if (selectedFile) {
        parsed = await parseWordQuizFile(selectedFile, detectionMode);
      } else {
        parsed = parseQuestionsFromText(pastedText, detectionMode, 'Imported Quiz');
      }

      if (parsed.questions.length === 0) {
        setError(
          'No valid questions with multiple-choice options (A, B, C, D) were detected. Check your formatting and try again.'
        );
        return;
      }

      onImport({
        ...parsed,
        fileName: selectedFile?.name,
      });
      setSelectedFile(null);
      setPastedText('');
      onClose();
    } catch (err) {
      console.error('Import error:', err);
      setError('Could not read the document. Make sure it is a valid .docx or .txt file.');
    } finally {
      setLoading(false);
    }
  };

  const livePreview = !selectedFile && pastedText.trim()
    ? parseQuestionsFromText(pastedText, detectionMode)
    : null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full p-6 space-y-5 border border-slate-200 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-purple-100 text-purple-700">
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

        {/* Error banner */}
        {error && (
          <div className="bg-rose-50 border border-rose-200 rounded-2xl p-3 flex items-start space-x-2 text-xs font-semibold text-rose-700">
            <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Answer Detection Mode */}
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
          <p className="text-[11px] text-slate-400 mt-1">
            {DETECTION_MODES.find((m) => m.value === detectionMode)?.hint}
          </p>
        </div>

        {/* File Upload Drop Box */}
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
                  className="ml-2 px-2 py-0.5 rounded-lg bg-purple-200/70 hover:bg-purple-300 text-[11px] font-bold"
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
                <span className="text-[11px] text-slate-400">
                  Bold, highlighted, or colored options in Word are detected automatically
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Paste Text Area */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-xs font-bold text-slate-700">
              Option 2: Or Paste Questions Directly
            </label>
            {livePreview && livePreview.questions.length > 0 && (
              <span className="text-[11px] font-bold text-emerald-600 flex items-center space-x-1">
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

        {/* Footer Actions */}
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
            onClick={handleRunImport}
            className="px-5 py-2.5 rounded-xl bg-[#46178F] hover:bg-purple-800 disabled:opacity-50 text-white text-xs font-black flex items-center space-x-1.5 shadow-md transition active:scale-95"
          >
            <Sparkles className="w-4 h-4" />
            <span>
              {loading
                ? 'Parsing...'
                : modeLabel === 'create'
                ? 'Create Quiz from Import'
                : 'Add Questions to Quiz'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
