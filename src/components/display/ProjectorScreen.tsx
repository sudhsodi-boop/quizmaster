import React, { useEffect, useMemo, useRef, useState } from 'react';
import { GameSession } from '../../types/game';
import { gameEngine } from '../../services/gameEngine';
import { FullBodyKahootCharacter } from '../common/FullBodyKahootCharacter';
import { Maximize2, Minimize2, Wifi, WifiOff, Lock, Music, Copy, Check } from 'lucide-react';
import { ReactionOverlay } from '../common/Reactions';
import QRCode from 'qrcode';
import { copyText } from '../../utils/clipboard';

interface ProjectorScreenProps {
  pin: string;
  displayToken?: string;
}

const CARD_THEMES = [
  { bg: 'bg-[#E21B3C]', shadow: 'shadow-[0_10px_0_#990F24]', shape: 'triangle' },
  { bg: 'bg-[#1368CE]', shadow: 'shadow-[0_10px_0_#0A3B7A]', shape: 'diamond' },
  { bg: 'bg-[#FFA602]', shadow: 'shadow-[0_10px_0_#B36F00]', shape: 'circle' },
  { bg: 'bg-[#26890C]', shadow: 'shadow-[0_10px_0_#144D06]', shape: 'square' },
  { bg: 'bg-[#8B5CF6]', shadow: 'shadow-[0_10px_0_#5B21B6]', shape: 'triangle' },
  { bg: 'bg-[#EC4899]', shadow: 'shadow-[0_10px_0_#9D174D]', shape: 'diamond' },
];

const ShapeIcon: React.FC<{ shape: string; className?: string }> = ({ shape, className = 'w-10 h-10' }) => {
  if (shape === 'triangle') {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="white">
        <polygon points="24,5 45,43 3,43" />
      </svg>
    );
  }
  if (shape === 'diamond') {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="white">
        <polygon points="24,4 44,24 24,44 4,24" />
      </svg>
    );
  }
  if (shape === 'circle') {
    return (
      <svg viewBox="0 0 48 48" className={className} fill="white">
        <circle cx="24" cy="24" r="20" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 48 48" className={className} fill="white">
      <rect x="6" y="6" width="36" height="36" rx="5" />
    </svg>
  );
};

export const ProjectorScreen: React.FC<ProjectorScreenProps> = ({ pin }) => {
  const [session, setSession] = useState<GameSession | null>(null);
  const [connected, setConnected] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [remaining, setRemaining] = useState(0);
  const [copiedJoin, setCopiedJoin] = useState(false);
  const [qrCodeUrl, setQrCodeUrl] = useState('');
  const [showRoundBanner, setShowRoundBanner] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const lastRoundRef = useRef<string | null>(null);

  // Load the session and subscribe to live updates
  useEffect(() => {
    let cancelled = false;
    gameEngine.fetchSession(pin).then((s) => {
      if (!cancelled && s) setSession(s);
    });
    const unsub = gameEngine.subscribe(
      pin,
      (_event, updated) => {
        setConnected(true);
        if (updated) setSession(updated);
      },
      'display'
    );
    const onOnline = () => setConnected(true);
    const onOffline = () => setConnected(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    const health = setInterval(() => {
      fetch('/api/health')
        .then((r) => setConnected(r.ok))
        .catch(() => setConnected(false));
    }, 15000);
    return () => {
      cancelled = true;
      unsub();
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      clearInterval(health);
    };
  }, [pin]);

  const joinUrl = useMemo(
    () => (typeof window !== 'undefined' ? `${window.location.origin}/?pin=${pin}` : ''),
    [pin]
  );

  const handleCopyJoinLink = () => {
    copyText(joinUrl).then(() => {
      setCopiedJoin(true);
      setTimeout(() => setCopiedJoin(false), 2000);
    });
  };

  useEffect(() => {
    if (!joinUrl) return;
    QRCode.toDataURL(joinUrl, { width: 320, margin: 1, color: { dark: '#250854', light: '#ffffff' } })
      .then(setQrCodeUrl)
      .catch(() => {});
  }, [joinUrl]);

  // Countdown driven by the session clock
  const question = session?.quiz.questions[session.currentQuestionIndex];
  const duration = session?.currentQuestionDuration || question?.timeLimit || 20;
  useEffect(() => {
    if (!session || session.status !== 'QUESTION_ACTIVE' || session.optionsVisible === false) {
      setRemaining(duration);
      return;
    }
    const tick = () => {
      const start = session.questionStartTime || session.optionsRevealedAt || Date.now();
      const elapsed = (Date.now() - start) / 1000;
      setRemaining(Math.max(duration - elapsed, 0));
    };
    tick();
    const id = setInterval(tick, 100);
    return () => clearInterval(id);
  }, [session?.status, session?.questionStartTime, session?.optionsRevealedAt, session?.optionsVisible, duration, session]);

  // Round announcement banner
  useEffect(() => {
    const round = session?.roundAnnouncement;
    if (round && round !== lastRoundRef.current) {
      lastRoundRef.current = round;
      setShowRoundBanner(true);
      const t = setTimeout(() => setShowRoundBanner(false), 4500);
      return () => clearTimeout(t);
    }
  }, [session?.roundAnnouncement]);

  // Broadcast music playback
  useEffect(() => {
    const state = session?.musicState;
    if (!state?.playing || !state.trackUrl) {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      return;
    }
    if (!audioRef.current || audioRef.current.src !== state.trackUrl) {
      audioRef.current?.pause();
      const el = new Audio(state.trackUrl);
      el.loop = true;
      audioRef.current = el;
    }
    audioRef.current.volume = state.volume ?? 0.5;
    audioRef.current.play().catch(() => {});
  }, [session?.musicState?.playing, session?.musicState?.trackUrl, session?.musicState?.volume]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen?.().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  useEffect(() => {
    const onChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  if (!session) {
    return (
      <div className="min-h-screen bg-[#46178F] text-white flex flex-col items-center justify-center gap-4">
        <div className="text-2xl font-black">Connecting to game {pin}…</div>
        <div className="text-sm text-purple-200">Make sure the host has started this game.</div>
      </div>
    );
  }

  const participants = Object.values(session.participants || {});
  const status = session.status;
  const optionsVisible = session.optionsVisible !== false;

  return (
    <div className="min-h-screen bg-[#46178F] text-white flex flex-col overflow-hidden select-none font-sans relative">
      {/* Ambient background */}
      <div className="absolute inset-0 pointer-events-none opacity-20">
        <div className="absolute top-0 left-1/4 w-[40rem] h-[40rem] bg-purple-400 rounded-full blur-[140px]" />
        <div className="absolute bottom-0 right-1/4 w-[40rem] h-[40rem] bg-pink-500 rounded-full blur-[160px]" />
      </div>

      {/* Top bar */}
      <header className="relative z-10 flex items-center justify-between px-8 py-3 bg-[#381174]/80 border-b border-purple-800/40">
        <div className="flex items-center gap-3">
          <span className="text-2xl font-black tracking-tight">
            Quiz<span className="text-amber-400">Master</span>
          </span>
          <span className="text-[0.625rem] font-black uppercase tracking-widest px-2 py-0.5 rounded-full bg-white/10 border border-white/15 text-purple-200">
            Projector
          </span>
          {session.roundAnnouncement && (
            <span className="text-xs font-black text-amber-300 bg-amber-400/10 border border-amber-300/30 px-3 py-1 rounded-full">
              {session.roundAnnouncement}
            </span>
          )}
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs font-black font-mono text-purple-200">
            PIN {session.pin}
          </span>
          <span className={`flex items-center gap-1.5 text-[0.6875rem] font-black px-2.5 py-1 rounded-full border ${
            connected ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300' : 'bg-rose-500/15 border-rose-400/40 text-rose-300'
          }`}>
            {connected ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
            {connected ? 'Live' : 'Reconnecting'}
          </span>
          {session.musicState?.playing && <Music className="w-4 h-4 text-amber-300 animate-pulse" />}
          <button
            onClick={toggleFullscreen}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 transition"
            title="Toggle fullscreen"
          >
            {isFullscreen ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* Round banner */}
      {showRoundBanner && session.roundAnnouncement && (
        <div className="relative z-20 mx-auto mt-4 px-10 py-3 rounded-2xl bg-amber-400 text-slate-950 text-2xl font-black shadow-2xl animate-in zoom-in-95">
          Round: {session.roundAnnouncement}
        </div>
      )}

      {/* Body */}
      <main className="relative z-10 flex-1 flex flex-col px-8 py-4">
        {(status === 'LOBBY' || status === 'STARTING') && (
          <div className="flex-1 flex flex-col items-center justify-center gap-6">
            <div className="text-center">
              <p className="text-sm font-black uppercase tracking-[0.3em] text-purple-300 mb-2">Join at</p>
              <h1 className="text-2xl sm:text-4xl md:text-5xl font-black break-all px-2">{typeof window !== 'undefined' ? window.location.host : 'QuizMaster'}</h1>
              <p className="text-base sm:text-lg font-bold text-purple-200 mt-2">with Game PIN</p>
              <div className="text-5xl sm:text-7xl md:text-9xl font-black font-mono tracking-wider sm:tracking-widest mt-2">
                {session.pin.slice(0, 3)} {session.pin.slice(3)}
              </div>
            </div>
            <div className="flex flex-col md:flex-row items-center justify-center gap-6">
              {qrCodeUrl && (
                <div className="bg-white p-3 rounded-2xl shadow-2xl">
                  <img src={qrCodeUrl} alt="Scan to join" className="w-32 h-32 sm:w-44 sm:h-44 md:w-52 md:h-52" />
                </div>
              )}
              <div className="flex flex-col items-center gap-3">
                <button
                  onClick={handleCopyJoinLink}
                  className={`px-5 py-2.5 rounded-xl text-sm font-black transition flex items-center gap-2 shadow-lg ${
                    copiedJoin ? 'bg-emerald-500 text-white' : 'bg-white text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  {copiedJoin ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  {copiedJoin ? 'Link copied' : 'Copy link'}
                </button>
                <div className="text-center">
                  <div className="text-5xl font-black text-amber-300">{participants.length}</div>
                  <div className="text-sm font-black uppercase tracking-widest text-purple-200">players ready</div>
                  {session.isLocked && (
                    <div className="mt-3 flex items-center justify-center gap-2 text-amber-300 text-sm font-black">
                      <Lock className="w-4 h-4" /> Room locked
                    </div>
                  )}
                </div>
              </div>
            </div>
            <div className="flex flex-wrap justify-center gap-3 max-w-5xl">
              {participants.slice(0, 12).map((p) => (
                <div key={p.id} className="flex items-center gap-2 bg-white text-slate-900 rounded-xl px-3 py-1.5 shadow-lg">
                  <FullBodyKahootCharacter avatarKey={p.avatar} size="sm" animate={true} />
                  <span className="font-black text-sm max-w-[7.5rem] truncate">{p.nickname}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {(status === 'QUESTION_INTRO' || status === 'QUESTION_ACTIVE') && question && (
          <div className="flex-1 flex flex-col gap-3">
            <div className="bg-white text-slate-900 rounded-2xl px-8 py-4 text-center shadow-2xl border-b-4 border-slate-300">
              <div className="text-[0.6875rem] font-black uppercase tracking-widest text-purple-700 mb-1">
                Question {session.currentQuestionIndex + 1} of {session.quiz.questions.length}
              </div>
              <h2 className="qm-question-text font-black">{question.title}</h2>
            </div>

            <div className="flex items-center justify-between gap-4 flex-1 min-h-0">
              <div className="flex flex-col items-center shrink-0">
                <div className="w-28 h-28 md:w-36 md:h-36 rounded-full bg-[#381174] border-4 border-purple-900/60 flex items-center justify-center">
                  <span className="text-4xl md:text-6xl font-black font-mono">{Math.ceil(remaining)}</span>
                </div>
                <span className="text-[0.625rem] font-black uppercase tracking-widest text-purple-300 mt-2">Seconds</span>
              </div>

              <div className="flex-1 flex items-center justify-center min-h-0">
                {question.imageUrl ? (
                  <img
                    src={question.imageUrl}
                    alt=""
                    className="max-h-[38dvh] max-w-full object-contain rounded-2xl border-4 border-white/20 shadow-2xl"
                  />
                ) : (
                  <div className="w-40 h-40 rounded-3xl bg-white/10 border-2 border-dashed border-white/20 flex items-center justify-center text-white/40 text-5xl font-black">
                    ?
                  </div>
                )}
              </div>

              <div className="flex flex-col items-center shrink-0">
                <div className="w-28 h-28 md:w-36 md:h-36 rounded-full bg-[#381174] border-4 border-purple-900/60 flex flex-col items-center justify-center">
                  <span className="text-4xl md:text-5xl font-black font-mono leading-none">
                    {question.type === 'BUZZ'
                      ? (session.buzzQueue?.[session.currentQuestionIndex] || []).length
                      : Object.keys(session.questionAnswers?.[session.currentQuestionIndex] || {}).length}
                  </span>
                  <span className="text-[0.625rem] font-bold text-purple-300 mt-1">of {participants.length}</span>
                </div>
                <span className="text-[0.625rem] font-black uppercase tracking-widest text-purple-300 mt-2">
                  {question.type === 'BUZZ' ? 'Buzzes' : 'Answers'}
                </span>
              </div>
            </div>

            {optionsVisible ? (
              <div className={`grid gap-3 ${question.options.length > 4 ? 'grid-cols-3' : 'grid-cols-2'}`}>
                {question.options.map((opt, i) => {
                  const theme = CARD_THEMES[i % CARD_THEMES.length];
                  return (
                    <div key={opt.id} className={`${theme.bg} ${theme.shadow} rounded-2xl px-5 py-4 flex items-center gap-3 border-2 border-white/20`}>
                      <ShapeIcon shape={theme.shape} className="w-8 h-8 shrink-0" />
                      <span className="qm-answer-text font-black">{opt.text}</span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="bg-white/10 border-2 border-dashed border-white/25 rounded-2xl py-8 text-center">
                <p className="text-xl font-black text-purple-200">Answer options hidden</p>
                <p className="text-sm font-bold text-purple-300/80 mt-1">The host will reveal them to start the clock.</p>
              </div>
            )}
          </div>
        )}

        {status === 'QUESTION_RESULTS' && session.questionResults && question && (
          <div className="flex-1 flex flex-col gap-4">
            <div className="bg-white text-slate-900 rounded-2xl px-8 py-3 text-center shadow-2xl border-b-4 border-slate-300">
              <div className="text-[0.6875rem] font-black uppercase tracking-widest text-purple-700">
                Question {session.questionResults.questionIndex + 1} results
              </div>
              <h2 className="qm-question-text-sm font-black">{question.title}</h2>
            </div>
            <div className="flex-1 flex items-end justify-center gap-4 md:gap-8 pb-4">
              {question.options.map((opt, i) => {
                const count = session.questionResults?.answerDistribution[opt.id] || 0;
                const max = Math.max(1, ...question.options.map((o) => session.questionResults?.answerDistribution[o.id] || 0));
                const isCorrect = session.questionResults?.correctOptionIds.includes(opt.id);
                const theme = CARD_THEMES[i % CARD_THEMES.length];
                return (
                  <div key={opt.id} className="flex-1 max-w-[13.75rem] flex flex-col items-center justify-end">
                    <span className="text-3xl font-black font-mono mb-2">{count}</span>
                    <div className="w-full h-[38dvh] bg-black/25 rounded-2xl p-2 flex flex-col justify-end border-2 border-white/20">
                      <div
                        className={`w-full ${theme.bg} rounded-xl transition-all duration-700 flex items-center justify-center`}
                        style={{ height: `${Math.max(10, (count / max) * 100)}%` }}
                      >
                        <ShapeIcon shape={theme.shape} className="w-8 h-8" />
                      </div>
                    </div>
                    <div className={`mt-3 text-center text-sm font-black ${isCorrect ? 'text-emerald-300' : 'text-white/80'}`}>
                      {opt.text}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {status === 'LEADERBOARD' && session.leaderboardVisible !== false && (
          <div className="flex-1 flex flex-col items-center justify-center gap-4">
            <h2 className="text-4xl md:text-6xl font-black">Leaderboard</h2>
            <div className="w-full max-w-4xl space-y-3">
              {(session.leaderboard || []).slice(0, 5).map((entry) => (
                <div
                  key={entry.playerId}
                  className={`flex items-center justify-between bg-white text-slate-900 rounded-2xl px-6 py-3 shadow-xl border-b-4 border-slate-300 ${
                    entry.rank === 1 ? 'ring-4 ring-amber-300/80' : ''
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <div className={`w-11 h-11 rounded-xl font-black text-xl flex items-center justify-center ${
                      entry.rank === 1 ? 'bg-amber-400 text-slate-950' : 'bg-[#46178F] text-white'
                    }`}>
                      {entry.rank}
                    </div>
                    <FullBodyKahootCharacter avatarKey={entry.avatar} size="md" animate={true} pose="cheer" />
                    <span className="text-xl md:text-2xl font-black">{entry.nickname}</span>
                  </div>
                  <span className="text-2xl md:text-3xl font-black font-mono">{entry.score.toLocaleString()}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {status === 'LEADERBOARD' && session.leaderboardVisible === false && (
          <div className="flex-1 flex flex-col items-center justify-center gap-3">
            <h2 className="text-4xl md:text-6xl font-black">Question complete</h2>
            <p className="text-lg font-bold text-purple-200">Waiting for the host to show the leaderboard…</p>
          </div>
        )}

        {status === 'PODIUM' && (
          <div className="flex-1 flex flex-col items-center justify-center gap-6">
            <h2 className="text-4xl md:text-6xl font-black text-amber-300">Final Podium</h2>
            <div className="flex items-end justify-center gap-6 w-full max-w-4xl">
              {[2, 1, 3].map((rank) => {
                const entry = (session.leaderboard || []).find((e) => e.rank === rank);
                if (!entry) return <div key={rank} className="flex-1" />;
                const heights: Record<number, string> = { 1: 'h-64', 2: 'h-48', 3: 'h-36' };
                const colors: Record<number, string> = {
                  1: 'bg-amber-400 text-slate-950',
                  2: 'bg-slate-300 text-slate-900',
                  3: 'bg-amber-700 text-white',
                };
                return (
                  <div key={rank} className="flex-1 flex flex-col items-center">
                    <FullBodyKahootCharacter avatarKey={entry.avatar} size="lg" animate={true} pose="cheer" />
                    <div className="text-lg font-black mt-2">{entry.nickname}</div>
                    <div className="text-sm font-black font-mono text-purple-200 mb-2">{entry.score.toLocaleString()} pts</div>
                    <div className={`w-full ${heights[rank]} ${colors[rank]} rounded-t-2xl flex items-start justify-center pt-4 text-4xl font-black shadow-2xl`}>
                      {rank}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {status === 'ENDED' && (
          <div className="flex-1 flex flex-col items-center justify-center gap-3">
            <h2 className="text-4xl md:text-6xl font-black">Game ended</h2>
            <p className="text-lg font-bold text-purple-200">Thanks for playing!</p>
          </div>
        )}
      </main>

      {/* Footer status */}
      <footer className="relative z-10 px-8 py-2 bg-[#381174]/80 border-t border-purple-800/40 flex items-center justify-between text-[0.6875rem] font-bold text-purple-300">
        <span>{session.quizTitle}</span>
        <span>
          {participants.length} players • {session.connectionCounts?.total ?? 0} connections
        </span>
      </footer>

      <ReactionOverlay reactions={session.reactions} />
    </div>
  );
};
