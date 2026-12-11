import React, { useState, useEffect } from 'react';
import { GameSession, Participant } from '../../types/game';
import { gameEngine } from '../../services/gameEngine';
import { sfx } from '../../services/audio';
import { FullBodyKahootCharacter } from '../common/FullBodyKahootCharacter';
import QRCode from 'qrcode';
import { copyText } from '../../utils/clipboard';
import { EndGameControl } from './EndGameControl';
import { 
  Users, 
  Lock, 
  Unlock, 
  Play, 
  X, 
  Copy, 
  Check, 
  Volume2, 
  VolumeX, 
  UserX,
  Sparkles,
  PanelRightOpen,
  MonitorPlay,
  Eye,
  EyeOff
} from 'lucide-react';

interface HostLobbyProps {
  session: GameSession;
  onStartGame: () => void;
  onCancelGame: () => void;
  onOpenConsole?: () => void;
}

export const HostLobby: React.FC<HostLobbyProps> = ({
  session: initialSession,
  onStartGame,
  onCancelGame,
  onOpenConsole,
}) => {
  const [session, setSession] = useState<GameSession>(initialSession);
  const [qrCodeUrl, setQrCodeUrl] = useState<string>('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [isMuted, setIsMuted] = useState(sfx.getMuted());

  const participants = Object.values(session.participants || {});
  const joinUrl = `${window.location.origin}/?pin=${session.pin}`;
  const maxPlayers = Number(session.maxParticipants) || 0;
  const isFull = maxPlayers > 0 && participants.length >= maxPlayers;

  // Generate QR Code for fast mobile joining
  useEffect(() => {
    QRCode.toDataURL(joinUrl, {
      width: 240,
      margin: 1.5,
      color: {
        dark: '#250854',
        light: '#ffffff',
      },
    })
      .then((url) => setQrCodeUrl(url))
      .catch((err) => console.error('Failed to generate QR Code:', err));
  }, [joinUrl]);

  // Subscribe to real-time events for this room
  useEffect(() => {
    const unsubscribe = gameEngine.subscribe(session.pin, (event, updatedSession) => {
      if (updatedSession) {
        setSession(updatedSession);
      }
      if (event.type === 'PLAYER_JOINED') {
        sfx.playTick(1.2);
      }
    });

    // Start lobby music
    sfx.startLobbyMusic();

    return () => {
      unsubscribe();
      sfx.stopMusic();
    };
  }, [session.pin]);

  // Handle room lock toggle
  const handleToggleLock = () => {
    const isLocked = gameEngine.toggleRoomLock(session.pin);
    setSession((prev) => ({ ...prev, isLocked }));
  };

  // Handle max participants change
  const handleMaxParticipantsChange = (limit: number) => {
    const ok = gameEngine.setMaxParticipants(session.pin, limit);
    if (!ok) {
      alert(`Cannot set the limit below the current player count (${participants.length}).`);
      return;
    }
    setSession((prev) => ({ ...prev, maxParticipants: limit }));
  };

  // Handle kick player
  const handleKick = (playerId: string) => {
    gameEngine.kickParticipant(session.pin, playerId);
  };

  // Copy Join Link (with a fallback for browsers that block the Clipboard API)
  const handleCopyLink = () => {
    copyText(joinUrl).then(() => {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    });
  };

  const toggleSound = () => {
    const next = !isMuted;
    sfx.setMuted(next);
    setIsMuted(next);
  };

  return (
    <div className="min-h-screen bg-[#46178F] text-white flex flex-col justify-between select-none font-sans relative overflow-x-hidden">
      {/* Background ambient lighting */}
      <div className="absolute inset-0 pointer-events-none opacity-20">
        <div className="absolute top-10 left-1/4 w-96 h-96 bg-purple-400 rounded-full blur-[100px]" />
        <div className="absolute bottom-10 right-1/4 w-96 h-96 bg-pink-500 rounded-full blur-[120px]" />
      </div>

      {/* TOP HEADER: Kahoot! Brand + Title + Quick Actions */}
      <header className="px-4 sm:px-8 py-2.5 sm:py-3.5 bg-[#381174]/95 border-b border-purple-800/40 flex flex-wrap items-center justify-between gap-2 shrink-0 z-10 shadow-md">
        <div className="flex items-center space-x-3 min-w-0">
          <span className="text-2xl font-black text-white tracking-tight">
            Quiz<span className="text-amber-400">Master</span>
          </span>
          <span className="text-xs text-purple-300 font-bold px-2 py-0.5 rounded-full bg-white/10 border border-white/10 hidden sm:inline-block">
            Host Screen
          </span>
          <span className="text-xs font-bold text-purple-200 hidden sm:inline-block">
            {session.quizTitle}
          </span>
        </div>

        {/* Room Controls */}
        <div className="flex items-center justify-end gap-2 overflow-x-auto scrollbar-none md:flex-wrap md:overflow-visible">
          {/* Private host console */}
          {onOpenConsole && (
            <button
              onClick={onOpenConsole}
              className="tap-target px-3 py-2 sm:py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-black transition flex items-center space-x-1.5 border border-white/20"
              title="Open private host console"
            >
              <PanelRightOpen className="w-4 h-4" />
              <span className="hidden sm:inline">Console</span>
            </button>
          )}

          {/* Projector window */}
          <button
            onClick={() => window.open(`${window.location.origin}/?display=${session.pin}`, '_blank', 'noopener')}
            className="tap-target px-3 py-2 sm:py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-black transition flex items-center space-x-1.5 border border-white/20"
            title="Open the read-only projector screen"
          >
            <MonitorPlay className="w-4 h-4" />
            <span className="hidden sm:inline">Projector</span>
          </button>

          {/* Two-step reveal toggle */}
          <button
            onClick={() => {
              const next = !session.revealMode;
              gameEngine.setRevealMode(session.pin, next);
              setSession((prev) => ({ ...prev, revealMode: next, optionsVisible: !next }));
            }}
            className={`tap-target px-3 py-2 sm:py-1.5 rounded-xl text-xs font-black transition flex items-center space-x-1.5 border ${
              session.revealMode
                ? 'bg-amber-400 text-slate-900 border-amber-300'
                : 'bg-white/15 text-white border-white/20 hover:bg-white/25'
            }`}
            title="Hide answer options until you reveal them"
          >
            {session.revealMode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            <span className="hidden md:inline">{session.revealMode ? 'Reveal step ON' : 'Reveal step'}</span>
          </button>

          {/* Sound Toggle */}
          <button
            onClick={toggleSound}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 transition text-purple-200"
            title="Toggle SFX"
          >
            {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
          </button>

          {/* Lock / Unlock Toggle */}
          <button
            onClick={handleToggleLock}
            className={`tap-target px-3 py-2 sm:py-1.5 rounded-xl text-xs font-black transition flex items-center space-x-1.5 border ${
              session.isLocked
                ? 'bg-amber-400 text-slate-900 border-amber-300 shadow-sm'
                : 'bg-white/15 text-white border-white/20 hover:bg-white/25'
            }`}
          >
            {session.isLocked ? (
              <>
                <Lock className="w-4 h-4" />
                <span>Locked</span>
              </>
            ) : (
              <>
                <Unlock className="w-4 h-4 text-purple-300" />
                <span>Lock</span>
              </>
            )}
          </button>

          {/* Max Participants Selector */}
          <div
            className="flex items-center space-x-1.5 bg-white/10 border border-white/20 rounded-xl px-2.5 py-2 sm:py-1.5"
            title="Maximum participants allowed in this game"
          >
            <Users className="w-4 h-4 text-purple-200 shrink-0" />
            <select
              value={maxPlayers}
              onChange={(e) => handleMaxParticipantsChange(Number(e.target.value))}
              className="bg-transparent text-white text-xs font-black focus:outline-none cursor-pointer min-h-[32px] py-0.5"
            >
              <option value={0} className="text-slate-900">No limit</option>
              {[10, 25, 50, 100, 200, 500].map((n) => (
                <option key={n} value={n} disabled={n < participants.length} className="text-slate-900">
                  Max {n}
                </option>
              ))}
            </select>
          </div>

          {/* Copy Direct Join Link */}
          <button
            onClick={handleCopyLink}
            className="tap-target px-3 py-2 sm:py-1.5 bg-white/15 hover:bg-white/25 text-white border border-white/20 rounded-xl text-xs font-black transition flex items-center space-x-1.5"
          >
            {copiedLink ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4 text-purple-300" />}
            <span>{copiedLink ? 'Copied' : 'Copy link'}</span>
          </button>

          {/* End game / leave lobby */}
          <EndGameControl
            onEndGame={() => {
              gameEngine.endGame(session.pin);
              onCancelGame();
            }}
            className="!bg-white/15 !text-purple-200 !border-white/20 hover:!bg-rose-500/30 hover:!text-rose-100"
          />
        </div>
      </header>

      {/* CENTER PRESENTATION STAGE: Kahoot Giant Banner */}
      <main className="flex-1 max-w-6xl w-full mx-auto p-4 sm:p-8 flex flex-col justify-between z-10">
        {/* TOP BANNER: Instruction + Big PIN + QR Code */}
        <div className="bg-white rounded-3xl shadow-[0_15px_35px_rgba(0,0,0,0.3)] p-4 sm:p-6 border-b-6 border-slate-300 flex flex-col md:flex-row items-center justify-between gap-3 sm:gap-6">
          <div className="text-center md:text-left space-y-2 flex-1">
            <span className="text-xs font-black uppercase tracking-widest text-purple-700 bg-purple-100 px-3 py-1 rounded-full border border-purple-200">
              Join at
            </span>
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-black text-slate-900 tracking-tight break-all">
              {typeof window !== 'undefined' ? window.location.host : 'QuizMaster'}
            </h1>
            <p className="text-xs sm:text-sm font-bold text-slate-500">
              with Game PIN:
            </p>
            <div className="pt-1">
              <span className="text-4xl sm:text-6xl md:text-7xl font-black tracking-widest text-slate-900 font-mono select-all">
                {session.pin.slice(0, 3)} {session.pin.slice(3)}
              </span>
            </div>
          </div>

          {/* QR code + Copy link tab */}
          <div className="bg-slate-50 p-3.5 rounded-2xl shadow-inner border-2 border-slate-200 shrink-0 text-center flex flex-col items-center gap-2">
            {qrCodeUrl ? (
              <img
                src={qrCodeUrl}
                alt="Scan to Join"
                className="w-28 h-28 sm:w-40 sm:h-40 rounded-xl object-contain"
              />
            ) : (
              <div className="w-28 h-28 sm:w-40 sm:h-40 rounded-xl bg-white border border-slate-200 animate-pulse" />
            )}
            <span className="text-[0.6875rem] font-black text-slate-700">Scan with camera to join</span>
            <button
              onClick={handleCopyLink}
              className={`w-full px-3 py-2 rounded-lg text-xs font-black transition flex items-center justify-center gap-1.5 ${
                copiedLink ? 'bg-emerald-500 text-white' : 'bg-[#46178F] hover:bg-purple-800 text-white'
              }`}
            >
              {copiedLink ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{copiedLink ? 'Copied' : 'Copy link'}</span>
            </button>
          </div>
        </div>

        {/* PARTICIPANTS STAGE */}
        <div className="my-3 sm:my-4 flex-1 flex flex-col min-h-[6.875rem] sm:min-h-[9.375rem]">
          <div className="flex items-center justify-between mb-4 px-2">
            <div className="flex items-center space-x-2">
              <Users className="w-5 h-5 text-amber-300" />
              <h3 className="text-base font-black text-white">
                Players ({participants.length}{maxPlayers > 0 ? ` / ${maxPlayers}` : ''})
              </h3>
              {isFull && (
                <span className="px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[0.625rem] font-black uppercase tracking-wider">
                  Full
                </span>
              )}
            </div>

            {participants.length === 0 && (
              <span className="text-xs text-purple-200 font-bold animate-pulse">
                Waiting for players to join...
              </span>
            )}
          </div>

          {/* Player Cards */}
          {participants.length > 0 ? (
            <div className="flex-1 flex flex-wrap gap-3.5 content-start overflow-y-auto max-h-[min(45dvh,18.75rem)] p-1">
              {participants.map((p) => (
                <div
                  key={p.id}
                  className="bg-white text-slate-900 rounded-2xl px-4 py-2 flex items-center space-x-3 shadow-lg border-b-4 border-slate-300 group transition-all duration-200 animate-in zoom-in-95 hover:scale-105"
                >
                  <FullBodyKahootCharacter avatarKey={p.avatar} size="sm" animate={true} />
                  <span className="text-base font-black tracking-tight max-w-[9.375rem] truncate">
                    {p.nickname}
                  </span>
                  <button
                    onClick={() => handleKick(p.id)}
                    title={`Kick ${p.nickname}`}
                    className="opacity-0 group-hover:opacity-100 qm-hover-reveal p-1 text-slate-400 hover:text-rose-600 transition"
                  >
                    <UserX className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8 bg-white/5 rounded-3xl border-2 border-dashed border-white/20">
              <span className="text-sm font-black text-purple-200">
                No players in lobby yet
              </span>
              <p className="text-xs text-purple-300/80 mt-1">
                Open a new tab or use a mobile device and enter PIN <strong className="text-white font-mono">{session.pin}</strong>
              </p>
            </div>
          )}
        </div>
      </main>

      {/* BOTTOM FOOTER WITH GIANT START BUTTON */}
      <footer className="sticky bottom-0 safe-bottom px-4 sm:px-8 py-2.5 sm:py-4 bg-[#381174]/95 border-t border-purple-800/40 flex flex-wrap items-center justify-between gap-3 z-10 shadow-2xl">
        <div className="flex items-center space-x-2 text-xs font-bold text-purple-200">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
          <span>QuizMaster Engine Active</span>
        </div>

        <button
          onClick={onStartGame}
          disabled={participants.length === 0}
          className={`px-8 sm:px-10 py-3 sm:py-4 rounded-2xl font-black text-base sm:text-lg transition flex items-center space-x-2.5 shadow-2xl active:scale-95 border-b-4 ${
            participants.length > 0
              ? 'bg-emerald-500 hover:bg-emerald-600 active:bg-emerald-700 text-white border-emerald-700 cursor-pointer shadow-emerald-500/30'
              : 'bg-slate-700/60 text-slate-400 border-slate-800 cursor-not-allowed opacity-50'
          }`}
        >
          <Play className="w-5 h-5 fill-current" />
          <span>Start ({participants.length})</span>
        </button>
      </footer>
    </div>
  );
};
