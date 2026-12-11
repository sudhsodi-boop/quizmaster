import React, { useState } from 'react';
import { Quiz } from '../../types/quiz';
import { 
  Play, 
  Edit3, 
  Copy, 
  Trash2, 
  Eye, 
  Clock, 
  HelpCircle, 
  MoreVertical,
  CheckCircle2,
  AlertTriangle,
  Link2,
  Download,
  ClipboardCheck,
  Lock
} from 'lucide-react';
import { Modal } from '../common/Modal';
import { bundleQuizMedia, downloadJsonFile, slugify } from '../../utils/quizBundle';

interface QuizCardProps {
  quiz: Quiz;
  onEdit: (quiz: Quiz) => void;
  onPreview: (quiz: Quiz) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  onHost: (quiz: Quiz) => void;
  onAssign?: (quiz: Quiz) => void;
  onRehearse?: (quiz: Quiz) => void;
  onStoreMedia?: (quiz: Quiz) => void;
}

export const QuizCard: React.FC<QuizCardProps> = ({
  quiz,
  onEdit,
  onPreview,
  onDuplicate,
  onDelete,
  onHost,
  onAssign,
  onRehearse,
  onStoreMedia,
}) => {
  const [showMenu, setShowMenu] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [bundling, setBundling] = useState(false);

  const handleDownloadBundle = async () => {
    setShowMenu(false);
    setBundling(true);
    try {
      const { bundle, skipped, tooLarge } = await bundleQuizMedia(quiz);
      if (tooLarge) {
        alert('This quiz with its media is larger than 64 MB and may not import on every server.');
      }
      if (skipped.length > 0) {
        alert(
          `${skipped.length} media file(s) could not be embedded (cross-origin or offline) and will stay as links:\n` +
            skipped.slice(0, 5).join('\n')
        );
      }
      downloadJsonFile(`quizmaster-${slugify(quiz.title)}-with-media.json`, bundle);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Could not bundle this quiz.');
    } finally {
      setBundling(false);
    }
  };

  // Total time estimate
  const totalSeconds = quiz.questions.reduce((acc, q) => acc + (q.timeLimit || 20), 0);
  const minutes = Math.ceil(totalSeconds / 60);

  return (
    <>
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col overflow-hidden group">
        {/* Cover Image Banner */}
        <div className="relative h-44 bg-slate-100 overflow-hidden">
          {quiz.coverImage ? (
            <img
              src={quiz.coverImage}
              alt={quiz.title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-tr from-brand-600 via-indigo-600 to-purple-700 flex items-center justify-center text-white">
              <HelpCircle className="w-12 h-12 opacity-40" />
            </div>
          )}

          {/* Badges Over Image */}
          <div className="absolute top-3 left-3 flex items-center space-x-1.5">
            <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-white/95 text-slate-800 shadow-sm backdrop-blur-xs">
              {quiz.category || 'General'}
            </span>
          </div>

          <div className="absolute bottom-3 left-3 flex items-center space-x-2 text-white text-xs font-semibold drop-shadow-md">
            <span className="flex items-center space-x-1 bg-black/60 backdrop-blur-xs px-2 py-0.5 rounded-md">
              <HelpCircle className="w-3.5 h-3.5 text-brand-400" />
              <span>{quiz.questions.length} questions</span>
            </span>
            <span className="flex items-center space-x-1 bg-black/60 backdrop-blur-xs px-2 py-0.5 rounded-md">
              <Clock className="w-3.5 h-3.5 text-amber-400" />
              <span>~{minutes} min</span>
            </span>
          </div>

          {/* More Action Dropdown */}
          <div className="absolute top-3 right-3">
            <button
              onClick={() => setShowMenu(!showMenu)}
              className="p-1.5 rounded-lg bg-black/50 hover:bg-black/70 text-white backdrop-blur-xs transition"
              aria-label="More quiz actions"
            >
              <MoreVertical className="w-4 h-4" />
            </button>

            {showMenu && (
              <div 
                className="absolute right-0 mt-1 w-40 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 z-20 animate-in fade-in zoom-in-95"
                onMouseLeave={() => setShowMenu(false)}
              >
                <button
                  onClick={() => { setShowMenu(false); onEdit(quiz); }}
                  className="w-full text-left px-3.5 py-1.5 text-xs text-slate-700 hover:bg-slate-100 flex items-center space-x-2 font-medium"
                >
                  <Edit3 className="w-3.5 h-3.5 text-slate-500" />
                  <span>Edit Quiz</span>
                </button>
                <button
                  onClick={() => { setShowMenu(false); onDuplicate(quiz.id); }}
                  className="w-full text-left px-3.5 py-1.5 text-xs text-slate-700 hover:bg-slate-100 flex items-center space-x-2 font-medium"
                >
                  <Copy className="w-3.5 h-3.5 text-slate-500" />
                  <span>Duplicate</span>
                </button>
                <button
                  onClick={() => { setShowMenu(false); onPreview(quiz); }}
                  className="w-full text-left px-3.5 py-1.5 text-xs text-slate-700 hover:bg-slate-100 flex items-center space-x-2 font-medium"
                >
                  <Eye className="w-3.5 h-3.5 text-slate-500" />
                  <span>Preview</span>
                </button>
                {onRehearse && (
                  <button
                    onClick={() => { setShowMenu(false); onRehearse(quiz); }}
                    className="w-full text-left px-3.5 py-1.5 text-xs text-slate-700 hover:bg-slate-100 flex items-center space-x-2 font-medium"
                  >
                    <ClipboardCheck className="w-3.5 h-3.5 text-slate-500" />
                    <span>Rehearse</span>
                  </button>
                )}
                {onStoreMedia && (
                  <button
                    onClick={() => { setShowMenu(false); onStoreMedia(quiz); }}
                    className="w-full text-left px-3.5 py-1.5 text-xs text-slate-700 hover:bg-slate-100 flex items-center space-x-2 font-medium"
                  >
                    <Lock className="w-3.5 h-3.5 text-slate-500" />
                    <span>Store media privately</span>
                  </button>
                )}
                <button
                  onClick={() => {
                    setShowMenu(false);
                    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(quiz, null, 2));
                    const a = document.createElement('a');
                    a.setAttribute('href', dataStr);
                    a.setAttribute('download', `quizmaster-${quiz.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`);
                    document.body.appendChild(a);
                    a.click();
                    a.remove();
                  }}
                  className="w-full text-left px-3.5 py-1.5 text-xs text-slate-700 hover:bg-slate-100 flex items-center space-x-2 font-medium"
                >
                  <Download className="w-3.5 h-3.5 text-slate-500" />
                  <span>Download (.json)</span>
                </button>
                <button
                  onClick={handleDownloadBundle}
                  disabled={bundling}
                  className="w-full text-left px-3.5 py-1.5 text-xs text-slate-700 hover:bg-slate-100 flex items-center space-x-2 font-medium disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5 text-slate-500" />
                  <span>{bundling ? 'Bundling media…' : 'Download with media'}</span>
                </button>
                <div className="border-t border-slate-100 my-1" />
                <button
                  onClick={() => { setShowMenu(false); setConfirmDelete(true); }}
                  className="w-full text-left px-3.5 py-1.5 text-xs text-rose-600 hover:bg-rose-50 flex items-center space-x-2 font-semibold"
                >
                  <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                  <span>Delete Quiz</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Card Content */}
        <div className="p-5 flex-1 flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-base text-slate-900 group-hover:text-brand-600 transition-colors line-clamp-1">
              {quiz.title}
            </h3>
            <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
              {quiz.description || 'No description provided.'}
            </p>
          </div>

          <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap xl:flex-nowrap items-center justify-between gap-y-2">
            <span className="text-[0.6875rem] font-medium text-slate-400">
              Plays: <span className="font-bold text-slate-600">{quiz.playCount || 0}</span>
            </span>

            <div className="flex flex-wrap xl:flex-nowrap items-center gap-2">
              {/* Preview Button */}
              <button
                onClick={() => onPreview(quiz)}
                title="Preview Quiz as Player"
                className="tap-target px-3 py-2 sm:py-1.5 rounded-lg border border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center space-x-1.5 transition active:scale-95"
              >
                <Eye className="w-3.5 h-3.5 text-slate-500" />
                <span>Preview</span>
              </button>

              {/* Assign / Offline Self-Paced Link Button */}
              {onAssign && (
                <button
                  onClick={() => onAssign(quiz)}
                  title="Create Offline / Self-Paced Link"
                  className="tap-target px-2.5 py-2 sm:py-1.5 rounded-lg bg-purple-50 hover:bg-purple-100 border border-purple-200 text-purple-700 text-xs font-bold flex items-center space-x-1 transition active:scale-95"
                >
                  <Link2 className="w-3.5 h-3.5" />
                  <span>Assign</span>
                </button>
              )}

              {/* Host Live Button */}
              <button
                onClick={() => onHost(quiz)}
                className="tap-target px-3 py-2 sm:py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center space-x-1.5 transition shadow-xs hover:shadow-sm active:scale-95"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Host</span>
              </button>

              {/* Edit Button */}
              <button
                onClick={() => onEdit(quiz)}
                className="tap-target p-2 sm:p-1.5 rounded-lg border border-slate-200 hover:border-brand-500 hover:text-brand-600 text-slate-600 transition"
                title="Edit questions and settings"
                aria-label="Edit quiz"
              >
                <Edit3 className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {confirmDelete && (
        <Modal isOpen={confirmDelete} onClose={() => setConfirmDelete(false)} maxWidth="sm">
          <div className="text-center p-2">
            <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-3">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h4 className="text-base font-bold text-slate-900">Delete this quiz?</h4>
            <p className="text-xs text-slate-500 mt-1">
              Are you sure you want to delete <span className="font-semibold text-slate-800">"{quiz.title}"</span>? This action cannot be undone.
            </p>
            <div className="mt-5 flex space-x-3">
              <button
                onClick={() => setConfirmDelete(false)}
                className="flex-1 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  onDelete(quiz.id);
                  setConfirmDelete(false);
                }}
                className="flex-1 py-2 text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white rounded-xl shadow-xs transition"
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
};
