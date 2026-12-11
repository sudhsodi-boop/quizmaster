import React, { useState } from 'react';
import {
  FullBodyKahootCharacter,
  KAHOOT_CHARACTERS_LIST,
  KAHOOT_ACCESSORIES_LIST,
  KahootCharacterId,
  KahootAccessoryId,
  parseFullBodyAvatar,
  formatFullBodyAvatar,
} from './FullBodyKahootCharacter';
import { CharacterHeadSvg, AccessorySvg } from './KahootCharacterParts';
import { sfx } from '../../services/audio';
import { X } from 'lucide-react';

interface FullBodyCharacterModalProps {
  isOpen: boolean;
  onClose: () => void;
  avatarKey: string;
  onSaveAvatar: (newAvatarKey: string) => void;
}

export const FullBodyCharacterModal: React.FC<FullBodyCharacterModalProps> = ({
  isOpen,
  onClose,
  avatarKey,
  onSaveAvatar,
}) => {
  const initial = parseFullBodyAvatar(avatarKey);
  const [character, setCharacter] = useState<KahootCharacterId>(initial.character);
  const [accessory, setAccessory] = useState<KahootAccessoryId>(initial.accessory);
  const [activeTab, setActiveTab] = useState<'character' | 'accessory'>('character');

  if (!isOpen) return null;

  const currentKey = formatFullBodyAvatar({ character, accessory });

  const handleSelectCharacter = (id: KahootCharacterId) => {
    setCharacter(id);
    sfx.playTick(1.2);
  };

  const handleSelectAccessory = (id: KahootAccessoryId) => {
    setAccessory(id);
    sfx.playTick(1.4);
  };

  const handleDone = () => {
    sfx.playCorrect();
    onSaveAvatar(currentKey);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 select-none font-sans">
      {/* Light Sky Blue Kahoot Modal Backdrop */}
      <div
        className="fixed inset-0 bg-[#DFEEF9]/95 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      {/* Main Studio Modal Window */}
      <div className="relative w-full max-w-xl bg-[#EBF5FC] rounded-3xl shadow-2xl overflow-hidden z-10 flex flex-col max-h-[94dvh] border border-white">
        {/* Top Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 left-4 w-9 h-9 rounded-full bg-white shadow-md text-slate-800 flex items-center justify-center hover:bg-slate-50 transition active:scale-95 z-20 cursor-pointer"
          title="Close"
        >
          <X className="w-5 h-5 stroke-[2.5]" />
        </button>

        {/* Top Character Stage Preview (Peeking over the white tab panel like Screenshot 1) */}
        <div className="h-44 sm:h-48 pt-4 flex flex-col items-center justify-end relative overflow-visible">
          <div className="transform translate-y-6 z-0">
            <FullBodyKahootCharacter avatarKey={currentKey} size="lg" animate={true} />
          </div>
        </div>

        {/* White Lower Sheet */}
        <div className="relative z-10 bg-white rounded-t-3xl shadow-[0_-4px_20px_rgba(0,0,0,0.06)] flex flex-col flex-1 min-h-0">
          {/* Two-Tab Segmented Header (Character | Accessory) */}
          <div className="px-4 pt-3 pb-2 border-b border-slate-100">
            <div className="flex items-center border border-slate-200 rounded-xl overflow-hidden bg-white">
              <button
                onClick={() => setActiveTab('character')}
                className={`flex-1 py-2.5 text-sm font-extrabold transition cursor-pointer relative ${
                  activeTab === 'character'
                    ? 'text-slate-900 bg-white'
                    : 'text-slate-500 bg-slate-50/70 hover:text-slate-800'
                }`}
              >
                Character
                {activeTab === 'character' && (
                  <span className="absolute bottom-0 inset-x-0 h-[2.5px] bg-slate-700" />
                )}
              </button>
              <div className="w-[1px] h-7 bg-slate-200" />
              <button
                onClick={() => setActiveTab('accessory')}
                className={`flex-1 py-2.5 text-sm font-extrabold transition cursor-pointer relative ${
                  activeTab === 'accessory'
                    ? 'text-slate-900 bg-white'
                    : 'text-slate-500 bg-slate-50/70 hover:text-slate-800'
                }`}
              >
                Accessory
                {activeTab === 'accessory' && (
                  <span className="absolute bottom-0 inset-x-0 h-[2.5px] bg-slate-700" />
                )}
              </button>
            </div>
          </div>

          {/* 5-Column Scrollable Grid */}
          <div className="flex-1 overflow-y-auto px-4 py-3 min-h-[min(45dvh,18.125rem)]">
            {/* TAB 1: ALL 34 UNIQUE KAHOOT CHARACTERS */}
            {activeTab === 'character' && (
              <div className="grid grid-cols-5 gap-2.5">
                {KAHOOT_CHARACTERS_LIST.map((c) => {
                  const isSelected = character === c.id;
                  return (
                    <button
                      key={c.id}
                      onClick={() => handleSelectCharacter(c.id)}
                      title={c.name}
                      className={`
                        aspect-square rounded-xl bg-[#F4F5F7] p-1.5 flex items-center justify-center
                        transition-all duration-150 cursor-pointer border-2
                        ${
                          isSelected
                            ? 'border-slate-800 bg-white shadow-sm scale-[0.98]'
                            : 'border-transparent hover:border-slate-300 hover:bg-slate-100'
                        }
                      `}
                    >
                      <svg viewBox="32 10 136 122" className="w-full h-full overflow-visible">
                        <CharacterHeadSvg character={c.id} animateEyes={false} />
                      </svg>
                    </button>
                  );
                })}
              </div>
            )}

            {/* TAB 2: ALL 36 ACCESSORIES */}
            {activeTab === 'accessory' && (
              <div className="grid grid-cols-5 gap-2.5">
                {KAHOOT_ACCESSORIES_LIST.map((a) => {
                  const isSelected = accessory === a.id;
                  return (
                    <button
                      key={a.id}
                      onClick={() => handleSelectAccessory(a.id)}
                      title={a.name}
                      className={`
                        aspect-square rounded-xl bg-[#F4F5F7] p-1.5 flex items-center justify-center
                        transition-all duration-150 cursor-pointer border-2
                        ${
                          isSelected
                            ? 'border-slate-800 bg-white shadow-sm scale-[0.98]'
                            : 'border-transparent hover:border-slate-300 hover:bg-slate-100'
                        }
                      `}
                    >
                      <svg viewBox="32 10 136 122" className="w-full h-full overflow-visible">
                        {/* Neutral Gray Mannequin Head Silhouette */}
                        <g opacity="0.9">
                          <circle cx="56" cy="78" r="12" fill="#E2E8F0" />
                          <circle cx="144" cy="78" r="12" fill="#E2E8F0" />
                          <rect x="58" y="42" width="84" height="72" rx="34" fill="#E2E8F0" />
                          {/* Little spiky top hair silhouette */}
                          <path d="M 88 44 L 94 32 L 100 42 L 106 32 L 112 44" fill="#E2E8F0" />
                        </g>

                        {/* Actual Accessory Overlay */}
                        <AccessorySvg accessory={a.id} />

                        {a.id === 'none' && (
                          <line
                            x1="70"
                            y1="52"
                            x2="130"
                            y2="102"
                            stroke="#94A3B8"
                            strokeWidth="6"
                            strokeLinecap="round"
                          />
                        )}
                      </svg>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Bottom Clean White "Done" Footer (Matches Screenshot 1) */}
          <div className="border-t border-slate-200 bg-white">
            <button
              onClick={handleDone}
              className="w-full py-3.5 text-center font-black text-base text-slate-900 hover:bg-slate-50 active:bg-slate-100 transition cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
