import React from 'react';
import {
  KAHOOT_CHARACTERS_LIST,
  KAHOOT_ACCESSORIES_LIST,
  KahootCharacterId,
  KahootAccessoryId,
  CharacterHeadSvg,
  AccessorySvg,
} from './KahootCharacterParts';

export type { KahootCharacterId, KahootAccessoryId };
export { KAHOOT_CHARACTERS_LIST, KAHOOT_ACCESSORIES_LIST };

export interface KahootCharacterConfig {
  character: KahootCharacterId;
  accessory: KahootAccessoryId;
  shirt: string;
  pants: string;
  shoes: string;
}

export function parseFullBodyAvatar(avatarString: string): KahootCharacterConfig {
  if (!avatarString) {
    return { character: 'mouse', accessory: 'flower-crown', shirt: '#06B6D4', pants: '#EF4444', shoes: '#1D4ED8' };
  }

  const parts = avatarString.split(':');
  const character = (KAHOOT_CHARACTERS_LIST.some((c) => c.id === parts[0]) ? parts[0] : 'mouse') as KahootCharacterId;
  const accessory = (KAHOOT_ACCESSORIES_LIST.some((a) => a.id === parts[1]) ? parts[1] : 'flower-crown') as KahootAccessoryId;
  const charDef = KAHOOT_CHARACTERS_LIST.find((c) => c.id === character) || KAHOOT_CHARACTERS_LIST[6];

  const shirt = parts[2] || charDef.shirt;
  const pants = parts[3] || charDef.pants;
  const shoes = parts[4] || charDef.shoes;

  return { character, accessory, shirt, pants, shoes };
}

export function formatFullBodyAvatar(config: Partial<KahootCharacterConfig> & { hat?: string }): string {
  const c = config.character || 'mouse';
  const a = (config.accessory || config.hat || 'flower-crown') as KahootAccessoryId;
  const charDef = KAHOOT_CHARACTERS_LIST.find((ch) => ch.id === c) || KAHOOT_CHARACTERS_LIST[6];
  const s = config.shirt || charDef.shirt;
  const p = config.pants || charDef.pants;
  const sh = config.shoes || charDef.shoes;
  return `${c}:${a}:${s}:${p}:${sh}`;
}

export const BASE_CHARACTERS = KAHOOT_CHARACTERS_LIST.map((c) => ({
  id: c.id,
  name: c.name,
  color: c.fur,
}));

export const HEADWEAR_OPTIONS = KAHOOT_ACCESSORIES_LIST;
export const EYEWEAR_OPTIONS = [{ id: 'none', name: 'None' }];
export const OUTFIT_OPTIONS = [{ id: 'hoodie', name: 'Outfit' }];

export const FullBodyKahootCharacter: React.FC<{
  avatarKey: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  animate?: boolean;
  pose?: 'idle' | 'cheer' | 'spirit';
}> = ({ avatarKey, size = 'md', className = '', animate = true, pose = 'idle' }) => {
  const config = parseFullBodyAvatar(avatarKey);

  // Sized in rem so the character scales with the fluid root font size, like
  // every other panel and control. (75/110/160/220px at a 16px root.)
  const dimensions = {
    sm: { width: '4.6875rem', height: '4.6875rem' },
    md: { width: '6.875rem', height: '6.875rem' },
    lg: { width: '10rem', height: '10rem' },
    xl: { width: '13.75rem', height: '13.75rem' },
  }[size];

  // Motion class mappings according to pose
  const bodyAnimClass = animate
    ? pose === 'cheer'
      ? 'anim-kahoot-cheer-body'
      : pose === 'spirit'
      ? 'anim-kahoot-spirit-body'
      : 'anim-kahoot-body'
    : '';

  const headAnimClass = animate
    ? pose === 'cheer'
      ? 'anim-kahoot-cheer-head'
      : pose === 'spirit'
      ? 'anim-kahoot-spirit-head'
      : 'anim-kahoot-head'
    : '';

  const leftArmAnimClass = animate
    ? pose === 'cheer'
      ? 'anim-kahoot-cheer-left-arm'
      : pose === 'spirit'
      ? 'anim-kahoot-spirit-left-arm'
      : 'anim-kahoot-left-arm'
    : '';

  const rightArmAnimClass = animate
    ? pose === 'cheer'
      ? 'anim-kahoot-cheer-right-arm'
      : pose === 'spirit'
      ? 'anim-kahoot-spirit-right-arm'
      : 'anim-kahoot-right-arm'
    : '';

  const jumpAnimClass = animate
    ? pose === 'cheer'
      ? 'anim-kahoot-cheer-pop'
      : pose === 'spirit'
      ? 'anim-kahoot-spirit-jump'
      : ''
    : '';

  const legsAnimClass = animate
    ? pose === 'cheer'
      ? 'anim-kahoot-cheer-legs'
      : pose === 'idle'
      ? 'anim-kahoot-legs'
      : ''
    : '';

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 select-none ${className}`}
      style={{ width: dimensions.width, height: dimensions.height }}
    >
      <svg
        viewBox="0 0 200 200"
        className="w-full h-full overflow-visible drop-shadow-md"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <radialGradient id="ground-shadow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#000000" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* 1. GROUND CONTACT SHADOW */}
        <ellipse cx="100" cy="188" rx="56" ry="8" fill="url(#ground-shadow)" />

        <g id="character-rig" className={jumpAnimClass}>
          {/* 2. CHUNKY ATHLETIC SPREAD LEGS (Inverted V Stance) */}
          <g id="legs-group" className={legsAnimClass}>
            <path
              d="M 82 142 Q 74 158 66 172"
              fill="none"
              stroke={config.pants}
              strokeWidth="14"
              strokeLinecap="round"
            />
            <path
              d="M 118 142 Q 126 158 134 172"
              fill="none"
              stroke={config.pants}
              strokeWidth="14"
              strokeLinecap="round"
            />

            {/* Left High-Top Sneaker */}
            <g transform="translate(48, 162)">
              <rect x="12" y="0" width="16" height="12" rx="4" fill={config.shoes} />
              <circle cx="20" cy="5" r="2.5" fill="#FFFFFF" />
              <path d="M 4 8 C 4 3, 26 3, 28 8 L 28 17 C 28 20, 0 20, 0 17 Z" fill={config.shoes} />
              <rect x="0" y="16" width="30" height="5" rx="2.5" fill="#FFFFFF" />
            </g>

            {/* Right High-Top Sneaker */}
            <g transform="translate(122, 162)">
              <rect x="2" y="0" width="16" height="12" rx="4" fill={config.shoes} />
              <circle cx="10" cy="5" r="2.5" fill="#FFFFFF" />
              <path d="M 2 8 C 2 3, 24 3, 26 8 L 26 17 C 26 20, -2 20, -2 17 Z" fill={config.shoes} />
              <rect x="-2" y="16" width="30" height="5" rx="2.5" fill="#FFFFFF" />
            </g>
          </g>

          {/* 3. TORSO (Organic Breathing Bounce) */}
          <g id="body-group" className={bodyAnimClass}>
            <path d="M 76 136 Q 100 148 124 136 L 126 148 Q 100 156 74 148 Z" fill={config.pants} />

            {/* Sweater Torso */}
            <rect x="70" y="112" width="60" height="28" rx="14" fill={config.shirt} />
            <path d="M 72 136 Q 100 142 128 136" stroke="#000000" strokeOpacity="0.15" strokeWidth="3.5" strokeLinecap="round" fill="none" />

            {/* 4. OVERSIZED CARTOON GLOVES — Raised peace/victory pose when cheering, ready stance otherwise */}
            {pose === 'cheer' ? (
              <>
                <g id="left-arm" className={leftArmAnimClass}>
                  <path d="M 74 116 Q 44 112 35 88" fill="none" stroke={config.shirt} strokeWidth="13" strokeLinecap="round" />
                  <ellipse cx="34" cy="86" rx="8.5" ry="5.5" transform="rotate(-22 34 86)" fill="#F8FAFC" stroke="#E2E8F0" strokeWidth="1.5" />
                  <g transform="rotate(-12 31 74)">
                    <ellipse cx="29" cy="70" rx="13" ry="12" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
                    <ellipse cx="34" cy="52" rx="4.5" ry="12" transform="rotate(8 34 52)" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
                    <ellipse cx="22" cy="53" rx="4.5" ry="11.5" transform="rotate(-22 22 53)" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
                    <ellipse cx="17" cy="68" rx="5.5" ry="4.5" transform="rotate(-20 17 68)" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
                    <ellipse cx="21" cy="75" rx="6" ry="4.5" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
                    <ellipse cx="33" cy="69" rx="7" ry="4.8" transform="rotate(24 33 69)" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
                  </g>
                </g>

                <g id="right-arm" className={rightArmAnimClass}>
                  <path d="M 126 116 Q 156 112 165 88" fill="none" stroke={config.shirt} strokeWidth="13" strokeLinecap="round" />
                  <ellipse cx="166" cy="86" rx="8.5" ry="5.5" transform="rotate(22 166 86)" fill="#F8FAFC" stroke="#E2E8F0" strokeWidth="1.5" />
                  <g transform="rotate(12 169 74)">
                    <ellipse cx="171" cy="70" rx="13" ry="12" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
                    <ellipse cx="166" cy="52" rx="4.5" ry="12" transform="rotate(-8 166 52)" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
                    <ellipse cx="178" cy="53" rx="4.5" ry="11.5" transform="rotate(22 178 53)" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
                    <ellipse cx="183" cy="68" rx="5.5" ry="4.5" transform="rotate(20 183 68)" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
                    <ellipse cx="179" cy="75" rx="6" ry="4.5" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
                    <ellipse cx="167" cy="69" rx="7" ry="4.8" transform="rotate(-24 167 69)" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
                  </g>
                </g>
              </>
            ) : (
              <>
                <g id="left-arm" className={leftArmAnimClass}>
                  <path d="M 76 118 Q 50 114 44 128" fill="none" stroke={config.shirt} strokeWidth="13" strokeLinecap="round" />
                  <ellipse cx="42" cy="130" rx="9" ry="6" fill="#F8FAFC" stroke="#E2E8F0" strokeWidth="1.5" />
                  <g transform="translate(16, 126)">
                    <ellipse cx="22" cy="18" rx="18" ry="14" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
                    <ellipse cx="8" cy="10" rx="7" ry="5" transform="rotate(-30 8 10)" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
                    <ellipse cx="6" cy="18" rx="8" ry="5" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
                    <ellipse cx="10" cy="26" rx="9" ry="5" transform="rotate(15 10 26)" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
                    <ellipse cx="18" cy="30" rx="8" ry="5" transform="rotate(35 18 30)" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
                  </g>
                </g>

                <g id="right-arm" className={rightArmAnimClass}>
                  <path d="M 124 118 Q 150 114 156 128" fill="none" stroke={config.shirt} strokeWidth="13" strokeLinecap="round" />
                  <ellipse cx="158" cy="130" rx="9" ry="6" fill="#F8FAFC" stroke="#E2E8F0" strokeWidth="1.5" />
                  <g transform="translate(142, 126)">
                    <ellipse cx="16" cy="18" rx="18" ry="14" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
                    <ellipse cx="30" cy="10" rx="7" ry="5" transform="rotate(30 30 10)" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
                    <ellipse cx="32" cy="18" rx="8" ry="5" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
                    <ellipse cx="28" cy="26" rx="9" ry="5" transform="rotate(-15 28 26)" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
                    <ellipse cx="20" cy="30" rx="8" ry="5" transform="rotate(-35 20 30)" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
                  </g>
                </g>
              </>
            )}

            {/* 5. DISTINCT CHARACTER HEAD + ACCESSORY */}
            <g id="head-group" className={headAnimClass}>
              <CharacterHeadSvg character={config.character} animateEyes={animate} />
              <AccessorySvg accessory={config.accessory} />
            </g>
          </g>
        </g>
      </svg>
    </div>
  );
};
