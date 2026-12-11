import React, { useState, useEffect } from 'react';
import { gameEngine } from '../../services/gameEngine';
import { Participant } from '../../types/game';
import { 
  FullBodyKahootCharacter, 
  BASE_CHARACTERS, 
  HEADWEAR_OPTIONS, 
  EYEWEAR_OPTIONS, 
  OUTFIT_OPTIONS, 
  formatFullBodyAvatar, 
  parseFullBodyAvatar 
} from '../common/FullBodyKahootCharacter';
import { FullBodyCharacterModal } from '../common/FullBodyCharacterModal';
import { sfx } from '../../services/audio';
import { ArrowRight, AlertCircle, Shuffle, Sparkles, Check } from 'lucide-react';

interface JoinScreenProps {
  initialPin?: string;
  onJoinSuccess: (pin: string, participant: Participant) => void;
  onGoToDashboard: () => void;
}

export const JoinScreen: React.FC<JoinScreenProps> = ({
  initialPin = '',
  onJoinSuccess,
  onGoToDashboard,
}) => {
  // Step 1: PIN entry, Step 2: Nickname + Avatar
  const [step, setStep] = useState<'pin' | 'nickname'>('pin');
  const [pin, setPin] = useState(initialPin);
  const [nickname, setNickname] = useState('');
  const [avatarKey, setAvatarKey] = useState<string>(() =>
    formatFullBodyAvatar({ character: 'mouse', accessory: 'flower-crown' })
  );
  const [isCustomizerOpen, setIsCustomizerOpen] = useState(false);
  const [isSpinning, setIsSpinning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Check URL query parameter on mount (e.g. ?pin=123456)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search);
      const queryPin = urlParams.get('pin');
      if (queryPin) {
        const clean = queryPin.replace(/\D/g, '');
        setPin(clean);
        if (clean.length === 6) {
          gameEngine.fetchSession(clean).then((session) => {
            if (!session) {
              setError('We could not find a game with that PIN. Please check the host screen.');
              return;
            }
            if (session.status !== 'LOBBY') {
              setError('This game has already started and cannot be joined.');
              return;
            }
            if (session.isLocked) {
              setError('This room is currently locked by the host.');
              return;
            }
            setStep('nickname');
          });
        }
      }
    }
  }, []);

  const { character, accessory } = parseFullBodyAvatar(avatarKey);
  const currentChar = BASE_CHARACTERS.find((b) => b.id === character) || BASE_CHARACTERS[0];
  const currentHead = HEADWEAR_OPTIONS.find((h) => h.id === accessory) || HEADWEAR_OPTIONS[0];

  // Quick Shuffle character
  const handleShuffle = () => {
    setIsSpinning(true);
    sfx.playTick(1.4);

    let count = 0;
    const interval = setInterval(() => {
      const randChar = BASE_CHARACTERS[Math.floor(Math.random() * BASE_CHARACTERS.length)].id;
      const randHead = HEADWEAR_OPTIONS[Math.floor(Math.random() * HEADWEAR_OPTIONS.length)].id;

      setAvatarKey(formatFullBodyAvatar({ character: randChar, accessory: randHead }));
      count++;
      if (count > 7) {
        clearInterval(interval);
        setIsSpinning(false);
        sfx.playCorrect();
      }
    }, 50);
  };

  // Handle PIN Submission
  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanPin = pin.trim().replace(/\s/g, '');
    if (cleanPin.length !== 6) {
      setError('Please enter a 6-digit Game PIN.');
      return;
    }

    setLoading(true);
    try {
      const session = await gameEngine.fetchSession(cleanPin);
      if (!session) {
        setError('We could not find a game with that PIN. Please check the host screen.');
        return;
      }

      if (session.status !== 'LOBBY') {
        setError('This game has already started and cannot be joined.');
        return;
      }

      if (session.isLocked) {
        setError('This room is currently locked by the host.');
        return;
      }

      sfx.playTick(1.2);
      setStep('nickname');
    } finally {
      setLoading(false);
    }
  };

  // Handle Nickname Submission & Final Join
  const handleNicknameSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!nickname.trim()) {
      setError('Please enter a nickname.');
      return;
    }

    setLoading(true);

    try {
      const cleanPin = pin.trim().replace(/\s/g, '');
      const result = await gameEngine.joinSessionAsync(cleanPin, nickname, avatarKey);
      if (result.success && result.participant) {
        sfx.playCorrect();
        onJoinSuccess(cleanPin, result.participant);
      } else {
        setError(result.error || 'Failed to enter game room.');
      }
    } catch (err: unknown) {
      const error = err as Error;
      setError(error.message || 'Error connecting to room.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="join-root fixed inset-0 bg-[#46178F] flex flex-col justify-between items-center py-6 px-4 select-none font-sans overflow-y-auto">
      {/* Background ambient lighting */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none opacity-20">
        <div className="absolute top-10 left-1/2 -translate-x-1/2 w-96 h-96 bg-purple-500 rounded-full blur-[100px]" />
      </div>

      {/* TOP: Brand Logo Header */}
      <header className="join-head z-10 text-center pt-2">
        <div className="flex items-center justify-center space-x-1.5 mb-1">
          <span className="join-logo text-4xl sm:text-5xl font-black tracking-tight text-white drop-shadow-md">
            Quiz<span className="text-amber-400">Master</span>
          </span>
        </div>
      </header>

      {/* CENTER: Kahoot White Card Box */}
      <div className="w-full max-w-sm z-10 my-auto">
        <div className="join-card bg-white rounded-2xl shadow-[0_12px_30px_rgba(0,0,0,0.35)] p-6 sm:p-7 border-b-4 border-slate-300 text-center">
          {error && (
            <div className="p-3 mb-4 bg-rose-50 border-2 border-rose-200 rounded-xl text-rose-700 text-xs font-bold flex items-center space-x-2 text-left animate-in fade-in">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          {/* STEP 1: ENTER GAME PIN */}
          {step === 'pin' && (
            <form onSubmit={handlePinSubmit} className="space-y-4">
              <div>
                <input
                  type="text"
                  maxLength={6}
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                  placeholder="Game PIN"
                  autoFocus
                  className="join-pin-input w-full text-center text-3xl font-black tracking-wider py-3.5 px-4 rounded-xl border-2 border-slate-300 focus:border-[#46178F] focus:outline-none focus:ring-4 focus:ring-purple-200 placeholder:text-slate-300 placeholder:font-extrabold font-mono transition text-slate-900"
                />
              </div>

              <button
                type="submit"
                className="join-pin-btn w-full py-4 bg-[#333333] hover:bg-slate-900 active:scale-95 text-white font-black text-base rounded-xl transition shadow-md flex items-center justify-center space-x-2 cursor-pointer border-b-4 border-black"
              >
                <span>Enter</span>
              </button>
            </form>
          )}

          {/* STEP 2: NICKNAME & CHARACTER */}
          {step === 'nickname' && (
            <div className="join-nick space-y-4">
              {/* Character Avatar Preview & Shuffle */}
              <div className="join-avatar-card relative py-4 px-3 bg-gradient-to-b from-purple-50 to-slate-100 rounded-2xl border-2 border-purple-200 flex flex-col items-center">
                <div className="absolute top-2 right-2 flex items-center space-x-1">
                  <button
                    type="button"
                    onClick={handleShuffle}
                    disabled={isSpinning}
                    className="p-1.5 tap-target rounded-lg bg-white shadow-xs hover:bg-slate-50 text-purple-700 transition active:scale-95 border border-purple-200"
                    title="Shuffle character"
                  >
                    <Shuffle className={`w-3.5 h-3.5 ${isSpinning ? 'animate-spin' : ''}`} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsCustomizerOpen(true)}
                    className="px-2 py-1 tap-target rounded-lg bg-white shadow-xs hover:bg-slate-50 text-purple-700 text-[0.6875rem] font-black transition active:scale-95 border border-purple-200"
                  >
                    Edit
                  </button>
                </div>

                <div
                  onClick={() => setIsCustomizerOpen(true)}
                  className="join-avatar cursor-pointer transition-transform hover:scale-105 active:scale-95 my-1"
                >
                  <FullBodyKahootCharacter avatarKey={avatarKey} size="lg" animate={!isSpinning} />
                </div>

                <span className="text-xs font-black text-slate-700 tracking-wide">
                  {currentChar.name} {currentHead.id !== 'none' ? `• ${currentHead.name}` : ''}
                </span>
              </div>

              <form onSubmit={handleNicknameSubmit} className="space-y-3">
                <div>
                  <input
                    type="text"
                    maxLength={20}
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                    placeholder="Nickname"
                    autoFocus
                    className="join-nick-input w-full text-center text-xl font-black py-3 px-4 rounded-xl border-2 border-slate-300 focus:border-[#46178F] focus:outline-none focus:ring-4 focus:ring-purple-200 placeholder:text-slate-300 placeholder:font-extrabold transition text-slate-900"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="join-nick-btn w-full py-4 bg-[#333333] hover:bg-slate-900 active:scale-95 disabled:opacity-50 text-white font-black text-base rounded-xl transition shadow-md flex items-center justify-center space-x-2 cursor-pointer border-b-4 border-black"
                >
                  <span>{loading ? 'Joining...' : 'OK, go!'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setStep('pin')}
                  className="text-xs font-extrabold text-slate-400 hover:text-slate-600 underline inline-flex items-center justify-center px-3 py-2 tap-target"
                >
                  Change PIN ({pin})
                </button>
              </form>
            </div>
          )}
        </div>

        {/* Host switch link below */}
        <div className="join-hostlink mt-4 text-center">
          <button
            onClick={onGoToDashboard}
            className="text-xs font-black text-purple-200 hover:text-white underline tracking-wide inline-flex items-center justify-center px-3 py-2 tap-target"
          >
            Create or host a quiz
          </button>
        </div>
      </div>

      {/* FOOTER */}
      <footer className="join-footer z-10 text-center py-2 text-[0.6875rem] font-bold text-purple-200/60">
        QuizMaster Live Quiz Platform
      </footer>

      {/* Character Customizer Studio Modal */}
      {isCustomizerOpen && (
        <FullBodyCharacterModal
          isOpen={isCustomizerOpen}
          onClose={() => setIsCustomizerOpen(false)}
          avatarKey={avatarKey}
          onSaveAvatar={(newKey) => setAvatarKey(newKey)}
        />
      )}
    </div>
  );
};
