import React, { useState, useRef } from 'react';
import { Quiz, Question, AnswerOption, QuestionType, ShapeType, CardColor } from '../../types/quiz';
import { parseWordQuizFile } from '../../utils/wordQuizParser';
import {
  ArrowLeft, 
  Save, 
  Eye, 
  Plus, 
  Trash2, 
  Copy, 
  ChevronUp, 
  ChevronDown, 
  Image as ImageIcon, 
  Clock, 
  Award, 
  HelpCircle, 
  CheckCircle2, 
  X,
  Upload,
  AlertCircle,
  Music,
  Bell,
  FileUp
} from 'lucide-react';

interface QuizEditorProps {
  quiz: Quiz;
  onSave: (updated: Quiz) => void;
  onCancel: () => void;
  onPreview: (quiz: Quiz) => void;
}

const SHAPE_MAP: Record<number, { color: CardColor; shape: ShapeType }> = {
  0: { color: 'red', shape: 'triangle' },
  1: { color: 'blue', shape: 'diamond' },
  2: { color: 'yellow', shape: 'circle' },
  3: { color: 'green', shape: 'square' },
};

const COLOR_CLASSES: Record<CardColor, { bg: string; text: string; border: string }> = {
  red: { bg: 'bg-red-500', text: 'text-red-500', border: 'border-red-500' },
  blue: { bg: 'bg-blue-600', text: 'text-blue-600', border: 'border-blue-600' },
  yellow: { bg: 'bg-amber-500', text: 'text-amber-500', border: 'border-amber-500' },
  green: { bg: 'bg-emerald-600', text: 'text-emerald-600', border: 'border-emerald-600' },
};

export const QuizEditor: React.FC<QuizEditorProps> = ({
  quiz: initialQuiz,
  onSave,
  onCancel,
  onPreview,
}) => {
  const [quiz, setQuiz] = useState<Quiz>(JSON.parse(JSON.stringify(initialQuiz)));
  const [activeQuestionIndex, setActiveQuestionIndex] = useState(0);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);
  const wordImportRef = useRef<HTMLInputElement>(null);

  const handleImportWordIntoQuiz = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = await parseWordQuizFile(file);
      if (parsed.questions.length === 0) {
        setValidationError('No valid multiple-choice questions found in Word file.');
        return;
      }
      setQuiz((prev) => ({
        ...prev,
        questions: [...prev.questions, ...parsed.questions],
      }));
      setActiveQuestionIndex(quiz.questions.length);
    } catch {
      setValidationError('Failed to parse Word (.docx) file.');
    } finally {
      e.target.value = '';
    }
  };

  const activeQuestion: Question | undefined = quiz.questions[activeQuestionIndex];

  // Helper to update active question
  const updateActiveQuestion = (updates: Partial<Question>) => {
    if (!activeQuestion) return;
    setQuiz((prev) => {
      const questions = [...prev.questions];
      questions[activeQuestionIndex] = {
        ...questions[activeQuestionIndex],
        ...updates,
      };
      return { ...prev, questions };
    });
  };

  // Change question type and adapt options
  const handleTypeChange = (newType: QuestionType) => {
    if (!activeQuestion) return;

    let updatedOptions = [...activeQuestion.options];
    let sliderConfig = activeQuestion.sliderConfig;
    let acceptableAnswers = activeQuestion.acceptableAnswers;

    if (newType === 'TRUE_FALSE') {
      updatedOptions = [
        { id: 'opt-tf-1', text: 'True', isCorrect: true, color: 'blue', shape: 'diamond' },
        { id: 'opt-tf-2', text: 'False', isCorrect: false, color: 'red', shape: 'triangle' },
      ];
    } else if (newType === 'SLIDER') {
      sliderConfig = sliderConfig || { min: 0, max: 100, step: 1, correctValue: 50, tolerance: 5 };
      updatedOptions = [
        { id: 'opt-sl-1', text: String(sliderConfig.correctValue), isCorrect: true, color: 'yellow', shape: 'circle' },
      ];
    } else if (newType === 'TYPE_ANSWER') {
      acceptableAnswers = acceptableAnswers && acceptableAnswers.length > 0 ? acceptableAnswers : [''];
      updatedOptions = [
        { id: 'opt-ta-1', text: acceptableAnswers[0] || 'Answer', isCorrect: true, color: 'green', shape: 'square' },
      ];
    } else if (newType === 'BUZZ') {
      updatedOptions = [
        { id: 'opt-buzz-1', text: activeQuestion.options[0]?.text || '', isCorrect: true, color: 'red', shape: 'circle' },
      ];
    } else if (newType === 'POLL') {
      updatedOptions = [
        { id: 'opt-1', text: 'Option 1', isCorrect: true, color: 'red', shape: 'triangle' },
        { id: 'opt-2', text: 'Option 2', isCorrect: true, color: 'blue', shape: 'diamond' },
        { id: 'opt-3', text: 'Option 3', isCorrect: true, color: 'yellow', shape: 'circle' },
        { id: 'opt-4', text: 'Option 4', isCorrect: true, color: 'green', shape: 'square' },
      ];
    } else if (
      activeQuestion.type === 'TRUE_FALSE' ||
      activeQuestion.type === 'SLIDER' ||
      activeQuestion.type === 'TYPE_ANSWER' ||
      activeQuestion.type === 'BUZZ'
    ) {
      // Revert back to 4 standard options
      updatedOptions = [
        { id: 'opt-1', text: '', isCorrect: true, color: 'red', shape: 'triangle' },
        { id: 'opt-2', text: '', isCorrect: false, color: 'blue', shape: 'diamond' },
        { id: 'opt-3', text: '', isCorrect: false, color: 'yellow', shape: 'circle' },
        { id: 'opt-4', text: '', isCorrect: false, color: 'green', shape: 'square' },
      ];
    }

    updateActiveQuestion({
      type: newType,
      options: updatedOptions,
      sliderConfig,
      acceptableAnswers,
      timeLimit: newType === 'BUZZ' && activeQuestion.timeLimit < 30 ? 60 : activeQuestion.timeLimit,
      points: newType === 'POLL' ? 0 : activeQuestion.points === 0 ? 1000 : activeQuestion.points,
    });
  };

  // Add new question
  const handleAddQuestion = (type: QuestionType = 'MULTIPLE_CHOICE') => {
    const newQ: Question = {
      id: 'q-' + Math.random().toString(36).substring(2, 9),
      title: type === 'BUZZ' ? 'Listen to the instrumental & Buzz first to name the song!' : '',
      type,
      timeLimit: type === 'BUZZ' ? 60 : 20,
      points: 1000,
      options:
        type === 'TRUE_FALSE'
          ? [
              { id: 'opt-tf-1', text: 'True', isCorrect: true, color: 'blue', shape: 'diamond' },
              { id: 'opt-tf-2', text: 'False', isCorrect: false, color: 'red', shape: 'triangle' },
            ]
          : type === 'BUZZ'
          ? [{ id: 'opt-buzz-1', text: '', isCorrect: true, color: 'red', shape: 'circle' }]
          : [
              { id: 'opt-1', text: '', isCorrect: true, color: 'red', shape: 'triangle' },
              { id: 'opt-2', text: '', isCorrect: false, color: 'blue', shape: 'diamond' },
              { id: 'opt-3', text: '', isCorrect: false, color: 'yellow', shape: 'circle' },
              { id: 'opt-4', text: '', isCorrect: false, color: 'green', shape: 'square' },
            ],
    };

    setQuiz((prev) => ({
      ...prev,
      questions: [...prev.questions, newQ],
    }));
    setActiveQuestionIndex(quiz.questions.length);
  };

  // Duplicate current question
  const handleDuplicateQuestion = () => {
    if (!activeQuestion) return;
    const clone: Question = {
      ...JSON.parse(JSON.stringify(activeQuestion)),
      id: 'q-' + Math.random().toString(36).substring(2, 9),
      title: `${activeQuestion.title} (Copy)`,
    };

    setQuiz((prev) => {
      const questions = [...prev.questions];
      questions.splice(activeQuestionIndex + 1, 0, clone);
      return { ...prev, questions };
    });
    setActiveQuestionIndex(activeQuestionIndex + 1);
  };

  // Delete current question
  const handleDeleteQuestion = (indexToDelete: number) => {
    if (quiz.questions.length <= 1) {
      setValidationError('A quiz must have at least one question.');
      return;
    }
    setQuiz((prev) => {
      const questions = prev.questions.filter((_, i) => i !== indexToDelete);
      return { ...prev, questions };
    });
    if (activeQuestionIndex >= quiz.questions.length - 1) {
      setActiveQuestionIndex(Math.max(0, quiz.questions.length - 2));
    }
  };

  // Reorder question
  const handleMoveQuestion = (fromIndex: number, toIndex: number) => {
    if (toIndex < 0 || toIndex >= quiz.questions.length) return;
    setQuiz((prev) => {
      const questions = [...prev.questions];
      const [moved] = questions.splice(fromIndex, 1);
      questions.splice(toIndex, 0, moved);
      return { ...prev, questions };
    });
    setActiveQuestionIndex(toIndex);
  };

  // Update option
  const handleUpdateOption = (optIndex: number, text: string) => {
    if (!activeQuestion) return;
    const options = [...activeQuestion.options];
    options[optIndex] = { ...options[optIndex], text };
    updateActiveQuestion({ options });
  };

  // Toggle correctness
  const handleToggleCorrect = (optIndex: number) => {
    if (!activeQuestion) return;
    const isMulti = activeQuestion.type === 'MULTI_SELECT';

    const options = activeQuestion.options.map((opt, i) => {
      if (isMulti) {
        return i === optIndex ? { ...opt, isCorrect: !opt.isCorrect } : opt;
      } else {
        return { ...opt, isCorrect: i === optIndex };
      }
    });

    updateActiveQuestion({ options });
  };

  // Add option to question
  const handleAddOption = () => {
    if (!activeQuestion || activeQuestion.options.length >= 6) return;
    const newIdx = activeQuestion.options.length;
    const meta = SHAPE_MAP[newIdx % 4] || { color: 'green', shape: 'square' };
    const newOpt: AnswerOption = {
      id: 'opt-' + Math.random().toString(36).substring(2, 9),
      text: '',
      isCorrect: false,
      color: meta.color,
      shape: meta.shape,
    };
    updateActiveQuestion({ options: [...activeQuestion.options, newOpt] });
  };

  // Delete option from question
  const handleDeleteOption = (optIndex: number) => {
    if (!activeQuestion || activeQuestion.options.length <= 2) return;
    const options = activeQuestion.options.filter((_, i) => i !== optIndex);
    updateActiveQuestion({ options });
  };

  // Image Upload handler (converts to base64 Data URL)
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>, target: 'question' | 'cover') => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      setValidationError('Image size must be under 2MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      if (target === 'question') {
        updateActiveQuestion({ imageUrl: dataUrl });
      } else {
        setQuiz((prev) => ({ ...prev, coverImage: dataUrl }));
      }
    };
    reader.readAsDataURL(file);
  };

  // Validate and save
  const handleSaveQuiz = () => {
    setValidationError(null);

    if (!quiz.title.trim()) {
      setValidationError('Quiz title cannot be empty.');
      return;
    }

    for (let i = 0; i < quiz.questions.length; i++) {
      const q = quiz.questions[i];
      if (!q.title.trim()) {
        setValidationError(`Question #${i + 1} prompt cannot be empty.`);
        setActiveQuestionIndex(i);
        return;
      }
      if (q.type === 'TYPE_ANSWER') {
        const hasAcceptable = (q.acceptableAnswers && q.acceptableAnswers.some((a) => a.trim())) ||
          (q.options && q.options.some((o) => o.text.trim()));
        if (!hasAcceptable) {
          setValidationError(`Question #${i + 1} must have at least one acceptable answer specified.`);
          setActiveQuestionIndex(i);
          return;
        }
      } else if (q.type === 'SLIDER') {
        if (!q.sliderConfig) {
          setValidationError(`Question #${i + 1} slider configuration is missing.`);
          setActiveQuestionIndex(i);
          return;
        }
      } else if (q.type === 'BUZZ') {
        // Music / Instrumental Buzz does not require multiple options (song title is optional)
      } else {
        const hasCorrect = q.type === 'POLL' ? true : q.options.some((o) => o.isCorrect);
        if (!hasCorrect) {
          setValidationError(`Question #${i + 1} must have at least one correct answer selected.`);
          setActiveQuestionIndex(i);
          return;
        }
        const emptyOption = q.options.some((o) => !o.text.trim());
        if (emptyOption) {
          setValidationError(`All answer options for Question #${i + 1} must have text.`);
          setActiveQuestionIndex(i);
          return;
        }
      }
    }

    onSave(quiz);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2500);
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col">
      {/* Top Authoring Header */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-6 py-3 flex items-center justify-between shadow-xs">
        <div className="flex items-center space-x-3 flex-1 min-w-0 mr-4">
          <button
            onClick={onCancel}
            className="p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition shrink-0"
            title="Return to Dashboard"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <div className="flex-1 min-w-0">
            <input
              type="text"
              value={quiz.title}
              onChange={(e) => setQuiz((prev) => ({ ...prev, title: e.target.value }))}
              placeholder="Enter Quiz Title..."
              maxLength={120}
              className="text-lg font-extrabold text-slate-900 bg-transparent border-b border-transparent hover:border-slate-300 focus:border-brand-500 focus:outline-none w-full px-1 py-0.5 transition"
            />
            <div className="flex items-center space-x-2 text-xs text-slate-500 mt-0.5">
              <input
                type="text"
                value={quiz.category}
                onChange={(e) => setQuiz((prev) => ({ ...prev, category: e.target.value }))}
                placeholder="Category (e.g. Science)"
                className="bg-slate-100 px-2 py-0.5 rounded font-semibold text-slate-700 hover:bg-slate-200 focus:bg-white focus:ring-1 focus:ring-brand-500 text-xs transition"
              />
              <span>•</span>
              <span>{quiz.questions.length} questions</span>
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center space-x-2 shrink-0">
          <button
            onClick={() => wordImportRef.current?.click()}
            className="px-3 py-2 border border-purple-200 bg-purple-50 hover:bg-purple-100 text-purple-800 text-xs font-bold rounded-xl transition flex items-center space-x-1.5 active:scale-95"
            title="Import questions & rounds from a .docx Word file"
          >
            <FileUp className="w-4 h-4 text-purple-600" />
            <span className="hidden md:inline">Import Word</span>
          </button>
          <input
            ref={wordImportRef}
            type="file"
            accept=".docx"
            className="hidden"
            onChange={handleImportWordIntoQuiz}
          />

          <button
            onClick={() => onPreview(quiz)}
            className="px-3.5 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold rounded-xl transition flex items-center space-x-1.5 active:scale-95"
          >
            <Eye className="w-4 h-4 text-slate-500" />
            <span className="hidden sm:inline">Preview Mode</span>
          </button>

          <button
            onClick={handleSaveQuiz}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 shadow-sm active:scale-95 ${
              saveSuccess
                ? 'bg-emerald-600 text-white'
                : 'bg-brand-600 hover:bg-brand-700 text-white shadow-brand-500/20'
            }`}
          >
            {saveSuccess ? (
              <>
                <CheckCircle2 className="w-4 h-4" />
                <span>Saved!</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>Save Changes</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* Validation Banner */}
      {validationError && (
        <div className="bg-rose-50 border-b border-rose-200 px-6 py-2.5 text-xs font-semibold text-rose-700 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
            <span>{validationError}</span>
          </div>
          <button onClick={() => setValidationError(null)} className="text-rose-500 hover:text-rose-800">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Two-Pane Workspace */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Pane: Question List Sidebar */}
        <aside className="w-64 sm:w-72 bg-white border-r border-slate-200 flex flex-col shrink-0">
          <div className="p-3 border-b border-slate-100 flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Questions ({quiz.questions.length})
            </span>
            <button
              onClick={() => handleAddQuestion('MULTIPLE_CHOICE')}
              className="p-1.5 rounded-lg bg-brand-50 hover:bg-brand-100 text-brand-700 text-xs font-bold flex items-center space-x-1 transition"
              title="Add Multiple Choice Question"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
          </div>

          {/* Question List Items */}
          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {quiz.questions.map((q, idx) => {
              const isActive = idx === activeQuestionIndex;
              return (
                <div
                  key={q.id}
                  onClick={() => setActiveQuestionIndex(idx)}
                  className={`p-3 rounded-xl border text-left cursor-pointer transition relative group ${
                    isActive
                      ? 'bg-brand-50/70 border-brand-500 shadow-xs'
                      : 'bg-white hover:bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5 gap-1">
                    <span className="text-xs font-extrabold text-slate-400">
                      #{idx + 1}
                    </span>
                    <div className="flex items-center gap-1">
                      {q.round && (
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-purple-100 text-purple-700 truncate max-w-[90px]">
                          {q.round}
                        </span>
                      )}
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 uppercase">
                        {q.type.replace('_', ' ')}
                      </span>
                    </div>
                  </div>

                  <p className="text-xs font-bold text-slate-800 line-clamp-2">
                    {q.title || 'Untitled question...'}
                  </p>

                  <div className="mt-2 flex items-center space-x-3 text-[10px] text-slate-400">
                    <span className="flex items-center space-x-1">
                      <Clock className="w-3 h-3" />
                      <span>{q.timeLimit}s</span>
                    </span>
                    <span className="flex items-center space-x-1">
                      <Award className="w-3 h-3" />
                      <span>{q.points} pts</span>
                    </span>
                  </div>

                  {/* Move Up/Down Controls on hover */}
                  <div className="absolute right-2 top-2 hidden group-hover:flex items-center space-x-0.5 bg-white/95 rounded-md border border-slate-200 shadow-xs p-0.5">
                    <button
                      onClick={(e) => { e.stopPropagation(); handleMoveQuestion(idx, idx - 1); }}
                      disabled={idx === 0}
                      className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-20"
                      title="Move up"
                    >
                      <ChevronUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); handleMoveQuestion(idx, idx + 1); }}
                      disabled={idx === quiz.questions.length - 1}
                      className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-20"
                      title="Move down"
                    >
                      <ChevronDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Quick Add Buttons Footer */}
          <div className="p-3 border-t border-slate-100 grid grid-cols-2 gap-2 bg-slate-50">
            <button
              onClick={() => handleAddQuestion('MULTIPLE_CHOICE')}
              className="py-1.5 px-2 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 text-center"
            >
              + Quiz (4)
            </button>
            <button
              onClick={() => handleAddQuestion('TRUE_FALSE')}
              className="py-1.5 px-2 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 text-center"
            >
              + True/False
            </button>
            <button
              onClick={() => handleAddQuestion('BUZZ')}
              className="col-span-2 py-1.5 px-2 bg-amber-50 hover:bg-amber-100 border border-amber-300 rounded-lg text-xs font-bold text-amber-800 text-center flex items-center justify-center space-x-1.5"
            >
              <Music className="w-3.5 h-3.5" />
              <span>+ Music Buzz Round</span>
            </button>
          </div>
        </aside>

        {/* Right Pane: Active Question Editor */}
        {activeQuestion ? (
          <main className="flex-1 overflow-y-auto p-6 max-w-4xl mx-auto space-y-6">
            {/* Question Header & Prompt Input */}
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div className="flex items-center space-x-2">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                    Question #{activeQuestionIndex + 1}
                  </span>
                  <input
                    type="text"
                    value={activeQuestion.round || ''}
                    onChange={(e) => updateActiveQuestion({ round: e.target.value })}
                    placeholder="Round (e.g. Round 1)"
                    className="px-2.5 py-1 bg-purple-50 border border-purple-200 rounded-lg text-xs font-bold text-purple-800 placeholder:text-purple-300 focus:outline-none focus:ring-2 focus:ring-purple-400/40 w-36"
                  />
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    onClick={handleDuplicateQuestion}
                    className="p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition text-xs font-semibold flex items-center space-x-1"
                    title="Duplicate Question"
                  >
                    <Copy className="w-4 h-4" />
                    <span>Duplicate</span>
                  </button>

                  <button
                    onClick={() => handleDeleteQuestion(activeQuestionIndex)}
                    className="p-2 rounded-xl text-rose-500 hover:text-rose-700 hover:bg-rose-50 transition text-xs font-semibold flex items-center space-x-1"
                    title="Delete Question"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>

              {/* Question Title / Prompt */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center justify-between">
                  <span>Question Prompt</span>
                  <span className="text-[11px] text-slate-400 font-normal">
                    {activeQuestion.title.length}/120 characters
                  </span>
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={activeQuestion.title}
                  onChange={(e) => updateActiveQuestion({ title: e.target.value })}
                  placeholder="e.g. Which planet is closest to the Sun?"
                  className="w-full text-base sm:text-lg font-bold px-4 py-3 rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition shadow-xs"
                />
              </div>

              {/* Question Configuration Bar */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                {/* Question Type */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Type</label>
                  <select
                    value={activeQuestion.type}
                    onChange={(e) => handleTypeChange(e.target.value as QuestionType)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  >
                    <option value="MULTIPLE_CHOICE">Multiple Choice</option>
                    <option value="TRUE_FALSE">True or False</option>
                    <option value="MULTI_SELECT">Multi-Select (Checkboxes)</option>
                    <option value="IMAGE_CHOICE">Image Question</option>
                    <option value="TYPE_ANSWER">Type Answer (Short Text)</option>
                    <option value="PUZZLE">Puzzle (Order Items)</option>
                    <option value="SLIDER">Slider (Numeric Range)</option>
                    <option value="POLL">Poll (Survey - No Points)</option>
                    <option value="BUZZ">Music / Instrumental Buzz (First to Buzz)</option>
                  </select>
                </div>

                {/* Time Limit */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Time Limit</label>
                  <select
                    value={activeQuestion.timeLimit}
                    onChange={(e) => updateActiveQuestion({ timeLimit: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  >
                    <option value={5}>5 seconds</option>
                    <option value={10}>10 seconds</option>
                    <option value={20}>20 seconds (Standard)</option>
                    <option value={30}>30 seconds</option>
                    <option value={60}>60 seconds (1 min)</option>
                    <option value={90}>90 seconds</option>
                    <option value={120}>120 seconds (2 min)</option>
                  </select>
                </div>

                {/* Points */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Points</label>
                  <select
                    value={activeQuestion.points}
                    onChange={(e) => updateActiveQuestion({ points: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  >
                    <option value={1000}>Standard (1,000 pts)</option>
                    <option value={2000}>Double Points (2,000 pts)</option>
                    <option value={0}>No Points (0 pts)</option>
                  </select>
                </div>
              </div>

              {/* Question Media / Image Upload */}
              <div className="pt-2">
                <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center justify-between">
                  <span>Question Image (Optional)</span>
                  {activeQuestion.imageUrl && (
                    <button
                      onClick={() => updateActiveQuestion({ imageUrl: undefined })}
                      className="text-xs text-rose-500 hover:text-rose-700 font-semibold"
                    >
                      Remove Image
                    </button>
                  )}
                </label>

                {activeQuestion.imageUrl ? (
                  <div className="relative rounded-2xl overflow-hidden border border-slate-200 h-48 bg-slate-50 flex items-center justify-center">
                    <img
                      src={activeQuestion.imageUrl}
                      alt="Question Prompt"
                      className="w-full h-full object-contain"
                    />
                  </div>
                ) : (
                  <div className="flex items-center space-x-3">
                    <input
                      type="text"
                      placeholder="Paste image URL (https://...)"
                      value={activeQuestion.imageUrl || ''}
                      onChange={(e) => updateActiveQuestion({ imageUrl: e.target.value })}
                      className="flex-1 px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                    />
                    <span className="text-xs text-slate-400">or</span>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-3 py-2 border border-slate-200 hover:bg-slate-50 rounded-xl text-xs font-semibold text-slate-700 flex items-center space-x-1.5"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload File</span>
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleImageUpload(e, 'question')}
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Answer Options / Question-Type Specific Config */}
            {activeQuestion.type === 'BUZZ' ? (
              <div className="bg-gradient-to-br from-purple-50 to-amber-50 p-6 rounded-3xl border-2 border-purple-200 shadow-xs space-y-4">
                <div className="flex items-start space-x-3">
                  <div className="w-11 h-11 rounded-2xl bg-[#46178F] text-amber-300 flex items-center justify-center shrink-0 shadow-sm">
                    <Bell className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900">
                      Music / Instrumental Recognition Buzz Mode
                    </h3>
                    <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                      Play your instrumental or music clip live during this round (in-game timer music is automatically muted). Participants see a giant <strong>BUZZ IN</strong> button, and the host sees the exact buzz order (#1, #2, #3...) to ask whoever buzzed first and award points live!
                    </p>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Song Title / Answer Reveal (Optional — shown after round ends)
                  </label>
                  <input
                    type="text"
                    value={activeQuestion.acceptableAnswers?.[0] || activeQuestion.options[0]?.text || ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      updateActiveQuestion({
                        acceptableAnswers: val ? [val] : [],
                        options: [{ id: 'opt-buzz-1', text: val, isCorrect: true, color: 'red', shape: 'circle' }],
                      });
                    }}
                    placeholder="e.g. Beethoven - Fur Elise, or Bollywood Classic..."
                    className="w-full px-4 py-2.5 bg-white rounded-xl border border-purple-200 text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-500/30"
                  />
                </div>
              </div>
            ) : (
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900">Answer Options</h3>
                  <p className="text-xs text-slate-500">
                    {activeQuestion.type === 'MULTI_SELECT'
                      ? 'Select all options that are correct (participants must select all).'
                      : activeQuestion.type === 'PUZZLE'
                      ? 'Enter the items in their correct chronological/logical order from 1 to 4.'
                      : 'Mark the single correct option using the check indicator.'}
                  </p>
                </div>

                {activeQuestion.type !== 'TRUE_FALSE' && activeQuestion.options.length < 6 && (
                  <button
                    onClick={handleAddOption}
                    className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold transition flex items-center space-x-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Option</span>
                  </button>
                )}
              </div>

              {/* Answer Tiles Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {activeQuestion.options.map((opt, optIdx) => {
                  const colorMeta = COLOR_CLASSES[opt.color] || COLOR_CLASSES.red;
                  return (
                    <div
                      key={opt.id}
                      className={`relative rounded-2xl border-2 transition p-3.5 flex items-center space-x-3 ${
                        opt.isCorrect
                          ? 'border-emerald-500 bg-emerald-50/30'
                          : 'border-slate-200 bg-slate-50/50 hover:border-slate-300'
                      }`}
                    >
                      {/* Shape & Color Indicator */}
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center text-white shrink-0 shadow-xs ${colorMeta.bg}`}
                      >
                        {opt.shape === 'triangle' && <span className="text-xs">▲</span>}
                        {opt.shape === 'diamond' && <span className="text-xs">◆</span>}
                        {opt.shape === 'circle' && <span className="text-xs">●</span>}
                        {opt.shape === 'square' && <span className="text-xs">■</span>}
                      </div>

                      {/* Text Input */}
                      <input
                        type="text"
                        maxLength={75}
                        value={opt.text}
                        disabled={activeQuestion.type === 'TRUE_FALSE'}
                        onChange={(e) => handleUpdateOption(optIdx, e.target.value)}
                        placeholder={`Option ${optIdx + 1} text...`}
                        className="flex-1 bg-transparent text-sm font-bold text-slate-900 focus:outline-none placeholder:text-slate-400"
                      />

                      {/* Correctness Toggle Button */}
                      <button
                        type="button"
                        onClick={() => handleToggleCorrect(optIdx)}
                        title={opt.isCorrect ? 'Marked Correct' : 'Click to mark as correct'}
                        className={`w-7 h-7 rounded-full flex items-center justify-center transition shrink-0 ${
                          opt.isCorrect
                            ? 'bg-emerald-500 text-white shadow-sm ring-2 ring-emerald-200'
                            : 'bg-slate-200 text-slate-400 hover:bg-slate-300'
                        }`}
                      >
                        <CheckCircle2 className="w-4 h-4 fill-current text-white" />
                      </button>

                      {/* Delete Option (if > 2) */}
                      {activeQuestion.type !== 'TRUE_FALSE' && activeQuestion.options.length > 2 && (
                        <button
                          type="button"
                          onClick={() => handleDeleteOption(optIdx)}
                          className="text-slate-300 hover:text-rose-500 transition p-1"
                          title="Remove this option"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
            )}

            {/* Explanation Note Section */}
            <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Answer Explanation & Learning Note (Optional)
              </label>
              <textarea
                rows={2}
                value={activeQuestion.explanation || ''}
                onChange={(e) => updateActiveQuestion({ explanation: e.target.value })}
                placeholder="Shown to participants after answers are revealed to provide educational context..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              />
            </div>
          </main>
        ) : null}
      </div>
    </div>
  );
};
