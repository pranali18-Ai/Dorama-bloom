import React, { useState } from 'react';
import { Drama, PosterMotif } from '../types/drama';

/**
 * Delicate five-petal blossom emblem for Dorama Bloom brand mark & accents.
 */
export function BlossomEmblem({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M16 5.5C17.8 5.5 19.3 8.4 18.2 11.4C17.6 12.9 16 14 16 14C16 14 14.4 12.9 13.8 11.4C12.7 8.4 14.2 5.5 16 5.5Z"
        fill="#E8A6BF"
      />
      <path
        d="M25.8 12.6C26.4 14.3 24.1 16.6 20.9 16.5C19.3 16.4 17.8 15.3 17.8 15.3C17.8 15.3 18.4 13.5 19.6 12.4C22.1 10.4 25.2 10.9 25.8 12.6Z"
        fill="#E8A6BF"
      />
      <path
        d="M22.1 24.4C20.6 25.5 17.8 24.1 16.8 21.1C16.3 19.5 16.9 17.7 16.9 17.7C16.9 17.7 18.8 17.8 20.1 18.6C22.7 20.3 23.5 23.3 22.1 24.4Z"
        fill="#E8A6BF"
      />
      <path
        d="M9.9 24.4C8.5 23.3 9.3 20.3 11.9 18.6C13.2 17.8 15.1 17.7 15.1 17.7C15.1 17.7 15.7 19.5 15.2 21.1C14.2 24.1 11.4 25.5 9.9 24.4Z"
        fill="#E8A6BF"
      />
      <path
        d="M6.2 12.6C6.8 10.9 9.9 10.4 12.4 12.4C13.6 13.5 14.2 15.3 14.2 15.3C14.2 15.3 12.7 16.4 11.1 16.5C7.9 16.6 5.6 14.3 6.2 12.6Z"
        fill="#E8A6BF"
      />
      <circle cx="16" cy="15.8" r="2.6" fill="#C66F95" />
    </svg>
  );
}

/**
 * Subtle silk ribbon bow divider accent used sparingly on hero/rank headers.
 */
export function RibbonFlourish({ className = 'w-14 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 80 20" fill="none" aria-hidden="true" className={className}>
      <path
        d="M2 10H28M52 10H78"
        stroke="#E8A6BF"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <path
        d="M40 10C36.5 6.5 31 6.5 31 10C31 13.5 36.5 13.5 40 10ZM40 10C43.5 6.5 49 6.5 49 10C49 13.5 43.5 13.5 40 10Z"
        stroke="#C66F95"
        strokeWidth="1.3"
        fill="#F7E1EA"
      />
      <circle cx="40" cy="10" r="1.8" fill="#C66F95" />
    </svg>
  );
}

function MotifLineArt({ motif, stroke }: { motif: PosterMotif; stroke: string }) {
  switch (motif) {
    case 'blossom':
      return (
        <svg viewBox="0 0 200 240" fill="none" aria-hidden="true" className="w-full h-full">
          <path
            d="M-10 48C42 54 78 72 118 112C140 134 166 142 210 132"
            stroke={stroke}
            strokeWidth="1.5"
            strokeOpacity="0.45"
          />
          <circle cx="62" cy="64" r="14" stroke={stroke} strokeWidth="1.2" strokeOpacity="0.4" />
          <circle cx="62" cy="64" r="4" fill={stroke} fillOpacity="0.35" />
          <circle cx="118" cy="112" r="20" stroke={stroke} strokeWidth="1.2" strokeOpacity="0.45" />
          <circle cx="118" cy="112" r="5" fill={stroke} fillOpacity="0.35" />
          <circle cx="158" cy="84" r="11" stroke={stroke} strokeWidth="1.2" strokeOpacity="0.35" />
          <path
            d="M36 164Q54 152 68 164Q54 176 36 164Z"
            fill={stroke}
            fillOpacity="0.2"
          />
          <path
            d="M148 188Q162 178 176 188Q162 198 148 188Z"
            fill={stroke}
            fillOpacity="0.22"
          />
        </svg>
      );
    case 'lanterns':
      return (
        <svg viewBox="0 0 200 240" fill="none" aria-hidden="true" className="w-full h-full">
          <ellipse cx="64" cy="76" rx="18" ry="24" stroke={stroke} strokeWidth="1.3" strokeOpacity="0.45" />
          <line x1="64" y1="52" x2="64" y2="100" stroke={stroke} strokeWidth="1" strokeOpacity="0.35" />
          <line x1="64" y1="100" x2="64" y2="116" stroke={stroke} strokeWidth="1" strokeOpacity="0.4" />
          <ellipse cx="136" cy="54" rx="14" ry="19" stroke={stroke} strokeWidth="1.2" strokeOpacity="0.4" />
          <ellipse cx="122" cy="126" rx="22" ry="28" stroke={stroke} strokeWidth="1.3" strokeOpacity="0.5" />
          <line x1="122" y1="154" x2="122" y2="174" stroke={stroke} strokeWidth="1" strokeOpacity="0.4" />
          <path d="M18 196Q100 166 182 196" stroke={stroke} strokeWidth="1.3" strokeOpacity="0.35" />
        </svg>
      );
    case 'moon':
      return (
        <svg viewBox="0 0 200 240" fill="none" aria-hidden="true" className="w-full h-full">
          <circle cx="100" cy="96" r="44" stroke={stroke} strokeWidth="1.2" strokeOpacity="0.42" />
          <path
            d="M116 58A38 38 0 1 0 134 126A30 30 0 1 1 116 58Z"
            fill={stroke}
            fillOpacity="0.2"
          />
          <circle cx="48" cy="54" r="2.2" fill={stroke} fillOpacity="0.45" />
          <circle cx="154" cy="64" r="1.8" fill={stroke} fillOpacity="0.45" />
          <circle cx="144" cy="154" r="2.4" fill={stroke} fillOpacity="0.4" />
          <path d="M30 184C68 172 132 172 170 184" stroke={stroke} strokeWidth="1.2" strokeOpacity="0.35" />
        </svg>
      );
    case 'lotus':
      return (
        <svg viewBox="0 0 200 240" fill="none" aria-hidden="true" className="w-full h-full">
          <path d="M100 54C116 86 116 118 100 144C84 118 84 86 100 54Z" stroke={stroke} strokeWidth="1.3" strokeOpacity="0.5" />
          <path d="M100 144C122 126 140 100 144 74C120 88 106 112 100 144Z" stroke={stroke} strokeWidth="1.2" strokeOpacity="0.42" />
          <path d="M100 144C78 126 60 100 56 74C80 88 94 112 100 144Z" stroke={stroke} strokeWidth="1.2" strokeOpacity="0.42" />
          <ellipse cx="100" cy="166" rx="58" ry="12" stroke={stroke} strokeWidth="1.2" strokeOpacity="0.35" />
        </svg>
      );
    case 'palace':
      return (
        <svg viewBox="0 0 200 240" fill="none" aria-hidden="true" className="w-full h-full">
          <path d="M30 112Q100 72 170 112" stroke={stroke} strokeWidth="1.5" strokeOpacity="0.5" />
          <path d="M46 132Q100 102 154 132" stroke={stroke} strokeWidth="1.2" strokeOpacity="0.42" />
          <line x1="68" y1="132" x2="68" y2="178" stroke={stroke} strokeWidth="1.2" strokeOpacity="0.38" />
          <line x1="100" y1="120" x2="100" y2="178" stroke={stroke} strokeWidth="1.2" strokeOpacity="0.38" />
          <line x1="132" y1="132" x2="132" y2="178" stroke={stroke} strokeWidth="1.2" strokeOpacity="0.38" />
          <circle cx="148" cy="56" r="18" stroke={stroke} strokeWidth="1.1" strokeOpacity="0.4" />
        </svg>
      );
    case 'letter':
      return (
        <svg viewBox="0 0 200 240" fill="none" aria-hidden="true" className="w-full h-full">
          <rect x="44" y="68" width="112" height="78" rx="6" stroke={stroke} strokeWidth="1.3" strokeOpacity="0.45" />
          <path d="M46 72L100 112L154 72" stroke={stroke} strokeWidth="1.3" strokeOpacity="0.45" />
          <circle cx="100" cy="112" r="8" fill={stroke} fillOpacity="0.22" stroke={stroke} strokeOpacity="0.5" />
          <path d="M58 172H142" stroke={stroke} strokeWidth="1" strokeOpacity="0.35" />
          <path d="M74 184H126" stroke={stroke} strokeWidth="1" strokeOpacity="0.25" />
        </svg>
      );
    case 'teacup':
      return (
        <svg viewBox="0 0 200 240" fill="none" aria-hidden="true" className="w-full h-full">
          <path d="M58 112H142V132C142 154 123 170 100 170C77 170 58 154 58 132V112Z" stroke={stroke} strokeWidth="1.3" strokeOpacity="0.45" />
          <path d="M142 120H152C160 120 164 126 164 132C164 139 158 144 150 144H140" stroke={stroke} strokeWidth="1.2" strokeOpacity="0.4" />
          <path d="M84 96C84 86 92 84 92 74" stroke={stroke} strokeWidth="1.2" strokeOpacity="0.4" strokeLinecap="round" />
          <path d="M108 98C108 88 116 86 116 76" stroke={stroke} strokeWidth="1.2" strokeOpacity="0.4" strokeLinecap="round" />
          <line x1="48" y1="176" x2="152" y2="176" stroke={stroke} strokeWidth="1.2" strokeOpacity="0.35" />
        </svg>
      );
    case 'waves':
      return (
        <svg viewBox="0 0 200 240" fill="none" aria-hidden="true" className="w-full h-full">
          <circle cx="100" cy="84" r="28" stroke={stroke} strokeWidth="1.2" strokeOpacity="0.42" />
          <path d="M24 142Q62 126 100 142T176 142" stroke={stroke} strokeWidth="1.3" strokeOpacity="0.45" />
          <path d="M24 162Q62 146 100 162T176 162" stroke={stroke} strokeWidth="1.2" strokeOpacity="0.38" />
          <path d="M24 182Q62 166 100 182T176 182" stroke={stroke} strokeWidth="1.1" strokeOpacity="0.3" />
        </svg>
      );
    case 'archway':
      return (
        <svg viewBox="0 0 200 240" fill="none" aria-hidden="true" className="w-full h-full">
          <path d="M54 188V106A46 46 0 0 1 146 106V188" stroke={stroke} strokeWidth="1.4" strokeOpacity="0.45" />
          <path d="M68 188V110A32 32 0 0 1 132 110V188" stroke={stroke} strokeWidth="1.1" strokeOpacity="0.32" />
          <circle cx="100" cy="96" r="10" stroke={stroke} strokeWidth="1.1" strokeOpacity="0.38" />
        </svg>
      );
    case 'skyline':
    default:
      return (
        <svg viewBox="0 0 200 240" fill="none" aria-hidden="true" className="w-full h-full">
          <rect x="44" y="96" width="26" height="84" stroke={stroke} strokeWidth="1.2" strokeOpacity="0.4" />
          <rect x="82" y="64" width="34" height="116" stroke={stroke} strokeWidth="1.3" strokeOpacity="0.48" />
          <rect x="128" y="108" width="28" height="72" stroke={stroke} strokeWidth="1.2" strokeOpacity="0.4" />
          <circle cx="144" cy="56" r="14" stroke={stroke} strokeWidth="1.1" strokeOpacity="0.38" />
          <line x1="28" y1="180" x2="172" y2="180" stroke={stroke} strokeWidth="1.2" strokeOpacity="0.35" />
        </svg>
      );
  }
}

interface DramaPosterArtProps {
  drama: Drama;
  variant?: 'poster' | 'backdrop';
  hideTitle?: boolean;
  className?: string;
}

/**
 * Renders generated high-fidelity drama photography when available,
 * and bespoke curated editorial art-print posters for catalog titles without an external photo.
 * Guarantees zero broken images via error fallback.
 */
export function DramaPosterArt({
  drama,
  variant = 'poster',
  hideTitle = false,
  className = '',
}: DramaPosterArtProps) {
  const src = variant === 'backdrop' ? drama.backdropImage ?? drama.posterImage : drama.posterImage;
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const imgFailed = Boolean(src && failedSrc === src);

  if (src && !imgFailed) {
    return (
      <img
        src={src}
        alt={`${drama.title} (${drama.originCountryLabel ?? drama.country}${drama.year ? `, ${drama.year}` : ''})`}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setFailedSrc(src)}
        className={`w-full h-full object-cover ${className}`}
      />
    );
  }

  const { gradientFrom, gradientVia, gradientTo, accent, motif } = drama.posterTheme;
  const bgStyle = {
    backgroundImage: gradientVia
      ? `linear-gradient(155deg, ${gradientFrom} 0%, ${gradientVia} 52%, ${gradientTo} 100%)`
      : `linear-gradient(155deg, ${gradientFrom} 0%, ${gradientTo} 100%)`,
  };

  return (
    <div
      style={bgStyle}
      className={`relative w-full h-full overflow-hidden select-none flex flex-col justify-between p-4 sm:p-5 ${className}`}
      role="img"
      aria-label={`${drama.title} poster artwork`}
    >
      {/* Subtle framed editorial border */}
      <div
        className="pointer-events-none absolute inset-2.5 rounded-xl border"
        style={{ borderColor: accent, opacity: 0.22 }}
      />
      {/* Delicate custom SVG line art */}
      <div className="pointer-events-none absolute inset-0">
        <MotifLineArt motif={motif} stroke={accent} />
      </div>

      {!hideTitle && (
        <>
          {/* Top whisper: native title */}
          <div className="relative z-10 flex items-center justify-between gap-2">
            <span
              className="text-[11px] font-medium tracking-wide opacity-80 truncate"
              style={{ color: accent }}
            >
              {drama.nativeTitle || 'TV Series'}
            </span>
            {drama.year && (
              <span
                className="text-[11px] font-medium tabular-nums opacity-75 shrink-0"
                style={{ color: accent }}
              >
                {drama.year}
              </span>
            )}
          </div>

          {/* Bottom editorial print title */}
          <div className="relative z-10 mt-auto pt-8">
            <p
              className="font-display text-lg sm:text-xl font-semibold leading-snug line-clamp-3"
              style={{ color: accent }}
            >
              {drama.title}
            </p>
            <p
              className="mt-1 text-[11px] font-medium tracking-wide opacity-80"
              style={{ color: accent }}
            >
              {drama.originCountryLabel ?? drama.country}
              {drama.genres[0] ? ` · ${drama.genres[0]}` : ' · TV Series'}
            </p>
          </div>
        </>
      )}
    </div>
  );
}
