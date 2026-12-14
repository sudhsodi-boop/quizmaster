import React, { createContext, useContext, useId } from 'react';

export type KahootCharacterId =
  | 'sun'
  | 'snowball'
  | 'koala'
  | 'moose'
  | 'pug'
  | 'cat'
  | 'mouse'
  | 'bunny'
  | 'fox'
  | 'wolf'
  | 'raccoon'
  | 'panda'
  | 'snake'
  | 'frog'
  | 'eagle'
  | 'owl'
  | 'chick'
  | 'parrot'
  | 'penguin'
  | 'polarbear'
  | 'camel'
  | 'tiger'
  | 'bear'
  | 'llama'
  | 'horse'
  | 'unicorn'
  | 'dragon'
  | 'monster'
  | 'elf'
  | 'brain'
  | 'scarecrow'
  | 'zombie'
  | 'skull'
  | 'earth';

export type KahootAccessoryId =
  | 'none'
  | 'pumpkin'
  | 'cap-k'
  | 'flower-crown'
  | 'crown'
  | 'viking'
  | 'grad-cap'
  | 'cowboy'
  | 'witch'
  | 'headphones'
  | 'floating-hearts'
  | 'heart-glasses'
  | 'rainbow-visor'
  | 'ski-goggles'
  | 'winter-ushanka'
  | 'holiday-beanie'
  | 'red-beanie'
  | 'snowflake-beanie'
  | 'earmuffs'
  | 'dragon-mask'
  | 'holiday-scarf'
  | 'eyepatch'
  | 'safety-glasses'
  | 'hard-hat'
  | 'safari-pith'
  | 'monocle'
  | 'judge-wig'
  | 'einstein-hair'
  | 'pompadour'
  | 'sunglasses'
  | 'top-hat'
  | 'propeller-hat'
  | 'party-cone'
  | 'groucho-glasses'
  | 'post-it'
  | 'pacifier';

export interface CharacterRosterItem {
  id: KahootCharacterId;
  name: string;
  fur: string;
  shirt: string;
  pants: string;
  shoes: string;
}

export interface AccessoryItem {
  id: KahootAccessoryId;
  name: string;
}

export const KAHOOT_CHARACTERS_LIST: CharacterRosterItem[] = [
  { id: 'sun', name: 'Sunny', fur: '#FACC15', shirt: '#F59E0B', pants: '#EA580C', shoes: '#DC2626' },
  { id: 'snowball', name: 'Snowball', fur: '#E0E7FF', shirt: '#38BDF8', pants: '#0284C7', shoes: '#1D4ED8' },
  { id: 'koala', name: 'Goldie Bear', fur: '#F59E0B', shirt: '#06B6D4', pants: '#2563EB', shoes: '#1E40AF' },
  { id: 'moose', name: 'Moose', fur: '#A14D3A', shirt: '#10B981', pants: '#78350F', shoes: '#451A03' },
  { id: 'pug', name: 'Pug', fur: '#D6A36E', shirt: '#EC4899', pants: '#334155', shoes: '#1E293B' },

  { id: 'cat', name: 'Cat', fur: '#FB923C', shirt: '#8B5CF6', pants: '#1D4ED8', shoes: '#DC2626' },
  { id: 'mouse', name: 'Mouse', fur: '#C68A4C', shirt: '#06B6D4', pants: '#EF4444', shoes: '#1D4ED8' },
  { id: 'bunny', name: 'Bunny', fur: '#A8A29E', shirt: '#F472B6', pants: '#6D28D9', shoes: '#EC4899' },
  { id: 'fox', name: 'Fox', fur: '#F97316', shirt: '#0D9488', pants: '#1E293B', shoes: '#EA580C' },
  { id: 'wolf', name: 'Wolf', fur: '#94A3B8', shirt: '#3B82F6', pants: '#0F172A', shoes: '#334155' },

  { id: 'raccoon', name: 'Raccoon', fur: '#6B606A', shirt: '#16A34A', pants: '#334155', shoes: '#0F172A' },
  { id: 'panda', name: 'Panda', fur: '#F8FAFC', shirt: '#EF4444', pants: '#0F172A', shoes: '#DC2626' },
  { id: 'snake', name: 'Snake', fur: '#65A30D', shirt: '#EAB308', pants: '#15803D', shoes: '#166534' },
  { id: 'frog', name: 'Frog', fur: '#84CC16', shirt: '#06B6D4', pants: '#15803D', shoes: '#F59E0B' },
  { id: 'eagle', name: 'Eagle', fur: '#F5F5F4', shirt: '#1D4ED8', pants: '#B91C1C', shoes: '#F59E0B' },

  { id: 'owl', name: 'Owl', fur: '#B45309', shirt: '#7C3AED', pants: '#78350F', shoes: '#D97706' },
  { id: 'chick', name: 'Chick', fur: '#FDE047', shirt: '#F97316', pants: '#EAB308', shoes: '#EA580C' },
  { id: 'parrot', name: 'Parrot', fur: '#F43F5E', shirt: '#06B6D4', pants: '#2563EB', shoes: '#FACC15' },
  { id: 'penguin', name: 'Penguin', fur: '#334155', shirt: '#0EA5E9', pants: '#1E293B', shoes: '#F97316' },
  { id: 'polarbear', name: 'Polar Bear', fur: '#E2E8F0', shirt: '#2563EB', pants: '#0F172A', shoes: '#38BDF8' },

  { id: 'camel', name: 'Camel', fur: '#FBBF24', shirt: '#D97706', pants: '#92400E', shoes: '#78350F' },
  { id: 'tiger', name: 'Tiger', fur: '#F97316', shirt: '#1E293B', pants: '#EA580C', shoes: '#0F172A' },
  { id: 'bear', name: 'Koala', fur: '#94A3B8', shirt: '#10B981', pants: '#475569', shoes: '#1E293B' },
  { id: 'llama', name: 'Kangaroo', fur: '#D97706', shirt: '#DC2626', pants: '#9A3412', shoes: '#78350F' },
  { id: 'horse', name: 'Horse', fur: '#9A3412', shirt: '#16A34A', pants: '#451A03', shoes: '#1E293B' },

  { id: 'unicorn', name: 'Unicorn', fur: '#F8FAFC', shirt: '#EC4899', pants: '#8B5CF6', shoes: '#F472B6' },
  { id: 'dragon', name: 'Dragon', fur: '#84CC16', shirt: '#DC2626', pants: '#15803D', shoes: '#F59E0B' },
  { id: 'monster', name: 'Monster', fur: '#8B5CF6', shirt: '#10B981', pants: '#4C1D95', shoes: '#EC4899' },
  { id: 'elf', name: 'Pixie', fur: '#FBCFE8', shirt: '#8B5CF6', pants: '#DB2777', shoes: '#6D28D9' },
  { id: 'brain', name: 'Brain', fur: '#FB7185', shirt: '#06B6D4', pants: '#E11D48', shoes: '#881337' },

  { id: 'scarecrow', name: 'Scarecrow', fur: '#FDE68A', shirt: '#B45309', pants: '#1D4ED8', shoes: '#78350F' },
  { id: 'zombie', name: 'Zombie', fur: '#38BDF8', shirt: '#475569', pants: '#1E293B', shoes: '#0F172A' },
  { id: 'skull', name: 'Skull', fur: '#F8FAFC', shirt: '#1E293B', pants: '#0F172A', shoes: '#475569' },
  { id: 'earth', name: 'Earth', fur: '#0EA5E9', shirt: '#16A34A', pants: '#0284C7', shoes: '#15803D' },
];

export const KAHOOT_ACCESSORIES_LIST: AccessoryItem[] = [
  { id: 'pumpkin', name: 'Pumpkin' },
  { id: 'cap-k', name: 'K! Cap' },
  { id: 'flower-crown', name: 'Flower Wreath' },
  { id: 'crown', name: 'Crown' },
  { id: 'viking', name: 'Viking' },

  { id: 'grad-cap', name: 'Grad Cap' },
  { id: 'cowboy', name: 'Cowboy' },
  { id: 'witch', name: 'Witch Hat' },
  { id: 'headphones', name: 'Headset' },
  { id: 'floating-hearts', name: 'Hearts' },

  { id: 'heart-glasses', name: 'Heart Shades' },
  { id: 'rainbow-visor', name: 'Rainbow Visor' },
  { id: 'ski-goggles', name: 'Ski Goggles' },
  { id: 'winter-ushanka', name: 'Ushanka' },
  { id: 'holiday-beanie', name: 'Deer Beanie' },

  { id: 'red-beanie', name: 'Red Beanie' },
  { id: 'snowflake-beanie', name: 'Snow Beanie' },
  { id: 'earmuffs', name: 'Earmuffs' },
  { id: 'dragon-mask', name: 'Dragon Mask' },
  { id: 'holiday-scarf', name: 'Scarf' },

  { id: 'eyepatch', name: 'Eyepatch' },
  { id: 'safety-glasses', name: 'Safety Glasses' },
  { id: 'hard-hat', name: 'Hard Hat' },
  { id: 'safari-pith', name: 'Safari Hat' },
  { id: 'monocle', name: 'Monocle' },

  { id: 'judge-wig', name: 'Judge Wig' },
  { id: 'einstein-hair', name: 'Genius Hair' },
  { id: 'pompadour', name: 'Pompadour' },
  { id: 'sunglasses', name: 'Shades' },
  { id: 'top-hat', name: 'Top Hat' },

  { id: 'propeller-hat', name: 'Propeller' },
  { id: 'party-cone', name: 'Party Cone' },
  { id: 'groucho-glasses', name: 'Disguise' },
  { id: 'post-it', name: 'Thanks Note' },
  { id: 'pacifier', name: 'Pacifier' },
  { id: 'none', name: 'None' },
];

const EYELID_COLORS: Record<KahootCharacterId, string> = {
  sun: '#F59E0B',
  snowball: '#BFDBFE',
  koala: '#E5940A',
  moose: '#853D2C',
  pug: '#B88450',
  cat: '#EA7921',
  mouse: '#B87A3D',
  bunny: '#8B8581',
  fox: '#D94B06',
  wolf: '#7C8EA3',
  raccoon: '#0F172A',
  panda: '#0F172A',
  snake: '#4D7C0F',
  frog: '#65A30D',
  eagle: '#E7E5E4',
  owl: '#EAB308',
  chick: '#EAB308',
  parrot: '#0284C7',
  penguin: '#E2E8F0',
  polarbear: '#CBD5E1',
  camel: '#D97706',
  tiger: '#EA580C',
  bear: '#7A8B9E',
  llama: '#B45309',
  horse: '#7C2D12',
  unicorn: '#E2E8F0',
  dragon: '#65A30D',
  monster: '#EA580C',
  elf: '#F9A8D4',
  brain: '#F43F5E',
  scarecrow: '#F59E0B',
  zombie: '#0369A1',
  skull: '#0F172A',
  earth: '#0284C7',
};

const EyelidColorContext = createContext<string>('#E5940A');

interface EyesProps {
  animateEyes?: boolean;
  lx?: number;
  rx?: number;
  y?: number;
  irisColor?: string;
  eyeRx?: number;
  eyeRy?: number;
  eyelidColor?: string;
}

const CartoonEyes: React.FC<EyesProps> = ({
  animateEyes = false,
  lx = 80,
  rx = 120,
  y = 76,
  irisColor = '#451A03',
  eyeRx = 10,
  eyeRy = 12.5,
  eyelidColor,
}) => {
  const clipId = useId();
  const contextLidColor = useContext(EyelidColorContext);
  const lidColor = eyelidColor || contextLidColor;
  const lidH = eyeRy * 2 + 4;
  const lidY = y - eyeRy - 2;

  return (
    <g>
      {animateEyes && (
        <defs>
          <clipPath id={clipId}>
            <ellipse cx={lx} cy={y} rx={eyeRx + 0.5} ry={eyeRy + 0.5} />
            <ellipse cx={rx} cy={y} rx={eyeRx + 0.5} ry={eyeRy + 0.5} />
          </clipPath>
        </defs>
      )}

      {/* Open sclera & irises stay steady while upper eyelids sweep down naturally */}
      <ellipse cx={lx} cy={y} rx={eyeRx} ry={eyeRy} fill="#FFFFFF" stroke="#451A03" strokeWidth="1.8" />
      <circle cx={lx + 1.5} cy={y + 1} r={eyeRx * 0.56} fill={irisColor} />
      <circle cx={lx - 1} cy={y - 2} r={eyeRx * 0.24} fill="#FFFFFF" />

      <ellipse cx={rx} cy={y} rx={eyeRx} ry={eyeRy} fill="#FFFFFF" stroke="#451A03" strokeWidth="1.8" />
      <circle cx={rx - 1.5} cy={y + 1} r={eyeRx * 0.56} fill={irisColor} />
      <circle cx={rx - 3.5} cy={y - 2} r={eyeRx * 0.24} fill="#FFFFFF" />

      {animateEyes && (
        <g clipPath={`url(#${clipId})`}>
          <g className="anim-kahoot-eyelid">
            <rect x={lx - eyeRx - 2} y={lidY} width={eyeRx * 2 + 4} height={lidH} fill={lidColor} />
            <path
              d={`M ${lx - eyeRx - 1} ${lidY + lidH - 1} Q ${lx} ${lidY + lidH + 2.5} ${lx + eyeRx + 1} ${lidY + lidH - 1}`}
              fill="none"
              stroke="#451A03"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            <rect x={rx - eyeRx - 2} y={lidY} width={eyeRx * 2 + 4} height={lidH} fill={lidColor} />
            <path
              d={`M ${rx - eyeRx - 1} ${lidY + lidH - 1} Q ${rx} ${lidY + lidH + 2.5} ${rx + eyeRx + 1} ${lidY + lidH - 1}`}
              fill="none"
              stroke="#451A03"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </g>
        </g>
      )}
    </g>
  );
};

export const CharacterHeadSvg: React.FC<{
  character: KahootCharacterId;
  animateEyes?: boolean;
}> = ({ character, animateEyes = false }) => {
  const renderHead = () => {
    switch (character) {
    case 'sun':
      return (
        <g>
          {/* 12 Sun Rays */}
          {Array.from({ length: 12 }).map((_, i) => (
            <polygon
              key={i}
              points="100,18 92,38 108,38"
              fill="#FACC15"
              transform={`rotate(${i * 30} 100 76)`}
            />
          ))}
          <circle cx="100" cy="76" r="42" fill="#FDE047" />
          <circle cx="100" cy="76" r="35" fill="#FEF08A" />
          <CartoonEyes animateEyes={animateEyes} irisColor="#B45309" y={73} />
          <ellipse cx="70" cy="88" rx="6" ry="3.5" fill="#FB923C" opacity="0.45" />
          <ellipse cx="130" cy="88" rx="6" ry="3.5" fill="#FB923C" opacity="0.45" />
          <path d="M 88 94 Q 100 103 112 94" fill="none" stroke="#92400E" strokeWidth="3" strokeLinecap="round" />
        </g>
      );

    case 'snowball':
      return (
        <g>
          {/* Little Twigs */}
          <path d="M 76 38 L 66 20 M 70 28 L 60 26 M 74 30 L 82 20" stroke="#78350F" strokeWidth="3.5" strokeLinecap="round" />
          <ellipse cx="100" cy="78" rx="43" ry="41" fill="#DBEAFE" />
          <ellipse cx="97" cy="75" rx="39" ry="37" fill="#EFF6FF" />
          <path d="M 70 58 Q 80 54 88 58" fill="none" stroke="#64748B" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M 112 58 Q 120 54 130 58" fill="none" stroke="#64748B" strokeWidth="2.5" strokeLinecap="round" />
          <CartoonEyes animateEyes={animateEyes} irisColor="#334155" y={73} />
          <ellipse cx="68" cy="88" rx="7" ry="4" fill="#93C5FD" opacity="0.6" />
          <ellipse cx="132" cy="88" rx="7" ry="4" fill="#93C5FD" opacity="0.6" />
          {/* Carrot Nose */}
          <polygon points="100,82 72,92 100,94" fill="#F97316" stroke="#C2410C" strokeWidth="1.2" />
          <path d="M 88 102 Q 100 109 112 102" fill="none" stroke="#475569" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      );

    case 'koala':
      return (
        <g>
          <circle cx="62" cy="46" r="14" fill="#F59E0B" />
          <circle cx="62" cy="46" r="8" fill="#FDE047" />
          <circle cx="138" cy="46" r="14" fill="#F59E0B" />
          <circle cx="138" cy="46" r="8" fill="#FDE047" />
          <rect x="54" y="42" width="92" height="76" rx="32" fill="#FBBF24" />
          <ellipse cx="100" cy="88" rx="30" ry="22" fill="#FDE047" />
          <CartoonEyes animateEyes={animateEyes} y={70} />
          <ellipse cx="100" cy="84" rx="10" ry="12" fill="#0F172A" />
          <ellipse cx="97" cy="80" rx="3" ry="2" fill="#FFFFFF" opacity="0.7" />
          <path d="M 88 102 Q 100 109 112 102" fill="none" stroke="#78350F" strokeWidth="3" strokeLinecap="round" />
        </g>
      );

    case 'moose':
      return (
        <g>
          {/* Moose Antlers */}
          <path d="M 76 44 C 52 38, 42 20, 48 12 C 54 16, 56 26, 62 24 C 60 14, 68 10, 72 20 C 74 28, 80 34, 84 42 Z" fill="#9A3412" />
          <path d="M 124 44 C 148 38, 158 20, 152 12 C 146 16, 144 26, 138 24 C 140 14, 132 10, 128 20 C 126 28, 120 34, 116 42 Z" fill="#9A3412" />
          {/* Droopy Ears */}
          <ellipse cx="52" cy="60" rx="16" ry="8" transform="rotate(-20 52 60)" fill="#B45309" />
          <ellipse cx="148" cy="60" rx="16" ry="8" transform="rotate(20 148 60)" fill="#B45309" />
          {/* Head */}
          <rect x="64" y="42" width="72" height="62" rx="28" fill="#A14D3A" />
          <CartoonEyes animateEyes={animateEyes} y={66} />
          {/* Big Broad Moose Snout */}
          <ellipse cx="100" cy="96" rx="32" ry="22" fill="#7C2D12" />
          <ellipse cx="86" cy="90" rx="4" ry="6" fill="#451A03" />
          <ellipse cx="114" cy="90" rx="4" ry="6" fill="#451A03" />
          <path d="M 86 104 Q 100 112 114 104" fill="none" stroke="#451A03" strokeWidth="2.8" strokeLinecap="round" />
        </g>
      );

    case 'pug':
      return (
        <g>
          {/* Floppy Dark Ears */}
          <path d="M 60 46 C 40 46, 38 78, 54 84 C 60 76, 62 58, 66 48 Z" fill="#3F2316" />
          <path d="M 140 46 C 160 46, 162 78, 146 84 C 140 76, 138 58, 134 48 Z" fill="#3F2316" />
          <rect x="56" y="42" width="88" height="74" rx="36" fill="#D6A36E" />
          {/* Forehead Wrinkles */}
          <path d="M 84 52 Q 100 48 116 52" fill="none" stroke="#92400E" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M 88 58 Q 100 55 112 58" fill="none" stroke="#92400E" strokeWidth="2" strokeLinecap="round" />
          {/* Dark Pug Muzzle */}
          <ellipse cx="100" cy="94" rx="28" ry="20" fill="#5C3A21" />
          <CartoonEyes animateEyes={animateEyes} lx={76} rx={124} y={74} irisColor="#1E293B" />
          <ellipse cx="100" cy="84" rx="10" ry="6.5" fill="#1E1B18" />
          <path d="M 88 99 Q 100 107 112 99" fill="none" stroke="#1E1B18" strokeWidth="2.8" strokeLinecap="round" />
        </g>
      );

    case 'cat':
      return (
        <g>
          {/* Pointed Cat Ears */}
          <polygon points="56,58 58,24 84,48" fill="#FB923C" />
          <polygon points="61,54 62,32 79,48" fill="#F472B6" />
          <polygon points="144,58 142,24 116,48" fill="#FB923C" />
          <polygon points="139,54 138,32 121,48" fill="#F472B6" />
          <ellipse cx="100" cy="78" rx="45" ry="38" fill="#FB923C" />
          {/* Tabby Forehead Stripes */}
          <path d="M 94 42 L 96 52 M 100 40 L 100 54 M 106 42 L 104 52" stroke="#C2410C" strokeWidth="3" strokeLinecap="round" />
          {/* Cheek Fluff & Cream Muzzle */}
          <ellipse cx="100" cy="92" rx="28" ry="18" fill="#FEF3C7" />
          <CartoonEyes animateEyes={animateEyes} irisColor="#D97706" y={73} />
          {/* Whiskers */}
          <line x1="48" y1="84" x2="72" y2="88" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="48" y1="94" x2="72" y2="92" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="152" y1="84" x2="128" y2="88" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="152" y1="94" x2="128" y2="92" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
          <polygon points="100,88 94,81 106,81" fill="#EC4899" />
          <path d="M 90 95 Q 95 100 100 95 Q 105 100 110 95" fill="none" stroke="#78350F" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      );

    case 'mouse':
      return (
        <g>
          {/* Large Round Mouse Ears */}
          <circle cx="56" cy="54" r="22" fill="#C68A4C" />
          <circle cx="56" cy="54" r="15" fill="#FCA5A5" />
          <circle cx="144" cy="54" r="22" fill="#C68A4C" />
          <circle cx="144" cy="54" r="15" fill="#FCA5A5" />
          <rect x="54" y="44" width="92" height="72" rx="36" fill="#C68A4C" />
          <circle cx="50" cy="86" r="12" fill="#C68A4C" />
          <circle cx="150" cy="86" r="12" fill="#C68A4C" />
          <path d="M 66 78 C 66 66, 82 62, 100 62 C 118 62, 134 66, 134 78 C 134 102, 122 114, 100 114 C 78 114, 66 102, 66 78 Z" fill="#FDE68A" />
          <path d="M 70 62 Q 78 58 88 62" fill="none" stroke="#451A03" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M 112 62 Q 122 58 130 62" fill="none" stroke="#451A03" strokeWidth="2.8" strokeLinecap="round" />
          <CartoonEyes animateEyes={animateEyes} y={76} />
          <ellipse cx="100" cy="85" rx="8.5" ry="6" fill="#451A03" />
          <ellipse cx="98" cy="83" rx="3" ry="1.8" fill="#FFFFFF" opacity="0.7" />
          <g transform="translate(100, 94)">
            <path d="M -13 0 Q 0 15 13 0 Z" fill="#7F1D1D" stroke="#451A03" strokeWidth="1.5" />
            <rect x="-3.5" y="0" width="3.2" height="4.2" rx="0.8" fill="#FFFFFF" />
            <rect x="0.3" y="0" width="3.2" height="4.2" rx="0.8" fill="#FFFFFF" />
            <path d="M -7 7 Q 0 13 7 7 Q 0 5 -7 7 Z" fill="#FB7185" />
          </g>
        </g>
      );

    case 'bunny':
      return (
        <g>
          {/* Tall Bunny Ears */}
          <ellipse cx="74" cy="30" rx="11" ry="30" transform="rotate(-14 74 30)" fill="#A8A29E" />
          <ellipse cx="74" cy="30" rx="6" ry="22" transform="rotate(-14 74 30)" fill="#F9A8D4" />
          <ellipse cx="126" cy="30" rx="11" ry="30" transform="rotate(14 126 30)" fill="#A8A29E" />
          <ellipse cx="126" cy="30" rx="6" ry="22" transform="rotate(14 126 30)" fill="#F9A8D4" />
          <ellipse cx="100" cy="80" rx="41" ry="36" fill="#A8A29E" />
          <ellipse cx="100" cy="92" rx="25" ry="18" fill="#F5F5F4" />
          <CartoonEyes animateEyes={animateEyes} irisColor="#0284C7" y={74} />
          <ellipse cx="100" cy="86" rx="6" ry="4.5" fill="#F472B6" />
          <path d="M 91 96 Q 96 101 100 96 Q 104 101 109 96" fill="none" stroke="#57534E" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      );

    case 'fox':
      return (
        <g>
          {/* Pointy Fox Ears with Dark Tips */}
          <polygon points="56,58 58,20 86,48" fill="#F97316" />
          <polygon points="58,20 69,32 58,36" fill="#1E293B" />
          <polygon points="62,52 65,33 80,48" fill="#FFF7ED" />
          <polygon points="144,58 142,20 114,48" fill="#F97316" />
          <polygon points="142,20 131,32 142,36" fill="#1E293B" />
          <polygon points="138,52 135,33 120,48" fill="#FFF7ED" />
          {/* Fox Head & Cheek Tufts */}
          <path d="M 52 84 Q 44 76 58 64 C 66 44, 134 44, 142 64 Q 156 76 148 84 C 140 112, 114 118, 100 118 C 86 118, 60 112, 52 84 Z" fill="#EA580C" />
          {/* White Lower Face Mask */}
          <path d="M 52 84 Q 76 74 100 96 Q 124 74 148 84 C 140 112, 114 118, 100 118 C 86 118, 60 112, 52 84 Z" fill="#FFF7ED" />
          <CartoonEyes animateEyes={animateEyes} y={73} />
          <ellipse cx="100" cy="92" rx="7" ry="5.5" fill="#1E293B" />
          <path d="M 90 103 Q 100 109 110 103" fill="none" stroke="#7C2D12" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      );

    case 'wolf':
      return (
        <g>
          <polygon points="56,58 60,22 86,48" fill="#94A3B8" />
          <polygon points="62,54 64,32 80,48" fill="#CBD5E1" />
          <polygon points="144,58 140,22 114,48" fill="#94A3B8" />
          <polygon points="138,54 136,32 120,48" fill="#CBD5E1" />
          <path d="M 52 86 Q 42 78 58 62 C 66 44, 134 44, 142 62 Q 158 78 148 86 C 140 114, 114 118, 100 118 C 86 118, 60 114, 52 86 Z" fill="#94A3B8" />
          <path d="M 56 88 Q 80 76 100 94 Q 120 76 144 88 C 136 112, 114 116, 100 116 C 86 116, 64 112, 56 88 Z" fill="#F1F5F9" />
          <CartoonEyes animateEyes={animateEyes} irisColor="#0F172A" y={73} />
          <ellipse cx="100" cy="89" rx="8" ry="6" fill="#0F172A" />
          <path d="M 88 102 Q 100 108 112 102" fill="none" stroke="#334155" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      );

    case 'raccoon':
      return (
        <g>
          <polygon points="56,58 58,24 84,48" fill="#6B606A" />
          <polygon points="62,54 62,32 78,48" fill="#CBD5E1" />
          <polygon points="144,58 142,24 116,48" fill="#6B606A" />
          <polygon points="138,54 138,32 122,48" fill="#CBD5E1" />
          <ellipse cx="100" cy="78" rx="46" ry="37" fill="#6B606A" />
          {/* Bandit Mask */}
          <ellipse cx="78" cy="75" rx="18" ry="13" transform="rotate(-15 78 75)" fill="#1E293B" />
          <ellipse cx="122" cy="75" rx="18" ry="13" transform="rotate(15 122 75)" fill="#1E293B" />
          <ellipse cx="100" cy="96" rx="22" ry="16" fill="#E2E8F0" />
          <CartoonEyes animateEyes={animateEyes} irisColor="#0F172A" y={74} />
          <ellipse cx="100" cy="89" rx="7" ry="5" fill="#0F172A" />
          <path d="M 90 101 Q 100 107 110 101" fill="none" stroke="#1E293B" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      );

    case 'panda':
      return (
        <g>
          <circle cx="62" cy="46" r="14" fill="#1E293B" />
          <circle cx="138" cy="46" r="14" fill="#1E293B" />
          <ellipse cx="100" cy="78" rx="45" ry="38" fill="#F8FAFC" stroke="#E2E8F0" strokeWidth="2" />
          {/* Panda Black Eye Patches */}
          <ellipse cx="78" cy="75" rx="15" ry="13" transform="rotate(-20 78 75)" fill="#1E293B" />
          <ellipse cx="122" cy="75" rx="15" ry="13" transform="rotate(20 122 75)" fill="#1E293B" />
          <CartoonEyes animateEyes={animateEyes} irisColor="#0F172A" y={74} />
          <ellipse cx="100" cy="89" rx="8" ry="5.5" fill="#0F172A" />
          <path d="M 90 101 Q 100 107 110 101" fill="none" stroke="#1E293B" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      );

    case 'snake':
      return (
        <g>
          <path d="M 60 66 C 60 40, 140 40, 140 66 C 146 92, 134 114, 100 116 C 66 114, 54 92, 60 66 Z" fill="#65A30D" />
          {/* Forehead Scales */}
          <ellipse cx="100" cy="52" rx="18" ry="6" fill="#A3E635" opacity="0.7" />
          <CartoonEyes animateEyes={animateEyes} irisColor="#DC2626" y={66} eyeRx={9} eyeRy={10} />
          {/* Open Snake Mouth & Forked Tongue */}
          <path d="M 72 86 Q 100 116 128 86 Q 100 78 72 86 Z" fill="#7F1D1D" stroke="#365314" strokeWidth="2" />
          {/* White Fangs */}
          <polygon points="82,84 86,94 90,84" fill="#FFFFFF" />
          <polygon points="110,84 114,94 118,84" fill="#FFFFFF" />
          {/* Forked Red Tongue */}
          <path d="M 97 98 L 97 116 L 92 122 M 103 98 L 103 116 L 108 122" stroke="#EF4444" strokeWidth="3" strokeLinecap="round" fill="none" />
        </g>
      );

    case 'frog':
      return (
        <g>
          {/* Bulging Top Eyes */}
          <circle cx="74" cy="48" r="16" fill="#84CC16" />
          <circle cx="126" cy="48" r="16" fill="#84CC16" />
          <ellipse cx="100" cy="82" rx="45" ry="33" fill="#84CC16" />
          <ellipse cx="100" cy="94" rx="34" ry="18" fill="#BEF264" />
          <CartoonEyes animateEyes={animateEyes} lx={74} rx={126} y={50} irisColor="#1E293B" eyeRx={9} eyeRy={10} />
          {/* Nostrils */}
          <circle cx="94" cy="76" r="2.2" fill="#3F6212" />
          <circle cx="106" cy="76" r="2.2" fill="#3F6212" />
          {/* Cheek Freckles */}
          <circle cx="66" cy="82" r="2" fill="#4D7C0F" />
          <circle cx="72" cy="86" r="1.5" fill="#4D7C0F" />
          <circle cx="134" cy="82" r="2" fill="#4D7C0F" />
          <circle cx="128" cy="86" r="1.5" fill="#4D7C0F" />
          <path d="M 74 92 Q 100 108 126 92" fill="none" stroke="#365314" strokeWidth="3" strokeLinecap="round" />
        </g>
      );

    case 'eagle':
      return (
        <g>
          {/* Fluffy White Eagle Head */}
          <path d="M 58 66 C 58 34, 142 34, 142 66 C 146 94, 134 114, 100 116 C 66 114, 54 94, 58 66 Z" fill="#F5F5F4" stroke="#E7E5E4" strokeWidth="2" />
          <CartoonEyes animateEyes={animateEyes} irisColor="#0D9488" y={70} />
          {/* Yellow Hooked Beak */}
          <path d="M 88 78 Q 100 72 112 78 L 100 108 Z" fill="#F59E0B" stroke="#D97706" strokeWidth="1.5" />
        </g>
      );

    case 'owl':
      return (
        <g>
          {/* Feather Ear Tufts */}
          <polygon points="54,48 70,56 62,68" fill="#92400E" />
          <polygon points="146,48 130,56 138,68" fill="#92400E" />
          <ellipse cx="100" cy="78" rx="44" ry="37" fill="#B45309" />
          {/* Big Yellow Owl Eye Rings */}
          <circle cx="78" cy="74" r="18" fill="#FDE047" stroke="#92400E" strokeWidth="2" />
          <circle cx="122" cy="74" r="18" fill="#FDE047" stroke="#92400E" strokeWidth="2" />
          <CartoonEyes animateEyes={animateEyes} y={74} eyeRx={9} eyeRy={10} />
          <polygon points="100,98 92,84 108,84" fill="#F59E0B" />
        </g>
      );

    case 'chick':
      return (
        <g>
          {/* Red Crest Comb */}
          <path d="M 88 40 C 86 24, 96 24, 98 34 C 100 20, 110 22, 108 34 C 114 26, 120 32, 114 42 Z" fill="#EF4444" />
          <ellipse cx="100" cy="78" rx="42" ry="38" fill="#FDE047" />
          <CartoonEyes animateEyes={animateEyes} irisColor="#C2410C" y={72} />
          <ellipse cx="100" cy="92" rx="14" ry="10" fill="#F97316" />
          <path d="M 88 92 Q 100 98 112 92" fill="none" stroke="#9A3412" strokeWidth="2" />
        </g>
      );

    case 'parrot':
      return (
        <g>
          <path d="M 92 40 C 86 22, 102 22, 106 38 Z" fill="#E11D48" />
          <ellipse cx="100" cy="78" rx="42" ry="38" fill="#F43F5E" />
          {/* Sky-Blue Eye Patches */}
          <circle cx="78" cy="74" r="17" fill="#38BDF8" />
          <circle cx="122" cy="74" r="17" fill="#38BDF8" />
          <CartoonEyes animateEyes={animateEyes} y={74} />
          <path d="M 88 86 Q 100 80 112 86 L 100 106 Z" fill="#F59E0B" />
        </g>
      );

    case 'penguin':
      return (
        <g>
          <polygon points="94,40 100,26 106,40" fill="#334155" />
          <ellipse cx="100" cy="78" rx="43" ry="38" fill="#334155" />
          {/* White Heart Mask */}
          <path d="M 64 76 C 64 56, 98 58, 100 72 C 102 58, 136 56, 136 76 C 136 108, 64 108, 64 76 Z" fill="#FFFFFF" />
          <CartoonEyes animateEyes={animateEyes} irisColor="#0F172A" y={74} />
          <ellipse cx="68" cy="88" rx="6" ry="4" fill="#FDA4AF" opacity="0.7" />
          <ellipse cx="132" cy="88" rx="6" ry="4" fill="#FDA4AF" opacity="0.7" />
          <polygon points="100,100 88,86 112,86" fill="#F97316" />
        </g>
      );

    case 'polarbear':
      return (
        <g>
          <circle cx="64" cy="48" r="13" fill="#E2E8F0" />
          <circle cx="136" cy="48" r="13" fill="#E2E8F0" />
          <ellipse cx="100" cy="78" rx="44" ry="37" fill="#F1F5F9" />
          <ellipse cx="100" cy="94" rx="22" ry="16" fill="#CBD5E1" />
          <CartoonEyes animateEyes={animateEyes} irisColor="#334155" y={73} />
          <ellipse cx="100" cy="86" rx="8.5" ry="6" fill="#334155" />
          <path d="M 90 98 Q 100 105 110 98" fill="none" stroke="#475569" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      );

    case 'camel':
      return (
        <g>
          <ellipse cx="56" cy="64" rx="12" ry="7" transform="rotate(-20 56 64)" fill="#F59E0B" />
          <ellipse cx="144" cy="64" rx="12" ry="7" transform="rotate(20 144 64)" fill="#F59E0B" />
          <path d="M 94 40 Q 100 24 108 40" fill="#D97706" />
          <ellipse cx="100" cy="80" rx="38" ry="38" fill="#FBBF24" />
          <ellipse cx="100" cy="96" rx="22" ry="18" fill="#FEF08A" />
          <CartoonEyes animateEyes={animateEyes} y={70} />
          <circle cx="93" cy="90" r="2.5" fill="#78350F" />
          <circle cx="107" cy="90" r="2.5" fill="#78350F" />
          <path d="M 90 102 Q 100 108 110 102" fill="none" stroke="#78350F" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      );

    case 'tiger':
      return (
        <g>
          <circle cx="62" cy="48" r="13" fill="#EA580C" />
          <circle cx="138" cy="48" r="13" fill="#EA580C" />
          <ellipse cx="100" cy="78" rx="45" ry="37" fill="#F97316" />
          {/* Black Tiger Stripes */}
          <path d="M 92 42 L 96 52 M 100 40 L 100 54 M 108 42 L 104 52" stroke="#1E293B" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M 58 76 L 68 78 M 56 84 L 66 85 M 142 76 L 132 78 M 144 84 L 134 85" stroke="#1E293B" strokeWidth="3" strokeLinecap="round" />
          <ellipse cx="100" cy="96" rx="24" ry="16" fill="#FFFFFF" />
          <CartoonEyes animateEyes={animateEyes} y={73} />
          <polygon points="100,88 93,81 107,81" fill="#F43F5E" />
          <path d="M 90 98 Q 100 104 110 98" fill="none" stroke="#1E293B" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      );

    case 'bear':
      return (
        <g>
          {/* Gray Koala */}
          <circle cx="55" cy="64" r="18" fill="#94A3B8" />
          <circle cx="55" cy="64" r="11" fill="#E2E8F0" />
          <circle cx="145" cy="64" r="18" fill="#94A3B8" />
          <circle cx="145" cy="64" r="11" fill="#E2E8F0" />
          <ellipse cx="100" cy="78" rx="42" ry="37" fill="#94A3B8" />
          <CartoonEyes animateEyes={animateEyes} irisColor="#1E293B" y={72} />
          {/* Big Koala Nose */}
          <ellipse cx="100" cy="84" rx="10" ry="14" fill="#1E293B" />
          <ellipse cx="97" cy="79" rx="3" ry="2" fill="#FFFFFF" opacity="0.6" />
          <path d="M 90 104 Q 100 110 110 104" fill="none" stroke="#1E293B" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      );

    case 'llama':
      return (
        <g>
          {/* Tall Kangaroo/Llama Ears */}
          <ellipse cx="74" cy="30" rx="9" ry="28" transform="rotate(-22 74 30)" fill="#D97706" />
          <ellipse cx="74" cy="30" rx="4.5" ry="20" transform="rotate(-22 74 30)" fill="#FDE68A" />
          <ellipse cx="126" cy="30" rx="9" ry="28" transform="rotate(22 126 30)" fill="#D97706" />
          <ellipse cx="126" cy="30" rx="4.5" ry="20" transform="rotate(22 126 30)" fill="#FDE68A" />
          <ellipse cx="100" cy="80" rx="38" ry="38" fill="#D97706" />
          <ellipse cx="100" cy="96" rx="20" ry="18" fill="#FEF3C7" />
          <CartoonEyes animateEyes={animateEyes} y={71} />
          <polygon points="100,90 93,82 107,82" fill="#451A03" />
          <path d="M 92 100 Q 100 106 108 100" fill="none" stroke="#451A03" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      );

    case 'horse':
      return (
        <g>
          <polygon points="62,48 66,24 80,44" fill="#9A3412" />
          <polygon points="138,48 134,24 120,44" fill="#9A3412" />
          <ellipse cx="100" cy="78" rx="40" ry="39" fill="#9A3412" />
          {/* Brown Mane Hair Bangs */}
          <path d="M 64 56 Q 100 30 136 56 Q 112 50 100 62 Q 88 50 64 56 Z" fill="#451A03" />
          <ellipse cx="100" cy="96" rx="24" ry="20" fill="#FFF7ED" />
          <CartoonEyes animateEyes={animateEyes} y={72} />
          <circle cx="92" cy="90" r="2.5" fill="#451A03" />
          <circle cx="108" cy="90" r="2.5" fill="#451A03" />
          <path d="M 90 104 Q 100 110 110 104" fill="none" stroke="#451A03" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      );

    case 'unicorn':
      return (
        <g>
          <polygon points="64,52 68,28 82,46" fill="#F8FAFC" stroke="#E2E8F0" strokeWidth="2" />
          <polygon points="136,52 132,28 118,46" fill="#F8FAFC" stroke="#E2E8F0" strokeWidth="2" />
          <ellipse cx="100" cy="78" rx="41" ry="37" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="2" />
          {/* Rainbow Hair Tuft */}
          <path d="M 76 52 Q 100 32 126 52 Q 108 58 76 52 Z" fill="#EC4899" />
          <path d="M 86 48 Q 102 36 122 50" stroke="#38BDF8" strokeWidth="5" fill="none" strokeLinecap="round" />
          {/* Spiral Golden/Cyan Horn */}
          <polygon points="100,14 92,48 108,48" fill="#38BDF8" />
          <line x1="96" y1="28" x2="105" y2="34" stroke="#FDE047" strokeWidth="2.5" />
          <line x1="94" y1="38" x2="106" y2="44" stroke="#F472B6" strokeWidth="2.5" />
          <ellipse cx="100" cy="98" rx="22" ry="16" fill="#FBCFE8" />
          <CartoonEyes animateEyes={animateEyes} irisColor="#8B5CF6" y={74} />
          <circle cx="93" cy="94" r="2" fill="#DB2777" />
          <circle cx="107" cy="94" r="2" fill="#DB2777" />
          <path d="M 92 103 Q 100 108 108 103" fill="none" stroke="#BE185D" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      );

    case 'dragon':
      return (
        <g>
          {/* Yellow Ear Fins */}
          <polygon points="56,66 42,46 66,54" fill="#FACC15" />
          <polygon points="144,66 158,46 134,54" fill="#FACC15" />
          {/* Spikes */}
          <polygon points="94,38 100,24 106,38" fill="#65A30D" />
          <ellipse cx="100" cy="78" rx="41" ry="37" fill="#84CC16" />
          <ellipse cx="100" cy="96" rx="28" ry="18" fill="#BEF264" />
          <CartoonEyes animateEyes={animateEyes} irisColor="#166534" y={73} />
          <circle cx="92" cy="90" r="2.5" fill="#3F6212" />
          <circle cx="108" cy="90" r="2.5" fill="#3F6212" />
          <path d="M 88 102 Q 100 108 112 102" fill="none" stroke="#365314" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      );

    case 'monster':
      return (
        <g>
          {/* Monster Horns */}
          <path d="M 66 50 C 56 36, 62 24, 72 34 L 78 46 Z" fill="#92400E" />
          <path d="M 134 50 C 144 36, 138 24, 128 34 L 122 46 Z" fill="#92400E" />
          <ellipse cx="100" cy="78" rx="44" ry="38" fill="#8B5CF6" />
          {/* Orange Eye Patches */}
          <circle cx="78" cy="74" r="14" fill="#FB923C" />
          <circle cx="122" cy="74" r="14" fill="#FB923C" />
          <CartoonEyes animateEyes={animateEyes} irisColor="#4C1D95" y={74} />
          {/* Wide Toothy Monster Grin */}
          <path d="M 76 92 Q 100 112 124 92 Z" fill="#4C1D95" />
          <polygon points="84,92 88,99 92,92" fill="#FFFFFF" />
          <polygon points="108,92 112,99 116,92" fill="#FFFFFF" />
        </g>
      );

    case 'elf':
      return (
        <g>
          {/* Elf Pointy Ears */}
          <polygon points="56,74 36,64 56,88" fill="#FBCFE8" />
          <polygon points="144,74 164,64 144,88" fill="#FBCFE8" />
          {/* Purple Hair + Cream Horns */}
          <ellipse cx="100" cy="78" rx="41" ry="37" fill="#FCE7F3" />
          <path d="M 60 66 C 60 36, 140 36, 140 66 Q 112 52 100 62 Q 88 52 60 66 Z" fill="#C084FC" />
          <path d="M 68 48 C 56 32, 64 18, 76 32 Z" fill="#FDE68A" />
          <path d="M 132 48 C 144 32, 136 18, 124 32 Z" fill="#FDE68A" />
          <CartoonEyes animateEyes={animateEyes} irisColor="#06B6D4" y={76} />
          <ellipse cx="100" cy="86" rx="4" ry="3" fill="#F472B6" />
          <path d="M 90 98 Q 100 104 110 98" fill="none" stroke="#BE185D" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      );

    case 'brain':
      return (
        <g>
          {/* Squiggly Pink Brain Mass */}
          <circle cx="72" cy="64" r="24" fill="#FB7185" />
          <circle cx="128" cy="64" r="24" fill="#FB7185" />
          <circle cx="100" cy="56" r="26" fill="#FB7185" />
          <circle cx="76" cy="92" r="22" fill="#FB7185" />
          <circle cx="124" cy="92" r="22" fill="#FB7185" />
          <circle cx="100" cy="90" r="26" fill="#FB7185" />
          {/* Brain Fold Lines */}
          <path d="M 68 54 Q 80 44 92 54 M 108 54 Q 120 44 132 54 M 72 104 Q 100 112 128 104" fill="none" stroke="#E11D48" strokeWidth="3" strokeLinecap="round" />
          <CartoonEyes animateEyes={animateEyes} irisColor="#881337" y={76} />
          <path d="M 90 98 Q 100 104 110 98" fill="none" stroke="#881337" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      );

    case 'scarecrow':
      return (
        <g>
          {/* Straw Hair Tufts */}
          <polygon points="88,42 94,22 100,40 106,20 112,42" fill="#FACC15" />
          <ellipse cx="100" cy="78" rx="41" ry="38" fill="#FDE68A" stroke="#D97706" strokeWidth="2" />
          <CartoonEyes animateEyes={animateEyes} irisColor="#78350F" y={72} />
          {/* Orange Triangle Stitched Nose */}
          <polygon points="100,76 92,90 108,90" fill="#EA580C" />
          <path d="M 84 100 Q 100 107 116 100" fill="none" stroke="#78350F" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      );

    case 'zombie':
      return (
        <g>
          <ellipse cx="100" cy="78" rx="43" ry="38" fill="#38BDF8" />
          {/* Exposed Pink Brain Corner */}
          <path d="M 104 42 C 118 36, 134 46, 136 60 Q 118 60 104 42 Z" fill="#FB7185" stroke="#E11D48" strokeWidth="2" />
          {/* Dark Zombie Eye Circles */}
          <circle cx="78" cy="74" r="14" fill="#0284C7" opacity="0.5" />
          <circle cx="122" cy="74" r="14" fill="#0284C7" opacity="0.5" />
          <CartoonEyes animateEyes={animateEyes} irisColor="#0F766E" y={74} />
          <path d="M 88 98 Q 100 103 112 98" fill="none" stroke="#0369A1" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      );

    case 'skull':
      return (
        <g>
          <circle cx="100" cy="72" r="42" fill="#F8FAFC" stroke="#E2E8F0" strokeWidth="2" />
          <rect x="76" y="96" width="48" height="22" rx="8" fill="#F8FAFC" stroke="#E2E8F0" strokeWidth="2" />
          {/* Hollow Dark Eye Sockets */}
          <circle cx="78" cy="74" r="15" fill="#0F172A" />
          <circle cx="122" cy="74" r="15" fill="#0F172A" />
          <CartoonEyes animateEyes={animateEyes} irisColor="#38BDF8" y={74} eyeRx={7} eyeRy={8} />
          {/* Skull Nose Cavity */}
          <polygon points="100,84 94,95 106,95" fill="#0F172A" />
          {/* Jaw Teeth Lines */}
          <line x1="86" y1="104" x2="86" y2="116" stroke="#94A3B8" strokeWidth="2.5" />
          <line x1="100" y1="104" x2="100" y2="116" stroke="#94A3B8" strokeWidth="2.5" />
          <line x1="114" y1="104" x2="114" y2="116" stroke="#94A3B8" strokeWidth="2.5" />
        </g>
      );

    case 'earth':
      return (
        <g>
          <circle cx="100" cy="78" r="42" fill="#0EA5E9" />
          {/* Green Continents */}
          <path d="M 66 56 Q 82 52 84 68 Q 74 78 62 72 Z" fill="#22C55E" />
          <path d="M 112 46 Q 134 52 134 74 Q 118 82 110 64 Z" fill="#22C55E" />
          <path d="M 78 96 Q 100 88 122 98 Q 108 118 84 114 Z" fill="#22C55E" />
          <CartoonEyes animateEyes={animateEyes} irisColor="#0369A1" y={74} />
          <path d="M 88 94 Q 100 102 112 94" fill="none" stroke="#0F172A" strokeWidth="2.8" strokeLinecap="round" />
        </g>
      );
    }
  };

  return (
    <EyelidColorContext.Provider value={EYELID_COLORS[character]}>
      {renderHead()}
    </EyelidColorContext.Provider>
  );
};

export const AccessorySvg: React.FC<{ accessory: KahootAccessoryId }> = ({ accessory }) => {
  switch (accessory) {
    case 'none':
      return null;

    case 'pumpkin':
      return (
        <g transform="translate(100, 42)">
          <ellipse cx="0" cy="0" rx="36" ry="17" fill="#F97316" stroke="#EA580C" strokeWidth="2" />
          <path d="M -14 -14 Q 0 -22 14 -14" fill="none" stroke="#C2410C" strokeWidth="2" />
          <rect x="-4" y="-26" width="8" height="12" rx="3" fill="#15803D" />
          <polygon points="-14,-2 -8,-10 -4,-2" fill="#451A03" />
          <polygon points="4,-2 8,-10 14,-2" fill="#451A03" />
          <path d="M -16 6 Q 0 14 16 6" fill="none" stroke="#451A03" strokeWidth="3" strokeLinecap="round" />
        </g>
      );

    case 'cap-k':
      return (
        <g transform="translate(100, 42)">
          <path d="M -42 0 C -42 -26 42 -26 42 0 Z" fill="#6D28D9" />
          <ellipse cx="0" cy="2" rx="46" ry="9" fill="#5B21B6" />
          <text x="-11" y="-7" fontSize="16" fontWeight="900" fill="#FFFFFF" fontFamily="sans-serif">K!</text>
        </g>
      );

    case 'flower-crown':
      return (
        <g transform="translate(100, 48)">
          <path d="M -46 0 Q 0 -16 46 0" fill="none" stroke="#0D9488" strokeWidth="4" strokeLinecap="round" />
          <circle cx="-42" cy="-4" r="5" fill="#06B6D4" />
          <circle cx="42" cy="-4" r="5" fill="#06B6D4" />
          <polygon points="-28,-8 -24,-2 -18,-5 -22,0 -18,6 -24,4 -28,9 -29,3 -35,1 -30,-4" fill="#8B5CF6" />
          <circle cx="-14" cy="-8" r="9" fill="#FB923C" />
          <circle cx="-14" cy="-8" r="5" fill="#FDBA74" />
          <circle cx="0" cy="-12" r="9" fill="#EC4899" />
          <circle cx="0" cy="-12" r="4" fill="#FDE047" />
          <circle cx="16" cy="-8" r="10" fill="#FBCFE8" stroke="#F472B6" strokeWidth="1.5" />
          <circle cx="16" cy="-8" r="5" fill="#FDA4AF" />
          <polygon points="32,-6 36,-1 42,-4 38,1 42,7 36,5 32,10 31,4 25,2 30,-3" fill="#A855F7" />
        </g>
      );

    case 'crown':
      return (
        <g transform="translate(100, 36)">
          <polygon points="-28,10 -16,-12 0,0 16,-12 28,10" fill="#FACC15" stroke="#EAB308" strokeWidth="2" />
          <rect x="-28" y="8" width="56" height="7" rx="3" fill="#CA8A04" />
          <circle cx="-16" cy="-6" r="2.5" fill="#EF4444" />
          <circle cx="0" cy="2" r="3" fill="#3B82F6" />
          <circle cx="16" cy="-6" r="2.5" fill="#10B981" />
        </g>
      );

    case 'viking':
      return (
        <g transform="translate(100, 40)">
          <path d="M -42 0 C -42 -20 42 -20 42 0 Z" fill="#64748B" />
          <rect x="-42" y="-3" width="84" height="6" rx="3" fill="#94A3B8" />
          <path d="M -38 -4 C -54 -24 -36 -34 -28 -16 Z" fill="#FEF3C7" stroke="#D97706" strokeWidth="1.5" />
          <path d="M 38 -4 C 54 -24 36 -34 28 -16 Z" fill="#FEF3C7" stroke="#D97706" strokeWidth="1.5" />
        </g>
      );

    case 'grad-cap':
      return (
        <g transform="translate(100, 38)">
          <polygon points="0,-18 44,-5 0,8 -44,-5" fill="#4C1D95" stroke="#311068" strokeWidth="2" />
          <rect x="-18" y="2" width="36" height="12" rx="4" fill="#311068" />
          <line x1="0" y1="-5" x2="32" y2="10" stroke="#F59E0B" strokeWidth="2.5" />
          <circle cx="32" cy="12" r="3.5" fill="#F59E0B" />
        </g>
      );

    case 'cowboy':
      return (
        <g transform="translate(100, 40)">
          <ellipse cx="0" cy="6" rx="54" ry="13" fill="#B45309" stroke="#78350F" strokeWidth="2" />
          <path d="M -26 6 C -26 -22 26 -22 26 6 Z" fill="#D97706" />
          <rect x="-26" y="0" width="52" height="5" fill="#78350F" />
        </g>
      );

    case 'witch':
      return (
        <g transform="translate(100, 40)">
          <ellipse cx="0" cy="6" rx="52" ry="11" fill="#4C1D95" />
          <polygon points="4,-38 -24,6 24,6" fill="#581C87" />
          <rect x="-24" y="0" width="48" height="6" fill="#F59E0B" />
        </g>
      );

    case 'headphones':
      return (
        <g>
          <path d="M 48 64 C 48 20 152 20 152 64" fill="none" stroke="#1E293B" strokeWidth="8" strokeLinecap="round" />
          <rect x="38" y="52" width="16" height="28" rx="7" fill="#0D9488" stroke="#1E293B" strokeWidth="2" />
          <rect x="146" y="52" width="16" height="28" rx="7" fill="#0D9488" stroke="#1E293B" strokeWidth="2" />
          <path d="M 150 76 Q 130 96 112 96" fill="none" stroke="#334155" strokeWidth="3.5" strokeLinecap="round" />
        </g>
      );

    case 'floating-hearts':
      return (
        <g transform="translate(100, 30)">
          <path d="M -32 -4 C -36 -10 -44 -4 -32 4 C -20 -4 -28 -10 -32 -4 Z" fill="#EF4444" />
          <path d="M 0 -14 C -5 -22 -16 -14 0 -2 C 16 -14 5 -22 0 -14 Z" fill="#EF4444" />
          <path d="M 32 -4 C 28 -10 20 -4 32 4 C 44 -4 36 -10 32 -4 Z" fill="#EF4444" />
        </g>
      );

    case 'heart-glasses':
      return (
        <g transform="translate(100, 74)">
          <path d="M -22 -10 C -34 -22 -46 -2 -22 14 C 2 -2 -10 -22 -22 -10 Z" fill="#F43F5E" stroke="#F8FAFC" strokeWidth="2.5" />
          <path d="M 22 -10 C 10 -22 -2 -2 22 14 C 46 -2 34 -22 22 -10 Z" fill="#F43F5E" stroke="#F8FAFC" strokeWidth="2.5" />
          <line x1="-6" y1="-4" x2="6" y2="-4" stroke="#F8FAFC" strokeWidth="3" />
        </g>
      );

    case 'rainbow-visor':
      return (
        <g transform="translate(100, 74)">
          <defs>
            <linearGradient id="acc-rainbow" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#EF4444" />
              <stop offset="33%" stopColor="#FACC15" />
              <stop offset="66%" stopColor="#10B981" />
              <stop offset="100%" stopColor="#3B82F6" />
            </linearGradient>
          </defs>
          <rect x="-44" y="-12" width="88" height="22" rx="7" fill="url(#acc-rainbow)" stroke="#FFFFFF" strokeWidth="2" />
        </g>
      );

    case 'ski-goggles':
      return (
        <g transform="translate(100, 74)">
          <rect x="-46" y="-14" width="92" height="26" rx="10" fill="#7C3AED" stroke="#4C1D95" strokeWidth="2" />
          <rect x="-40" y="-10" width="80" height="18" rx="6" fill="#38BDF8" />
          <path d="M -32 8 L -14 -4 L -2 4 L 18 -6 L 34 8 Z" fill="#E0F2FE" opacity="0.7" />
        </g>
      );

    case 'winter-ushanka':
      return (
        <g transform="translate(100, 44)">
          <path d="M -44 0 C -44 -26 44 -26 44 0 Z" fill="#DC2626" />
          <rect x="-42" y="-2" width="84" height="12" rx="5" fill="#D6A36E" />
          <rect x="-46" y="6" width="14" height="36" rx="6" fill="#D6A36E" stroke="#DC2626" strokeWidth="2" />
          <rect x="32" y="6" width="14" height="36" rx="6" fill="#D6A36E" stroke="#DC2626" strokeWidth="2" />
        </g>
      );

    case 'holiday-beanie':
      return (
        <g transform="translate(100, 42)">
          <path d="M -42 2 C -42 -26 42 -26 42 2 Z" fill="#16A34A" />
          <rect x="-44" y="0" width="88" height="10" rx="4" fill="#15803D" />
          <circle cx="-18" cy="-10" r="3" fill="#FFFFFF" />
          <circle cx="0" cy="-14" r="3" fill="#EF4444" />
          <circle cx="18" cy="-10" r="3" fill="#FFFFFF" />
        </g>
      );

    case 'red-beanie':
      return (
        <g transform="translate(100, 42)">
          <path d="M -42 2 C -42 -24 42 -24 42 2 Z" fill="#EF4444" />
          <rect x="-44" y="0" width="88" height="10" rx="4" fill="#DC2626" />
          <circle cx="0" cy="-24" r="6" fill="#FFFFFF" />
        </g>
      );

    case 'snowflake-beanie':
      return (
        <g transform="translate(100, 42)">
          <path d="M -42 2 C -42 -24 42 -24 42 2 Z" fill="#06B6D4" />
          <rect x="-44" y="0" width="88" height="10" rx="4" fill="#0891B2" />
          <circle cx="0" cy="-26" r="7" fill="#FFFFFF" />
          <circle cx="-40" cy="30" r="6" fill="#FFFFFF" />
          <circle cx="40" cy="30" r="6" fill="#FFFFFF" />
        </g>
      );

    case 'earmuffs':
      return (
        <g>
          <path d="M 48 64 C 48 22 152 22 152 64" fill="none" stroke="#9A3412" strokeWidth="6" strokeLinecap="round" />
          <circle cx="44" cy="66" r="15" fill="#FEF08A" stroke="#CA8A04" strokeWidth="2" />
          <circle cx="156" cy="66" r="15" fill="#FEF08A" stroke="#CA8A04" strokeWidth="2" />
        </g>
      );

    case 'dragon-mask':
      return (
        <g transform="translate(100, 74)">
          <ellipse cx="0" cy="0" rx="46" ry="26" fill="#DC2626" stroke="#FACC15" strokeWidth="4" />
          <circle cx="-18" cy="-4" r="9" fill="#FFFFFF" stroke="#FACC15" strokeWidth="2" />
          <circle cx="18" cy="-4" r="9" fill="#FFFFFF" stroke="#FACC15" strokeWidth="2" />
          <path d="M -26 16 Q 0 26 26 16" fill="none" stroke="#FACC15" strokeWidth="3" />
        </g>
      );

    case 'holiday-scarf':
      return (
        <g transform="translate(100, 110)">
          <rect x="-44" y="0" width="88" height="14" rx="7" fill="#DC2626" />
          <line x1="-24" y1="0" x2="-18" y2="14" stroke="#15803D" strokeWidth="5" />
          <line x1="0" y1="0" x2="6" y2="14" stroke="#15803D" strokeWidth="5" />
          <line x1="24" y1="0" x2="30" y2="14" stroke="#15803D" strokeWidth="5" />
        </g>
      );

    case 'eyepatch':
      return (
        <g transform="translate(100, 74)">
          <line x1="-46" y1="-10" x2="46" y2="10" stroke="#1E293B" strokeWidth="3" />
          <circle cx="-20" cy="0" r="12" fill="#0F172A" />
        </g>
      );

    case 'safety-glasses':
      return (
        <g transform="translate(100, 74)">
          <rect x="-42" y="-12" width="84" height="22" rx="6" fill="#38BDF8" opacity="0.35" stroke="#0284C7" strokeWidth="3" />
        </g>
      );

    case 'hard-hat':
      return (
        <g transform="translate(100, 40)">
          <ellipse cx="0" cy="6" rx="48" ry="12" fill="#CA8A04" />
          <path d="M -36 6 C -36 -24 36 -24 36 6 Z" fill="#FACC15" />
          <rect x="-6" y="-20" width="12" height="24" rx="3" fill="#EAB308" />
        </g>
      );

    case 'safari-pith':
      return (
        <g transform="translate(100, 42)">
          <ellipse cx="0" cy="6" rx="52" ry="12" fill="#D97706" />
          <path d="M -34 6 C -34 -20 34 -20 34 6 Z" fill="#FDE68A" />
          <rect x="-34" y="2" width="68" height="5" fill="#B45309" />
        </g>
      );

    case 'monocle':
      return (
        <g transform="translate(100, 74)">
          <circle cx="22" cy="0" r="14" fill="#38BDF8" fillOpacity="0.2" stroke="#94A3B8" strokeWidth="3" />
          <line x1="36" y1="6" x2="40" y2="38" stroke="#94A3B8" strokeWidth="2" strokeDasharray="3 2" />
        </g>
      );

    case 'judge-wig':
      return (
        <g transform="translate(100, 46)">
          <ellipse cx="0" cy="-4" rx="44" ry="22" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.5" />
          <circle cx="-42" cy="18" r="10" fill="#E2E8F0" />
          <circle cx="-42" cy="34" r="10" fill="#E2E8F0" />
          <circle cx="42" cy="18" r="10" fill="#E2E8F0" />
          <circle cx="42" cy="34" r="10" fill="#E2E8F0" />
        </g>
      );

    case 'einstein-hair':
      return (
        <g transform="translate(100, 44)">
          <path d="M -48 12 C -62 -20 -12 -36 0 -24 C 12 -36 62 -20 48 12 Z" fill="#E2E8F0" />
          <path d="M -18 52 Q 0 42 18 52 Q 0 58 -18 52 Z" fill="#CBD5E1" />
        </g>
      );

    case 'pompadour':
      return (
        <g transform="translate(100, 36)">
          <path d="M -36 16 C -58 -12 22 -38 42 -8 C 46 8 22 20 -36 16 Z" fill="#1E1B4B" />
        </g>
      );

    case 'sunglasses':
      return (
        <g transform="translate(100, 74)">
          <rect x="-42" y="-12" width="36" height="22" rx="6" fill="#0F172A" />
          <rect x="6" y="-12" width="36" height="22" rx="6" fill="#0F172A" />
          <rect x="-6" y="-6" width="12" height="4" fill="#0F172A" />
        </g>
      );

    case 'top-hat':
      return (
        <g transform="translate(100, 38)">
          <rect x="-24" y="-34" width="48" height="34" fill="#0F172A" />
          <rect x="-38" y="0" width="76" height="8" rx="4" fill="#0F172A" />
          <rect x="-24" y="-6" width="48" height="6" fill="#EF4444" />
        </g>
      );

    case 'propeller-hat':
      return (
        <g transform="translate(100, 38)">
          <path d="M -38 4 C -38 -18 38 -18 38 4 Z" fill="#3B82F6" />
          <path d="M -18 4 C -18 -14 18 -14 18 4 Z" fill="#EF4444" />
          <rect x="-38" y="2" width="76" height="6" rx="3" fill="#22C55E" />
          <rect x="-4" y="-22" width="8" height="8" fill="#FACC15" />
          <line x1="-22" y1="-22" x2="22" y2="-22" stroke="#1D4ED8" strokeWidth="3.5" strokeLinecap="round" />
        </g>
      );

    case 'party-cone':
      return (
        <g transform="translate(100, 38)">
          <polygon points="0,-32 -20,6 20,6" fill="#E2E8F0" />
          <circle cx="0" cy="-32" r="5" fill="#EC4899" />
          <circle cx="-6" cy="-10" r="3" fill="#EF4444" />
          <circle cx="6" cy="-2" r="3" fill="#3B82F6" />
          <circle cx="0" cy="-18" r="3" fill="#22C55E" />
        </g>
      );

    case 'groucho-glasses':
      return (
        <g transform="translate(100, 74)">
          <circle cx="-20" cy="0" r="14" fill="none" stroke="#0F172A" strokeWidth="3" />
          <circle cx="20" cy="0" r="14" fill="none" stroke="#0F172A" strokeWidth="3" />
          <ellipse cx="0" cy="10" rx="9" ry="8" fill="#FDBA74" />
          <path d="M -22 22 Q 0 16 22 22 Q 0 30 -22 22 Z" fill="#1E293B" />
        </g>
      );

    case 'post-it':
      return (
        <g transform="translate(100, 56) rotate(-8)">
          <rect x="-15" y="-15" width="30" height="30" rx="2" fill="#FDE047" stroke="#EAB308" strokeWidth="1" />
          <text x="-12" y="3" fontSize="7" fontWeight="bold" fill="#78350F" fontFamily="sans-serif">THANKS</text>
        </g>
      );

    case 'pacifier':
      return (
        <g transform="translate(100, 96)">
          <circle cx="0" cy="0" r="9" fill="#38BDF8" />
          <circle cx="0" cy="0" r="4" fill="#0284C7" />
          <ellipse cx="0" cy="8" rx="8" ry="6" fill="none" stroke="#38BDF8" strokeWidth="3" />
        </g>
      );
  }
};
