import React, { useMemo, useRef, useState } from 'react';
import { useQuiz } from '../../context/QuizContext';
import { Quiz } from '../../types/quiz';
import { QuizCard } from './QuizCard';
import { ImportQuestionsModal } from '../quiz-editor/ImportQuestionsModal';
import {
  listRecoveryDrafts,
  removeRecoveryDraft,
  RecoveryDraft,
} from '../../utils/recoveryDrafts';
import { gameEngine } from '../../services/gameEngine';
import QRCode from 'qrcode';
import { 
  PlusCircle, 
  Search, 
  Layers, 
  HelpCircle, 
  Users, 
  Trophy, 
  RotateCcw,
  Sparkles,
  Compass,
  FileUp,
  Link2,
  Copy,
  Check,
  X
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
  } = useQuiz();
  const jsonInputRef = useRef<HTMLInputElement>(null);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [showDraftsModal, setShowDraftsModal] = useState(false);
  const [recoveryDrafts, setRecoveryDrafts] = useState<RecoveryDraft[]>(() => listRecoveryDrafts());

  const refreshDrafts = () => setRecoveryDrafts(listRecoveryDrafts());

  const handleJsonImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Partial<Quiz>;
      if (!parsed.questions || !Array.isArray(parsed.questions) || parsed.questions.length === 0) {
        alert('Invalid QuizMaster .json file: no questions found.');
        return;
      }
      const created = createQuiz({
        title: parsed.title || file.name.replace(/\.json$/i, ''),
        description: parsed.description || 'Imported from JSON',
        category: parsed.category || 'General',
        coverImage: parsed.coverImage,
        backgroundMusicUrl: parsed.backgroundMusicUrl,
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
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
    tomorrow.setMinutes(tomorrow.getMinutes() - tomorrow.getTimezoneOffset());
    setCustomExpiryDate(tomorrow.toISOString().slice(0, 16));
  };

  const handleGenerateChallenge = async () => {
    if (!assignQuizTarget) return;
    const expiresAt = computeExpiresAt();
    const ch = gameEngine.createChallenge(assignQuizTarget, expiresAt);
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
    return quizzes.reduce((sum, q) => sum + (q.playCount || 0), 0);
  }, [quizzes]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Top Welcome & Quick Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs">
        <div>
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

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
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
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center space-x-4">
          <div className="w-12 h-12 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
            <Layers className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Quizzes</p>
            <h3 className="text-2xl font-extrabold text-slate-900">{quizzes.length}</h3>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center space-x-4">
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <HelpCircle className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Questions</p>
            <h3 className="text-2xl font-extrabold text-slate-900">{totalQuestions}</h3>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center space-x-4">
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Trophy className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Times Hosted</p>
            <h3 className="text-2xl font-extrabold text-slate-900">{totalPlays}</h3>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center space-x-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <Compass className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Categories</p>
            <h3 className="text-2xl font-extrabold text-slate-900">{categories.length - 1 || 1}</h3>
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
        <div className="flex items-center space-x-2 overflow-x-auto pb-2 scrollbar-none">
          {categories.map((cat) => {
            const isActive = activeCategory.toLowerCase() === cat.name.toLowerCase();
            return (
              <button
                key={cat.name}
                onClick={() => setActiveCategory(cat.name)}
                className={`px-4 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all ${
                  isActive
                    ? 'bg-slate-900 text-white shadow-xs scale-105'
                    : 'bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900 border border-slate-200'
                }`}
              >
                <span>{cat.name}</span>
                <span className={`ml-1.5 px-1.5 py-0.2 rounded-full text-[10px] ${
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
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full p-6 space-y-4 border border-slate-200">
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
                      <p className="text-[11px] text-slate-500">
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
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6 space-y-4 border border-slate-200 relative text-left">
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
                <span className="text-[10px] font-black uppercase tracking-widest text-purple-700 bg-purple-100 px-2 py-0.5 rounded-full">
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
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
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
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6 space-y-4 border border-slate-200 text-center relative">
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
              <span className="text-[11px] font-black uppercase tracking-widest text-purple-700 bg-purple-100 px-3 py-1 rounded-full">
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
                Share this link or QR code. Participants can play anytime on their own schedule before expiration!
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
                  navigator.clipboard.writeText(assignedLink.url);
                  setCopiedChallenge(true);
                  setTimeout(() => setCopiedChallenge(false), 2000);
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
    </div>
  );
};
