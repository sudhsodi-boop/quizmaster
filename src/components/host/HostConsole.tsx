import React, { useEffect, useMemo, useState } from 'react';
import { GameSession } from '../../types/game';
import { gameEngine } from '../../services/gameEngine';
import { preloadImages, getCacheStats } from '../../services/imageCache';
import { EndGameControl } from './EndGameControl';
import { copyText } from '../../utils/clipboard';
import {
  X,
  Eye,
  EyeOff,
  Music,
  Play,
  Pause,
  Volume2,
  Download,
  ExternalLink,
  Copy,
  Check,
  Users,
  Wifi,
  WifiOff,
  BellOff,
  Flag,
  Maximize2,
  StickyNote,
  ListOrdered,
  Image as ImageIcon,
  UserX,
  LogOut,
} from 'lucide-react';

interface HostConsoleProps {
  session: GameSession;
  onClose: () => void;
  onEndGame?: () => void;
}

export const HostConsole: React.FC<HostConsoleProps> = ({ session, onClose, onEndGame }) => {
  const [copied, setCopied] = useState(false);
  const [volume, setVolume] = useState(session.musicState?.volume ?? 0.5);
  const [imageStatus, setImageStatus] = useState<Record<string, 'pending' | 'loaded' | 'error'>>({});
  const [cacheStats, setCacheStats] = useState(() => getCacheStats());

  const question = session.quiz.questions[session.currentQuestionIndex];
  const nextQuestion = session.quiz.questions[session.currentQuestionIndex + 1];
  const participants = Object.values(session.participants || {});
  const connectedCount = participants.filter((p) => p.isConnected !== false).length;

  const projectorUrl = useMemo(
    () => (typeof window !== 'undefined' ? `${window.location.origin}/?display=${session.pin}` : ''),
    [session.pin]
  );

  // Preload the current and next question media through the bounded cache
  useEffect(() => {
    const urls = [question?.imageUrl, nextQuestion?.imageUrl].filter(Boolean) as string[];
    if (urls.length === 0) return;
    setImageStatus((prev) => {
      const next = { ...prev };
      urls.forEach((u) => {
        if (!next[u]) next[u] = 'pending';
      });
      return next;
    });
    preloadImages(urls).then((results) => {
      setImageStatus((prev) => {
        const next = { ...prev };
        results.forEach((r) => {
          next[r.url] = r.status === 'loaded' ? 'loaded' : 'error';
        });
        return next;
      });
      setCacheStats(getCacheStats());
    });
  }, [question?.imageUrl, nextQuestion?.imageUrl]);

  const handleCopyProjector = () => {
    copyText(projectorUrl).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  };

  const handleSaveCopy = () => {
    const raw = gameEngine.exportSession(session.pin);
    if (!raw) return;
    const blob = new Blob([raw], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `quizmaster-live-${session.pin}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const musicPlaying = !!session.musicState?.playing;

  // Close the console with Escape.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      // Let an open confirmation dialog handle Escape first.
      if (document.querySelector('[aria-label="Confirm ending the game"]')) return;
      onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[60] flex justify-end">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <aside className="relative w-full max-w-md h-full bg-[#2A0B57] border-l border-purple-700/50 shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-right duration-200">
        <header className="flex items-center justify-between px-5 py-4 border-b border-purple-700/40 shrink-0">
          <div>
            <h2 className="text-lg font-black text-white">Host Console</h2>
            <p className="text-[0.6875rem] font-bold text-purple-300">Private — not shown on the projector</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-purple-200 transition"
            title="Close console"
          >
            <X className="w-5 h-5" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {/* Connection status */}
          <section className="grid grid-cols-2 gap-2">
            <div className="bg-white/5 border border-white/10 rounded-xl px-3 py-2">
              <div className="flex items-center gap-1.5 text-[0.625rem] font-black uppercase tracking-wider text-purple-300">
                <Users className="w-3.5 h-3.5" /> Players
              </div>
              <div className="text-2xl font-black text-white">{participants.length}</div>
              <div className="text-[0.625rem] font-bold text-purple-300">{connectedCount} connected</div>
            </div>
            <div className="bg-white/5 border border-white/10 rounded-xl px-3 py-2">
              <div className="flex items-center gap-1.5 text-[0.625rem] font-black uppercase tracking-wider text-purple-300">
                {session.connectionCounts?.total ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />} Live sockets
              </div>
              <div className="text-2xl font-black text-white">{session.connectionCounts?.total ?? 0}</div>
              <div className="text-[0.625rem] font-bold text-purple-300">
                {session.connectionCounts?.displays ?? 0} projector • {session.connectionCounts?.hosts ?? 0} host
              </div>
            </div>
          </section>

          {/* Projector controls */}
          <section className="space-y-2">
            <h3 className="text-[0.6875rem] font-black uppercase tracking-widest text-purple-300 flex items-center gap-1.5">
              <Maximize2 className="w-3.5 h-3.5" /> Projector
            </h3>
            <div className="flex gap-2">
              <button
                onClick={() => window.open(projectorUrl, '_blank', 'noopener')}
                className="flex-1 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-black flex items-center justify-center gap-1.5 transition"
              >
                <ExternalLink className="w-4 h-4" /> Open projector
              </button>
              <button
                onClick={handleCopyProjector}
                className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-black flex items-center justify-center gap-1.5 transition"
                title="Copy projector link"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => gameEngine.setLeaderboardVisible(session.pin, !(session.leaderboardVisible !== false))}
                className={`flex-1 px-3 py-2 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition ${
                  session.leaderboardVisible !== false
                    ? 'bg-emerald-500/20 border border-emerald-400/40 text-emerald-200'
                    : 'bg-white/10 hover:bg-white/20 text-purple-200'
                }`}
              >
                {session.leaderboardVisible !== false ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                {session.leaderboardVisible !== false ? 'Leaderboard shown' : 'Show leaderboard'}
              </button>
            </div>
            {session.revealMode && (
              <button
                onClick={() => gameEngine.revealOptions(session.pin)}
                disabled={session.optionsVisible !== false}
                className="w-full px-3 py-2 rounded-xl bg-amber-400 text-slate-950 text-xs font-black flex items-center justify-center gap-1.5 disabled:opacity-50 transition"
              >
                <Eye className="w-4 h-4" />
                {session.optionsVisible !== false ? 'Options already revealed' : 'Reveal options & start clock'}
              </button>
            )}
          </section>

          {/* Music */}
          <section className="space-y-2">
            <h3 className="text-[0.6875rem] font-black uppercase tracking-widest text-purple-300 flex items-center gap-1.5">
              <Music className="w-3.5 h-3.5" /> Projector music
            </h3>
            <div className="flex items-center gap-2">
              <button
                onClick={() =>
                  gameEngine.setMusicState(
                    session.pin,
                    !musicPlaying,
                    volume,
                    session.quiz.backgroundMusicUrl
                  )
                }
                className={`px-3 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 transition ${
                  musicPlaying ? 'bg-emerald-500/20 border border-emerald-400/40 text-emerald-200' : 'bg-white/10 hover:bg-white/20 text-purple-200'
                }`}
              >
                {musicPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                {musicPlaying ? 'Pause' : 'Play'}
              </button>
              <div className="flex-1 flex items-center gap-2 bg-white/5 border border-white/10 rounded-xl px-3 py-2">
                <Volume2 className="w-4 h-4 text-purple-300 shrink-0" />
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={volume}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setVolume(v);
                    if (musicPlaying) {
                      gameEngine.setMusicState(session.pin, true, v, session.quiz.backgroundMusicUrl);
                    }
                  }}
                  className="w-full accent-amber-400"
                />
                <span className="text-[0.625rem] font-black text-purple-200 w-8 text-right">{Math.round(volume * 100)}%</span>
              </div>
            </div>
            {!session.quiz.backgroundMusicUrl && (
              <p className="text-[0.625rem] font-bold text-purple-400">No background track set for this quiz.</p>
            )}
          </section>

          {/* Buzz controls */}
          {question?.type === 'BUZZ' && (
            <section className="space-y-2">
              <h3 className="text-[0.6875rem] font-black uppercase tracking-widest text-purple-300 flex items-center gap-1.5">
                <BellOff className="w-3.5 h-3.5" /> Buzz round
              </h3>
              <div className="flex gap-2">
                <button
                  onClick={() => gameEngine.stopBuzzing(session.pin, session.currentQuestionIndex)}
                  className="flex-1 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-purple-200 text-xs font-black flex items-center justify-center gap-1.5 transition"
                >
                  <BellOff className="w-4 h-4" /> Stop buzzing
                </button>
                <button
                  onClick={() => gameEngine.revealNoWinner(session.pin, session.currentQuestionIndex)}
                  className="flex-1 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-purple-200 text-xs font-black flex items-center justify-center gap-1.5 transition"
                >
                  <Flag className="w-4 h-4" /> No winner
                </button>
              </div>
              <p className="text-[0.625rem] font-bold text-purple-400">
                Wrong-answer penalty: {question.buzzPenalty ?? 0}% of the question's points.
              </p>
            </section>
          )}

          {/* Host notes */}
          <section className="space-y-2">
            <h3 className="text-[0.6875rem] font-black uppercase tracking-widest text-purple-300 flex items-center gap-1.5">
              <StickyNote className="w-3.5 h-3.5" /> Host notes
            </h3>
            <div className="bg-amber-400/10 border border-amber-300/30 rounded-xl px-3 py-2.5 text-xs font-bold text-amber-100 whitespace-pre-wrap min-h-[44px]">
              {question?.hostNotes || 'No notes for this question.'}
            </div>
            {question?.explanation && (
              <div className="bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-xs font-bold text-purple-100">
                <span className="block text-[0.625rem] font-black uppercase tracking-wider text-purple-300 mb-0.5">Explanation</span>
                {question.explanation}
              </div>
            )}
          </section>

          {/* Upcoming */}
          <section className="space-y-2">
            <h3 className="text-[0.6875rem] font-black uppercase tracking-widest text-purple-300 flex items-center gap-1.5">
              <ListOrdered className="w-3.5 h-3.5" /> Up next
            </h3>
            {nextQuestion ? (
              <div className="bg-white/5 border border-white/10 rounded-xl px-3 py-2.5">
                <div className="flex items-center gap-2 text-[0.625rem] font-black uppercase tracking-wider text-purple-300">
                  <span>Q{session.currentQuestionIndex + 2}</span>
                  {nextQuestion.round && <span className="text-amber-300">• {nextQuestion.round}</span>}
                  <span className="ml-auto">{nextQuestion.type.replace('_', ' ')}</span>
                </div>
                <p className="text-sm font-black text-white mt-1 line-clamp-2">{nextQuestion.title}</p>
              </div>
            ) : (
              <p className="text-xs font-bold text-purple-400">This is the last question.</p>
            )}
          </section>

          {/* Image diagnostics */}
          {question?.imageUrl && (
            <section className="space-y-2">
              <h3 className="text-[0.6875rem] font-black uppercase tracking-widest text-purple-300 flex items-center gap-1.5">
                <ImageIcon className="w-3.5 h-3.5" /> Media check
              </h3>
              <div className="bg-white/5 border border-white/10 rounded-xl px-3 py-2 flex items-center justify-between">
                <span className="text-xs font-bold text-purple-100 truncate max-w-[13.75rem]">Question image</span>
                <span
                  className={`text-[0.625rem] font-black px-2 py-0.5 rounded-full ${
                    imageStatus[question.imageUrl] === 'loaded'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : imageStatus[question.imageUrl] === 'error'
                      ? 'bg-rose-500/20 text-rose-300'
                      : 'bg-amber-500/20 text-amber-300'
                  }`}
                >
                  {imageStatus[question.imageUrl] || 'pending'}
                </span>
              </div>
              <p className="text-[0.625rem] font-bold text-purple-400">
                Cache: {cacheStats.entries}/32 images · {Math.round(cacheStats.estimatedBytes / (1024 * 1024))} MB / 24 MB
              </p>
            </section>
          )}

          {/* Participants */}
          <section className="space-y-2">
            <h3 className="text-[0.6875rem] font-black uppercase tracking-widest text-purple-300 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5" /> Participants ({participants.length})
            </h3>
            <div className="space-y-1 max-h-56 overflow-y-auto pr-1">
              {participants.map((p) => (
                <div key={p.id} className="flex items-center justify-between bg-white/5 border border-white/10 rounded-lg px-2.5 py-1.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className={`w-2 h-2 rounded-full shrink-0 ${p.isConnected !== false ? 'bg-emerald-400' : 'bg-slate-500'}`} />
                    <span className="text-xs font-black text-white truncate">{p.nickname}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[0.625rem] font-mono font-bold text-purple-300">{p.score.toLocaleString()}</span>
                    {session.status === 'LOBBY' && (
                      <button
                        onClick={() => gameEngine.kickParticipant(session.pin, p.id)}
                        className="p-1 text-purple-400 hover:text-rose-400 transition"
                        title={`Kick ${p.nickname}`}
                      >
                        <UserX className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
              {participants.length === 0 && (
                <p className="text-xs font-bold text-purple-400">No players yet.</p>
              )}
            </div>
          </section>

          {/* Save a copy */}
          <section>
            <button
              onClick={handleSaveCopy}
              className="w-full px-3 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-black flex items-center justify-center gap-1.5 transition"
            >
              <Download className="w-4 h-4" /> Save live game copy (.json)
            </button>
          </section>

          {/* Leave the game */}
          {onEndGame && (
            <section className="pt-1 border-t border-white/10">
              <EndGameControl
                onEndGame={onEndGame}
                block
                className="!bg-rose-500/20 hover:!bg-rose-500/30 !border-rose-400/40 !text-rose-100"
                label="End game & return to dashboard"
              />
            </section>
          )}
        </div>
      </aside>
    </div>
  );
};
