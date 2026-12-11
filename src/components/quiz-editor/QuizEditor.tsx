import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Quiz, Question, AnswerOption, QuestionType, ShapeType, CardColor } from '../../types/quiz';
import { ImportQuestionsModal } from './ImportQuestionsModal';
import {
  saveRecoveryDraft,
  removeRecoveryDraft,
  resizeImageFile,
  readAudioFile,
  pushDraftToServer,
  fetchServerDraft,
  ServerDraftSummary,
} from '../../utils/recoveryDrafts';
import {
  ArrowLeft,
  Save,
  Eye,
  Plus,
  Trash2,
  Copy,
  ChevronUp,
  ChevronDown,
  Clock,
  Award,
  CheckCircle2,
  X,
  Upload,
  AlertCircle,
  Music,
  Bell,
  FileUp,
  Undo2,
  Redo2,
  Settings,
  Layers,
  ListChecks,
  Volume2,
  Lock,
  CopyPlus,
  GripVertical,
  Percent,
} from 'lucide-react';

interface QuizEditorProps {
  quiz: Quiz;
  onSave: (updated: Quiz) => void;
  onSaveAsCopy?: (copy: Quiz) => void;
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

const TIME_PRESETS = [5, 10, 15, 20, 30, 35, 40, 45, 60, 90, 120];

export const QuizEditor: React.FC<QuizEditorProps> = ({
  quiz: initialQuiz,
  onSave,
  onSaveAsCopy,
  onCancel,
  onPreview,
}) => {
  const [quiz, setQuiz] = useState<Quiz>(() => JSON.parse(JSON.stringify(initialQuiz)));
  const [lastSavedJson, setLastSavedJson] = useState<string>(() => JSON.stringify(initialQuiz));
  const [past, setPast] = useState<Quiz[]>([]);
  const [future, setFuture] = useState<Quiz[]>([]);

  const [activeQuestionIndex, setActiveQuestionIndex] = useState(0);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Server-side draft sync (versioned so two tabs cannot silently overwrite)
  const serverVersionRef = useRef<number | null>(null);
  const [draftSync, setDraftSync] = useState<'idle' | 'saving' | 'saved' | 'offline' | 'conflict'>('idle');
  const [draftConflict, setDraftConflict] = useState<{ summary: ServerDraftSummary; quiz?: Quiz } | null>(null);

  // Studio panels & modals
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [showQuizSettings, setShowQuizSettings] = useState(false);
  const [showBulkEdit, setShowBulkEdit] = useState(false);
  const [organizeRounds, setOrganizeRounds] = useState(false);
  const [selectedQuestionIds, setSelectedQuestionIds] = useState<string[]>([]);
  const [moveTargetRound, setMoveTargetRound] = useState<string>('Round 1');
  const [newRoundNameInput, setNewRoundNameInput] = useState<string>('');
  const [showUnsavedPrompt, setShowUnsavedPrompt] = useState(false);

  // Pointer drag-and-drop reordering state
  const [drag, setDrag] = useState<{
    id: string;
    fromIndex: number;
    x: number;
    y: number;
    overIndex: number | null;
    overRound: string | null;
    moved: boolean;
  } | null>(null);
  const dragRef = useRef<typeof drag>(null);
  const suppressClickRef = useRef(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const questionAudioInputRef = useRef<HTMLInputElement>(null);
  const bgMusicInputRef = useRef<HTMLInputElement>(null);

  const isDirty = useMemo(() => JSON.stringify(quiz) !== lastSavedJson, [quiz, lastSavedJson]);

  // History-aware quiz state updater
  const commitQuizChange = (updater: (prev: Quiz) => Quiz) => {
    setQuiz((prev) => {
      const next = updater(prev);
      if (JSON.stringify(next) === JSON.stringify(prev)) return prev;
      setPast((p) => [...p.slice(-29), prev]);
      setFuture([]);
      return next;
    });
  };

  const handleUndo = () => {
    if (past.length === 0) return;
    const previous = past[past.length - 1];
    setPast((p) => p.slice(0, -1));
    setFuture((f) => [quiz, ...f]);
    setQuiz(previous);
    if (activeQuestionIndex >= previous.questions.length) {
      setActiveQuestionIndex(Math.max(0, previous.questions.length - 1));
    }
  };

  const handleRedo = () => {
    if (future.length === 0) return;
    const next = future[0];
    setFuture((f) => f.slice(1));
    setPast((p) => [...p, quiz]);
    setQuiz(next);
    if (activeQuestionIndex >= next.questions.length) {
      setActiveQuestionIndex(Math.max(0, next.questions.length - 1));
    }
  };

  // Keyboard shortcuts for Undo / Redo
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const isCtrl = e.ctrlKey || e.metaKey;
      if (!isCtrl) return;
      if (e.key.toLowerCase() === 'z' && !e.shiftKey) {
        if (past.length > 0) {
          e.preventDefault();
          handleUndo();
        }
      } else if (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey)) {
        if (future.length > 0) {
          e.preventDefault();
          handleRedo();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  // Auto-save private recovery draft while dirty
  useEffect(() => {
    if (!isDirty) return;
    const timer = setTimeout(() => {
      saveRecoveryDraft(quiz);
    }, 800);
    return () => clearTimeout(timer);
  }, [quiz, isDirty]);

  // Learn the current server draft version once, so the first push does not conflict.
  useEffect(() => {
    let cancelled = false;
    fetchServerDraft(quiz.id).then((d) => {
      if (!cancelled && d && typeof d.version === 'number') {
        serverVersionRef.current = d.version;
      }
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quiz.id]);

  // Also mirror the draft to the server (versioned, conflict-aware).
  useEffect(() => {
    if (!isDirty) return;
    const timer = setTimeout(() => {
      setDraftSync('saving');
      pushDraftToServer(quiz, serverVersionRef.current).then((res) => {
        if (res.ok) {
          serverVersionRef.current = res.draft.version;
          setDraftSync('saved');
        } else if ('conflict' in res) {
          setDraftSync('conflict');
          setDraftConflict({ summary: res.conflict, quiz: res.quiz });
        } else {
          setDraftSync('offline');
        }
      });
    }, 1200);
    return () => clearTimeout(timer);
  }, [quiz, isDirty]);

  const handleKeepMyDraft = () => {
    if (!draftConflict) return;
    const version = draftConflict.summary.version;
    setDraftConflict(null);
    setDraftSync('saving');
    pushDraftToServer(quiz, version).then((res) => {
      if (res.ok) {
        serverVersionRef.current = res.draft.version;
        setDraftSync('saved');
      } else {
        setDraftSync('offline');
      }
    });
  };

  const handleLoadOtherDraft = () => {
    if (!draftConflict?.quiz) return;
    const other = JSON.parse(JSON.stringify(draftConflict.quiz)) as Quiz;
    setQuiz(other);
    setLastSavedJson(JSON.stringify(other));
    serverVersionRef.current = draftConflict.summary.version;
    setDraftConflict(null);
    setDraftSync('saved');
    setActiveQuestionIndex(0);
  };

  const activeQuestion: Question | undefined = quiz.questions[activeQuestionIndex];
  const activeRoundName = activeQuestion?.round?.trim() || 'Round 1';

  // Unique rounds in order of appearance
  const roundsList = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    quiz.questions.forEach((q) => {
      const r = q.round?.trim() || 'Round 1';
      if (!seen.has(r)) {
        seen.add(r);
        list.push(r);
      }
    });
    return list.length > 0 ? list : ['Round 1'];
  }, [quiz.questions]);

  // Helper to update active question
  const updateActiveQuestion = (updates: Partial<Question>) => {
    if (!activeQuestion) return;
    commitQuizChange((prev) => {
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
  const handleAddQuestion = (type: QuestionType = 'MULTIPLE_CHOICE', roundOverride?: string) => {
    const targetRound = roundOverride || activeQuestion?.round || 'Round 1';
    const newQ: Question = {
      id: 'q-' + Math.random().toString(36).substring(2, 9),
      title: type === 'BUZZ' ? 'Listen to the instrumental & Buzz first to name the song!' : '',
      round: targetRound,
      type,
      timeLimit: type === 'BUZZ' ? 60 : 20,
      points: type === 'POLL' ? 0 : 1000,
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

    commitQuizChange((prev) => ({
      ...prev,
      questions: [...prev.questions, newQ],
    }));
    setActiveQuestionIndex(quiz.questions.length);
  };

  const handleAddRound = () => {
    const nextNum = roundsList.length + 1;
    let candidate = `Round ${nextNum}`;
    while (roundsList.includes(candidate)) {
      candidate = `Round ${nextNum + Math.floor(Math.random() * 10)}`;
    }
    handleAddQuestion('MULTIPLE_CHOICE', candidate);
  };

  // Rename all questions in active round
  const handleRenameActiveRound = (newName: string) => {
    const prevRound = activeRoundName;
    commitQuizChange((prev) => ({
      ...prev,
      questions: prev.questions.map((q) =>
        (q.round?.trim() || 'Round 1') === prevRound ? { ...q, round: newName } : q
      ),
    }));
  };

  // Set time limit for all questions in a specific round (or all rounds)
  const handleSetRoundTime = (roundName: string, seconds: number) => {
    commitQuizChange((prev) => ({
      ...prev,
      questions: prev.questions.map((q) =>
        (q.round?.trim() || 'Round 1') === roundName ? { ...q, timeLimit: seconds } : q
      ),
    }));
  };

  const handleSetAllQuestionsTime = (seconds: number) => {
    commitQuizChange((prev) => ({
      ...prev,
      questions: prev.questions.map((q) => ({ ...q, timeLimit: seconds })),
    }));
  };

  const handleRemoveRound = (roundName: string) => {
    if (roundsList.length <= 1) {
      setValidationError('You must have at least one round.');
      return;
    }
    const fallbackRound = roundsList.find((r) => r !== roundName) || 'Round 1';
    commitQuizChange((prev) => ({
      ...prev,
      questions: prev.questions.map((q) =>
        (q.round?.trim() || 'Round 1') === roundName ? { ...q, round: fallbackRound } : q
      ),
    }));
  };

  // Move selected questions to target round
  const handleMoveSelectedToRound = () => {
    if (selectedQuestionIds.length === 0) return;
    const target =
      moveTargetRound === '__new__'
        ? newRoundNameInput.trim() || `Round ${roundsList.length + 1}`
        : moveTargetRound;

    commitQuizChange((prev) => ({
      ...prev,
      questions: prev.questions.map((q) =>
        selectedQuestionIds.includes(q.id) ? { ...q, round: target } : q
      ),
    }));
    setSelectedQuestionIds([]);
    setNewRoundNameInput('');
    setOrganizeRounds(false);
  };

  // Duplicate current question
  const handleDuplicateQuestion = () => {
    if (!activeQuestion) return;
    const clone: Question = {
      ...JSON.parse(JSON.stringify(activeQuestion)),
      id: 'q-' + Math.random().toString(36).substring(2, 9),
      title: `${activeQuestion.title} (Copy)`,
    };

    commitQuizChange((prev) => {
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
    commitQuizChange((prev) => ({
      ...prev,
      questions: prev.questions.filter((_, i) => i !== indexToDelete),
    }));
    if (activeQuestionIndex >= quiz.questions.length - 1) {
      setActiveQuestionIndex(Math.max(0, quiz.questions.length - 2));
    }
  };

  // Reorder question
  const handleMoveQuestion = (fromIndex: number, toIndex: number) => {
    if (toIndex < 0 || toIndex >= quiz.questions.length) return;
    commitQuizChange((prev) => {
      const questions = [...prev.questions];
      const [moved] = questions.splice(fromIndex, 1);
      questions.splice(toIndex, 0, moved);
      return { ...prev, questions };
    });
    setActiveQuestionIndex(toIndex);
  };

  // Commit a pointer drag: move a question to an insertion point (and optionally a new round)
  const handleDragReorder = (fromIndex: number, insertAt: number, targetRound?: string | null) => {
    let newIndex = fromIndex;
    commitQuizChange((prev) => {
      const questions = [...prev.questions];
      const moved = questions[fromIndex];
      if (!moved) return prev;
      questions.splice(fromIndex, 1);
      let idx = insertAt;
      if (idx > fromIndex) idx -= 1;
      idx = Math.max(0, Math.min(questions.length, idx));
      const updated = targetRound ? { ...moved, round: targetRound } : moved;
      questions.splice(idx, 0, updated);
      newIndex = idx;
      return { ...prev, questions };
    });
    setActiveQuestionIndex(newIndex);
  };

  // Pointer move/up listeners while a question is being dragged
  useEffect(() => {
    if (!drag) return;

    const findTarget = (clientX: number, clientY: number) => {
      const el = document.elementFromPoint(clientX, clientY) as HTMLElement | null;
      const qEl = el?.closest('[data-q-index]') as HTMLElement | null;
      const roundEl = el?.closest('[data-round-drop]') as HTMLElement | null;
      if (qEl) {
        const rect = qEl.getBoundingClientRect();
        const idxAttr = Number(qEl.dataset.qIndex);
        const after = clientY > rect.top + rect.height / 2;
        return {
          overIndex: after ? idxAttr + 1 : idxAttr,
          overRound: qEl.dataset.qRound || null,
        };
      }
      if (roundEl) {
        return { overIndex: null, overRound: roundEl.dataset.roundDrop || null };
      }
      return { overIndex: drag.overIndex, overRound: drag.overRound };
    };

    const onMove = (e: PointerEvent) => {
      const prev = dragRef.current;
      if (!prev) return;
      const target = findTarget(e.clientX, e.clientY);
      const moved = prev.moved || Math.abs(e.clientY - prev.y) > 4 || Math.abs(e.clientX - prev.x) > 4;
      const next = { ...prev, x: e.clientX, y: e.clientY, moved, ...target };
      dragRef.current = next;
      setDrag(next);
    };

    const onUp = () => {
      const d = dragRef.current;
      dragRef.current = null;
      setDrag(null);
      if (!d) return;
      if (!d.moved) return;
      suppressClickRef.current = true;
      setTimeout(() => { suppressClickRef.current = false; }, 0);

      const currentRound = quiz.questions[d.fromIndex]?.round?.trim() || 'Round 1';

      // Dropped on a round header -> move to the end of that round
      if (d.overIndex == null && d.overRound) {
        if (d.overRound === currentRound) return;
        let lastOfRound = -1;
        quiz.questions.forEach((q, i) => {
          if ((q.round?.trim() || 'Round 1') === d.overRound) lastOfRound = i;
        });
        handleDragReorder(d.fromIndex, lastOfRound >= 0 ? lastOfRound + 1 : quiz.questions.length, d.overRound);
        return;
      }

      if (d.overIndex != null) {
        const changedRound = d.overRound && d.overRound !== currentRound;
        handleDragReorder(d.fromIndex, d.overIndex, changedRound ? d.overRound : null);
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [drag?.id, quiz.questions]);

  // Update option
  const handleUpdateOption = (optIndex: number, text: string) => {
    if (!activeQuestion) return;
    const options = [...activeQuestion.options];
    options[optIndex] = { ...options[optIndex], text };
    updateActiveQuestion({ options });
  };

  // Bulk-edit options from newline-separated textarea
  const handleBulkOptionsChange = (rawText: string) => {
    if (!activeQuestion) return;
    const lines = rawText.split(/\r?\n/).slice(0, 6);
    while (lines.length < 2) lines.push('');
    const nextOptions: AnswerOption[] = lines.map((line, idx) => {
      const existing = activeQuestion.options[idx];
      const meta = SHAPE_MAP[idx % 4] || { color: 'green', shape: 'square' };
      return {
        id: existing?.id || 'opt-' + Math.random().toString(36).substring(2, 9),
        text: line,
        isCorrect: existing?.isCorrect ?? idx === 0,
        color: existing?.color || meta.color,
        shape: existing?.shape || meta.shape,
      };
    });
    if (!nextOptions.some((o) => o.isCorrect)) {
      nextOptions[0].isCorrect = true;
    }
    updateActiveQuestion({ options: nextOptions });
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

  // Image Upload handler with automatic canvas resize (max 1600px)
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await resizeImageFile(file, 1600);
      updateActiveQuestion({ imageUrl: dataUrl });
    } catch {
      setValidationError('Failed to process uploaded image.');
    } finally {
      e.target.value = '';
    }
  };

  // Audio Upload handler (question audio or quiz background music)
  const handleAudioUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    target: 'question' | 'background'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readAudioFile(file, 10 * 1024 * 1024);
      if (target === 'question') {
        updateActiveQuestion({ audioUrl: dataUrl });
      } else {
        commitQuizChange((prev) => ({ ...prev, backgroundMusicUrl: dataUrl }));
      }
    } catch (err: any) {
      setValidationError(err?.message || 'Audio file must be 10 MB or smaller.');
    } finally {
      e.target.value = '';
    }
  };

  // Validate quiz
  const validateQuiz = (): boolean => {
    setValidationError(null);

    if (!quiz.title.trim()) {
      setValidationError('Quiz title cannot be empty.');
      return false;
    }

    for (let i = 0; i < quiz.questions.length; i++) {
      const q = quiz.questions[i];
      if (!q.title.trim()) {
        setValidationError(`Question #${i + 1} prompt cannot be empty.`);
        setActiveQuestionIndex(i);
        return false;
      }
      if (q.type === 'TYPE_ANSWER') {
        const hasAcceptable =
          (q.acceptableAnswers && q.acceptableAnswers.some((a) => a.trim())) ||
          (q.options && q.options.some((o) => o.text.trim()));
        if (!hasAcceptable) {
          setValidationError(`Question #${i + 1} must have at least one acceptable answer specified.`);
          setActiveQuestionIndex(i);
          return false;
        }
      } else if (q.type === 'SLIDER') {
        if (!q.sliderConfig) {
          setValidationError(`Question #${i + 1} slider configuration is missing.`);
          setActiveQuestionIndex(i);
          return false;
        }
      } else if (q.type === 'BUZZ') {
        // Music / Instrumental Buzz does not require multiple options
      } else {
        const hasCorrect = q.type === 'POLL' ? true : q.options.some((o) => o.isCorrect);
        if (!hasCorrect) {
          setValidationError(`Question #${i + 1} must have at least one correct answer selected.`);
          setActiveQuestionIndex(i);
          return false;
        }
        const emptyOption = q.options.some((o) => !o.text.trim());
        if (emptyOption) {
          setValidationError(`All answer options for Question #${i + 1} must have text.`);
          setActiveQuestionIndex(i);
          return false;
        }
      }
    }
    return true;
  };

  const handleSaveQuiz = (): boolean => {
    if (!validateQuiz()) return false;
    onSave(quiz);
    setLastSavedJson(JSON.stringify(quiz));
    removeRecoveryDraft(quiz.id);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2500);
    return true;
  };

  const handleBackClick = () => {
    if (isDirty) {
      setShowUnsavedPrompt(true);
    } else {
      onCancel();
    }
  };

  // Compute round time summary for active round & Quiz Settings
  const getRoundTimeDisplay = (roundName: string): number | 'mixed' => {
    const qs = quiz.questions.filter((q) => (q.round?.trim() || 'Round 1') === roundName);
    if (qs.length === 0) return 20;
    const first = qs[0].timeLimit;
    return qs.every((q) => q.timeLimit === first) ? first : 'mixed';
  };

  const activeRoundTime = getRoundTimeDisplay(activeRoundName);

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col">
      {/* Top Authoring Header */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-3 sm:px-6 py-2 sm:py-3 flex flex-wrap items-center justify-between shadow-xs gap-2">
        <div className="flex items-center space-x-3 flex-1 min-w-0">
          <button
            onClick={handleBackClick}
            className="p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition shrink-0"
            title="Return to Dashboard"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <div className="flex-1 min-w-0">
            <div className="flex items-center space-x-2">
              <input
                type="text"
                value={quiz.title}
                onChange={(e) => commitQuizChange((prev) => ({ ...prev, title: e.target.value }))}
                placeholder="Enter Quiz Title..."
                maxLength={120}
                className="text-base sm:text-lg font-extrabold text-slate-900 bg-transparent border-b border-transparent hover:border-slate-300 focus:border-brand-500 focus:outline-none w-full px-1 py-0.5 transition"
              />
              {isDirty && (
                <span className="shrink-0 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[0.625rem] font-bold">
                  Unsaved
                </span>
              )}
              {draftSync !== 'idle' && (
                <span
                  className={`shrink-0 px-2 py-0.5 rounded-full text-[0.625rem] font-bold ${
                    draftSync === 'saved'
                      ? 'bg-emerald-100 text-emerald-700'
                      : draftSync === 'saving'
                      ? 'bg-sky-100 text-sky-700'
                      : draftSync === 'conflict'
                      ? 'bg-rose-100 text-rose-700'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                  title="Server-side recovery draft status"
                >
                  {draftSync === 'saved'
                    ? 'Server saved'
                    : draftSync === 'saving'
                    ? 'Saving…'
                    : draftSync === 'conflict'
                    ? 'Conflict'
                    : 'Offline'}
                </span>
              )}
            </div>
            <div className="flex items-center space-x-2 text-xs text-slate-500 mt-0.5">
              <input
                type="text"
                value={quiz.category}
                onChange={(e) => commitQuizChange((prev) => ({ ...prev, category: e.target.value }))}
                placeholder="Category (e.g. Science)"
                className="bg-slate-100 px-2 py-0.5 rounded font-semibold text-slate-700 hover:bg-slate-200 focus:bg-white focus:ring-1 focus:ring-brand-500 text-xs transition w-32"
              />
              <span>•</span>
              <span>{quiz.questions.length} questions</span>
              <span className="hidden sm:inline">•</span>
              <span className="hidden sm:inline">{roundsList.length} round{roundsList.length !== 1 ? 's' : ''}</span>
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center space-x-1.5 sm:space-x-2 shrink-0 flex-wrap justify-end max-w-full">
          {/* Undo / Redo */}
          <div className="flex items-center bg-slate-100 rounded-xl p-0.5 border border-slate-200">
            <button
              type="button"
              onClick={handleUndo}
              disabled={past.length === 0}
              title="Undo (Ctrl+Z)"
              className="p-1.5 tap-target rounded-lg text-slate-600 hover:bg-white disabled:opacity-30 transition"
            >
              <Undo2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={future.length === 0}
              title="Redo (Ctrl+Y)"
              className="p-1.5 tap-target rounded-lg text-slate-600 hover:bg-white disabled:opacity-30 transition"
            >
              <Redo2 className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowQuizSettings((s) => !s)}
            className={`px-3 py-2 border rounded-xl text-xs font-bold transition flex items-center space-x-1.5 ${
              showQuizSettings
                ? 'border-brand-500 bg-brand-50 text-brand-700'
                : 'border-slate-200 hover:bg-slate-50 text-slate-700'
            }`}
            title="Quiz description, background music, and bulk round timers"
          >
            <Settings className="w-4 h-4" />
            <span className="hidden lg:inline">Quiz settings</span>
          </button>

          <button
            type="button"
            onClick={() => setIsImportModalOpen(true)}
            className="px-3 py-2 border border-purple-200 bg-purple-50 hover:bg-purple-100 text-purple-800 text-xs font-bold rounded-xl transition flex items-center space-x-1.5 active:scale-95"
            title="Import questions from .docx, .txt, or pasted text"
          >
            <FileUp className="w-4 h-4 text-purple-600" />
            <span className="hidden md:inline">Import</span>
          </button>

          {onSaveAsCopy && (
            <button
              type="button"
              onClick={() => {
                if (!validateQuiz()) return;
                onSaveAsCopy(quiz);
              }}
              className="px-3 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold rounded-xl transition hidden xl:flex items-center space-x-1.5"
              title="Save as a separate copy in your library"
            >
              <CopyPlus className="w-4 h-4 text-slate-500" />
              <span>Make a copy</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onPreview(quiz)}
            className="px-3 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold rounded-xl transition flex items-center space-x-1.5 active:scale-95"
          >
            <Eye className="w-4 h-4 text-slate-500" />
            <span className="hidden sm:inline">Preview</span>
          </button>

          <button
            type="button"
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
                <span>Save</span>
              </>
            )}
          </button>
        </div>
      </header>

      {draftConflict && (
        <div className="bg-rose-50 border-b border-rose-200 px-6 py-3">
          <div className="max-w-5xl mx-auto flex flex-wrap items-center gap-3">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            <p className="text-xs font-bold text-rose-800 flex-1 min-w-[13.75rem]">
              This quiz was also changed in another tab ({new Date(draftConflict.summary.savedAt).toLocaleString()}).
              Choose which version to keep.
            </p>
            <button
              type="button"
              onClick={handleKeepMyDraft}
              className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition"
            >
              Keep this tab
            </button>
            <button
              type="button"
              onClick={handleLoadOtherDraft}
              disabled={!draftConflict.quiz}
              className="px-3 py-1.5 rounded-lg bg-white border border-rose-300 hover:bg-rose-100 text-rose-700 text-xs font-bold transition disabled:opacity-40"
            >
              Load other version
            </button>
            <button
              type="button"
              onClick={() => setDraftConflict(null)}
              className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-100 transition"
              aria-label="Dismiss conflict"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Collapsible Quiz Global Settings Drawer */}
      {showQuizSettings && (
        <div className="bg-white border-b border-slate-200 px-6 py-5 shadow-xs">
          <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Description */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Quiz Description
              </label>
              <textarea
                rows={3}
                value={quiz.description}
                onChange={(e) => commitQuizChange((prev) => ({ ...prev, description: e.target.value }))}
                placeholder="Describe this quiz for your hosts and participants..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              />
            </div>

            {/* Custom Background Music */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center justify-between">
                <span>Custom Background Music (MP3/WAV/OGG, max 10MB)</span>
                {quiz.backgroundMusicUrl && (
                  <button
                    type="button"
                    onClick={() => commitQuizChange((prev) => ({ ...prev, backgroundMusicUrl: undefined }))}
                    className="text-rose-500 hover:text-rose-700 font-semibold"
                  >
                    Remove
                  </button>
                )}
              </label>
              {quiz.backgroundMusicUrl ? (
                <div className="p-3 rounded-xl bg-purple-50 border border-purple-200 space-y-2">
                  <div className="flex items-center space-x-2 text-xs font-bold text-purple-800">
                    <Music className="w-4 h-4" />
                    <span>Custom music attached</span>
                  </div>
                  <audio controls src={quiz.backgroundMusicUrl} className="w-full h-8" />
                </div>
              ) : (
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => bgMusicInputRef.current?.click()}
                    className="w-full py-2.5 px-3 border border-dashed border-slate-300 hover:border-purple-400 hover:bg-purple-50/40 rounded-xl text-xs font-bold text-slate-700 flex items-center justify-center space-x-2 transition"
                  >
                    <Upload className="w-4 h-4 text-purple-600" />
                    <span>Upload Background Track</span>
                  </button>
                  <input
                    ref={bgMusicInputRef}
                    type="file"
                    accept="audio/mp3,audio/mpeg,audio/wav,audio/ogg,audio/*"
                    className="hidden"
                    onChange={(e) => handleAudioUpload(e, 'background')}
                  />
                </div>
              )}
            </div>

            {/* Bulk Timing by Round */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-slate-700">
                  Bulk Question Timing by Round
                </label>
                <button
                  type="button"
                  onClick={() => handleSetAllQuestionsTime(activeQuestion?.timeLimit || 20)}
                  className="text-[0.6875rem] font-bold text-brand-600 hover:text-brand-800"
                >
                  Same time everywhere ({activeQuestion?.timeLimit || 20}s)
                </button>
              </div>
              <div className="space-y-1.5 max-h-28 overflow-y-auto pr-1">
                {roundsList.map((r) => {
                  const rTime = getRoundTimeDisplay(r);
                  return (
                    <div key={r} className="flex items-center justify-between gap-2 bg-slate-50 px-2.5 py-1.5 rounded-xl border border-slate-200">
                      <span className="text-xs font-bold text-slate-700 truncate">{r}</span>
                      <select
                        value={rTime === 'mixed' ? '' : rTime}
                        onChange={(e) => handleSetRoundTime(r, Number(e.target.value))}
                        className="px-2 py-1 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-800"
                      >
                        {rTime === 'mixed' && <option value="" disabled>Mixed</option>}
                        {TIME_PRESETS.map((t) => (
                          <option key={t} value={t}>{t}s</option>
                        ))}
                      </select>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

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
      <div className="flex-1 flex flex-col md:flex-row md:overflow-hidden">
        {/* Left Pane: Question & Round Sidebar */}
        <aside className="w-full md:w-64 lg:w-72 max-h-[45dvh] md:max-h-none bg-white border-b md:border-b-0 md:border-r border-slate-200 flex flex-col shrink-0">
          <div className="p-3 border-b border-slate-100 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Questions ({quiz.questions.length})
              </span>
              <div className="flex items-center space-x-1">
                <button
                  type="button"
                  onClick={handleAddRound}
                  className="px-2 py-1 tap-target rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-700 text-[0.6875rem] font-bold transition"
                  title="Add a new Round"
                >
                  + Round
                </button>
                <button
                  type="button"
                  onClick={() => handleAddQuestion('MULTIPLE_CHOICE')}
                  className="p-1.5 tap-target rounded-lg bg-brand-50 hover:bg-brand-100 text-brand-700 text-xs font-bold flex items-center space-x-1 transition"
                  title="Add Multiple Choice Question"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setOrganizeRounds((o) => !o);
                setSelectedQuestionIds([]);
              }}
              className={`w-full py-1.5 tap-target px-2.5 rounded-xl text-[0.6875rem] font-bold flex items-center justify-center space-x-1.5 border transition ${
                organizeRounds
                  ? 'bg-purple-600 text-white border-purple-600'
                  : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border-slate-200'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>{organizeRounds ? 'Done Organizing Rounds' : 'Organize Rounds'}</span>
            </button>

            {organizeRounds && (
              <div className="p-2.5 rounded-xl bg-purple-50 border border-purple-200 space-y-2">
                <p className="text-[0.6875rem] font-bold text-purple-800">
                  Selected: {selectedQuestionIds.length} question{selectedQuestionIds.length !== 1 ? 's' : ''}
                </p>
                <select
                  value={moveTargetRound}
                  onChange={(e) => setMoveTargetRound(e.target.value)}
                  className="w-full px-2 py-1.5 bg-white border border-purple-200 rounded-lg text-xs font-bold text-slate-800"
                >
                  {roundsList.map((r) => (
                    <option key={r} value={r}>Move to {r}</option>
                  ))}
                  <option value="__new__">+ New round...</option>
                </select>
                {moveTargetRound === '__new__' && (
                  <input
                    type="text"
                    value={newRoundNameInput}
                    onChange={(e) => setNewRoundNameInput(e.target.value)}
                    placeholder="New round name..."
                    className="w-full px-2 py-1 bg-white border border-purple-200 rounded-lg text-xs text-slate-800"
                  />
                )}
                <button
                  type="button"
                  disabled={selectedQuestionIds.length === 0}
                  onClick={handleMoveSelectedToRound}
                  className="w-full py-1.5 rounded-lg bg-purple-700 hover:bg-purple-800 disabled:opacity-40 text-white text-xs font-bold transition"
                >
                  Move Selected
                </button>
              </div>
            )}
          </div>

          {/* Question List Items */}
          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {quiz.questions.map((q, idx) => {
              const isActive = idx === activeQuestionIndex;
              const isSelected = selectedQuestionIds.includes(q.id);
              const qRound = q.round?.trim() || 'Round 1';
              const prevRound = idx > 0 ? quiz.questions[idx - 1].round?.trim() || 'Round 1' : null;
              const showRoundDivider = idx === 0 || qRound !== prevRound;

              return (
                <React.Fragment key={q.id}>
                  {showRoundDivider && (
                    <div
                      data-round-drop={qRound}
                      className={`pt-1 pb-0.5 px-1 flex items-center justify-between rounded-lg transition ${
                        drag?.moved && drag.overRound === qRound && drag.overIndex == null
                          ? 'bg-purple-100 ring-1 ring-purple-400'
                          : ''
                      }`}
                    >
                      <span className="text-[0.625rem] font-black uppercase tracking-wider text-purple-700">
                        {qRound}
                      </span>
                      {drag?.moved && drag.overRound === qRound && drag.overIndex == null && (
                        <span className="text-[0.5625rem] font-black text-purple-600">Drop to move here</span>
                      )}
                    </div>
                  )}
                  {drag?.moved && drag.overIndex === idx && (
                    <div className="h-1 rounded-full bg-purple-500 shadow-[0_0_0_2px_rgba(168,85,247,0.25)]" />
                  )}
                  <div
                    data-q-index={idx}
                    data-q-round={qRound}
                    onClick={() => {
                      if (suppressClickRef.current) return;
                      if (organizeRounds) {
                        setSelectedQuestionIds((ids) =>
                          ids.includes(q.id) ? ids.filter((id) => id !== q.id) : [...ids, q.id]
                        );
                      } else {
                        setActiveQuestionIndex(idx);
                      }
                    }}
                    className={`p-3 rounded-xl border text-left cursor-pointer transition relative group ${
                      isActive && !organizeRounds
                        ? 'bg-brand-50/70 border-brand-500 shadow-xs'
                        : isSelected && organizeRounds
                        ? 'bg-purple-50 border-purple-500 shadow-xs'
                        : 'bg-white hover:bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5 gap-1">
                      <div className="flex items-center space-x-1.5">
                        {organizeRounds && (
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => {}}
                            className="rounded text-purple-600"
                          />
                        )}
                        {!organizeRounds && (
                          <button
                            type="button"
                            onPointerDown={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              const start = {
                                id: q.id,
                                fromIndex: idx,
                                x: e.clientX,
                                y: e.clientY,
                                overIndex: idx,
                                overRound: qRound,
                                moved: false,
                              };
                              dragRef.current = start;
                              setDrag(start);
                            }}
                            onClick={(e) => e.stopPropagation()}
                            className="cursor-grab active:cursor-grabbing text-slate-300 hover:text-purple-600 touch-none -ml-1 tap-target flex items-center justify-center"
                            title="Hold and drag to reorder"
                          >
                            <GripVertical className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <span className="text-xs font-extrabold text-slate-400">
                          #{idx + 1}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <span className="text-[0.625rem] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 uppercase">
                          {q.type.replace('_', ' ')}
                        </span>
                      </div>
                    </div>

                    <p className="text-xs font-bold text-slate-800 line-clamp-2">
                      {q.title || 'Untitled question...'}
                    </p>

                    <div className="mt-2 flex items-center space-x-3 text-[0.625rem] text-slate-400">
                      <span className="flex items-center space-x-1">
                        <Clock className="w-3 h-3" />
                        <span>{q.timeLimit}s</span>
                      </span>
                      <span className="flex items-center space-x-1">
                        <Award className="w-3 h-3" />
                        <span>{q.points} pts</span>
                      </span>
                      {q.hostNotes && (
                        <span className="text-amber-600 font-bold" title="Has private host notes">
                          Notes
                        </span>
                      )}
                    </div>

                    {/* Move Up/Down Controls on hover */}
                    {!organizeRounds && (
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
                    )}
                  </div>
                </React.Fragment>
              );
            })}
            {drag?.moved && drag.overIndex === quiz.questions.length && (
              <div className="h-1 rounded-full bg-purple-500 shadow-[0_0_0_2px_rgba(168,85,247,0.25)]" />
            )}
          </div>

          {/* Quick Add Buttons Footer */}
          <div className="p-3 border-t border-slate-100 grid grid-cols-2 gap-2 bg-slate-50">
            <button
              onClick={() => handleAddQuestion('MULTIPLE_CHOICE')}
              className="py-1.5 tap-target px-2 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 text-center"
            >
              + Quiz (4)
            </button>
            <button
              onClick={() => handleAddQuestion('TRUE_FALSE')}
              className="py-1.5 tap-target px-2 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 text-center"
            >
              + True/False
            </button>
            <button
              onClick={() => handleAddQuestion('BUZZ')}
              className="col-span-2 py-1.5 tap-target px-2 bg-amber-50 hover:bg-amber-100 border border-amber-300 rounded-lg text-xs font-bold text-amber-800 text-center flex items-center justify-center space-x-1.5"
            >
              <Music className="w-3.5 h-3.5" />
              <span>+ Music Buzz Round</span>
            </button>
          </div>
        </aside>

        {/* Right Pane: Active Question Editor */}
        {activeQuestion ? (
          <main className="flex-1 min-w-0 md:overflow-y-auto p-3 sm:p-6 max-w-4xl mx-auto space-y-5">
            {/* Question thumbnail navigator */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 -mx-1 px-1">
              {quiz.questions.map((q, i) => (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setActiveQuestionIndex(i)}
                  title={q.title || `Question ${i + 1}`}
                  className={`shrink-0 w-14 rounded-xl border-2 px-1.5 py-1.5 text-left transition ${
                    i === activeQuestionIndex
                      ? 'border-purple-500 bg-purple-50'
                      : 'border-slate-200 bg-white hover:border-purple-300'
                  }`}
                >
                  <div className="text-[0.625rem] font-black text-slate-400">#{i + 1}</div>
                  <div className="text-[0.5625rem] font-bold text-slate-600 truncate">{q.type.replace('_', ' ')}</div>
                  <div className="mt-0.5 h-1 rounded-full bg-slate-200 overflow-hidden">
                    <div className="h-full bg-purple-400" style={{ width: `${Math.min(100, (q.title.length / 40) * 100)}%` }} />
                  </div>
                </button>
              ))}
            </div>

            {/* Active Round Header Bar */}
            <div className="bg-purple-50/90 border border-purple-200 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center space-x-2">
                <span className="text-[0.6875rem] font-black uppercase tracking-wider text-purple-700">
                  Round:
                </span>
                <input
                  type="text"
                  value={activeQuestion.round || 'Round 1'}
                  onChange={(e) => handleRenameActiveRound(e.target.value)}
                  placeholder="Round 1"
                  className="px-2.5 py-1 bg-white border border-purple-200 rounded-lg text-xs font-bold text-purple-900 focus:outline-none focus:ring-2 focus:ring-purple-400/40 w-36"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <label className="text-[0.6875rem] font-bold text-purple-800">
                  Time for round:
                </label>
                <select
                  value={activeRoundTime === 'mixed' ? '' : activeRoundTime}
                  onChange={(e) => handleSetRoundTime(activeRoundName, Number(e.target.value))}
                  className="px-2 py-1 tap-target bg-white border border-purple-200 rounded-lg text-xs font-bold text-slate-800"
                >
                  {activeRoundTime === 'mixed' && <option value="" disabled>Mixed</option>}
                  {TIME_PRESETS.map((t) => (
                    <option key={t} value={t}>{t}s</option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => handleSetAllQuestionsTime(activeQuestion.timeLimit)}
                  className="px-2.5 py-1 tap-target rounded-lg bg-white hover:bg-purple-100 border border-purple-200 text-[0.6875rem] font-bold text-purple-800 transition"
                >
                  Use in all rounds
                </button>

                {roundsList.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveRound(activeRoundName)}
                    className="px-2.5 py-1 tap-target rounded-lg text-[0.6875rem] font-bold text-rose-600 hover:bg-rose-50 transition"
                  >
                    Remove round
                  </button>
                )}
              </div>
            </div>

            {/* Question Header & Prompt Input */}
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div className="flex items-center space-x-2">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                    Question #{activeQuestionIndex + 1}
                  </span>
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
                  <span className="text-[0.6875rem] text-slate-400 font-normal">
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

                {/* Time Limit (numeric + preset) */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Time Limit (5–120s)
                  </label>
                  <div className="flex items-center space-x-1.5">
                    <input
                      type="number"
                      min={5}
                      max={120}
                      value={activeQuestion.timeLimit}
                      onChange={(e) => {
                        const val = Math.max(5, Math.min(120, Number(e.target.value) || 20));
                        updateActiveQuestion({ timeLimit: val });
                      }}
                      className="w-20 px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
                    />
                    <select
                      value={TIME_PRESETS.includes(activeQuestion.timeLimit) ? activeQuestion.timeLimit : ''}
                      onChange={(e) => updateActiveQuestion({ timeLimit: Number(e.target.value) })}
                      className="flex-1 px-2 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700"
                    >
                      {!TIME_PRESETS.includes(activeQuestion.timeLimit) && <option value="" disabled>Custom</option>}
                      {TIME_PRESETS.map((t) => (
                        <option key={t} value={t}>{t}s</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Max Points (numeric + preset) */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Max Points (0–5000)
                  </label>
                  <div className="flex items-center space-x-1.5">
                    <input
                      type="number"
                      min={0}
                      max={5000}
                      step={50}
                      value={activeQuestion.points}
                      onChange={(e) => {
                        const val = Math.max(0, Math.min(5000, Number(e.target.value) || 0));
                        updateActiveQuestion({ points: val });
                      }}
                      className="w-24 px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
                    />
                    <select
                      value={[0, 1000, 2000].includes(activeQuestion.points) ? activeQuestion.points : ''}
                      onChange={(e) => updateActiveQuestion({ points: Number(e.target.value) })}
                      className="flex-1 px-2 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700"
                    >
                      {![0, 1000, 2000].includes(activeQuestion.points) && <option value="" disabled>Custom</option>}
                      <option value={1000}>Standard</option>
                      <option value={2000}>Double</option>
                      <option value={0}>No Points</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Question Media: Image + Audio */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                {/* Image Upload */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center justify-between">
                    <span>Question Image (Optional)</span>
                    {activeQuestion.imageUrl && (
                      <button
                        onClick={() => updateActiveQuestion({ imageUrl: undefined })}
                        className="tap-target text-xs text-rose-500 hover:text-rose-700 font-semibold"
                      >
                        Remove
                      </button>
                    )}
                  </label>

                  {activeQuestion.imageUrl ? (
                    <div className="relative rounded-2xl overflow-hidden border border-slate-200 h-36 bg-slate-50 flex items-center justify-center">
                      <img
                        src={activeQuestion.imageUrl}
                        alt="Question Prompt"
                        className="w-full h-full object-contain"
                      />
                    </div>
                  ) : (
                    <div className="flex items-center space-x-2">
                      <input
                        type="text"
                        placeholder="Image URL (https://...)"
                        value={activeQuestion.imageUrl || ''}
                        onChange={(e) => updateActiveQuestion({ imageUrl: e.target.value })}
                        className="flex-1 min-w-0 px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                      />
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="px-3 py-2 border border-slate-200 hover:bg-slate-50 rounded-xl text-xs font-semibold text-slate-700 flex items-center space-x-1 shrink-0"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload</span>
                      </button>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleImageUpload}
                      />
                    </div>
                  )}
                </div>

                {/* Audio Upload */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center justify-between">
                    <span className="flex items-center space-x-1">
                      <Volume2 className="w-3.5 h-3.5 text-purple-600" />
                      <span>Question Audio Clip (Optional)</span>
                    </span>
                    {activeQuestion.audioUrl && (
                      <button
                        onClick={() => updateActiveQuestion({ audioUrl: undefined })}
                        className="tap-target text-xs text-rose-500 hover:text-rose-700 font-semibold"
                      >
                        Remove
                      </button>
                    )}
                  </label>

                  {activeQuestion.audioUrl ? (
                    <div className="p-3 rounded-2xl border border-purple-200 bg-purple-50/50 space-y-2">
                      <audio controls src={activeQuestion.audioUrl} className="w-full h-9" />
                    </div>
                  ) : (
                    <div className="flex items-center space-x-2">
                      <input
                        type="text"
                        placeholder="Audio URL (MP3/WAV/OGG)"
                        value={activeQuestion.audioUrl || ''}
                        onChange={(e) => updateActiveQuestion({ audioUrl: e.target.value })}
                        className="flex-1 min-w-0 px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                      />
                      <button
                        type="button"
                        onClick={() => questionAudioInputRef.current?.click()}
                        className="px-3 py-2 border border-purple-200 bg-purple-50 hover:bg-purple-100 rounded-xl text-xs font-semibold text-purple-800 flex items-center space-x-1 shrink-0"
                      >
                        <Music className="w-3.5 h-3.5" />
                        <span>Upload</span>
                      </button>
                      <input
                        ref={questionAudioInputRef}
                        type="file"
                        accept="audio/mp3,audio/mpeg,audio/wav,audio/ogg,audio/*"
                        className="hidden"
                        onChange={(e) => handleAudioUpload(e, 'question')}
                      />
                    </div>
                  )}
                </div>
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
                      Play your instrumental or music clip live during this round (or attach an audio clip above!). Participants see a giant <strong>BUZZ IN</strong> button, and the host sees the exact buzz order (#1, #2, #3...) to award points live!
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

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Wrong-answer penalty (applied when a buzzer answers incorrectly)
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {[0, 25, 50, 100].map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => updateActiveQuestion({ buzzPenalty: pct })}
                        className={`px-3 py-1.5 rounded-xl text-xs font-black border transition ${
                          (activeQuestion.buzzPenalty ?? 0) === pct
                            ? 'bg-purple-700 text-white border-purple-700'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {pct === 0 ? 'No penalty' : `-${pct}%`}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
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

                  <div className="flex items-center space-x-2">
                    {activeQuestion.type !== 'TRUE_FALSE' &&
                      activeQuestion.type !== 'SLIDER' &&
                      activeQuestion.type !== 'TYPE_ANSWER' && (
                        <button
                          type="button"
                          onClick={() => setShowBulkEdit((b) => !b)}
                          className={`px-3 py-1.5 tap-target rounded-xl text-xs font-bold transition flex items-center space-x-1 border ${
                            showBulkEdit
                              ? 'bg-purple-50 border-purple-300 text-purple-800'
                              : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'
                          }`}
                        >
                          <ListChecks className="w-3.5 h-3.5" />
                          <span>Answer key & bulk editing</span>
                        </button>
                      )}

                    {activeQuestion.type !== 'TRUE_FALSE' && activeQuestion.options.length < 6 && (
                      <button
                        onClick={handleAddOption}
                        className="px-3 py-1.5 tap-target bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold transition flex items-center space-x-1"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Option</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Partial credit for multi-select */}
                {activeQuestion.type === 'MULTI_SELECT' && (
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-700 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={!!activeQuestion.partialCredit}
                      onChange={(e) => updateActiveQuestion({ partialCredit: e.target.checked })}
                      className="rounded text-purple-600"
                    />
                    <span className="flex items-center gap-1.5">
                      <Percent className="w-3.5 h-3.5 text-purple-600" />
                      Award partial credit for partially correct selections
                    </span>
                  </label>
                )}

                {/* Collapsible Answer key & bulk editing panel */}
                {showBulkEdit && activeQuestion.type !== 'TRUE_FALSE' && (
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <label className="text-xs font-bold text-slate-700">
                        Answer choices · one per line (2–6)
                      </label>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[0.6875rem] font-bold text-slate-500">Correct:</span>
                        {activeQuestion.options.map((opt, idx) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => handleToggleCorrect(idx)}
                            className={`px-2 py-0.5 tap-target rounded-lg text-[0.6875rem] font-bold border transition ${
                              opt.isCorrect
                                ? 'bg-emerald-500 text-white border-emerald-600'
                                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            {String.fromCharCode(65 + idx)}
                          </button>
                        ))}
                      </div>
                    </div>
                    <textarea
                      rows={Math.max(3, activeQuestion.options.length)}
                      value={activeQuestion.options.map((o) => o.text).join('\n')}
                      onChange={(e) => handleBulkOptionsChange(e.target.value)}
                      placeholder="Option A&#10;Option B&#10;Option C&#10;Option D"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                    />
                  </div>
                )}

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
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center text-white shrink-0 shadow-xs ${colorMeta.bg}`}
                        >
                          {opt.shape === 'triangle' && <span className="text-xs">▲</span>}
                          {opt.shape === 'diamond' && <span className="text-xs">◆</span>}
                          {opt.shape === 'circle' && <span className="text-xs">●</span>}
                          {opt.shape === 'square' && <span className="text-xs">■</span>}
                        </div>

                        <input
                          type="text"
                          maxLength={75}
                          value={opt.text}
                          disabled={activeQuestion.type === 'TRUE_FALSE'}
                          onChange={(e) => handleUpdateOption(optIdx, e.target.value)}
                          placeholder={`Option ${optIdx + 1} text...`}
                          className="flex-1 min-w-0 bg-transparent text-sm font-bold text-slate-900 focus:outline-none placeholder:text-slate-400"
                        />

                        <button
                          type="button"
                          onClick={() => handleToggleCorrect(optIdx)}
                          title={opt.isCorrect ? 'Marked Correct' : 'Click to mark as correct'}
                          className={`tap-target w-9 h-9 sm:w-7 sm:h-7 rounded-full flex items-center justify-center transition shrink-0 ${
                            opt.isCorrect
                              ? 'bg-emerald-500 text-white shadow-sm ring-2 ring-emerald-200'
                              : 'bg-slate-200 text-slate-400 hover:bg-slate-300'
                          }`}
                        >
                          <CheckCircle2 className="w-4 h-4 fill-current text-white" />
                        </button>

                        {activeQuestion.type !== 'TRUE_FALSE' && activeQuestion.options.length > 2 && (
                          <button
                            type="button"
                            onClick={() => handleDeleteOption(optIdx)}
                            className="tap-target text-slate-300 hover:text-rose-500 transition p-2.5 sm:p-1"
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

            {/* Explanation Note & Private Host Notes */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs">
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Answer Explanation & Learning Note (Optional)
                </label>
                <textarea
                  rows={2}
                  value={activeQuestion.explanation || ''}
                  onChange={(e) => updateActiveQuestion({ explanation: e.target.value })}
                  placeholder="Shown to participants after answers are revealed..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                />
              </div>

              <div className="bg-amber-50/60 p-5 rounded-3xl border border-amber-200 shadow-xs">
                <label className="block text-xs font-bold text-amber-900 mb-1 flex items-center space-x-1.5">
                  <Lock className="w-3.5 h-3.5 text-amber-600" />
                  <span>Private Host Notes (Host-only during live play)</span>
                </label>
                <textarea
                  rows={2}
                  maxLength={1000}
                  value={activeQuestion.hostNotes || ''}
                  onChange={(e) => updateActiveQuestion({ hostNotes: e.target.value })}
                  placeholder="Cue notes, pronunciation tips, or tie-breaker hints (never shown to players)..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-amber-200 bg-white text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-400/30"
                />
              </div>
            </div>
          </main>
        ) : null}
      </div>

      {/* Import Questions Modal */}
      <ImportQuestionsModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        modeLabel="append"
        onImport={(parsed) => {
          commitQuizChange((prev) => ({
            ...prev,
            questions: [...prev.questions, ...parsed.questions],
          }));
          setActiveQuestionIndex(quiz.questions.length);
        }}
      />

      {/* Unsaved Changes Prompt */}
      {showUnsavedPrompt && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-sm w-full p-6 space-y-4 border border-slate-200 text-center">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center mx-auto">
              <AlertCircle className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-black text-slate-900">Leave without saving your changes?</h3>
              <p className="text-xs text-slate-500 mt-1">
                You have unsaved edits in this quiz. Save now or discard to return to the dashboard.
              </p>
            </div>
            <div className="flex flex-col space-y-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  if (handleSaveQuiz()) {
                    setShowUnsavedPrompt(false);
                    onCancel();
                  }
                }}
                className="w-full py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-black transition"
              >
                Save & Exit
              </button>
              <button
                type="button"
                onClick={() => {
                  removeRecoveryDraft(quiz.id);
                  setShowUnsavedPrompt(false);
                  onCancel();
                }}
                className="w-full py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold transition"
              >
                Discard Changes & Exit
              </button>
              <button
                type="button"
                onClick={() => setShowUnsavedPrompt(false)}
                className="w-full py-2 rounded-xl text-slate-500 hover:bg-slate-100 text-xs font-bold transition"
              >
                Keep Editing
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Drag ghost following the pointer */}
      {drag?.moved && quiz.questions[drag.fromIndex] && (
        <div
          className="fixed z-[100] pointer-events-none"
          style={{ left: drag.x + 14, top: drag.y + 10 }}
        >
          <div className="bg-white border-2 border-purple-500 rounded-xl shadow-2xl px-3 py-2 max-w-[14.375rem] rotate-2">
            <div className="text-[0.625rem] font-black text-purple-600 uppercase tracking-wider">
              #{drag.fromIndex + 1} · {quiz.questions[drag.fromIndex].type.replace('_', ' ')}
            </div>
            <div className="text-xs font-bold text-slate-800 line-clamp-2">
              {quiz.questions[drag.fromIndex].title || 'Untitled question'}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
