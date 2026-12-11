import React, { useMemo, useRef, useState, useEffect } from 'react';
import { useQuiz } from '../../context/QuizContext';
import { Quiz } from '../../types/quiz';
import { QuizCard } from './QuizCard';
import { ImportQuestionsModal } from '../quiz-editor/ImportQuestionsModal';
import { RehearsalModal } from '../quiz-editor/RehearsalModal';
import { ReportsModal } from './ReportsModal';
import { fetchReports, StoredReport } from '../../services/reportStore';
import {
  listRecoveryDrafts,
  removeRecoveryDraft,
  RecoveryDraft,
} from '../../utils/recoveryDrafts';
import { gameEngine } from '../../services/gameEngine';
import { unbundleQuiz } from '../../utils/quizBundle';
import { downloadBackup, restoreBackupFile } from '../../services/backupService';
import { uploadQuizMedia } from '../../services/mediaService';
import { pushToast } from '../../services/toast';
import QRCode from 'qrcode';
import { copyText } from '../../utils/clipboard';
import { 
  PlusCircle, 
  Search, 
  Layers, 
  HelpCircle, 
  Users, 
  Trophy, 
  RotateCcw,
  Sparkles,
  FileBarChart2,
  FileUp,
  Link2,
  Copy,
  Check,
  X,
  Clock,
  Shuffle,
  Timer,
  Trash2,
  Download,
  CalendarClock,
  ListChecks,
  Archive,
  Upload
} from 'lucide-react';

interface AdminDashboardProps {
  onEditQuiz: (quiz: Quiz) => void;
  onPreviewQuiz: (quiz: Quiz) => void;
  onCreateNewQuiz: () => void;
  onHostQuiz: (quiz: Quiz) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  onEditQuiz,
  onPreviewQuiz,
  onCreateNewQuiz,
  onHostQuiz,
}) => {
  const {
    quizzes,
    filteredQuizzes,
    categories,
    activeCategory,
    setActiveCategory,
    searchQuery,
    setSearchQuery,
    duplicateQuiz,
    deleteQuiz,
    resetToDefault,
    createQuiz,
    updateQuiz,
  } = useQuiz();
  const jsonInputRef = useRef<HTMLInputElement>(null);
  const backupInputRef = useRef<HTMLInputElement>(null);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [showDraftsModal, setShowDraftsModal] = useState(false);
  const [rehearsalQuiz, setRehearsalQuiz] = useState<Quiz | null>(null);
  const [showReports, setShowReports] = useState(false);
  const [serverReports, setServerReports] = useState<StoredReport[]>([]);

  useEffect(() => {
    fetchReports().then(setServerReports).catch(() => {});
  }, []);
  const [recoveryDrafts, setRecoveryDrafts] = useState<RecoveryDraft[]>(() => listRecoveryDrafts());

  const refreshDrafts = () => setRecoveryDrafts(listRecoveryDrafts());

  const [backupBusy, setBackupBusy] = useState(false);

  const handleBackup = async () => {
    setBackupBusy(true);
    try {
      const counts = await downloadBackup();
      pushToast(
        `Backup downloaded: ${counts.quizzes} quizzes, ${counts.questions} questions, ${counts.reports} reports.`,
        'success'
      );
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Could not create the backup.', 'error');
    } finally {
      setBackupBusy(false);
    }
  };

  const handleRestore = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!confirm('Restoring replaces your current quiz library, reports and drafts. Continue?')) {
      e.target.value = '';
      return;
    }
    setBackupBusy(true);
    try {
      const result = await restoreBackupFile(file);
      pushToast(`Restored ${result.counts.quizzes} quizzes. Reloading…`, 'success');
      window.location.reload();
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Could not restore this backup.', 'error');
    } finally {
      setBackupBusy(false);
      e.target.value = '';
    }
  };

  const handleStoreMedia = async (quiz: Quiz) => {
    const result = await uploadQuizMedia(quiz);
    if (result.uploaded === 0) {
      pushToast(
        result.error ? `Could not upload media: ${result.error}` : 'This quiz has no inline media to move.',
        result.error ? 'error' : 'info'
      );
      return;
    }
    updateQuiz(quiz.id, {
      coverImage: result.quiz.coverImage,
      backgroundMusicUrl: result.quiz.backgroundMusicUrl,
      questions: result.quiz.questions,
    });
    pushToast(
      `Moved ${result.uploaded} media file(s) to private server storage.` +
        (result.skipped.length > 0 ? ` ${result.skipped.length} could not be uploaded.` : ''),
      'success'
    );
  };

  const handleJsonImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsedRaw = JSON.parse(text);
      const parsed = unbundleQuiz(parsedRaw);
      if (!parsed || !Array.isArray(parsed.questions) || parsed.questions.length === 0) {
        alert('Invalid QuizMaster .json file: no questions found.');
        return;
      }
      const created = createQuiz({
        title: parsed.title || file.name.replace(/\.json$/i, ''),
        description: parsed.description || 'Imported from JSON',
        category: parsed.category || 'General',
        coverImage: parsed.coverImage,
        backgroundMusicUrl: parsed.backgroundMusicUrl,
        rounds: parsed.rounds,
        questions: parsed.questions,
      });
      onEditQuiz(created);
    } catch {
      alert('Failed to parse .json quiz file.');
    } finally {
      e.target.value = '';
    }
  };
  const [assignedLink, setAssignedLink] = useState<{
    id: string;
    title: string;
    url: string;
    qr: string;
    expiresAt?: number | null;
  } | null>(null);
  const [assignQuizTarget, setAssignQuizTarget] = useState<Quiz | null>(null);
  const [expiryOption, setExpiryOption] = useState<'never' | '1h' | '24h' | '3d' | '7d' | 'custom'>('24h');
  const [customExpiryDate, setCustomExpiryDate] = useState<string>('');
  const [copiedChallenge, setCopiedChallenge] = useState(false);

  // Assignment behaviour settings
  const [assignSettings, setAssignSettings] = useState({
    timerEnabled: false,
    randomizeAnswers: false,
    randomizeQuestions: false,
    attemptLimit: 0,
    showSolutionsWhileOpen: false,
  });

  // Saved assignments (self-paced challenges) in this browser
  const [showAssignments, setShowAssignments] = useState(false);
  const [assignments, setAssignments] = useState<Array<{ id: string; title: string; expiresAt?: number | null; entries: number; createdAt: number }>>([]);

  const loadAssignments = () => {
    const list: Array<{ id: string; title: string; expiresAt?: number | null; entries: number; createdAt: number }> = [];
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (!key || !key.startsWith('qm_challenge_')) continue;
        const raw = localStorage.getItem(key);
        if (!raw) continue;
        const ch = JSON.parse(raw);
        list.push({
          id: ch.id,
          title: ch.quizTitle || 'Untitled quiz',
          expiresAt: ch.expiresAt ?? null,
          entries: Array.isArray(ch.entries) ? ch.entries.length : 0,
          createdAt: ch.createdAt || 0,
        });
      }
    } catch {
      // Ignore malformed entries
    }
    list.sort((a, b) => b.createdAt - a.createdAt);
    setAssignments(list);
  };

  const handleExtendAssignment = (id: string, days: number) => {
    try {
      const raw = localStorage.getItem('qm_challenge_' + id);
      if (!raw) return;
      const ch = JSON.parse(raw);
      const base = Math.max(Date.now(), ch.expiresAt || Date.now());
      ch.expiresAt = base + days * 24 * 60 * 60 * 1000;
      localStorage.setItem('qm_challenge_' + id, JSON.stringify(ch));
      loadAssignments();
    } catch {
      // Ignore
    }
  };

  const handleCloseAssignment = (id: string) => {
    try {
      const raw = localStorage.getItem('qm_challenge_' + id);
      if (!raw) return;
      const ch = JSON.parse(raw);
      ch.expiresAt = Date.now();
      localStorage.setItem('qm_challenge_' + id, JSON.stringify(ch));
      loadAssignments();
    } catch {
      // Ignore
    }
  };

  const handleDeleteAssignment = (id: string) => {
    try {
      localStorage.removeItem('qm_challenge_' + id);
      loadAssignments();
    } catch {
      // Ignore
    }
  };

  const handleExportAssignmentCsv = (id: string) => {
    try {
      const raw = localStorage.getItem('qm_challenge_' + id);
      if (!raw) return;
      const ch = JSON.parse(raw);
      const rows: string[][] = [['Rank', 'Nickname', 'Score', 'Correct', 'Total', 'Accuracy %', 'Completed At']];
      (ch.entries || []).forEach((e: any, i: number) => {
        rows.push([
          String(i + 1),
          String(e.nickname ?? ''),
          String(e.score ?? 0),
          String(e.correctCount ?? 0),
          String(e.totalQuestions ?? 0),
          String(e.accuracyPct ?? 0),
          e.completedAt ? new Date(e.completedAt).toISOString() : '',
        ]);
      });
      const csv = rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `quizmaster-results-${id}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      // Ignore
    }
  };

  const computeExpiresAt = (): number | null => {
    const now = Date.now();
    if (expiryOption === 'never') return null;
    if (expiryOption === '1h') return now + 60 * 60 * 1000;
    if (expiryOption === '24h') return now + 24 * 60 * 60 * 1000;
    if (expiryOption === '3d') return now + 3 * 24 * 60 * 60 * 1000;
    if (expiryOption === '7d') return now + 7 * 24 * 60 * 60 * 1000;
    if (expiryOption === 'custom' && customExpiryDate) {
      const parsed = new Date(customExpiryDate).getTime();
      return isNaN(parsed) ? null : parsed;
    }
    return null;
  };

  const handleOpenAssignModal = (quiz: Quiz) => {
    setAssignQuizTarget(quiz);
    setExpiryOption('24h');
    setAssignSettings({
      timerEnabled: false,
      randomizeAnswers: false,
      randomizeQuestions: false,
      attemptLimit: 0,
      showSolutionsWhileOpen: false,
    });
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
    tomorrow.setMinutes(tomorrow.getMinutes() - tomorrow.getTimezoneOffset());
    setCustomExpiryDate(tomorrow.toISOString().slice(0, 16));
  };

  const handleGenerateChallenge = async () => {
    if (!assignQuizTarget) return;
    const expiresAt = computeExpiresAt();
    const ch = gameEngine.createChallenge(assignQuizTarget, expiresAt, { ...assignSettings, attemptLimit: Number(assignSettings.attemptLimit) || 0 });
    const url = `${window.location.origin}/?challenge=${ch.id}`;
    let qr = '';
    try {
      qr = await QRCode.toDataURL(url, { width: 200, margin: 1 });
    } catch {
      // Ignored
    }
    setAssignedLink({ id: ch.id, title: assignQuizTarget.title, url, qr, expiresAt });
    setAssignQuizTarget(null);
    setCopiedChallenge(false);
  };

  const handleModalImport = (parsed: { title: string; questions: Quiz['questions']; rounds: string[]; fileName?: string }) => {
    const created = createQuiz({
      title: parsed.title,
      description: parsed.fileName
        ? `Imported from ${parsed.fileName} (${parsed.rounds.length || 1} round${(parsed.rounds.length || 1) !== 1 ? 's' : ''}, ${parsed.questions.length} questions)`
        : `Imported (${parsed.rounds.length || 1} round${(parsed.rounds.length || 1) !== 1 ? 's' : ''}, ${parsed.questions.length} questions)`,
      category: parsed.rounds[0] || 'General',
      questions: parsed.questions,
    });
    onEditQuiz(created);
  };

  // Aggregate stats
  const totalQuestions = useMemo(() => {
    return quizzes.reduce((sum, q) => sum + (q.questions?.length || 0), 0);
  }, [quizzes]);

  const totalPlays = useMemo(() => {
    const local = quizzes.reduce((sum, q) => sum + (q.playCount || 0), 0);
    return Math.max(local, serverReports.length);
  }, [quizzes, serverReports]);

  const totalPlayerSeats = useMemo(
    () => serverReports.reduce((sum, r) => sum + (r.totalPlayers || 0), 0),
    [serverReports]
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Top Welcome & Quick Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs">
        <div className="min-w-0">
          <div className="flex items-center space-x-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-brand-50 text-brand-700 border border-brand-200/60">
              Admin & Host Suite
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-1">
            Quiz Management Center
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-2xl">
            Create, organize, test, and host interactive live multiplayer quizzes with real-time timers and leaderboards.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2.5 min-w-0">
          <button
            onClick={handleBackup}
            disabled={backupBusy}
            title="Download a ZIP backup of quizzes, reports and drafts"
            className="px-3.5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center space-x-1.5 transition active:scale-95 disabled:opacity-50"
          >
            <Archive className="w-4 h-4 text-slate-500" />
            <span>Backup</span>
          </button>
          <button
            onClick={() => backupInputRef.current?.click()}
            disabled={backupBusy}
            title="Restore a QuizMaster ZIP backup"
            className="px-3.5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center space-x-1.5 transition active:scale-95 disabled:opacity-50"
          >
            <Upload className="w-4 h-4 text-slate-500" />
            <span>Restore</span>
          </button>
          <input
            ref={backupInputRef}
            type="file"
            accept=".zip,application/zip"
            className="hidden"
            onChange={handleRestore}
          />

          <button
            onClick={() => setShowReports(true)}
            title="View saved game reports"
            className="px-3.5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center space-x-1.5 transition active:scale-95"
          >
            <FileBarChart2 className="w-4 h-4 text-slate-500" />
            <span>Reports{serverReports.length > 0 ? ` (${serverReports.length})` : ''}</span>
          </button>

          <button
            onClick={() => {
              loadAssignments();
              setShowAssignments(true);
            }}
            title="Manage self-paced assignments, deadlines, and results"
            className="px-3.5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center space-x-1.5 transition active:scale-95"
          >
            <CalendarClock className="w-4 h-4 text-slate-500" />
            <span>Assignments</span>
          </button>

          <button
            onClick={resetToDefault}
            title="Reload initial seed quizzes"
            className="px-3.5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-semibold flex items-center space-x-1.5 transition active:scale-95"
          >
            <RotateCcw className="w-4 h-4 text-slate-400" />
            <span>Reset Demo Data</span>
          </button>

          <button
            onClick={() => jsonInputRef.current?.click()}
            title="Import a downloaded .json quiz file"
            className="px-3.5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center space-x-1.5 transition active:scale-95"
          >
            <FileUp className="w-4 h-4 text-slate-500" />
            <span>Import .json</span>
          </button>
          <input
            ref={jsonInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={handleJsonImport}
          />

          {recoveryDrafts.length > 0 && (
            <button
              onClick={() => {
                refreshDrafts();
                setShowDraftsModal(true);
              }}
              title="Restore or clear unsaved auto-recovered quiz drafts"
              className="px-3.5 py-2.5 rounded-xl border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-bold flex items-center space-x-1.5 transition active:scale-95"
            >
              <RotateCcw className="w-4 h-4 text-amber-600" />
              <span>Recover drafts ({recoveryDrafts.length})</span>
            </button>
          )}

          <button
            onClick={() => setIsImportModalOpen(true)}
            title="Import questions from .docx, .txt, or pasted text"
            className="px-4 py-2.5 rounded-xl border border-purple-200 bg-purple-50 hover:bg-purple-100 text-purple-800 text-xs font-bold flex items-center space-x-1.5 transition active:scale-95"
          >
            <FileUp className="w-4 h-4 text-purple-600" />
            <span>Import Questions</span>
          </button>

          <button
            onClick={onCreateNewQuiz}
            className="px-5 py-2.5 bg-brand-600 hover:bg-brand-700 text-white text-sm font-bold rounded-xl shadow-md shadow-brand-500/20 hover:shadow-lg hover:shadow-brand-500/30 transition flex items-center space-x-2 active:scale-95"
          >
            <PlusCircle className="w-5 h-5" />
            <span>Create New Quiz</span>
          </button>
        </div>
      </div>

      {/* Stats Summary Bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-3 sm:gap-4">
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
            <Layers className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <div className="min-w-0">
            <p className="text-[0.625rem] sm:text-xs font-bold text-slate-400 uppercase tracking-wide sm:tracking-wider leading-tight">Total Quizzes</p>
            <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900">{quizzes.length}</h3>
          </div>
        </div>

        <div className="bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-3 sm:gap-4">
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <HelpCircle className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <div className="min-w-0">
            <p className="text-[0.625rem] sm:text-xs font-bold text-slate-400 uppercase tracking-wide sm:tracking-wider leading-tight">Total Questions</p>
            <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900">{totalQuestions}</h3>
          </div>
        </div>

        <div className="bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-3 sm:gap-4">
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Trophy className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <div className="min-w-0">
            <p className="text-[0.625rem] sm:text-xs font-bold text-slate-400 uppercase tracking-wide sm:tracking-wider leading-tight">Times Hosted</p>
            <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900">{totalPlays}</h3>
          </div>
        </div>

        <div className="bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-3 sm:gap-4">
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <div className="min-w-0">
            <p className="text-[0.625rem] sm:text-xs font-bold text-slate-400 uppercase tracking-wide sm:tracking-wider leading-tight">Player Seats</p>
            <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900">{totalPlayerSeats}</h3>
          </div>
        </div>
      </div>

      {/* Search & Category Filter Bar */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          {/* Search Box */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              placeholder="Search quizzes by title or category..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 shadow-xs transition"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-2.5 text-xs text-slate-400 hover:text-slate-600"
              >
                Clear
              </button>
            )}
          </div>

          <div className="text-xs font-semibold text-slate-500 flex items-center justify-end">
            Showing <span className="font-bold text-slate-800 mx-1">{filteredQuizzes.length}</span> of {quizzes.length} quizzes
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap items-center gap-2 pb-2 -mx-1 px-1 sm:mx-0 sm:px-0">
          {categories.map((cat) => {
            const isActive = activeCategory.toLowerCase() === cat.name.toLowerCase();
            return (
              <button
                key={cat.name}
                onClick={() => setActiveCategory(cat.name)}
                className={`tap-target px-4 py-2 sm:py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all ${
                  isActive
                    ? 'bg-slate-900 text-white shadow-xs scale-105'
                    : 'bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900 border border-slate-200'
                }`}
              >
                <span>{cat.name}</span>
                <span className={`ml-1.5 px-1.5 py-0.2 rounded-full text-[0.625rem] ${
                  isActive ? 'bg-slate-800 text-slate-200' : 'bg-slate-100 text-slate-500'
                }`}>
                  {cat.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Quiz Grid */}
      {filteredQuizzes.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredQuizzes.map((quiz) => (
            <QuizCard
              key={quiz.id}
              quiz={quiz}
              onEdit={onEditQuiz}
              onPreview={onPreviewQuiz}
              onDuplicate={duplicateQuiz}
              onDelete={deleteQuiz}
              onHost={onHostQuiz}
              onAssign={handleOpenAssignModal}
              onRehearse={setRehearsalQuiz}
              onStoreMedia={handleStoreMedia}
            />
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200/80 p-12 text-center max-w-lg mx-auto">
          <div className="w-16 h-16 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-4">
            <Search className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold text-slate-800">No quizzes found</h3>
          <p className="text-xs text-slate-500 mt-1">
            {searchQuery
              ? `No quizzes matching "${searchQuery}". Try clearing your search.`
              : `No quizzes in category "${activeCategory}".`}
          </p>
          <button
            onClick={() => { setSearchQuery(''); setActiveCategory('All'); }}
            className="mt-4 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition"
          >
            Clear Filters
          </button>
        </div>
      )}

      {/* Import Questions Modal (.docx, .txt, or Paste) */}
      <ImportQuestionsModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        modeLabel="create"
        onImport={handleModalImport}
      />

      {/* Recovery Drafts Modal */}
      {showDraftsModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full p-6 space-y-4 border border-slate-200 max-h-[calc(100dvh-1.5rem)] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-black text-slate-900">Recover Unsaved Drafts</h3>
                <p className="text-xs text-slate-500">
                  Auto-saved snapshots from recent editing sessions in this browser.
                </p>
              </div>
              <button
                onClick={() => setShowDraftsModal(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {recoveryDrafts.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">No recovery drafts found.</p>
            ) : (
              <div className="space-y-2 max-h-72 overflow-y-auto">
                {recoveryDrafts.map((draft) => (
                  <div
                    key={draft.id}
                    className="p-3 rounded-2xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-slate-900 truncate">{draft.title}</p>
                      <p className="text-[0.6875rem] text-slate-500">
                        {draft.questionCount} questions • Saved {new Date(draft.savedAt).toLocaleString()}
                      </p>
                    </div>
                    <div className="flex items-center space-x-1.5 shrink-0">
                      <button
                        onClick={() => {
                          setShowDraftsModal(false);
                          onEditQuiz(draft.quiz);
                        }}
                        className="px-3 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold"
                      >
                        Restore
                      </button>
                      <button
                        onClick={() => {
                          removeRecoveryDraft(draft.id);
                          refreshDrafts();
                        }}
                        className="px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Configure Expiration / Assign Quiz Modal */}
      {assignQuizTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6 space-y-4 border border-slate-200 relative text-left max-h-[calc(100dvh-1.5rem)] overflow-y-auto">
            <button
              onClick={() => setAssignQuizTarget(null)}
              className="absolute top-4 right-4 p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
                <Link2 className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[0.625rem] font-black uppercase tracking-widest text-purple-700 bg-purple-100 px-2 py-0.5 rounded-full">
                  Assign Quiz
                </span>
                <h3 className="text-lg font-black text-slate-900 mt-0.5">{assignQuizTarget.title}</h3>
              </div>
            </div>

            <p className="text-xs text-slate-500">
              Set an expiration deadline for this self-paced challenge. After the deadline, participants will no longer be able to submit answers.
            </p>

            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-700">Expiration Time Limit</label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { value: '1h', label: '1 Hour' },
                  { value: '24h', label: '24 Hours' },
                  { value: '3d', label: '3 Days' },
                  { value: '7d', label: '7 Days' },
                  { value: 'custom', label: 'Custom' },
                  { value: 'never', label: 'Never' },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setExpiryOption(opt.value as any)}
                    className={`py-2 px-3 rounded-xl text-xs font-bold border transition ${
                      expiryOption === opt.value
                        ? 'bg-purple-600 text-white border-purple-600 shadow-sm'
                        : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {expiryOption === 'custom' && (
                <div className="pt-2">
                  <label className="block text-[0.6875rem] font-bold text-slate-600 mb-1">
                    Select Exact Expiration Date & Time:
                  </label>
                  <input
                    type="datetime-local"
                    value={customExpiryDate}
                    onChange={(e) => setCustomExpiryDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-purple-400"
                  />
                </div>
              )}
            </div>

            {/* Assignment behaviour */}
            <div className="space-y-2 border-t border-slate-100 pt-3">
              <label className="block text-xs font-bold text-slate-700">Assignment options</label>
              <div className="grid grid-cols-1 gap-1.5">
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={assignSettings.timerEnabled}
                    onChange={(e) => setAssignSettings((s) => ({ ...s, timerEnabled: e.target.checked }))}
                    className="rounded text-purple-600"
                  />
                  <Timer className="w-3.5 h-3.5 text-purple-600" />
                  Per-question timer (auto-submits when time runs out)
                </label>
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={assignSettings.randomizeQuestions}
                    onChange={(e) => setAssignSettings((s) => ({ ...s, randomizeQuestions: e.target.checked }))}
                    className="rounded text-purple-600"
                  />
                  <Shuffle className="w-3.5 h-3.5 text-purple-600" />
                  Shuffle question order (stable per player)
                </label>
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={assignSettings.randomizeAnswers}
                    onChange={(e) => setAssignSettings((s) => ({ ...s, randomizeAnswers: e.target.checked }))}
                    className="rounded text-purple-600"
                  />
                  <Shuffle className="w-3.5 h-3.5 text-purple-600" />
                  Shuffle answer order (stable per player)
                </label>
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={assignSettings.showSolutionsWhileOpen}
                    onChange={(e) => setAssignSettings((s) => ({ ...s, showSolutionsWhileOpen: e.target.checked }))}
                    className="rounded text-purple-600"
                  />
                  <ListChecks className="w-3.5 h-3.5 text-purple-600" />
                  Show solutions while the assignment is open
                </label>
              </div>
              <div className="flex items-center gap-2 pt-1">
                <label className="text-xs font-bold text-slate-700 shrink-0">Attempt limit</label>
                <input
                  type="number"
                  min={0}
                  max={20}
                  value={assignSettings.attemptLimit}
                  onChange={(e) =>
                    setAssignSettings((s) => ({ ...s, attemptLimit: Math.max(0, Math.min(20, Number(e.target.value) || 0)) }))
                  }
                  className="w-20 px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800"
                />
                <span className="text-[0.6875rem] text-slate-400">0 = unlimited</span>
              </div>
            </div>

            <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setAssignQuizTarget(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleGenerateChallenge}
                className="px-5 py-2.5 rounded-xl bg-[#46178F] hover:bg-purple-800 text-white text-xs font-black transition active:scale-95 shadow-md flex items-center space-x-1.5"
              >
                <Link2 className="w-4 h-4" />
                <span>Create Link</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Offline / Self-Paced Challenge Link Modal */}
      {assignedLink && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6 space-y-4 border border-slate-200 text-center relative max-h-[calc(100dvh-1.5rem)] overflow-y-auto">
            <button
              onClick={() => setAssignedLink(null)}
              className="absolute top-4 right-4 p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="w-12 h-12 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center mx-auto">
              <Link2 className="w-6 h-6" />
            </div>

            <div>
              <span className="text-[0.6875rem] font-black uppercase tracking-widest text-purple-700 bg-purple-100 px-3 py-1 rounded-full">
                Offline / Self-Paced Link Ready
              </span>
              <h3 className="text-xl font-black text-slate-900 mt-2">{assignedLink.title}</h3>
              {assignedLink.expiresAt ? (
                <p className="text-xs font-bold text-amber-700 bg-amber-50 border border-amber-200 px-3 py-1 rounded-xl mt-1.5 inline-block">
                  Expires: {new Date(assignedLink.expiresAt).toLocaleString()}
                </p>
              ) : (
                <p className="text-xs font-bold text-slate-500 mt-1">No expiration limit (Never expires)</p>
              )}
              <p className="text-xs text-slate-500 mt-1">
                Scan the code or copy the link. Participants can play anytime on their own schedule before expiration!
              </p>
            </div>

            {assignedLink.qr && (
              <img src={assignedLink.qr} alt="Challenge QR" className="w-40 h-40 mx-auto rounded-xl border border-slate-200 p-2" />
            )}

            <div className="flex items-center space-x-2 bg-slate-100 p-2 rounded-xl border border-slate-200">
              <input
                type="text"
                readOnly
                value={assignedLink.url}
                className="flex-1 bg-transparent text-xs font-mono font-bold text-slate-800 px-2 focus:outline-none"
              />
              <button
                onClick={() => {
                  copyText(assignedLink.url).then(() => {
                    setCopiedChallenge(true);
                    setTimeout(() => setCopiedChallenge(false), 2000);
                  });
                }}
                className="px-3 py-2 rounded-lg bg-[#46178F] hover:bg-purple-800 text-white text-xs font-black flex items-center space-x-1 shrink-0 cursor-pointer"
              >
                {copiedChallenge ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedChallenge ? 'Copied!' : 'Copy'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Assignments manager */}
      {showAssignments && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full p-6 space-y-4 border border-slate-200 max-h-[90dvh] flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 shrink-0">
              <div>
                <h3 className="text-lg font-black text-slate-900">Assignments</h3>
                <p className="text-xs text-slate-500">
                  Self-paced quizzes saved in this browser. Extend, close, delete, or export results.
                </p>
              </div>
              <button
                onClick={() => setShowAssignments(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {assignments.length === 0 ? (
              <p className="text-xs text-slate-500 py-8 text-center">
                No assignments yet. Use <strong>Assign</strong> on a quiz card to create one.
              </p>
            ) : (
              <div className="space-y-2 overflow-y-auto pr-1">
                {assignments.map((a) => {
                  const expired = a.expiresAt ? Date.now() > a.expiresAt : false;
                  return (
                    <div key={a.id} className="border border-slate-200 rounded-2xl p-3 bg-slate-50/60 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-black text-slate-900 truncate">{a.title}</p>
                          <p className="text-[0.6875rem] font-bold text-slate-500">
                            {a.entries} participant{a.entries !== 1 ? 's' : ''} •{' '}
                            {a.expiresAt ? (
                              <span className={expired ? 'text-rose-600' : 'text-emerald-600'}>
                                {expired ? 'Closed' : 'Closes'} {new Date(a.expiresAt).toLocaleString()}
                              </span>
                            ) : (
                              <span className="text-emerald-600">No deadline</span>
                            )}
                          </p>
                        </div>
                        <span className="text-[0.625rem] font-mono font-bold text-slate-400 shrink-0">{a.id}</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          onClick={() => {
                            navigator.clipboard.writeText(`${window.location.origin}/?challenge=${a.id}`).catch(() => {});
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-[0.6875rem] font-bold text-slate-700 flex items-center gap-1"
                        >
                          <Copy className="w-3.5 h-3.5" /> Copy link
                        </button>
                        <button
                          onClick={() => handleExtendAssignment(a.id, 7)}
                          className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-[0.6875rem] font-bold text-slate-700 flex items-center gap-1"
                        >
                          <Clock className="w-3.5 h-3.5" /> +7 days
                        </button>
                        <button
                          onClick={() => handleCloseAssignment(a.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-amber-50 border border-amber-200 hover:bg-amber-100 text-[0.6875rem] font-bold text-amber-800 flex items-center gap-1"
                        >
                          <X className="w-3.5 h-3.5" /> Close now
                        </button>
                        <button
                          onClick={() => handleExportAssignmentCsv(a.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 text-[0.6875rem] font-bold text-emerald-800 flex items-center gap-1"
                        >
                          <Download className="w-3.5 h-3.5" /> CSV
                        </button>
                        <button
                          onClick={() => handleDeleteAssignment(a.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-rose-50 border border-rose-200 hover:bg-rose-100 text-[0.6875rem] font-bold text-rose-700 flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Delete
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {rehearsalQuiz && (
        <RehearsalModal
          quiz={rehearsalQuiz}
          isOpen={!!rehearsalQuiz}
          onClose={() => setRehearsalQuiz(null)}
        />
      )}

      <ReportsModal isOpen={showReports} onClose={() => setShowReports(false)} />
    </div>
  );
};
