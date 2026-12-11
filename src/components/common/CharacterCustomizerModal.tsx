import React, { useState } from 'react';
import { 
  KahootAvatar, 
  ANIMALS, 
  ACCESSORIES, 
  AnimalType, 
  AccessoryType, 
  parseAvatarKey, 
  formatAvatarKey 
} from './KahootAvatar';
import { sfx } from '../../services/audio';
import { Modal } from './Modal';
import { Shuffle, Check, Sparkles, X } from 'lucide-react';

interface CharacterCustomizerModalProps {
  isOpen: boolean;
  onClose: () => void;
  avatarKey: string;
  onSaveAvatar: (newAvatarKey: string) => void;
}

export const CharacterCustomizerModal: React.FC<CharacterCustomizerModalProps> = ({
  isOpen,
  onClose,
  avatarKey,
  onSaveAvatar,
}) => {
  const initial = parseAvatarKey(avatarKey);
  const [selectedAnimal, setSelectedAnimal] = useState<AnimalType>(initial.animal);
  const [selectedAccessory, setSelectedAccessory] = useState<AccessoryType>(initial.accessory);
  const [activeTab, setActiveTab] = useState<'character' | 'accessory'>('character');
  const [isSpinning, setIsSpinning] = useState(false);

  const currentKey = formatAvatarKey(selectedAnimal, selectedAccessory);
  const currentAnimalDef = ANIMALS.find((a) => a.id === selectedAnimal) || ANIMALS[0];
  const currentAccDef = ACCESSORIES.find((acc) => acc.id === selectedAccessory) || ACCESSORIES[0];

  // Spin & randomize both character and accessory
  const handleShuffle = () => {
    setIsSpinning(true);
    sfx.playTick(1.4);

    let count = 0;
    const interval = setInterval(() => {
      const randAnimal = ANIMALS[Math.floor(Math.random() * ANIMALS.length)].id;
      const randAcc = ACCESSORIES[Math.floor(Math.random() * ACCESSORIES.length)].id;
      setSelectedAnimal(randAnimal);
      setSelectedAccessory(randAcc);
      count++;
      if (count > 6) {
        clearInterval(interval);
        setIsSpinning(false);
        sfx.playCorrect();
      }
    }, 60);
  };

  const handleDone = () => {
    onSaveAvatar(currentKey);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} maxWidth="md">
      <div className="space-y-5">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-lg font-black text-slate-900 tracking-tight">
              Customize Your Character
            </h3>
            <p className="text-xs text-slate-400">
              Mix and match animal faces and quirky accessories
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Live Preview Card with Ambient Glow */}
        <div className="relative py-6 px-4 bg-gradient-to-tr from-slate-950 via-slate-900 to-indigo-950 rounded-3xl border border-slate-800 text-white flex flex-col items-center justify-center overflow-hidden shadow-xl">
          <div
            className="absolute inset-0 opacity-25 blur-2xl transition-all duration-500"
            style={{ backgroundColor: currentAnimalDef.bgColor }}
          />

          <div className={`relative z-10 transition-transform ${isSpinning ? 'rotate-180 scale-110' : 'hover:scale-105'}`}>
            <KahootAvatar avatarKey={currentKey} size="xl" />
          </div>

          <div className="relative z-10 mt-3 flex items-center space-x-2">
            <span className="text-base font-extrabold text-white tracking-wide">
              {currentAnimalDef.name}
            </span>
            <span className="text-xs text-slate-400">•</span>
            <span className="text-xs font-semibold text-brand-300">
              {currentAccDef.name}
            </span>
          </div>

          <button
            type="button"
            onClick={handleShuffle}
            disabled={isSpinning}
            className="relative z-10 mt-3 px-4 py-1.5 bg-white/15 hover:bg-white/25 active:scale-95 border border-white/20 rounded-full text-xs font-bold text-white flex items-center space-x-1.5 transition shadow-sm backdrop-blur-xs"
          >
            <Shuffle className={`w-3.5 h-3.5 ${isSpinning ? 'animate-spin' : ''}`} />
            <span>Randomize</span>
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="flex bg-slate-100 p-1 rounded-xl">
          <button
            type="button"
            onClick={() => setActiveTab('character')}
            className={`flex-1 py-2 text-xs font-bold rounded-lg transition ${
              activeTab === 'character' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            🐾 Characters ({ANIMALS.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('accessory')}
            className={`flex-1 py-2 text-xs font-bold rounded-lg transition ${
              activeTab === 'accessory' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            🎩 Hats & Accessories ({ACCESSORIES.length})
          </button>
        </div>

        {/* Tab 1: Animal Characters Grid */}
        {activeTab === 'character' && (
          <div className="grid grid-cols-4 sm:grid-cols-6 gap-2.5 max-h-56 overflow-y-auto p-1">
            {ANIMALS.map((a) => {
              const isSelected = selectedAnimal === a.id;
              const sampleKey = formatAvatarKey(a.id, 'none');
              return (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => {
                    setSelectedAnimal(a.id);
                    sfx.playTick(1.1);
                  }}
                  className={`p-2 rounded-2xl border text-center transition flex flex-col items-center space-y-1 ${
                    isSelected
                      ? 'border-brand-500 bg-brand-50 shadow-md ring-2 ring-brand-500/30 scale-105'
                      : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <KahootAvatar avatarKey={sampleKey} size="sm" />
                  <span className="text-[0.625rem] font-bold text-slate-800 truncate w-full">
                    {a.name}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Tab 2: Accessories Grid */}
        {activeTab === 'accessory' && (
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 max-h-56 overflow-y-auto p-1">
            {ACCESSORIES.map((acc) => {
              const isSelected = selectedAccessory === acc.id;
              const sampleKey = formatAvatarKey(selectedAnimal, acc.id);
              return (
                <button
                  key={acc.id}
                  type="button"
                  onClick={() => {
                    setSelectedAccessory(acc.id);
                    sfx.playTick(1.2);
                  }}
                  className={`p-2 rounded-2xl border text-center transition flex flex-col items-center space-y-1 ${
                    isSelected
                      ? 'border-brand-500 bg-brand-50 shadow-md ring-2 ring-brand-500/30 scale-105'
                      : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <KahootAvatar avatarKey={sampleKey} size="sm" />
                  <span className="text-[0.625rem] font-bold text-slate-800 truncate w-full">
                    {acc.name}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Action Buttons */}
        <div className="pt-2 border-t border-slate-100 flex items-center justify-end space-x-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleDone}
            className="px-6 py-2.5 bg-brand-600 hover:bg-brand-700 text-white text-xs font-black rounded-xl shadow-md shadow-brand-500/20 active:scale-95 transition flex items-center space-x-1.5"
          >
            <Check className="w-4 h-4" />
            <span>Apply Character</span>
          </button>
        </div>
      </div>
    </Modal>
  );
};
