import React, { useState, useEffect } from 'react';
import { Participant, GameEvent } from '../../types/game';
import { gameEngine } from '../../services/gameEngine';
import { sfx } from '../../services/audio';
import { FullBodyKahootCharacter } from '../common/FullBodyKahootCharacter';
import { FullBodyCharacterModal } from '../common/FullBodyCharacterModal';
import {
  Clock,
  LogOut,
  AlertTriangle,
  Play,
  Pencil,
} from 'lucide-react';

interface PlayerLobbyProps {
  pin: string;
  participant: Participant;
  onLeaveGame: () => void;
  onGameStarted: () => void;
}

export const PlayerLobby: React.FC<PlayerLobbyProps> = ({
  pin,
  participant,
  onLeaveGame,
  onGameStarted,
}) => {
  const [kicked, setKicked] = useState(false);
  const [gameStarted, setGameStarted] = useState(false);
  const [avatarKey, setAvatarKey] = useState(participant.avatar);
  const [isCustomizerOpen, setIsCustomizerOpen] = useState(false);

  useEffect(() => {
    setAvatarKey(participant.avatar);
  }, [participant.avatar]);

  useEffect(() => {
    const unsubscribe = gameEngine.subscribe(pin, (event: GameEvent) => {
      if (event.type === 'PLAYER_KICKED' && event.playerId === participant.id) {
        setKicked(true);
        sfx.playIncorrect();
      }

      if (event.type === 'GAME_STARTED') {
        setGameStarted(true);
        sfx.playCorrect();
        setTimeout(() => {
          onGameStarted();
        }, 1200);
      }

      if (event.type === 'GAME_ENDED') {
        onLeaveGame();
      }
    });

    return () => unsubscribe();
  }, [pin, participant.id, onGameStarted, onLeaveGame]);

  const handleSaveAvatar = (newKey: string) => {
    setAvatarKey(newKey);
    gameEngine.updateParticipantAvatar(pin, participant.id, newKey);
  };

  if (kicked) {
    return (
      <div className="fixed inset-0 bg-[#09233E] flex items-center justify-center p-4">
        <div className="w-full max-w-sm bg-white rounded-2xl shadow-2xl p-6 text-center space-y-4 border-b-4 border-slate-300">
          <div className="w-14 h-14 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
            <AlertTriangle className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-black text-slate-900">Removed from Room</h2>
          <p className="text-xs text-slate-500 font-bold">
            The host removed you from the game session.
          </p>
          <button
            onClick={onLeaveGame}
            className="w-full py-3 bg-[#333333] hover:bg-slate-900 text-white font-black text-sm rounded-xl transition cursor-pointer border-b-4 border-black"
          >
            Back to Join
          </button>
        </div>
      </div>
    );
  }

  if (gameStarted) {
    return (
      <div className="fixed inset-0 bg-[#46178F] flex flex-col items-center justify-center p-6 text-white text-center select-none overflow-hidden">
        <div className="mb-4 relative">
          <div className="absolute inset-0 bg-amber-400/20 rounded-full blur-2xl scale-125 animate-pulse" />
          <FullBodyKahootCharacter avatarKey={avatarKey} size="xl" animate={true} pose="spirit" />
        </div>
        <h2 className="text-4xl sm:text-5xl font-black tracking-tight mb-2 drop-shadow-lg">
          Get Ready!
        </h2>
        <p className="text-base sm:text-lg text-amber-300 font-extrabold animate-pulse">
          Feel the spirit of the quiz!
        </p>
      </div>
    );
  }

  return (
    <div className="pl-root fixed inset-0 bg-[#09233E] flex flex-col justify-between items-center py-6 px-4 select-none font-sans overflow-y-auto">
      {/* Top Status Pill */}
      <header className="pl-header text-center pt-2">
        <div className="inline-flex max-w-full items-center space-x-2 px-4 py-1.5 bg-white/10 rounded-full border border-white/15 text-emerald-300 text-xs font-black">
          <span className="w-2 h-2 shrink-0 rounded-full bg-emerald-400 animate-ping" />
          <span className="min-w-0">You're in! See your nickname on screen?</span>
        </div>
      </header>

      {/* Center Authentic Kahoot Character Stage (Exact match to uploaded screenshot) */}
      <div className="pl-stage my-auto flex w-full max-w-full flex-col items-center">
        <div className="relative max-w-full">
          {/* White Circular Pencil Edit Button in top-right corner */}
          <button
            onClick={() => setIsCustomizerOpen(true)}
            title="Customize Character & Accessory"
            className="absolute -top-3 -right-3 w-10 h-10 rounded-full bg-white text-slate-900 shadow-lg flex items-center justify-center hover:scale-110 active:scale-95 transition z-20 cursor-pointer"
          >
            <Pencil className="w-5 h-5 stroke-[2.2]" />
          </button>

          {/* Slightly lighter navy rounded square character frame */}
          <div
            onClick={() => setIsCustomizerOpen(true)}
            className="char-frame w-64 h-64 sm:w-72 sm:h-72 max-w-full bg-[#0E3156] rounded-2xl shadow-[0_12px_32px_rgba(0,0,0,0.45)] flex items-center justify-center cursor-pointer hover:bg-[#113964] transition"
          >
            <FullBodyKahootCharacter avatarKey={avatarKey} size="xl" animate={true} />
          </div>
        </div>

        {/* Bold White Nickname Underneath */}
        <h2 className="pl-name mt-5 text-4xl sm:text-5xl font-black text-white tracking-tight drop-shadow-md text-center">
          {participant.nickname}
        </h2>

        <div className="pl-wait mt-4 flex items-center justify-center space-x-2 text-xs text-sky-200/80 font-bold">
          <Clock className="w-4 h-4 animate-spin text-sky-300" />
          <span>Waiting for host to start...</span>
        </div>
      </div>

      {/* Footer */}
      <footer className="pl-footer text-center py-2 flex flex-col items-center space-y-2">
        <button
          onClick={onLeaveGame}
          className="text-xs font-bold text-slate-300 hover:text-white flex items-center justify-center space-x-1 underline cursor-pointer px-3 py-2 tap-target"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Leave game</span>
        </button>
        <span className="text-[0.6875rem] font-bold text-slate-400/70">PIN: {pin}</span>
      </footer>

      {/* Character Customizer Modal */}
      {isCustomizerOpen && (
        <FullBodyCharacterModal
          isOpen={isCustomizerOpen}
          onClose={() => setIsCustomizerOpen(false)}
          avatarKey={avatarKey}
          onSaveAvatar={handleSaveAvatar}
        />
      )}
    </div>
  );
};
