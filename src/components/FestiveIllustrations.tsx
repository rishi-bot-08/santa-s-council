import React from 'react';
import { DebateReaction, ElfId } from '../types/council';

export type ElfExpression = DebateReaction | 'idle' | 'speaking' | 'disappointed';

interface CharacterProps {
  className?: string;
}

export const SantaIllustration: React.FC<CharacterProps & { waving?: boolean }> = ({
  className = 'w-56 h-56',
  waving = true,
}) => (
  <svg
    viewBox="0 0 240 260"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-label="Santa Claus illustration"
  >
    <defs>
      <radialGradient id="santaGlow" cx="50%" cy="45%" r="50%">
        <stop offset="0%" stopColor="#FFD700" stopOpacity="0.28" />
        <stop offset="100%" stopColor="#FFD700" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="coatRed" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#B21818" />
        <stop offset="100%" stopColor="#7A0000" />
      </linearGradient>
    </defs>

    {/* Warm aura */}
    <circle cx="120" cy="130" r="112" fill="url(#santaGlow)" />

    {/* Waving Right Arm */}
    <g className={waving ? 'animate-santa-wave' : ''}>
      <path
        d="M168 148 C194 128, 206 102, 200 84 C196 74, 180 78, 174 92 L156 130 Z"
        fill="url(#coatRed)"
      />
      <ellipse cx="192" cy="84" rx="13" ry="11" fill="#FFFDF5" />
      <circle cx="195" cy="72" r="11" fill="#8B0000" />
      <circle cx="187" cy="69" r="4" fill="#A61C1C" />
    </g>

    {/* Left Arm holding Golden Scroll */}
    <path
      d="M72 148 C50 154, 42 174, 56 186 L78 176 Z"
      fill="url(#coatRed)"
    />
    <ellipse cx="55" cy="182" rx="11" ry="9" fill="#FFFDF5" />
    <rect
      x="34"
      y="162"
      width="26"
      height="36"
      rx="4"
      transform="rotate(-14 34 162)"
      fill="#FDE68A"
      stroke="#B45309"
      strokeWidth="2"
    />
    <circle cx="48" cy="180" r="4" fill="#8B0000" />

    {/* Body Coat */}
    <path
      d="M66 138 C62 184, 58 228, 66 238 L174 238 C182 228, 178 184, 174 138 Z"
      fill="url(#coatRed)"
    />
    {/* Fur Trim Center & Hem */}
    <rect x="112" y="140" width="16" height="92" rx="8" fill="#FFFDF5" />
    <rect x="58" y="224" width="124" height="18" rx="9" fill="#FFFDF5" />

    {/* Belt & Golden Buckle */}
    <rect x="64" y="182" width="112" height="16" rx="4" fill="#1F1A17" />
    <rect
      x="104"
      y="177"
      width="32"
      height="26"
      rx="5"
      fill="#FFD700"
      stroke="#92400E"
      strokeWidth="2.5"
    />
    <rect x="112" y="183" width="16" height="14" rx="2" fill="#1F1A17" />

    {/* Face */}
    <circle cx="120" cy="96" r="36" fill="#FCD5B5" />
    {/* Rosy Cheeks */}
    <ellipse cx="98" cy="103" rx="7" ry="4.5" fill="#F87171" fillOpacity="0.45" />
    <ellipse cx="142" cy="103" rx="7" ry="4.5" fill="#F87171" fillOpacity="0.45" />

    {/* Twinkling Blinking Eyes */}
    <g className="animate-blink">
      <circle cx="106" cy="92" r="4.2" fill="#1E293B" />
      <circle cx="134" cy="92" r="4.2" fill="#1E293B" />
      <circle cx="107.5" cy="90.5" r="1.4" fill="#FFFDF5" />
      <circle cx="135.5" cy="90.5" r="1.4" fill="#FFFDF5" />
    </g>
    {/* Eyebrows */}
    <path d="M97 82 Q106 77 114 82" stroke="#FFFDF5" strokeWidth="4" strokeLinecap="round" />
    <path d="M126 82 Q134 77 143 82" stroke="#FFFDF5" strokeWidth="4" strokeLinecap="round" />

    {/* Nose */}
    <ellipse cx="120" cy="99" rx="6" ry="4.5" fill="#F4A28C" />

    {/* Plush Beard & Mustache */}
    <path
      d="M84 102 C82 142, 102 166, 120 166 C138 166, 158 142, 156 102 C148 112, 134 114, 120 112 C106 114, 92 112, 84 102 Z"
      fill="#FFFDF5"
    />
    <path
      d="M92 106 Q106 116 120 107 Q134 116 148 106"
      stroke="#E2E8F0"
      strokeWidth="3"
      strokeLinecap="round"
      fill="#FFFDF5"
    />
    <path d="M113 114 Q120 120 127 114" stroke="#991B1B" strokeWidth="2.5" strokeLinecap="round" />

    {/* Santa Hat */}
    <path
      d="M82 72 C84 36, 118 20, 154 32 C172 38, 178 58, 176 74 L160 72 C156 58, 146 52, 130 56 C108 60, 96 68, 82 72 Z"
      fill="url(#coatRed)"
    />
    <rect x="78" y="64" width="84" height="17" rx="8.5" fill="#FFFDF5" />
    <circle cx="174" cy="76" r="11" fill="#FFFDF5" />
  </svg>
);

export const ElfIllustration: React.FC<{
  elfId: ElfId;
  expression?: ElfExpression;
  isSpeaking?: boolean;
  className?: string;
}> = ({ elfId, expression = 'idle', isSpeaking = false, className = 'w-32 h-36' }) => {
  const palette = {
    oliver: {
      hat: '#0F5C45',
      trim: '#34D399',
      coat: '#0B3D2E',
      accent: '#FBBF24',
      hair: '#5C3A21',
      skin: '#FCD5B5',
      blush: '#FCA5A5',
    },
    bella: {
      hat: '#9B1126',
      trim: '#FDA4AF',
      coat: '#8B0000',
      accent: '#FFD700',
      hair: '#4A2511',
      skin: '#F9CBB0',
      blush: '#FB7185',
    },
    zippy: {
      hat: '#B45309',
      trim: '#FFD700',
      coat: '#166534',
      accent: '#EF4444',
      hair: '#F59E0B',
      skin: '#FDE0C2',
      blush: '#FDBA74',
    },
  }[elfId];

  const isLaughing = expression === 'laugh' || expression === 'cheer';
  const isGasp = expression === 'gasp';
  const isEyeroll = expression === 'eyeroll';
  const isDisappointed = expression === 'disappointed';

  return (
    <svg
      viewBox="0 0 180 200"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${className} ${isSpeaking ? 'scale-105' : ''} transition-transform duration-300`}
      aria-label={`${elfId} elf character`}
    >
      {/* Speaking halo */}
      {isSpeaking && (
        <circle
          cx="90"
          cy="98"
          r="82"
          fill={palette.trim}
          fillOpacity="0.14"
          stroke={palette.trim}
          strokeOpacity="0.45"
          strokeWidth="2"
        />
      )}

      {/* Pointy Elf Ears */}
      <path d="M50 86 L28 74 L48 102 Z" fill={palette.skin} />
      <path d="M130 86 L152 74 L132 102 Z" fill={palette.skin} />

      {/* Outfit / Shoulders */}
      <path
        d="M44 136 C44 118, 66 112, 90 112 C114 112, 136 118, 136 136 L142 186 L38 186 Z"
        fill={palette.coat}
      />
      {/* Collar */}
      <path
        d="M58 118 L74 134 L90 122 L106 134 L122 118 Z"
        fill={palette.trim}
      />

      {/* Distinct Character Props */}
      {elfId === 'oliver' && (
        <>
          {/* Brass button vest detail & pocket pen */}
          <circle cx="90" cy="145" r="4" fill={palette.accent} />
          <circle cx="90" cy="162" r="4" fill={palette.accent} />
          <rect x="108" y="142" width="16" height="22" rx="3" fill="#064E3B" stroke="#34D399" strokeWidth="1.5" />
          <line x1="113" y1="135" x2="113" y2="144" stroke="#FFD700" strokeWidth="2.5" strokeLinecap="round" />
        </>
      )}
      {elfId === 'bella' && (
        <>
          {/* Warm gold heart locket */}
          <path
            d="M90 156 C82 148, 76 142, 82 136 C86 132, 90 137, 90 137 C90 137, 94 132, 98 136 C104 142, 98 148, 90 156 Z"
            fill="#FFD700"
          />
          <path d="M62 126 Q90 144 118 126" stroke="#FDA4AF" strokeWidth="4" strokeLinecap="round" fill="none" />
        </>
      )}
      {elfId === 'zippy' && (
        <>
          {/* Candy stripes & festive bowtie */}
          <path d="M74 128 L90 136 L74 144 Z" fill="#EF4444" />
          <path d="M106 128 L90 136 L106 144 Z" fill="#EF4444" />
          <circle cx="90" cy="136" r="5" fill="#FFD700" />
          <circle cx="62" cy="154" r="4" fill="#FFD700" />
          <circle cx="118" cy="162" r="4" fill="#FB7185" />
        </>
      )}

      {/* Head */}
      <circle cx="90" cy="86" r="38" fill={palette.skin} />

      {/* Hair */}
      {elfId === 'oliver' && (
        <path
          d="M52 80 C52 54, 128 54, 128 80 C118 66, 98 62, 76 66 C64 68, 56 74, 52 80 Z"
          fill={palette.hair}
        />
      )}
      {elfId === 'bella' && (
        <>
          <path
            d="M48 96 C46 56, 134 56, 132 96 C126 70, 108 62, 90 64 C72 62, 54 70, 48 96 Z"
            fill={palette.hair}
          />
          <circle cx="48" cy="100" r="10" fill={palette.hair} />
          <circle cx="132" cy="100" r="10" fill={palette.hair} />
        </>
      )}
      {elfId === 'zippy' && (
        <path
          d="M50 82 L58 62 L72 72 L90 56 L108 72 L122 62 L130 82 C112 68, 68 68, 50 82 Z"
          fill={palette.hair}
        />
      )}

      {/* Cheeks */}
      <ellipse cx="67" cy="95" rx="6.5" ry="4" fill={palette.blush} fillOpacity="0.55" />
      <ellipse cx="113" cy="95" rx="6.5" ry="4" fill={palette.blush} fillOpacity="0.55" />

      {/* Eyes based on expression */}
      {isLaughing ? (
        <>
          <path d="M68 85 Q74 78 80 85" stroke="#1E293B" strokeWidth="3" strokeLinecap="round" />
          <path d="M100 85 Q106 78 112 85" stroke="#1E293B" strokeWidth="3" strokeLinecap="round" />
        </>
      ) : isEyeroll ? (
        <>
          <circle cx="74" cy="84" r="5" fill="#FFFDF5" />
          <circle cx="106" cy="84" r="5" fill="#FFFDF5" />
          <circle cx="74" cy="80.5" r="2.5" fill="#1E293B" />
          <circle cx="106" cy="80.5" r="2.5" fill="#1E293B" />
        </>
      ) : (
        <g className="animate-blink">
          <circle cx="74" cy="84" r="4.5" fill="#1E293B" />
          <circle cx="106" cy="84" r="4.5" fill="#1E293B" />
          <circle cx="75.5" cy="82.5" r="1.5" fill="#FFFDF5" />
          <circle cx="107.5" cy="82.5" r="1.5" fill="#FFFDF5" />
        </g>
      )}

      {/* Oliver's signature round spectacles */}
      {elfId === 'oliver' && (
        <g stroke="#FBBF24" strokeWidth="2.2">
          <circle cx="74" cy="84" r="9.5" fill="none" />
          <circle cx="106" cy="84" r="9.5" fill="none" />
          <line x1="83.5" y1="84" x2="96.5" y2="84" />
        </g>
      )}

      {/* Zippy's fun forehead goggles */}
      {elfId === 'zippy' && (
        <g stroke="#FFD700" strokeWidth="2">
          <rect x="64" y="61" width="20" height="12" rx="6" fill="#0EA5E9" fillOpacity="0.45" />
          <rect x="96" y="61" width="20" height="12" rx="6" fill="#EC4899" fillOpacity="0.45" />
          <line x1="84" y1="67" x2="96" y2="67" />
        </g>
      )}

      {/* Nose */}
      <circle cx="90" cy="91" r="3.5" fill="#F4A28C" />

      {/* Mouth based on expression */}
      {isGasp ? (
        <ellipse cx="90" cy="103" rx="5.5" ry="6.5" fill="#7F1D1D" />
      ) : isDisappointed ? (
        <path d="M81 106 Q90 99 99 106" stroke="#7F1D1D" strokeWidth="2.6" strokeLinecap="round" />
      ) : isSpeaking || isLaughing ? (
        <path d="M79 99 Q90 112 101 99 Z" fill="#991B1B" />
      ) : (
        <path d="M80 100 Q90 108 100 100" stroke="#7F1D1D" strokeWidth="2.6" strokeLinecap="round" />
      )}

      {/* Distinct Hats */}
      {elfId === 'oliver' && (
        <>
          <path d="M50 64 L90 16 L130 64 Z" fill={palette.hat} />
          <rect x="46" y="58" width="88" height="12" rx="6" fill={palette.trim} />
          <circle cx="90" cy="15" r="7" fill="#FBBF24" />
        </>
      )}
      {elfId === 'bella' && (
        <>
          <path d="M52 64 C62 24, 96 14, 128 38 C118 46, 124 58, 128 64 Z" fill={palette.hat} />
          <rect x="48" y="58" width="84" height="12" rx="6" fill="#FFFDF5" />
          <circle cx="129" cy="41" r="7" fill="#FFD700" />
        </>
      )}
      {elfId === 'zippy' && (
        <>
          <path d="M48 64 C60 20, 118 8, 146 28 C130 42, 128 54, 132 64 Z" fill={palette.hat} />
          <path d="M62 54 L106 36" stroke="#FFD700" strokeWidth="5" strokeLinecap="round" />
          <rect x="44" y="58" width="92" height="12" rx="6" fill="#EF4444" />
          <circle cx="147" cy="29" r="9" fill="#FFD700" />
        </>
      )}
    </svg>
  );
};

export const AnimatedGiftBox: React.FC<{
  opened: boolean;
  accentColor?: string;
  className?: string;
}> = ({ opened, accentColor = '#FFD700', className = 'w-40 h-40' }) => (
  <svg
    viewBox="0 0 180 180"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-label={opened ? 'Opened Christmas gift box' : 'Wrapped Christmas gift box'}
  >
    {/* Golden glow when open */}
    {opened && (
      <ellipse cx="90" cy="64" rx="58" ry="34" fill="#FFD700" fillOpacity="0.32" />
    )}

    {/* Box Base */}
    <rect x="34" y="78" width="112" height="78" rx="10" fill="#8B0000" stroke={accentColor} strokeWidth="2.5" />
    {/* Vertical Ribbon */}
    <rect x="80" y="78" width="20" height="78" fill={accentColor} />
    {/* Horizontal Ribbon */}
    <rect x="34" y="108" width="112" height="16" fill={accentColor} fillOpacity="0.88" />

    {/* Box Lid */}
    <g className={opened ? 'animate-lid-open' : ''}>
      <rect x="26" y="56" width="128" height="26" rx="8" fill="#A61C1C" stroke={accentColor} strokeWidth="2.5" />
      <rect x="80" y="56" width="20" height="26" fill={accentColor} />
      {/* Bow */}
      <path d="M90 56 C70 34, 48 40, 62 56 Z" fill={accentColor} />
      <path d="M90 56 C110 34, 132 40, 118 56 Z" fill={accentColor} />
      <circle cx="90" cy="54" r="7" fill="#FFFDF5" />
    </g>
  </svg>
);

export const DecoratedTreeSvg: React.FC<{ className?: string }> = ({
  className = 'w-24 h-32',
}) => (
  <svg viewBox="0 0 120 160" fill="none" className={className} aria-hidden="true">
    <rect x="52" y="130" width="16" height="22" rx="3" fill="#5C3A21" />
    <path d="M60 22 L20 76 L100 76 Z" fill="#0B3D2E" />
    <path d="M60 46 L14 106 L106 106 Z" fill="#0E4D3A" />
    <path d="M60 72 L10 134 L110 134 Z" fill="#115E47" />
    {/* Star */}
    <path
      d="M60 6 L64 16 L75 16 L66 22 L69 32 L60 26 L51 32 L54 22 L45 16 L56 16 Z"
      fill="#FFD700"
    />
    {/* Ornaments */}
    <circle cx="52" cy="64" r="4.5" fill="#EF4444" />
    <circle cx="72" cy="70" r="4" fill="#FFD700" />
    <circle cx="42" cy="96" r="5" fill="#FFD700" />
    <circle cx="76" cy="98" r="4.5" fill="#FB7185" />
    <circle cx="58" cy="118" r="5" fill="#EF4444" />
    <circle cx="84" cy="122" r="4.5" fill="#FFD700" />
    <circle cx="34" cy="122" r="4" fill="#34D399" />
  </svg>
);
