import { useState } from 'react';
import { Film } from 'lucide-react';
import type { Movie, PosterArtworkVariant } from '../types/movie';

interface PosterArtworkProps {
  movie: Movie;
  mode?: 'poster' | 'backdrop';
  className?: string;
}

function MinimalistCinemaArt({
  variant,
  title,
  mode,
}: {
  variant?: PosterArtworkVariant;
  title: string;
  mode: 'poster' | 'backdrop';
}) {
  const isWide = mode === 'backdrop';
  const viewBox = isWide ? '0 0 640 360' : '0 0 300 450';

  const renderComposition = () => {
    switch (variant) {
      case 'inception':
        return (
          <svg viewBox={viewBox} className="w-full h-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
            <defs>
              <linearGradient id="inc-bg" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#0b1526" />
                <stop offset="55%" stopColor="#09101c" />
                <stop offset="100%" stopColor="#04060b" />
              </linearGradient>
              <radialGradient id="inc-glow" cx="50%" cy="48%" r="48%">
                <stop offset="0%" stopColor="#60a5fa" stopOpacity="0.45" />
                <stop offset="60%" stopColor="#1d4ed8" stopOpacity="0.1" />
                <stop offset="100%" stopColor="#000" stopOpacity="0" />
              </radialGradient>
            </defs>
            <rect width="100%" height="100%" fill="url(#inc-bg)" />
            <rect width="100%" height="100%" fill="url(#inc-glow)" />
            <g transform={isWide ? 'translate(320 180)' : 'translate(150 205)'} fill="none" stroke="rgba(191,219,254,0.34)">
              <rect x="-110" y="-110" width="220" height="220" strokeWidth="0.9" transform="rotate(8)" />
              <rect x="-86" y="-86" width="172" height="172" strokeWidth="0.9" transform="rotate(18)" opacity="0.82" />
              <rect x="-64" y="-64" width="128" height="128" strokeWidth="0.9" transform="rotate(30)" opacity="0.7" />
              <rect x="-44" y="-44" width="88" height="88" strokeWidth="1" transform="rotate(42)" opacity="0.62" />
              <rect x="-26" y="-26" width="52" height="52" strokeWidth="1.2" transform="rotate(56)" stroke="rgba(248,250,252,0.72)" />
            </g>
            {/* Horizon line & spinning top silhouette */}
            <line
              x1="0"
              y1={isWide ? 245 : 310}
              x2={isWide ? 640 : 300}
              y2={isWide ? 245 : 310}
              stroke="rgba(147,197,253,0.32)"
              strokeWidth="1"
            />
            <g transform={isWide ? 'translate(320 245)' : 'translate(150 310)'}>
              <polygon points="0,-2 22,-24 3,-28 0,-42 -3,-28 -22,-24" fill="rgba(226,232,240,0.9)" />
              <ellipse cx="0" cy="0" rx="28" ry="3" fill="rgba(96,165,250,0.28)" />
            </g>
          </svg>
        );

      case 'dark-knight':
        return (
          <svg viewBox={viewBox} className="w-full h-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
            <defs>
              <linearGradient id="dk-bg" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0f172a" />
                <stop offset="50%" stopColor="#0b101b" />
                <stop offset="100%" stopColor="#050608" />
              </linearGradient>
              <radialGradient id="dk-amber" cx="50%" cy="62%" r="48%">
                <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.32" />
                <stop offset="45%" stopColor="#1e3a8a" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#000" stopOpacity="0" />
              </radialGradient>
            </defs>
            <rect width="100%" height="100%" fill="url(#dk-bg)" />
            <rect width="100%" height="100%" fill="url(#dk-amber)" />
            {/* Towers framing sky slit */}
            <rect x="0" y="0" width={isWide ? 180 : 88} height="100%" fill="#040507" />
            <rect x={isWide ? 460 : 212} y="0" width={isWide ? 180 : 88} height="100%" fill="#040507" />
            <rect x={isWide ? 198 : 96} y={isWide ? 60 : 90} width="2" height={isWide ? 240 : 280} fill="rgba(251,191,36,0.45)" />
            <rect x={isWide ? 440 : 202} y={isWide ? 40 : 70} width="1.5" height={isWide ? 260 : 300} fill="rgba(147,197,253,0.4)" />
            {/* Lit skyscraper windows */}
            {Array.from({ length: 18 }).map((_, i) => (
              <rect
                key={i}
                x={isWide ? 36 + (i % 4) * 32 : 16 + (i % 3) * 20}
                y={isWide ? 48 + Math.floor(i / 4) * 56 : 70 + Math.floor(i / 3) * 54}
                width={isWide ? 14 : 9}
                height="2"
                fill={i % 3 === 0 ? 'rgba(251,191,36,0.55)' : 'rgba(148,163,184,0.22)'}
              />
            ))}
            {Array.from({ length: 18 }).map((_, i) => (
              <rect
                key={`r-${i}`}
                x={isWide ? 492 + (i % 4) * 32 : 228 + (i % 3) * 20}
                y={isWide ? 62 + Math.floor(i / 4) * 52 : 90 + Math.floor(i / 3) * 50}
                width={isWide ? 14 : 9}
                height="2"
                fill={i % 4 === 0 ? 'rgba(251,191,36,0.5)' : 'rgba(148,163,184,0.2)'}
              />
            ))}
            {/* Diagonal rain shaft */}
            <polygon
              points={isWide ? '260,0 380,0 330,360 310,360' : '110,0 190,0 160,450 140,450'}
              fill="rgba(251,191,36,0.08)"
            />
          </svg>
        );

      case 'whiplash':
        return (
          <svg viewBox={viewBox} className="w-full h-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
            <defs>
              <radialGradient id="wh-spot" cx="50%" cy="38%" r="55%">
                <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.46" />
                <stop offset="40%" stopColor="#b45309" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#050505" stopOpacity="1" />
              </radialGradient>
            </defs>
            <rect width="100%" height="100%" fill="#060504" />
            <rect width="100%" height="100%" fill="url(#wh-spot)" />
            {/* Spotlight beam */}
            <polygon
              points={isWide ? '280,0 360,0 500,360 140,360' : '125,0 175,0 280,450 20,450'}
              fill="rgba(253,230,138,0.08)"
            />
            {/* Concentric brass cymbal grooves */}
            <g transform={isWide ? 'translate(320 200)' : 'translate(150 230)'} fill="none">
              <circle r="118" stroke="rgba(245,158,11,0.28)" strokeWidth="1" />
              <circle r="98" stroke="rgba(253,224,71,0.34)" strokeWidth="0.7" />
              <circle r="80" stroke="rgba(217,119,6,0.38)" strokeWidth="1.2" />
              <circle r="62" stroke="rgba(254,240,138,0.48)" strokeWidth="0.8" />
              <circle r="44" stroke="rgba(245,158,11,0.52)" strokeWidth="1" />
              <circle r="24" stroke="rgba(255,251,235,0.7)" strokeWidth="1.4" />
              <circle r="6" fill="#09090b" stroke="#fbbf24" strokeWidth="1.5" />
            </g>
            {/* Crossed drumsticks */}
            <line
              x1={isWide ? 210 : 58}
              y1={isWide ? 290 : 340}
              x2={isWide ? 430 : 242}
              y2={isWide ? 110 : 120}
              stroke="rgba(254,243,199,0.82)"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <line
              x1={isWide ? 430 : 242}
              y1={isWide ? 290 : 340}
              x2={isWide ? 210 : 58}
              y2={isWide ? 110 : 120}
              stroke="rgba(251,191,36,0.55)"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        );

      case 'ex-machina':
        return (
          <svg viewBox={viewBox} className="w-full h-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
            <defs>
              <linearGradient id="ex-bg" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#091614" />
                <stop offset="55%" stopColor="#06110f" />
                <stop offset="100%" stopColor="#030707" />
              </linearGradient>
              <radialGradient id="ex-glow" cx="50%" cy="46%" r="44%">
                <stop offset="0%" stopColor="#34d399" stopOpacity="0.4" />
                <stop offset="55%" stopColor="#065f46" stopOpacity="0.16" />
                <stop offset="100%" stopColor="#000" stopOpacity="0" />
              </radialGradient>
            </defs>
            <rect width="100%" height="100%" fill="url(#ex-bg)" />
            <rect width="100%" height="100%" fill="url(#ex-glow)" />
            {/* Glass corridor perspective frames */}
            <g transform={isWide ? 'translate(320 180)' : 'translate(150 210)'} fill="none" stroke="rgba(167,243,208,0.28)">
              <rect x="-125" y="-170" width="250" height="340" strokeWidth="1" />
              <rect x="-92" y="-128" width="184" height="256" strokeWidth="1" opacity="0.78" />
              <rect x="-64" y="-88" width="128" height="176" strokeWidth="1" opacity="0.65" />
              <line x1="-125" y1="-170" x2="-64" y2="-88" />
              <line x1="125" y1="-170" x2="64" y2="-88" />
              <line x1="-125" y1="170" x2="-64" y2="88" />
              <line x1="125" y1="170" x2="64" y2="88" />
              <circle r="38" stroke="rgba(236,253,245,0.72)" strokeWidth="1.2" />
              <circle r="22" fill="rgba(52,211,153,0.18)" stroke="rgba(110,231,183,0.55)" strokeWidth="1" />
            </g>
          </svg>
        );

      case 'past-lives':
        return (
          <svg viewBox={viewBox} className="w-full h-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
            <defs>
              <linearGradient id="pl-bg" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#161430" />
                <stop offset="55%" stopColor="#100f24" />
                <stop offset="100%" stopColor="#06060d" />
              </linearGradient>
              <radialGradient id="pl-left" cx="42%" cy="46%" r="34%">
                <stop offset="0%" stopColor="#93c5fd" stopOpacity="0.48" />
                <stop offset="100%" stopColor="#1e3a8a" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="pl-right" cx="58%" cy="46%" r="34%">
                <stop offset="0%" stopColor="#c4b5fd" stopOpacity="0.46" />
                <stop offset="100%" stopColor="#5b21b6" stopOpacity="0" />
              </radialGradient>
            </defs>
            <rect width="100%" height="100%" fill="url(#pl-bg)" />
            <rect width="100%" height="100%" fill="url(#pl-left)" />
            <rect width="100%" height="100%" fill="url(#pl-right)" />
            <g transform={isWide ? 'translate(320 175)' : 'translate(150 205)'} fill="none">
              <circle cx="-38" cy="0" r="68" stroke="rgba(191,219,254,0.65)" strokeWidth="1.2" />
              <circle cx="38" cy="0" r="68" stroke="rgba(221,214,254,0.65)" strokeWidth="1.2" />
              <path d="M 0 -56 A 68 68 0 0 1 0 56 A 68 68 0 0 1 0 -56 Z" fill="rgba(255,255,255,0.08)" />
            </g>
            {/* Water shimmer lines */}
            {Array.from({ length: 8 }).map((_, i) => (
              <line
                key={i}
                x1={isWide ? 180 + i * 16 : 60 + i * 12}
                y1={isWide ? 275 + i * 9 : 318 + i * 11}
                x2={isWide ? 460 - i * 16 : 240 - i * 12}
                y2={isWide ? 275 + i * 9 : 318 + i * 11}
                stroke="rgba(224,231,255,0.22)"
                strokeWidth="1"
              />
            ))}
          </svg>
        );

      case 'her':
        return (
          <svg viewBox={viewBox} className="w-full h-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
            <defs>
              <linearGradient id="her-bg" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#9f1239" />
                <stop offset="48%" stopColor="#be123c" />
                <stop offset="100%" stopColor="#2c0610" />
              </linearGradient>
              <radialGradient id="her-sun" cx="50%" cy="46%" r="48%">
                <stop offset="0%" stopColor="#fda4af" stopOpacity="0.6" />
                <stop offset="50%" stopColor="#f43f5e" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#000" stopOpacity="0" />
              </radialGradient>
            </defs>
            <rect width="100%" height="100%" fill="url(#her-bg)" />
            <rect width="100%" height="100%" fill="url(#her-sun)" />
            <g transform={isWide ? 'translate(320 200)' : 'translate(150 225)'}>
              <path
                d="M -68 120 L -68 -18 A 68 68 0 0 1 68 -18 L 68 120"
                fill="rgba(255,241,242,0.12)"
                stroke="rgba(255,228,230,0.68)"
                strokeWidth="1.2"
              />
              <circle cx="0" cy="-16" r="24" fill="rgba(255,241,242,0.84)" />
              <line x1="-110" y1="62" x2="110" y2="62" stroke="rgba(255,228,230,0.42)" strokeWidth="1" />
            </g>
          </svg>
        );

      case 'godfather':
        return (
          <svg viewBox={viewBox} className="w-full h-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
            <defs>
              <radialGradient id="gf-glow" cx="50%" cy="42%" r="55%">
                <stop offset="0%" stopColor="#d97706" stopOpacity="0.34" />
                <stop offset="55%" stopColor="#78350f" stopOpacity="0.14" />
                <stop offset="100%" stopColor="#040404" stopOpacity="1" />
              </radialGradient>
            </defs>
            <rect width="100%" height="100%" fill="#060504" />
            <rect width="100%" height="100%" fill="url(#gf-glow)" />
            {/* Venetian blind golden light bars */}
            {Array.from({ length: 11 }).map((_, i) => (
              <rect
                key={i}
                x={isWide ? 140 : 28}
                y={isWide ? 44 + i * 24 : 74 + i * 26}
                width={isWide ? 360 : 244}
                height="6"
                fill={`rgba(245, 198, 92, ${0.14 + Math.sin((i / 10) * Math.PI) * 0.28})`}
              />
            ))}
            {/* Marionette tension lines */}
            <line x1={isWide ? 270 : 102} y1="0" x2={isWide ? 290 : 122} y2={isWide ? 260 : 320} stroke="rgba(254,243,199,0.5)" strokeWidth="0.9" />
            <line x1={isWide ? 320 : 150} y1="0" x2={isWide ? 320 : 150} y2={isWide ? 290 : 350} stroke="rgba(254,243,199,0.65)" strokeWidth="1" />
            <line x1={isWide ? 370 : 198} y1="0" x2={isWide ? 350 : 178} y2={isWide ? 260 : 320} stroke="rgba(254,243,199,0.5)" strokeWidth="0.9" />
          </svg>
        );

      case 'no-country':
        return (
          <svg viewBox={viewBox} className="w-full h-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
            <defs>
              <linearGradient id="nc-sky" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#1e2228" />
                <stop offset="56%" stopColor="#4b4741" />
                <stop offset="57%" stopColor="#141312" />
                <stop offset="100%" stopColor="#050505" />
              </linearGradient>
            </defs>
            <rect width="100%" height="100%" fill="url(#nc-sky)" />
            <line
              x1="0"
              y1={isWide ? 205 : 254}
              x2={isWide ? 640 : 300}
              y2={isWide ? 205 : 254}
              stroke="rgba(226,232,240,0.55)"
              strokeWidth="1"
            />
            {/* Floating stark silver coin above desert horizon */}
            <circle
              cx={isWide ? 320 : 150}
              cy={isWide ? 148 : 184}
              r={isWide ? 42 : 44}
              fill="rgba(226,232,240,0.14)"
              stroke="rgba(241,245,249,0.82)"
              strokeWidth="1.4"
            />
            <circle
              cx={isWide ? 320 : 150}
              cy={isWide ? 148 : 184}
              r={isWide ? 32 : 34}
              fill="none"
              stroke="rgba(241,245,249,0.34)"
              strokeWidth="0.9"
            />
            {/* Long desert road receding */}
            <polygon
              points={isWide ? '316,205 324,205 430,360 210,360' : '146,254 154,254 245,450 55,450'}
              fill="rgba(255,255,255,0.06)"
            />
          </svg>
        );

      case 'spirited-away':
      default:
        return (
          <svg viewBox={viewBox} className="w-full h-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
            <defs>
              <linearGradient id="sa-bg" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0e172a" />
                <stop offset="52%" stopColor="#1b1429" />
                <stop offset="100%" stopColor="#050814" />
              </linearGradient>
              <radialGradient id="sa-lantern" cx="50%" cy="44%" r="42%">
                <stop offset="0%" stopColor="#f87171" stopOpacity="0.6" />
                <stop offset="45%" stopColor="#b91c1c" stopOpacity="0.24" />
                <stop offset="100%" stopColor="#000" stopOpacity="0" />
              </radialGradient>
            </defs>
            <rect width="100%" height="100%" fill="url(#sa-bg)" />
            <rect width="100%" height="100%" fill="url(#sa-lantern)" />
            <g transform={isWide ? 'translate(320 156)' : 'translate(150 185)'}>
              <line x1="0" y1="-220" x2="0" y2="-48" stroke="rgba(254,202,202,0.45)" strokeWidth="1.2" />
              <ellipse cx="0" cy="0" rx="44" ry="52" fill="rgba(220,38,38,0.82)" stroke="rgba(254,202,202,0.6)" strokeWidth="1.2" />
              <ellipse cx="0" cy="0" rx="26" ry="50" fill="none" stroke="rgba(254,226,226,0.34)" strokeWidth="1" />
              <rect x="-18" y="-56" width="36" height="8" rx="2" fill="#18181b" />
              <rect x="-18" y="48" width="36" height="8" rx="2" fill="#18181b" />
              <line x1="0" y1="56" x2="0" y2="90" stroke="#fca5a5" strokeWidth="1.5" />
            </g>
            {/* Shimmering water reflection */}
            {Array.from({ length: 7 }).map((_, i) => (
              <ellipse
                key={i}
                cx={isWide ? 320 : 150}
                cy={isWide ? 280 + i * 10 : 326 + i * 14}
                rx={42 - i * 4}
                ry="2.5"
                fill={`rgba(248, 113, 113, ${0.34 - i * 0.04})`}
              />
            ))}
          </svg>
        );
    }
  };

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0a0a0c]">
      {renderComposition()}
      <div className="absolute inset-0 film-grain opacity-30 pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-black/20 pointer-events-none" />
      {mode === 'poster' && (
        <div className="absolute inset-x-0 bottom-0 p-4 flex flex-col items-start pointer-events-none">
          <span className="font-display text-[1.08rem] font-semibold tracking-tight text-white/95 leading-tight line-clamp-2">
            {title}
          </span>
        </div>
      )}
    </div>
  );
}

export function PosterArtwork({ movie, mode = 'poster', className = '' }: PosterArtworkProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const src = mode === 'backdrop' ? movie.backdropUrl || movie.posterUrl : movie.posterUrl;

  if (!src || imgFailed) {
    return (
      <div className={`relative w-full h-full ${className}`}>
        {movie.posterVariant ? (
          <MinimalistCinemaArt variant={movie.posterVariant} title={movie.title} mode={mode} />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-zinc-900 to-black p-4 text-center">
            <Film className="w-6 h-6 text-zinc-500" />
            <span className="font-display text-sm font-medium text-zinc-200">{movie.title}</span>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={`relative w-full h-full overflow-hidden bg-[#0a0a0c] ${className}`}>
      <img
        src={src}
        alt={`${movie.title} artwork`}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`w-full h-full object-cover ${movie.posterFocus || 'object-center'} transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]`}
      />
    </div>
  );
}
