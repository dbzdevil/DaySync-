import React, { useEffect, useState } from 'react';
import type { TaskVisualThemeId } from '../types/task';
import { TASK_VISUAL_THEMES } from '../utils/taskVisuals';

interface TaskArtworkProps {
  themeId: TaskVisualThemeId;
  customImageUrl?: string;
  taskTitle?: string;
  alt: string;
  className?: string;
  imagePositionClass?: string;
}

const DOODLE_PALETTES = [
  { bg1: '#090D1F', bg2: '#151A3B', primary: '#38BDF8', secondary: '#C084FC', accent: '#FDE68A' },
  { bg1: '#081418', bg2: '#0D2927', primary: '#34D399', secondary: '#38BDF8', accent: '#FB7185' },
  { bg1: '#150B1F', bg2: '#2B133A', primary: '#F472B6', secondary: '#A78BFA', accent: '#FBBF24' },
  { bg1: '#140F0B', bg2: '#281B12', primary: '#FBBF24', secondary: '#FB923C', accent: '#38BDF8' },
  { bg1: '#0B1024', bg2: '#1A1C46', primary: '#818CF8', secondary: '#2DD4BF', accent: '#F472B6' },
];

function hashTitle(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function extractDoodleWords(rawTitle: string): { line1: string; line2: string; initials: string } {
  const cleaned = rawTitle
    .replace(/[^a-zA-Z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) {
    return { line1: 'DAY', line2: 'FOCUS', initials: 'DF' };
  }

  const stop = new Set(['the', 'and', 'for', 'to', 'of', 'in', 'on', 'a', 'an', 'my', 'with']);
  const words = cleaned.split(' ').filter(Boolean);
  const keyWords = words.filter((w) => !stop.has(w.toLowerCase()));
  const chosen = keyWords.length > 0 ? keyWords : words;

  const line1 = chosen[0].slice(0, 12).toUpperCase();
  const line2 =
    chosen.length > 1
      ? chosen
          .slice(1, 3)
          .join(' ')
          .slice(0, 14)
          .toUpperCase()
      : '';

  const initials =
    chosen.length >= 2
      ? `${chosen[0][0]}${chosen[1][0]}`.toUpperCase()
      : chosen[0].slice(0, 2).toUpperCase();

  return { line1, line2, initials };
}

const TextDoodlePoster: React.FC<{ taskTitle: string }> = ({ taskTitle }) => {
  const seed = hashTitle(taskTitle || 'DayRecall');
  const palette = DOODLE_PALETTES[seed % DOODLE_PALETTES.length];
  const { line1, line2, initials } = extractDoodleWords(taskTitle);
  const tilt = ((seed % 7) - 3) * 1.1;
  const uid = `td-${seed % 99991}`;
  const hasLine2 = line2.length > 0;

  return (
    <svg
      viewBox="0 0 800 450"
      preserveAspectRatio="xMidYMid slice"
      className="w-full h-full"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${uid}-bg`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={palette.bg1} />
          <stop offset="60%" stopColor={palette.bg2} />
          <stop offset="100%" stopColor={palette.bg1} />
        </linearGradient>
        <radialGradient id={`${uid}-aura`} cx="72%" cy="46%" r="48%">
          <stop offset="0%" stopColor={palette.primary} stopOpacity="0.42" />
          <stop offset="55%" stopColor={palette.secondary} stopOpacity="0.18" />
          <stop offset="100%" stopColor={palette.secondary} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-ink`} x1="0" y1="0" x2="1" y2="0.4">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="50%" stopColor={palette.primary} />
          <stop offset="100%" stopColor={palette.secondary} />
        </linearGradient>
      </defs>

      <rect width="800" height="450" fill={`url(#${uid}-bg)`} />
      <rect width="800" height="450" fill={`url(#${uid}-aura)`} />

      {/* Subtle dotted grid on right side */}
      <g fill="#FFFFFF" fillOpacity="0.11">
        {Array.from({ length: 8 }).map((_, row) =>
          Array.from({ length: 12 }).map((__, col) => (
            <circle key={`${row}-${col}`} cx={330 + col * 42} cy={42 + row * 52} r="1.4" />
          ))
        )}
      </g>

      {/* Kinetic orbital loops & light swooshes */}
      <path
        d="M345 275 C390 120, 695 75, 745 210 C780 305, 555 395, 420 330"
        fill="none"
        stroke={palette.primary}
        strokeWidth="2.5"
        strokeDasharray="9 8"
        strokeLinecap="round"
        strokeOpacity="0.58"
      />
      <path
        d="M370 140 Q470 72 595 110 T765 130"
        fill="none"
        stroke={palette.secondary}
        strokeWidth="3"
        strokeLinecap="round"
        strokeOpacity="0.45"
      />
      <path
        d="M395 368 C485 335, 620 390, 748 332"
        fill="none"
        stroke={palette.accent}
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeOpacity="0.65"
      />

      {/* Expressive stars, sparks & accents */}
      <g stroke={palette.accent} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none">
        {/* 4-point star */}
        <path d="M412 108 Q418 124 434 128 Q418 132 412 148 Q406 132 390 128 Q406 124 412 108 Z" />
        {/* Small sparkle */}
        <line x1="720" y1="86" x2="720" y2="112" />
        <line x1="707" y1="99" x2="733" y2="99" />
        {/* Accent spring loop */}
        <path d="M362 296 C378 278, 396 312, 380 322 C366 330, 386 356, 408 338" stroke={palette.primary} />
        {/* Check circle */}
        <circle cx="712" cy="296" r="20" stroke={palette.secondary} strokeDasharray="5 4" />
        <path d="M703 296 L710 303 L723 288" stroke="#FFFFFF" strokeWidth="3" />
      </g>

      {/* Stylized Typography Composition (Right-Aligned for Daily Focus Hero) */}
      <g transform={`translate(565 ${hasLine2 ? 224 : 238}) rotate(${tilt})`}>
        {/* Soft highlighter brush stroke behind word */}
        <path
          d="M-165 14 Q-15 -22 162 6"
          fill="none"
          stroke={palette.primary}
          strokeWidth="36"
          strokeLinecap="round"
          strokeOpacity="0.18"
        />

        {/* Monogram stamp top-right */}
        <g transform="translate(132 -84) rotate(8)">
          <circle r="28" fill={palette.secondary} fillOpacity="0.22" stroke={palette.secondary} strokeWidth="2" strokeDasharray="6 4" />
          <text
            x="0"
            y="8"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="21"
            fontWeight="800"
            fontFamily="var(--font-display), sans-serif"
            letterSpacing="1"
          >
            {initials}
          </text>
        </g>

        {/* Offset outline shadow layer */}
        <text
          x="5"
          y="-10"
          textAnchor="middle"
          fill="none"
          stroke={palette.secondary}
          strokeWidth="2.5"
          strokeOpacity="0.55"
          fontSize={line1.length > 8 ? '54' : '68'}
          fontWeight="800"
          fontFamily="var(--font-display), sans-serif"
          letterSpacing="3"
        >
          {line1}
        </text>

        {/* Primary luminous word */}
        <text
          x="0"
          y="-14"
          textAnchor="middle"
          fill={`url(#${uid}-ink)`}
          fontSize={line1.length > 8 ? '54' : '68'}
          fontWeight="800"
          fontFamily="var(--font-display), sans-serif"
          letterSpacing="3"
        >
          {line1}
        </text>

        {/* Double wave underline */}
        <path
          d="M-148 16 Q-74 2 0 15 T148 12"
          fill="none"
          stroke={palette.accent}
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path
          d="M-112 28 Q-36 18 42 27 T118 24"
          fill="none"
          stroke={palette.primary}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeOpacity="0.75"
        />

        {/* Secondary companion word (rendered only when task has multiple words) */}
        {hasLine2 && (
          <text
            x="0"
            y="66"
            textAnchor="middle"
            fill="#E2E8F0"
            fillOpacity="0.88"
            fontSize="24"
            fontWeight="700"
            fontFamily="var(--font-mono), monospace"
            letterSpacing="6"
          >
            {line2}
          </text>
        )}
      </g>
    </svg>
  );
};

const ProceduralPoster: React.FC<{ themeId: TaskVisualThemeId; taskTitle?: string }> = ({
  themeId,
  taskTitle = '',
}) => {
  if (themeId === 'doodle') {
    return <TextDoodlePoster taskTitle={taskTitle} />;
  }
  switch (themeId) {
    case 'india':
      return (
        <svg
          viewBox="0 0 800 450"
          preserveAspectRatio="xMidYMid slice"
          className="w-full h-full"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="in-sky" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#090D1F" />
              <stop offset="45%" stopColor="#1A1530" />
              <stop offset="100%" stopColor="#0B1F22" />
            </linearGradient>
            <radialGradient id="in-saffron" cx="72%" cy="32%" r="48%">
              <stop offset="0%" stopColor="#FB923C" stopOpacity="0.65" />
              <stop offset="55%" stopColor="#F97316" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#F97316" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="in-emerald" cx="72%" cy="84%" r="45%">
              <stop offset="0%" stopColor="#10B981" stopOpacity="0.52" />
              <stop offset="100%" stopColor="#10B981" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="800" height="450" fill="url(#in-sky)" />
          <rect width="800" height="450" fill="url(#in-saffron)" />
          <rect width="800" height="450" fill="url(#in-emerald)" />
          {/* Luminous Chakra Aura */}
          <g transform="translate(565 185)" opacity="0.85">
            <circle r="84" fill="none" stroke="#93C5FD" strokeWidth="1.5" strokeOpacity="0.45" />
            <circle r="68" fill="none" stroke="#E0F2FE" strokeWidth="1" strokeOpacity="0.35" strokeDasharray="4 6" />
            <circle r="14" fill="#60A5FA" fillOpacity="0.28" stroke="#BFDBFE" strokeWidth="1.5" />
            {Array.from({ length: 12 }).map((_, i) => {
              const angle = (i * 30 * Math.PI) / 180;
              return (
                <line
                  key={i}
                  x1={Math.cos(angle) * 16}
                  y1={Math.sin(angle) * 16}
                  x2={Math.cos(angle) * 66}
                  y2={Math.sin(angle) * 66}
                  stroke="#BFDBFE"
                  strokeWidth="1.2"
                  strokeOpacity="0.45"
                />
              );
            })}
          </g>
          {/* Monumental India Gate Silhouette */}
          <g transform="translate(465 125)">
            <rect x="18" y="34" width="164" height="22" rx="3" fill="#0F1426" stroke="#FDBA74" strokeOpacity="0.35" />
            <rect x="34" y="14" width="132" height="20" rx="2" fill="#13192E" stroke="#FDBA74" strokeOpacity="0.3" />
            <path
              d="M32 56 H168 V245 H132 V155 C132 132 118 118 100 118 C82 118 68 132 68 155 V245 H32 Z"
              fill="#0B0F1F"
              stroke="#FDBA74"
              strokeOpacity="0.38"
              strokeWidth="1.5"
            />
            <ellipse cx="100" cy="248" rx="96" ry="12" fill="#10B981" fillOpacity="0.22" />
          </g>
          {/* Tricolor Horizon Light Ribbons */}
          <path d="M0 365 Q280 330 560 362 T800 345" fill="none" stroke="#FB923C" strokeWidth="2.5" strokeOpacity="0.65" />
          <path d="M0 378 Q290 345 565 376 T800 360" fill="none" stroke="#F8FAFC" strokeWidth="1.8" strokeOpacity="0.55" />
          <path d="M0 391 Q300 360 570 389 T800 374" fill="none" stroke="#34D399" strokeWidth="2.5" strokeOpacity="0.65" />
        </svg>
      );

    case 'coding':
      return (
        <svg
          viewBox="0 0 800 450"
          preserveAspectRatio="xMidYMid slice"
          className="w-full h-full"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="cd-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#070B18" />
              <stop offset="55%" stopColor="#0D1631" />
              <stop offset="100%" stopColor="#091D2C" />
            </linearGradient>
            <radialGradient id="cd-glow" cx="72%" cy="46%" r="48%">
              <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.48" />
              <stop offset="55%" stopColor="#6366F1" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#6366F1" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="800" height="450" fill="url(#cd-bg)" />
          <rect width="800" height="450" fill="url(#cd-glow)" />
          {/* Subtle architectural grid */}
          <g stroke="#38BDF8" strokeOpacity="0.08" strokeWidth="1">
            {[90, 180, 270, 360].map((y) => (
              <line key={y} x1="0" y1={y} x2="800" y2={y} />
            ))}
            {[160, 320, 480, 640].map((x) => (
              <line key={x} x1={x} y1="0" x2={x} y2="450" />
            ))}
          </g>
          {/* Floating Apple Glass Code Window */}
          <g transform="translate(360 72)">
            <rect
              x="0"
              y="0"
              width="380"
              height="275"
              rx="22"
              fill="#0F172A"
              fillOpacity="0.82"
              stroke="#7DD3FC"
              strokeOpacity="0.32"
              strokeWidth="1.5"
            />
            <circle cx="28" cy="26" r="5" fill="#FB7185" />
            <circle cx="46" cy="26" r="5" fill="#FBBF24" />
            <circle cx="64" cy="26" r="5" fill="#34D399" />
            <line x1="16" y1="48" x2="364" y2="48" stroke="#FFFFFF" strokeOpacity="0.09" />
            {/* Luminous syntax lines */}
            <rect x="28" y="72" width="110" height="10" rx="5" fill="#818CF8" fillOpacity="0.85" />
            <rect x="148" y="72" width="146" height="10" rx="5" fill="#38BDF8" fillOpacity="0.6" />
            <rect x="52" y="102" width="184" height="10" rx="5" fill="#34D399" fillOpacity="0.7" />
            <rect x="246" y="102" width="76" height="10" rx="5" fill="#E2E8F0" fillOpacity="0.35" />
            <rect x="52" y="132" width="128" height="10" rx="5" fill="#38BDF8" fillOpacity="0.85" />
            <rect x="190" y="132" width="136" height="10" rx="5" fill="#A78BFA" fillOpacity="0.6" />
            <rect x="76" y="162" width="210" height="10" rx="5" fill="#FBBF24" fillOpacity="0.6" />
            <rect x="52" y="192" width="154" height="10" rx="5" fill="#34D399" fillOpacity="0.55" />
            <rect x="28" y="222" width="90" height="10" rx="5" fill="#818CF8" fillOpacity="0.7" />
          </g>
          {/* Glowing Code Chevrons */}
          <path d="M510 340 L470 375 L510 410" fill="none" stroke="#38BDF8" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" strokeOpacity="0.7" />
          <path d="M590 340 L630 375 L590 410" fill="none" stroke="#818CF8" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" strokeOpacity="0.7" />
          <line x1="564" y1="330" x2="536" y2="420" stroke="#E0F2FE" strokeWidth="4" strokeLinecap="round" strokeOpacity="0.65" />
        </svg>
      );

    case 'cricket':
      return (
        <svg
          viewBox="0 0 800 450"
          preserveAspectRatio="xMidYMid slice"
          className="w-full h-full"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="cr-bg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#070B1A" />
              <stop offset="60%" stopColor="#0C1E26" />
              <stop offset="100%" stopColor="#07281E" />
            </linearGradient>
            <radialGradient id="cr-beam" cx="74%" cy="14%" r="60%">
              <stop offset="0%" stopColor="#E0F2FE" stopOpacity="0.45" />
              <stop offset="45%" stopColor="#34D399" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#34D399" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="cr-ball" cx="38%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#FB7185" />
              <stop offset="55%" stopColor="#E11D48" />
              <stop offset="100%" stopColor="#4C0519" />
            </radialGradient>
          </defs>
          <rect width="800" height="450" fill="url(#cr-bg)" />
          <rect width="800" height="450" fill="url(#cr-beam)" />
          {/* Stadium Floodlight Beams */}
          <polygon points="620,24 410,450 560,450" fill="#BAE6FD" fillOpacity="0.06" />
          <polygon points="680,24 540,450 760,450" fill="#6EE7B7" fillOpacity="0.07" />
          {/* Turf Horizon Arc */}
          <ellipse cx="520" cy="430" rx="440" ry="120" fill="#064E3B" fillOpacity="0.55" stroke="#34D399" strokeOpacity="0.3" />
          {/* Glowing Stumps */}
          <g transform="translate(615 185)" stroke="#FDE68A" strokeWidth="6" strokeLinecap="round" strokeOpacity="0.85">
            <line x1="0" y1="12" x2="0" y2="180" />
            <line x1="28" y1="12" x2="28" y2="180" />
            <line x1="56" y1="12" x2="56" y2="180" />
            <line x1="-2" y1="6" x2="26" y2="6" stroke="#38BDF8" strokeWidth="5" />
            <line x1="30" y1="6" x2="58" y2="6" stroke="#38BDF8" strokeWidth="5" />
          </g>
          {/* Luminous Cricket Ball + Kinetic Arc */}
          <path d="M230 330 Q400 135 535 240" fill="none" stroke="#FDA4AF" strokeWidth="3" strokeDasharray="8 8" strokeOpacity="0.6" />
          <g transform="translate(530 245)">
            <circle r="48" fill="url(#cr-ball)" stroke="#FDA4AF" strokeOpacity="0.5" strokeWidth="1.5" />
            <path d="M-34 -32 Q0 0 34 32" fill="none" stroke="#FFF1F2" strokeWidth="3.5" strokeDasharray="6 5" />
            <path d="M-28 -38 Q6 -6 40 26" fill="none" stroke="#FFF1F2" strokeWidth="2" strokeDasharray="6 5" strokeOpacity="0.7" />
          </g>
        </svg>
      );

    case 'finance':
      return (
        <svg
          viewBox="0 0 800 450"
          preserveAspectRatio="xMidYMid slice"
          className="w-full h-full"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="fn-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#090C16" />
              <stop offset="55%" stopColor="#121826" />
              <stop offset="100%" stopColor="#0B221D" />
            </linearGradient>
            <linearGradient id="fn-area" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#34D399" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#34D399" stopOpacity="0" />
            </linearGradient>
            <radialGradient id="fn-gold" cx="72%" cy="28%" r="42%">
              <stop offset="0%" stopColor="#FBBF24" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#FBBF24" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="800" height="450" fill="url(#fn-bg)" />
          <rect width="800" height="450" fill="url(#fn-gold)" />
          {/* Ascending Growth Wave */}
          <path
            d="M120 380 L230 335 L330 352 L440 255 L540 278 L665 135 L780 95 L780 450 L120 450 Z"
            fill="url(#fn-area)"
          />
          <path
            d="M120 380 L230 335 L330 352 L440 255 L540 278 L665 135 L780 95"
            fill="none"
            stroke="#34D399"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Luminous Coin Prism */}
          <g transform="translate(650 140)">
            <circle r="54" fill="#FBBF24" fillOpacity="0.16" stroke="#FDE68A" strokeOpacity="0.6" strokeWidth="2" />
            <circle r="38" fill="none" stroke="#FBBF24" strokeOpacity="0.5" strokeWidth="1.5" strokeDasharray="5 4" />
            <circle r="8" fill="#34D399" />
          </g>
        </svg>
      );

    case 'medical':
      return (
        <svg
          viewBox="0 0 800 450"
          preserveAspectRatio="xMidYMid slice"
          className="w-full h-full"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="md-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#090D1C" />
              <stop offset="55%" stopColor="#141328" />
              <stop offset="100%" stopColor="#0A1E2B" />
            </linearGradient>
            <radialGradient id="md-glow" cx="70%" cy="46%" r="48%">
              <stop offset="0%" stopColor="#FB7185" stopOpacity="0.42" />
              <stop offset="60%" stopColor="#38BDF8" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="800" height="450" fill="url(#md-bg)" />
          <rect width="800" height="450" fill="url(#md-glow)" />
          {/* Frosted Glass Medical Emblem */}
          <g transform="translate(565 145)">
            <circle cx="55" cy="55" r="88" fill="#FFFFFF" fillOpacity="0.04" stroke="#38BDF8" strokeOpacity="0.3" strokeWidth="1.5" />
            <rect x="40" y="10" width="30" height="90" rx="10" fill="#FB7185" fillOpacity="0.82" />
            <rect x="10" y="40" width="90" height="30" rx="10" fill="#FB7185" fillOpacity="0.82" />
          </g>
          {/* Biometric Pulse Ribbon */}
          <path
            d="M40 310 H260 L295 245 L335 360 L375 190 L415 335 L445 280 L475 310 H790"
            fill="none"
            stroke="#38BDF8"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeOpacity="0.85"
          />
        </svg>
      );

    case 'food':
      return (
        <svg
          viewBox="0 0 800 450"
          preserveAspectRatio="xMidYMid slice"
          className="w-full h-full"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="fd-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#120C0A" />
              <stop offset="55%" stopColor="#211410" />
              <stop offset="100%" stopColor="#140D14" />
            </linearGradient>
            <radialGradient id="fd-warm" cx="72%" cy="52%" r="48%">
              <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.52" />
              <stop offset="55%" stopColor="#EA580C" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#EA580C" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="800" height="450" fill="url(#fd-bg)" />
          <rect width="800" height="450" fill="url(#fd-warm)" />
          {/* Espresso Cup Overhead Crema Rings */}
          <g transform="translate(590 250)">
            <circle r="112" fill="#1C1412" stroke="#FBBF24" strokeOpacity="0.35" strokeWidth="2" />
            <circle r="86" fill="#2B1A12" stroke="#F59E0B" strokeOpacity="0.55" strokeWidth="3" />
            <circle r="62" fill="#451A03" stroke="#FDE68A" strokeOpacity="0.4" strokeWidth="1.5" />
            <circle r="34" fill="#B45309" fillOpacity="0.55" />
          </g>
          {/* Rising Golden Steam Ribbons */}
          <path d="M550 120 Q530 80 560 40" fill="none" stroke="#FDE68A" strokeWidth="3" strokeLinecap="round" strokeOpacity="0.5" />
          <path d="M595 110 Q620 68 590 26" fill="none" stroke="#FBBF24" strokeWidth="3.5" strokeLinecap="round" strokeOpacity="0.6" />
          <path d="M640 124 Q660 84 635 46" fill="none" stroke="#FDBA74" strokeWidth="2.5" strokeLinecap="round" strokeOpacity="0.45" />
        </svg>
      );

    case 'celebration':
      return (
        <svg
          viewBox="0 0 800 450"
          preserveAspectRatio="xMidYMid slice"
          className="w-full h-full"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="cl-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#0B091D" />
              <stop offset="55%" stopColor="#1E1133" />
              <stop offset="100%" stopColor="#1A0E24" />
            </linearGradient>
            <radialGradient id="cl-burst" cx="72%" cy="38%" r="48%">
              <stop offset="0%" stopColor="#FBBF24" stopOpacity="0.55" />
              <stop offset="50%" stopColor="#F472B6" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#F472B6" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="800" height="450" fill="url(#cl-bg)" />
          <rect width="800" height="450" fill="url(#cl-burst)" />
          {/* Shimmering Starburst & Bokeh Orbs */}
          <g transform="translate(595 170)">
            {Array.from({ length: 16 }).map((_, i) => {
              const a = (i * 22.5 * Math.PI) / 180;
              const len = i % 2 === 0 ? 115 : 75;
              return (
                <line
                  key={i}
                  x1={Math.cos(a) * 18}
                  y1={Math.sin(a) * 18}
                  x2={Math.cos(a) * len}
                  y2={Math.sin(a) * len}
                  stroke={i % 2 === 0 ? '#FDE68A' : '#F472B6'}
                  strokeWidth={i % 2 === 0 ? '2.5' : '1.8'}
                  strokeLinecap="round"
                  strokeOpacity="0.72"
                />
              );
            })}
            <circle r="12" fill="#FEF3C7" />
          </g>
          <circle cx="445" cy="115" r="24" fill="#F472B6" fillOpacity="0.24" />
          <circle cx="710" cy="315" r="34" fill="#A78BFA" fillOpacity="0.22" />
          <circle cx="490" cy="325" r="18" fill="#FBBF24" fillOpacity="0.3" />
        </svg>
      );

    case 'music':
      return (
        <svg
          viewBox="0 0 800 450"
          preserveAspectRatio="xMidYMid slice"
          className="w-full h-full"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="ms-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#09081A" />
              <stop offset="55%" stopColor="#191036" />
              <stop offset="100%" stopColor="#0B1930" />
            </linearGradient>
            <radialGradient id="ms-glow" cx="72%" cy="50%" r="48%">
              <stop offset="0%" stopColor="#C084FC" stopOpacity="0.52" />
              <stop offset="55%" stopColor="#38BDF8" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="800" height="450" fill="url(#ms-bg)" />
          <rect width="800" height="450" fill="url(#ms-glow)" />
          {/* Obsidian Vinyl Disc */}
          <g transform="translate(615 225)">
            <circle r="130" fill="#0B0E1A" stroke="#C084FC" strokeOpacity="0.45" strokeWidth="2" />
            <circle r="102" fill="none" stroke="#FFFFFF" strokeOpacity="0.1" strokeWidth="1.5" />
            <circle r="78" fill="none" stroke="#38BDF8" strokeOpacity="0.22" strokeWidth="1.5" />
            <circle r="44" fill="#7C3AED" fillOpacity="0.82" stroke="#E9D5FF" strokeOpacity="0.5" strokeWidth="1.5" />
            <circle r="10" fill="#09081A" />
          </g>
          {/* Equalizer Soundwaves */}
          <g transform="translate(365 225)" fill="#38BDF8" fillOpacity="0.72">
            {[46, 82, 118, 66, 134, 92, 54, 108, 72].map((h, i) => (
              <rect
                key={i}
                x={i * 18}
                y={-h / 2}
                width="8"
                height={h}
                rx="4"
                fill={i % 2 === 0 ? '#C084FC' : '#38BDF8'}
              />
            ))}
          </g>
        </svg>
      );

    default:
      return (
        <div
          aria-hidden="true"
          className="w-full h-full bg-gradient-to-br from-[#090D1E] via-[#1B224B] to-[#4E46A6]"
        />
      );
  }
};

export const TaskArtwork: React.FC<TaskArtworkProps> = ({
  themeId,
  customImageUrl,
  taskTitle = '',
  alt,
  className = 'w-full h-full',
  imagePositionClass = 'object-center',
}) => {
  const [customFailed, setCustomFailed] = useState(false);
  const [localFailed, setLocalFailed] = useState(false);

  useEffect(() => {
    setCustomFailed(false);
  }, [customImageUrl]);

  useEffect(() => {
    setLocalFailed(false);
  }, [themeId]);

  const theme = TASK_VISUAL_THEMES[themeId] ?? TASK_VISUAL_THEMES.default;

  if (customImageUrl && !customFailed) {
    return (
      <img
        src={customImageUrl}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setCustomFailed(true)}
        className={`${className} object-cover ${imagePositionClass} select-none`}
      />
    );
  }

  if (theme.kind === 'photo' && theme.imageSrc && !localFailed) {
    return (
      <img
        src={theme.imageSrc}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setLocalFailed(true)}
        className={`${className} object-cover ${imagePositionClass} select-none`}
      />
    );
  }

  return (
    <div className={`${className} overflow-hidden select-none`}>
      <ProceduralPoster themeId={theme.id} taskTitle={taskTitle} />
    </div>
  );
};
