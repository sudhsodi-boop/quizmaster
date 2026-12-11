import React from 'react';

export type AnimalType = 
  | 'pug' 
  | 'fox' 
  | 'panda' 
  | 'cat' 
  | 'frog' 
  | 'bunny' 
  | 'unicorn' 
  | 'penguin' 
  | 'koala' 
  | 'tiger' 
  | 'owl' 
  | 'monster';

export type AccessoryType = 
  | 'none' 
  | 'crown' 
  | 'headphones' 
  | 'sunglasses' 
  | 'glasses' 
  | 'party-hat' 
  | 'beanie' 
  | 'chef-hat' 
  | 'wizard-hat' 
  | 'ninja' 
  | 'flower' 
  | 'halo';

export interface AnimalDef {
  id: AnimalType;
  name: string;
  bgColor: string;
}

export interface AccessoryDef {
  id: AccessoryType;
  name: string;
}

export const ANIMALS: AnimalDef[] = [
  { id: 'fox', name: 'Fox', bgColor: '#FF5722' },
  { id: 'panda', name: 'Panda', bgColor: '#263238' },
  { id: 'pug', name: 'Pug', bgColor: '#8D6E63' },
  { id: 'cat', name: 'Cat', bgColor: '#FF9800' },
  { id: 'frog', name: 'Frog', bgColor: '#4CAF50' },
  { id: 'bunny', name: 'Bunny', bgColor: '#EC407A' },
  { id: 'unicorn', name: 'Unicorn', bgColor: '#9C27B0' },
  { id: 'penguin', name: 'Penguin', bgColor: '#00BCD4' },
  { id: 'koala', name: 'Koala', bgColor: '#607D8B' },
  { id: 'tiger', name: 'Tiger', bgColor: '#E65100' },
  { id: 'owl', name: 'Owl', bgColor: '#795548' },
  { id: 'monster', name: 'Monster', bgColor: '#673AB7' },
];

export const ACCESSORIES: AccessoryDef[] = [
  { id: 'none', name: 'No Hat' },
  { id: 'crown', name: 'Golden Crown' },
  { id: 'headphones', name: 'Headphones' },
  { id: 'sunglasses', name: 'Cool Shades' },
  { id: 'glasses', name: 'Nerd Glasses' },
  { id: 'party-hat', name: 'Party Hat' },
  { id: 'beanie', name: 'Warm Beanie' },
  { id: 'chef-hat', name: 'Chef Hat' },
  { id: 'wizard-hat', name: 'Wizard Hat' },
  { id: 'ninja', name: 'Ninja Band' },
  { id: 'flower', name: 'Tropical Flower' },
  { id: 'halo', name: 'Angel Halo' },
];

export function parseAvatarKey(key: string): { animal: AnimalType; accessory: AccessoryType } {
  if (!key) return { animal: 'fox', accessory: 'headphones' };
  const parts = key.split(':');
  const animal = (ANIMALS.some((a) => a.id === parts[0]) ? parts[0] : 'fox') as AnimalType;
  const accessory = (ACCESSORIES.some((acc) => acc.id === parts[1]) ? parts[1] : 'none') as AccessoryType;
  return { animal, accessory };
}

export function formatAvatarKey(animal: AnimalType, accessory: AccessoryType): string {
  return `${animal}:${accessory}`;
}

export const KahootAvatar: React.FC<{
  avatarKey: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}> = ({ avatarKey, size = 'md', className = '' }) => {
  const { animal, accessory } = parseAvatarKey(avatarKey);

  // rem, not px: the avatar has to follow the fluid root font size like every
  // other size in the interface, and an inline px style cannot be overridden.
  const sizeRem = {
    sm: '2.375rem',
    md: '3.625rem',
    lg: '5.5rem',
    xl: '8rem',
  }[size];

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 select-none ${className}`}
      style={{ width: sizeRem, height: sizeRem }}
    >
      <svg
        viewBox="0 0 100 100"
        className="w-full h-full drop-shadow-md overflow-visible"
      >
        <defs>
          <filter id="kahoot-shadow" x="-15%" y="-15%" width="130%" height="130%">
            <feDropShadow dx="0" dy="2.5" stdDeviation="2" floodOpacity="0.22" />
          </filter>
        </defs>

        {/* ========================================================
            BASE ANIMAL BODIES & FACES (Identical to Kahoot Character style)
           ======================================================== */}

        {/* 1. FOX */}
        {animal === 'fox' && (
          <g>
            {/* Ears */}
            <polygon points="20,10 36,36 12,38" fill="#E64A19" />
            <polygon points="21,15 32,34 16,35" fill="#FFFFFF" />
            <polygon points="80,10 64,36 88,38" fill="#E64A19" />
            <polygon points="79,15 68,34 84,35" fill="#FFFFFF" />
            {/* Face Body */}
            <rect x="16" y="24" width="68" height="66" rx="30" fill="#FF5722" />
            {/* White Cheeks Mask */}
            <path d="M 20 54 Q 35 48 50 62 Q 65 48 80 54 Q 78 84 50 88 Q 22 84 20 54 Z" fill="#FFFFFF" />
            {/* Eyes */}
            <circle cx="36" cy="48" r="5" fill="#212121" />
            <circle cx="34.5" cy="46.5" r="1.8" fill="#FFFFFF" />
            <circle cx="64" cy="48" r="5" fill="#212121" />
            <circle cx="62.5" cy="46.5" r="1.8" fill="#FFFFFF" />
            {/* Nose & Mouth */}
            <ellipse cx="50" cy="66" rx="4.5" ry="3.5" fill="#212121" />
            <path d="M 46 72 Q 50 76 54 72" fill="none" stroke="#212121" strokeWidth="2" strokeLinecap="round" />
          </g>
        )}

        {/* 2. PANDA */}
        {animal === 'panda' && (
          <g>
            {/* Black Ears */}
            <circle cx="22" cy="24" r="13" fill="#212121" />
            <circle cx="78" cy="24" r="13" fill="#212121" />
            {/* White Head */}
            <rect x="16" y="24" width="68" height="66" rx="30" fill="#F8FAFC" stroke="#E2E8F0" strokeWidth="1" />
            {/* Black Eye Patches */}
            <ellipse cx="34" cy="48" rx="10" ry="12" fill="#212121" transform="rotate(-15, 34, 48)" />
            <ellipse cx="66" cy="48" rx="10" ry="12" fill="#212121" transform="rotate(15, 66, 48)" />
            {/* White Pupil Highlights */}
            <circle cx="35" cy="48" r="3.5" fill="#FFFFFF" />
            <circle cx="65" cy="48" r="3.5" fill="#FFFFFF" />
            <circle cx="34" cy="47" r="1.5" fill="#000000" />
            <circle cx="64" cy="47" r="1.5" fill="#000000" />
            {/* Nose & Smile */}
            <ellipse cx="50" cy="64" rx="5" ry="3.5" fill="#212121" />
            <path d="M 44 71 Q 50 77 56 71" fill="none" stroke="#212121" strokeWidth="2.2" strokeLinecap="round" />
            <ellipse cx="23" cy="58" rx="4" ry="2.5" fill="#F472B6" opacity="0.4" />
            <ellipse cx="77" cy="58" rx="4" ry="2.5" fill="#F472B6" opacity="0.4" />
          </g>
        )}

        {/* 3. PUG (DOG) */}
        {animal === 'pug' && (
          <g>
            {/* Tan Head */}
            <rect x="16" y="24" width="68" height="66" rx="28" fill="#D7CCC8" />
            {/* Drooping Brown Ears */}
            <path d="M 14 26 C 6 36, 12 56, 24 50 C 26 40, 24 30, 14 26 Z" fill="#5D4037" />
            <path d="M 86 26 C 94 36, 88 56, 76 50 C 74 40, 76 30, 86 26 Z" fill="#5D4037" />
            {/* Forehead Wrinkles */}
            <path d="M 40 32 Q 50 36 60 32" fill="none" stroke="#8D6E63" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M 44 38 Q 50 42 56 38" fill="none" stroke="#8D6E63" strokeWidth="2" strokeLinecap="round" />
            {/* Big Expressive Glossy Eyes */}
            <circle cx="33" cy="46" r="7.5" fill="#212121" />
            <circle cx="31.5" cy="44" r="2.8" fill="#FFFFFF" />
            <circle cx="67" cy="46" r="7.5" fill="#212121" />
            <circle cx="65.5" cy="44" r="2.8" fill="#FFFFFF" />
            {/* Dark Pug Snout Mask */}
            <ellipse cx="50" cy="65" rx="16" ry="13" fill="#4E342E" />
            <ellipse cx="50" cy="60" rx="5.5" ry="4" fill="#212121" />
            {/* Tongue */}
            <path d="M 47 68 C 47 77, 53 77, 53 68 Z" fill="#FF5252" />
          </g>
        )}

        {/* 4. CAT */}
        {animal === 'cat' && (
          <g>
            {/* Pointy Kitty Ears */}
            <polygon points="20,12 36,32 14,34" fill="#FFB74D" />
            <polygon points="22,17 32,30 18,31" fill="#FF80AB" />
            <polygon points="80,12 64,32 86,34" fill="#FFB74D" />
            <polygon points="78,17 68,30 82,31" fill="#FF80AB" />
            {/* Face Body */}
            <rect x="16" y="24" width="68" height="66" rx="30" fill="#FFA726" />
            {/* Big Cat Eyes */}
            <circle cx="35" cy="48" r="6" fill="#212121" />
            <circle cx="33" cy="46" r="2.2" fill="#FFFFFF" />
            <circle cx="65" cy="48" r="6" fill="#212121" />
            <circle cx="63" cy="46" r="2.2" fill="#FFFFFF" />
            {/* Whiskers */}
            <line x1="16" y1="56" x2="28" y2="58" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
            <line x1="16" y1="64" x2="28" y2="62" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
            <line x1="84" y1="56" x2="72" y2="58" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
            <line x1="84" y1="64" x2="72" y2="62" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
            {/* Nose & Mouth */}
            <polygon points="50,62 47,58 53,58" fill="#FF4081" />
            <path d="M 44 64 Q 50 68 56 64" fill="none" stroke="#212121" strokeWidth="2" strokeLinecap="round" />
          </g>
        )}

        {/* 5. FROG */}
        {animal === 'frog' && (
          <g>
            {/* Big Bulbous Eye Bumps on Top */}
            <circle cx="32" cy="24" r="14" fill="#4CAF50" />
            <circle cx="68" cy="24" r="14" fill="#4CAF50" />
            <circle cx="32" cy="24" r="9" fill="#FFFFFF" />
            <circle cx="68" cy="24" r="9" fill="#FFFFFF" />
            <circle cx="33" cy="24" r="5" fill="#212121" />
            <circle cx="69" cy="24" r="5" fill="#212121" />
            <circle cx="31.5" cy="22.5" r="2" fill="#FFFFFF" />
            <circle cx="67.5" cy="22.5" r="2" fill="#FFFFFF" />
            {/* Green Body */}
            <rect x="16" y="28" width="68" height="62" rx="30" fill="#43A047" />
            {/* Belly */}
            <ellipse cx="50" cy="68" rx="22" ry="16" fill="#A5D6A7" opacity="0.6" />
            {/* Wide Cute Frog Smile */}
            <path d="M 28 58 Q 50 78 72 58" fill="none" stroke="#1B5E20" strokeWidth="3" strokeLinecap="round" />
            {/* Rosy Cheeks */}
            <ellipse cx="26" cy="54" rx="4.5" ry="3" fill="#E91E63" opacity="0.4" />
            <ellipse cx="74" cy="54" rx="4.5" ry="3" fill="#E91E63" opacity="0.4" />
          </g>
        )}

        {/* 6. BUNNY */}
        {animal === 'bunny' && (
          <g>
            {/* Tall Upright Bunny Ears */}
            <ellipse cx="30" cy="14" rx="9" ry="20" fill="#F8FAFC" />
            <ellipse cx="30" cy="14" rx="5" ry="15" fill="#F472B6" />
            <ellipse cx="70" cy="14" rx="9" ry="20" fill="#F8FAFC" />
            <ellipse cx="70" cy="14" rx="5" ry="15" fill="#F472B6" />
            {/* Head */}
            <rect x="16" y="26" width="68" height="64" rx="30" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1" />
            {/* Big Eyes */}
            <circle cx="36" cy="50" r="5.5" fill="#212121" />
            <circle cx="34.5" cy="48.5" r="2" fill="#FFFFFF" />
            <circle cx="64" cy="50" r="5.5" fill="#212121" />
            <circle cx="62.5" cy="48.5" r="2" fill="#FFFFFF" />
            {/* Pink Nose & Bunny Mouth */}
            <polygon points="50,62 47,59 53,59" fill="#EC407A" />
            <path d="M 45 64 Q 50 68 55 64" fill="none" stroke="#212121" strokeWidth="2" strokeLinecap="round" />
            {/* Two Cute Teeth */}
            <rect x="47.5" y="65" width="2.5" height="3.5" fill="#FFFFFF" stroke="#212121" strokeWidth="0.8" />
            <rect x="50" y="65" width="2.5" height="3.5" fill="#FFFFFF" stroke="#212121" strokeWidth="0.8" />
          </g>
        )}

        {/* 7. UNICORN */}
        {animal === 'unicorn' && (
          <g>
            {/* Ears */}
            <polygon points="20,16 34,34 14,36" fill="#FCE4EC" />
            <polygon points="80,16 66,34 86,36" fill="#FCE4EC" />
            {/* Golden Spiral Horn */}
            <polygon points="50,-4 42,28 58,28" fill="#FFD700" stroke="#FFA000" strokeWidth="1.5" />
            <line x1="45" y1="18" x2="55" y2="12" stroke="#FFF8E1" strokeWidth="2" />
            <line x1="47" y1="8" x2="53" y2="4" stroke="#FFF8E1" strokeWidth="2" />
            {/* Head */}
            <rect x="16" y="24" width="68" height="66" rx="30" fill="#FFFFFF" />
            {/* Pastel Rainbow Mane Tuft */}
            <path d="M 28 26 Q 34 20 40 26 Q 44 18 50 26" fill="none" stroke="#81D4FA" strokeWidth="4" strokeLinecap="round" />
            {/* Dreamy Lashed Eyes */}
            <path d="M 31 50 Q 36 44 41 50" fill="none" stroke="#880E4F" strokeWidth="3" strokeLinecap="round" />
            <path d="M 59 50 Q 64 44 69 50" fill="none" stroke="#880E4F" strokeWidth="3" strokeLinecap="round" />
            {/* Blush & Smile */}
            <ellipse cx="26" cy="56" rx="5" ry="3" fill="#F48FB1" opacity="0.6" />
            <ellipse cx="74" cy="56" rx="5" ry="3" fill="#F48FB1" opacity="0.6" />
            <path d="M 45 66 Q 50 70 55 66" fill="none" stroke="#880E4F" strokeWidth="2" strokeLinecap="round" />
          </g>
        )}

        {/* 8. PENGUIN */}
        {animal === 'penguin' && (
          <g>
            {/* Dark Tuxedo Body */}
            <rect x="16" y="22" width="68" height="68" rx="32" fill="#1E293B" />
            {/* White Face Mask */}
            <path d="M 26 44 C 26 30, 48 34, 50 44 C 52 34, 74 30, 74 44 C 74 74, 26 74, 26 44 Z" fill="#FFFFFF" />
            {/* Eyes */}
            <circle cx="38" cy="46" r="4.5" fill="#000000" />
            <circle cx="37" cy="45" r="1.5" fill="#FFFFFF" />
            <circle cx="62" cy="46" r="4.5" fill="#000000" />
            <circle cx="61" cy="45" r="1.5" fill="#FFFFFF" />
            {/* Bright Orange Beak */}
            <polygon points="50,60 42,52 58,52" fill="#FF9800" stroke="#F57C00" strokeWidth="1" />
            {/* Rosy Cheeks */}
            <circle cx="28" cy="54" r="4" fill="#FF8A80" opacity="0.5" />
            <circle cx="72" cy="54" r="4" fill="#FF8A80" opacity="0.5" />
          </g>
        )}

        {/* 9. KOALA */}
        {animal === 'koala' && (
          <g>
            {/* Fluffy Big Round Ears */}
            <circle cx="16" cy="30" r="15" fill="#90A4AE" />
            <circle cx="16" cy="30" r="9" fill="#ECEFF1" />
            <circle cx="84" cy="30" r="15" fill="#90A4AE" />
            <circle cx="84" cy="30" r="9" fill="#ECEFF1" />
            {/* Head */}
            <rect x="16" y="24" width="68" height="66" rx="30" fill="#78909C" />
            {/* Eyes */}
            <circle cx="34" cy="46" r="5" fill="#212121" />
            <circle cx="33" cy="44.5" r="1.8" fill="#FFFFFF" />
            <circle cx="66" cy="46" r="5" fill="#212121" />
            <circle cx="65" cy="44.5" r="1.8" fill="#FFFFFF" />
            {/* Big Black Oval Koala Nose */}
            <ellipse cx="50" cy="58" rx="8" ry="12" fill="#263238" />
            <ellipse cx="48" cy="54" rx="2.5" ry="4" fill="#546E7A" opacity="0.5" />
            {/* Smile */}
            <path d="M 45 74 Q 50 78 55 74" fill="none" stroke="#263238" strokeWidth="2" strokeLinecap="round" />
          </g>
        )}

        {/* 10. TIGER */}
        {animal === 'tiger' && (
          <g>
            {/* Round Ears */}
            <circle cx="20" cy="22" r="12" fill="#E65100" />
            <circle cx="20" cy="22" r="7" fill="#FFE082" />
            <circle cx="80" cy="22" r="12" fill="#E65100" />
            <circle cx="80" cy="22" r="7" fill="#FFE082" />
            {/* Head */}
            <rect x="16" y="24" width="68" height="66" rx="30" fill="#FB8C00" />
            {/* Black Forehead Stripes */}
            <polygon points="50,26 46,36 54,36" fill="#212121" />
            <polygon points="36,26 34,34 40,32" fill="#212121" />
            <polygon points="64,26 66,34 60,32" fill="#212121" />
            {/* Cheek Stripes */}
            <polygon points="16,50 26,52 26,48" fill="#212121" />
            <polygon points="16,60 28,62 28,58" fill="#212121" />
            <polygon points="84,50 74,52 74,48" fill="#212121" />
            <polygon points="84,60 72,62 72,58" fill="#212121" />
            {/* Eyes */}
            <circle cx="36" cy="48" r="5.5" fill="#212121" />
            <circle cx="34.5" cy="46.5" r="2" fill="#FFFFFF" />
            <circle cx="64" cy="48" r="5.5" fill="#212121" />
            <circle cx="62.5" cy="46.5" r="2" fill="#FFFFFF" />
            {/* Snout & Little Fangs */}
            <ellipse cx="50" cy="66" rx="14" ry="9" fill="#FFF3E0" />
            <polygon points="50,63 46,59 54,59" fill="#212121" />
            <path d="M 45 68 Q 50 72 55 68" fill="none" stroke="#212121" strokeWidth="2" strokeLinecap="round" />
            <polygon points="44,69 46,74 47,69" fill="#FFFFFF" stroke="#212121" strokeWidth="0.8" />
            <polygon points="53,69 54,74 56,69" fill="#FFFFFF" stroke="#212121" strokeWidth="0.8" />
          </g>
        )}

        {/* 11. OWL */}
        {animal === 'owl' && (
          <g>
            {/* Ear Tufts */}
            <polygon points="20,12 34,30 14,32" fill="#5D4037" />
            <polygon points="80,12 66,30 86,32" fill="#5D4037" />
            {/* Body */}
            <rect x="16" y="24" width="68" height="66" rx="30" fill="#795548" />
            {/* Feather Belly Marks */}
            <path d="M 44 72 Q 50 76 56 72" fill="none" stroke="#4E342E" strokeWidth="2" strokeLinecap="round" />
            <path d="M 40 80 Q 50 84 60 80" fill="none" stroke="#4E342E" strokeWidth="2" strokeLinecap="round" />
            {/* Big Concentric Owl Eyes */}
            <circle cx="34" cy="48" r="14" fill="#FFF8E1" stroke="#4E342E" strokeWidth="2" />
            <circle cx="66" cy="48" r="14" fill="#FFF8E1" stroke="#4E342E" strokeWidth="2" />
            <circle cx="34" cy="48" r="8" fill="#F57C00" />
            <circle cx="66" cy="48" r="8" fill="#F57C00" />
            <circle cx="34" cy="48" r="4.5" fill="#000000" />
            <circle cx="66" cy="48" r="4.5" fill="#000000" />
            <circle cx="32" cy="46" r="2" fill="#FFFFFF" />
            <circle cx="64" cy="46" r="2" fill="#FFFFFF" />
            {/* Sharp Little Beak */}
            <polygon points="50,62 45,52 55,52" fill="#FFB300" stroke="#F57F17" strokeWidth="1" />
          </g>
        )}

        {/* 12. HAPPY MONSTER (Classic 3-eyed purple Kahoot monster!) */}
        {animal === 'monster' && (
          <g>
            {/* Round Purple Monster Body */}
            <rect x="15" y="22" width="70" height="68" rx="34" fill="#7B1FA2" />
            {/* Belly highlight */}
            <ellipse cx="50" cy="68" rx="20" ry="14" fill="#BA68C8" opacity="0.4" />
            {/* Antennae */}
            <path d="M 50 22 L 50 8" stroke="#4A148C" strokeWidth="3" strokeLinecap="round" />
            <circle cx="50" cy="6" r="4" fill="#FFEB3B" />
            {/* Three Eyes! */}
            <circle cx="32" cy="44" r="8" fill="#FFFFFF" stroke="#4A148C" strokeWidth="1.5" />
            <circle cx="33" cy="44" r="4" fill="#00E5FF" />
            <circle cx="33" cy="44" r="2" fill="#000000" />

            <circle cx="50" cy="36" r="9" fill="#FFFFFF" stroke="#4A148C" strokeWidth="1.5" />
            <circle cx="51" cy="36" r="4.5" fill="#00E5FF" />
            <circle cx="51" cy="36" r="2.2" fill="#000000" />

            <circle cx="68" cy="44" r="8" fill="#FFFFFF" stroke="#4A148C" strokeWidth="1.5" />
            <circle cx="67" cy="44" r="4" fill="#00E5FF" />
            <circle cx="67" cy="44" r="2" fill="#000000" />
            {/* Happy Monster Toothy Smile */}
            <path d="M 34 60 Q 50 78 66 60 Z" fill="#4A148C" />
            <rect x="42" y="60" width="6" height="5" rx="1.5" fill="#FFFFFF" />
            <rect x="52" y="60" width="6" height="5" rx="1.5" fill="#FFFFFF" />
          </g>
        )}

        {/* ========================================================
            ACCESSORIES & HATS (Layered seamlessly on top of character)
           ======================================================== */}

        {/* Golden Crown */}
        {accessory === 'crown' && (
          <g transform="translate(28, 4)" filter="url(#kahoot-shadow)">
            <polygon points="0,20 8,4 22,14 36,4 44,20" fill="#FFD700" stroke="#FFA000" strokeWidth="2" strokeLinejoin="round" />
            <circle cx="8" cy="4" r="2.5" fill="#E91E63" />
            <circle cx="22" cy="14" r="2.5" fill="#2196F3" />
            <circle cx="36" cy="4" r="2.5" fill="#4CAF50" />
          </g>
        )}

        {/* Headphones */}
        {accessory === 'headphones' && (
          <g filter="url(#kahoot-shadow)">
            <path d="M 14 46 A 36 36 0 0 1 86 46" fill="none" stroke="#0F172A" strokeWidth="6" strokeLinecap="round" />
            <rect x="8" y="38" width="10" height="24" rx="5" fill="#EF4444" stroke="#B91C1C" strokeWidth="1.5" />
            <rect x="82" y="38" width="10" height="24" rx="5" fill="#EF4444" stroke="#B91C1C" strokeWidth="1.5" />
          </g>
        )}

        {/* Sunglasses */}
        {accessory === 'sunglasses' && (
          <g transform="translate(18, 40)" filter="url(#kahoot-shadow)">
            <rect x="0" y="0" width="28" height="20" rx="7" fill="#0F172A" />
            <rect x="36" y="0" width="28" height="20" rx="7" fill="#0F172A" />
            <rect x="26" y="2" width="12" height="4.5" fill="#0F172A" />
            <line x1="4" y1="4" x2="24" y2="16" stroke="#FFFFFF" strokeWidth="2.5" opacity="0.45" strokeLinecap="round" />
            <line x1="40" y1="4" x2="60" y2="16" stroke="#FFFFFF" strokeWidth="2.5" opacity="0.45" strokeLinecap="round" />
          </g>
        )}

        {/* Nerd Glasses */}
        {accessory === 'glasses' && (
          <g transform="translate(18, 38)" filter="url(#kahoot-shadow)">
            <circle cx="15" cy="12" r="14" fill="#FFFFFF" fillOpacity="0.15" stroke="#0F172A" strokeWidth="3" />
            <circle cx="49" cy="12" r="14" fill="#FFFFFF" fillOpacity="0.15" stroke="#0F172A" strokeWidth="3" />
            <line x1="29" y1="12" x2="35" y2="12" stroke="#0F172A" strokeWidth="3" />
            <line x1="1" y1="12" x2="0" y2="8" stroke="#0F172A" strokeWidth="2.5" />
            <line x1="63" y1="12" x2="64" y2="8" stroke="#0F172A" strokeWidth="2.5" />
          </g>
        )}

        {/* Party Hat */}
        {accessory === 'party-hat' && (
          <g transform="translate(34, 0)" filter="url(#kahoot-shadow)">
            <polygon points="16,-2 0,26 32,26" fill="#EC4899" stroke="#DB2777" strokeWidth="1.5" />
            <line x1="4" y1="18" x2="28" y2="18" stroke="#FDE047" strokeWidth="3" />
            <line x1="9" y1="9" x2="23" y2="9" stroke="#06B6D4" strokeWidth="3" />
            <circle cx="16" cy="-2" r="4.5" fill="#FACC15" />
          </g>
        )}

        {/* Beanie */}
        {accessory === 'beanie' && (
          <g transform="translate(18, 12)" filter="url(#kahoot-shadow)">
            <ellipse cx="32" cy="14" rx="30" ry="14" fill="#EF4444" stroke="#DC2626" strokeWidth="1.5" />
            <rect x="2" y="14" width="60" height="9" rx="4" fill="#B91C1C" />
            <circle cx="32" cy="0" r="5.5" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1" />
          </g>
        )}

        {/* Chef Hat */}
        {accessory === 'chef-hat' && (
          <g transform="translate(24, 0)" filter="url(#kahoot-shadow)">
            <circle cx="16" cy="14" r="10" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
            <circle cx="26" cy="9" r="12" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
            <circle cx="36" cy="14" r="10" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
            <rect x="14" y="18" width="24" height="9" fill="#F1F5F9" stroke="#CBD5E1" strokeWidth="1" rx="2" />
          </g>
        )}

        {/* Wizard Hat */}
        {accessory === 'wizard-hat' && (
          <g transform="translate(22, -4)" filter="url(#kahoot-shadow)">
            <polygon points="28,-2 4,30 52,30" fill="#4338CA" stroke="#3730A3" strokeWidth="1.5" />
            <ellipse cx="28" cy="30" rx="30" ry="6" fill="#312E81" />
            <circle cx="28" cy="14" r="3.5" fill="#FBBF24" />
            <circle cx="20" cy="24" r="2.5" fill="#FBBF24" />
          </g>
        )}

        {/* Ninja Headband */}
        {accessory === 'ninja' && (
          <g transform="translate(12, 34)" filter="url(#kahoot-shadow)">
            <rect x="0" y="0" width="76" height="8" rx="3" fill="#DC2626" />
            <circle cx="38" cy="4" r="3.5" fill="#FFFFFF" />
            <path d="M 74 2 L 86 -2 L 82 8 Z" fill="#DC2626" />
          </g>
        )}

        {/* Tropical Flower */}
        {accessory === 'flower' && (
          <g transform="translate(68, 24)" filter="url(#kahoot-shadow)">
            <circle cx="6" cy="0" r="5" fill="#F472B6" />
            <circle cx="12" cy="6" r="5" fill="#F472B6" />
            <circle cx="6" cy="12" r="5" fill="#F472B6" />
            <circle cx="0" cy="6" r="5" fill="#F472B6" />
            <circle cx="6" cy="6" r="3.5" fill="#FACC15" />
          </g>
        )}

        {/* Angel Halo */}
        {accessory === 'halo' && (
          <g transform="translate(25, 4)" filter="url(#kahoot-shadow)">
            <ellipse cx="25" cy="8" rx="24" ry="6" fill="none" stroke="#FBBF24" strokeWidth="4" />
            <ellipse cx="25" cy="8" rx="24" ry="6" fill="none" stroke="#FEF08A" strokeWidth="1.5" />
          </g>
        )}
      </svg>
    </div>
  );
};
