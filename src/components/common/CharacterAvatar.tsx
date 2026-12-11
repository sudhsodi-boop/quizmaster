import React from 'react';

export interface CharacterDef {
  id: string;
  name: string;
  bodyColor: string;
  eyeType: 'glasses' | 'sunglasses' | 'wink' | 'cyclops' | 'happy' | 'wide';
  mouthType: 'teeth' | 'smile' | 'tongue' | 'open';
  accessory: 'crown' | 'headphones' | 'party-hat' | 'astronaut' | 'beanie' | 'ninja' | 'horns' | 'wizard' | 'chef' | 'none';
  horns?: boolean;
}

export const CHARACTERS: CharacterDef[] = [
  { id: 'blaze', name: 'Blaze', bodyColor: '#FF5722', eyeType: 'sunglasses', mouthType: 'teeth', accessory: 'horns' },
  { id: 'sparky', name: 'Sparky', bodyColor: '#FFB300', eyeType: 'happy', mouthType: 'smile', accessory: 'headphones' },
  { id: 'blobby', name: 'Blobby', bodyColor: '#4CAF50', eyeType: 'wide', mouthType: 'teeth', accessory: 'none' },
  { id: 'cosmo', name: 'Cosmo', bodyColor: '#9C27B0', eyeType: 'cyclops', mouthType: 'smile', accessory: 'astronaut' },
  { id: 'pip', name: 'Pip', bodyColor: '#E91E63', eyeType: 'cyclops', mouthType: 'smile', accessory: 'crown' },
  { id: 'zippy', name: 'Zippy', bodyColor: '#00BCD4', eyeType: 'wink', mouthType: 'tongue', accessory: 'party-hat' },
  { id: 'prof', name: 'Professor', bodyColor: '#3F51B5', eyeType: 'glasses', mouthType: 'smile', accessory: 'none' },
  { id: 'frosty', name: 'Frosty', bodyColor: '#607D8B', eyeType: 'happy', mouthType: 'smile', accessory: 'beanie' },
  { id: 'kuno', name: 'Kuno', bodyColor: '#263238', eyeType: 'wide', mouthType: 'teeth', accessory: 'ninja' },
  { id: 'giggles', name: 'Giggles', bodyColor: '#F06292', eyeType: 'wink', mouthType: 'tongue', accessory: 'none' },
  { id: 'chef', name: 'Chef Nom', bodyColor: '#009688', eyeType: 'happy', mouthType: 'smile', accessory: 'chef' },
  { id: 'milo', name: 'Milo', bodyColor: '#673AB7', eyeType: 'wide', mouthType: 'open', accessory: 'wizard' },
];

export const CharacterAvatar: React.FC<{
  characterId: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}> = ({ characterId, size = 'md', className = '' }) => {
  const char = CHARACTERS.find((c) => c.id === characterId) || CHARACTERS[0];

  // rem, not px: the avatar has to follow the fluid root font size like every
  // other size in the interface, and an inline px style cannot be overridden.
  const sizeRem = {
    sm: '2.25rem',
    md: '3.5rem',
    lg: '5.25rem',
    xl: '7.5rem',
  }[size];

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 select-none ${className}`}
      style={{ width: sizeRem, height: sizeRem }}
    >
      <svg
        viewBox="0 0 100 100"
        className="w-full h-full drop-shadow-md"
      >
        <defs>
          <filter id="soft-shadow" x="-10%" y="-10%" width="120%" height="120%">
            <feDropShadow dx="0" dy="3" stdDeviation="2" floodOpacity="0.25" />
          </filter>
          <linearGradient id={`grad-${char.id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={char.bodyColor} />
            <stop offset="100%" stopColor={char.bodyColor} stopOpacity="0.85" />
          </linearGradient>
        </defs>

        {/* Monster Body (Rounded Blob) */}
        <rect
          x="15"
          y="22"
          width="70"
          height="68"
          rx="34"
          fill={`url(#grad-${char.id})`}
        />

        {/* Belly highlight */}
        <ellipse cx="50" cy="65" rx="22" ry="16" fill="#ffffff" opacity="0.2" />

        {/* Horns (if enabled) */}
        {(char.accessory === 'horns' || char.id === 'blaze') && (
          <g>
            <path d="M 22 28 Q 14 12 10 16 Q 16 30 25 32 Z" fill="#FFC107" />
            <path d="M 78 28 Q 86 12 90 16 Q 84 30 75 32 Z" fill="#FFC107" />
          </g>
        )}

        {/* Crown accessory */}
        {char.accessory === 'crown' && (
          <g transform="translate(30, 4)">
            <polygon points="0,18 8,4 20,12 32,4 40,18" fill="#FFD700" stroke="#FFA000" strokeWidth="2" />
            <circle cx="8" cy="4" r="2.5" fill="#E91E63" />
            <circle cx="20" cy="12" r="2.5" fill="#2196F3" />
            <circle cx="32" cy="4" r="2.5" fill="#4CAF50" />
          </g>
        )}

        {/* Headphones accessory */}
        {char.accessory === 'headphones' && (
          <g>
            <path d="M 16 48 A 34 34 0 0 1 84 48" fill="none" stroke="#263238" strokeWidth="6" strokeLinecap="round" />
            <rect x="8" y="42" width="10" height="22" rx="5" fill="#FF5722" />
            <rect x="82" y="42" width="10" height="22" rx="5" fill="#FF5722" />
          </g>
        )}

        {/* Party Hat accessory */}
        {char.accessory === 'party-hat' && (
          <g transform="translate(34, 0)">
            <polygon points="16,0 0,26 32,26" fill="#E91E63" />
            <circle cx="16" cy="0" r="4" fill="#FFEB3B" />
            <line x1="4" y1="18" x2="28" y2="18" stroke="#00E5FF" strokeWidth="2.5" />
          </g>
        )}

        {/* Beanie accessory */}
        {char.accessory === 'beanie' && (
          <g transform="translate(18, 12)">
            <ellipse cx="32" cy="14" rx="30" ry="12" fill="#E53935" />
            <rect x="2" y="14" width="60" height="8" rx="4" fill="#D32F2F" />
            <circle cx="32" cy="2" r="5" fill="#FFFFFF" />
          </g>
        )}

        {/* Ninja Headband */}
        {char.accessory === 'ninja' && (
          <g transform="translate(12, 32)">
            <rect x="0" y="0" width="76" height="8" rx="3" fill="#D32F2F" />
            <circle cx="38" cy="4" r="3.5" fill="#FFFFFF" />
            <path d="M 74 2 L 86 -2 L 82 8 Z" fill="#D32F2F" />
          </g>
        )}

        {/* Wizard Hat */}
        {char.accessory === 'wizard' && (
          <g transform="translate(24, -4)">
            <polygon points="26,0 6,30 46,30" fill="#303F9F" />
            <ellipse cx="26" cy="30" rx="28" ry="5" fill="#1A237E" />
            <circle cx="26" cy="16" r="3" fill="#FFD700" />
          </g>
        )}

        {/* Chef Hat */}
        {char.accessory === 'chef' && (
          <g transform="translate(24, 0)">
            <circle cx="16" cy="14" r="10" fill="#FFFFFF" />
            <circle cx="26" cy="10" r="12" fill="#FFFFFF" />
            <circle cx="36" cy="14" r="10" fill="#FFFFFF" />
            <rect x="14" y="18" width="24" height="8" fill="#ECEFF1" rx="2" />
          </g>
        )}

        {/* Astronaut Helmet Visor Reflection */}
        {char.accessory === 'astronaut' && (
          <ellipse cx="50" cy="52" rx="28" ry="24" fill="none" stroke="#B0BEC5" strokeWidth="3" opacity="0.6" />
        )}

        {/* EYES */}
        {char.eyeType === 'cyclops' ? (
          // Single giant cute cyclops eye
          <g>
            <circle cx="50" cy="46" r="14" fill="#FFFFFF" stroke="#263238" strokeWidth="2.5" />
            <circle cx="51" cy="46" r="8" fill="#1E88E5" />
            <circle cx="52" cy="46" r="5" fill="#000000" />
            <circle cx="49" cy="43" r="2.5" fill="#FFFFFF" />
          </g>
        ) : char.eyeType === 'sunglasses' ? (
          // Cool black sunglasses
          <g transform="translate(20, 36)">
            <rect x="0" y="4" width="26" height="18" rx="6" fill="#1E293B" />
            <rect x="34" y="4" width="26" height="18" rx="6" fill="#1E293B" />
            <rect x="24" y="6" width="12" height="4" fill="#1E293B" />
            <line x1="4" y1="8" x2="22" y2="18" stroke="#FFFFFF" strokeWidth="2" opacity="0.4" />
            <line x1="38" y1="8" x2="56" y2="18" stroke="#FFFFFF" strokeWidth="2" opacity="0.4" />
          </g>
        ) : char.eyeType === 'glasses' ? (
          // Nerdy round glasses
          <g>
            <circle cx="36" cy="46" r="10" fill="#FFFFFF" stroke="#000000" strokeWidth="2.5" />
            <circle cx="64" cy="46" r="10" fill="#FFFFFF" stroke="#000000" strokeWidth="2.5" />
            <line x1="46" y1="46" x2="54" y2="46" stroke="#000000" strokeWidth="2.5" />
            <circle cx="37" cy="46" r="4.5" fill="#000000" />
            <circle cx="35" cy="44" r="1.5" fill="#FFFFFF" />
            <circle cx="65" cy="46" r="4.5" fill="#000000" />
            <circle cx="63" cy="44" r="1.5" fill="#FFFFFF" />
          </g>
        ) : char.eyeType === 'wink' ? (
          // Playful winking eye
          <g>
            <circle cx="36" cy="46" r="9" fill="#FFFFFF" />
            <circle cx="37" cy="46" r="4.5" fill="#000000" />
            <circle cx="35" cy="44" r="1.5" fill="#FFFFFF" />
            {/* Wink */}
            <path d="M 58 46 Q 64 40 70 46" fill="none" stroke="#263238" strokeWidth="3" strokeLinecap="round" />
          </g>
        ) : (
          // Standard big friendly cartoon eyes
          <g>
            <circle cx="36" cy="46" r="9" fill="#FFFFFF" stroke="#263238" strokeWidth="1.5" />
            <circle cx="37" cy="46" r="5" fill="#000000" />
            <circle cx="35" cy="44" r="2" fill="#FFFFFF" />

            <circle cx="64" cy="46" r="9" fill="#FFFFFF" stroke="#263238" strokeWidth="1.5" />
            <circle cx="65" cy="46" r="5" fill="#000000" />
            <circle cx="63" cy="44" r="2" fill="#FFFFFF" />

            {/* Blush cheeks */}
            <ellipse cx="25" cy="54" rx="5" ry="3" fill="#FF4081" opacity="0.4" />
            <ellipse cx="75" cy="54" rx="5" ry="3" fill="#FF4081" opacity="0.4" />
          </g>
        )}

        {/* MOUTHS */}
        {char.mouthType === 'teeth' ? (
          // Toothy wide monster smile
          <g transform="translate(32, 60)">
            <path d="M 0 4 Q 18 18 36 4 Z" fill="#263238" />
            <rect x="8" y="4" width="6" height="5" rx="1" fill="#FFFFFF" />
            <rect x="22" y="4" width="6" height="5" rx="1" fill="#FFFFFF" />
          </g>
        ) : char.mouthType === 'tongue' ? (
          // Silly mouth sticking out tongue
          <g transform="translate(36, 62)">
            <path d="M 0 0 Q 14 10 28 0" fill="none" stroke="#263238" strokeWidth="3" strokeLinecap="round" />
            <path d="M 9 3 Q 14 14 19 3 Z" fill="#FF4081" stroke="#263238" strokeWidth="1.5" />
          </g>
        ) : char.mouthType === 'open' ? (
          // Big excited open mouth
          <g transform="translate(36, 60)">
            <path d="M 0 0 Q 14 18 28 0 Z" fill="#263238" />
            <path d="M 6 8 Q 14 16 22 8 Z" fill="#FF4081" />
          </g>
        ) : (
          // Happy little curve
          <path d="M 38 64 Q 50 72 62 64" fill="none" stroke="#263238" strokeWidth="3" strokeLinecap="round" />
        )}
      </svg>
    </div>
  );
};
