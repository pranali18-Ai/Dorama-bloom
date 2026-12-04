import React from 'react';
import { ExternalLink, KeyRound, RefreshCw } from 'lucide-react';

/**
 * Clean TMDB primary short wordmark logo rendered in TMDB's official brand gradient (#90cea1 -> #01b4e4).
 */
export function TmdbLogo({ className = 'h-4 w-auto' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 190 24"
      fill="none"
      role="img"
      aria-label="The Movie Database (TMDB) logo"
      className={className}
    >
      <defs>
        <linearGradient id="tmdb-brand-grad" x1="0" y1="0" x2="190" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#90CEA1" />
          <stop offset="56%" stopColor="#3CBEC9" />
          <stop offset="100%" stopColor="#01B4E4" />
        </linearGradient>
      </defs>
      <rect x="0" y="3" width="44" height="18" rx="9" fill="url(#tmdb-brand-grad)" />
      <text
        x="54"
        y="17"
        fill="url(#tmdb-brand-grad)"
        fontFamily="Poppins, system-ui, sans-serif"
        fontWeight="700"
        fontSize="15"
        letterSpacing="1.8"
      >
        TMDB
      </text>
      <rect x="114" y="6" width="70" height="12" rx="6" fill="url(#tmdb-brand-grad)" opacity="0.88" />
    </svg>
  );
}

interface TmdbAttributionProps {
  compact?: boolean;
}

/**
 * Required TMDB API attribution notice, logo, and link.
 */
export function TmdbAttribution({ compact = false }: TmdbAttributionProps) {
  if (compact) {
    return (
      <div className="flex flex-wrap items-center gap-3 text-xs text-[#76656E]">
        <a
          href="https://www.themoviedb.org/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center hover:opacity-85 transition-opacity"
          aria-label="Visit The Movie Database (TMDB)"
        >
          <TmdbLogo className="h-3.5 w-auto" />
        </a>
        <span>This product uses the TMDB API but is not endorsed or certified by TMDB.</span>
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-[#FFF9F6] border border-[#E8A6BF]/35 p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <a
          href="https://www.themoviedb.org/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 hover:opacity-85 transition-opacity"
          aria-label="Visit The Movie Database (TMDB)"
        >
          <TmdbLogo className="h-5 w-auto" />
        </a>
        <a
          href="https://www.themoviedb.org/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-xs font-medium text-[#9E486E] hover:text-[#493C43] transition-colors"
        >
          themoviedb.org
          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
        </a>
      </div>
      <p className="text-xs sm:text-sm text-[#493C43] leading-relaxed">
        This product uses the TMDB API but is not endorsed or certified by TMDB.
      </p>
      <p className="text-xs text-[#76656E] leading-relaxed">
        Asian TV drama metadata, posters, backdrops, cast, and episode details are retrieved on
        demand through Dorama Bloom&rsquo;s server-side TMDB integration.
      </p>
    </div>
  );
}

interface TmdbSetupNoticeProps {
  onRetryConnection: () => void;
  onEnableSamplePreview?: () => void;
  isUsingSamplePreview?: boolean;
}

/**
 * Honest setup banner displayed only when server-side TMDB credentials are not yet configured.
 */
export function TmdbSetupNotice({
  onRetryConnection,
  onEnableSamplePreview,
  isUsingSamplePreview = false,
}: TmdbSetupNoticeProps) {
  return (
    <section
      role="region"
      aria-label="TMDB API setup required"
      className="rounded-3xl bg-white border border-[#C66F95]/45 p-6 sm:p-7 bloom-shadow space-y-4"
    >
      <div className="flex items-start gap-3.5">
        <div className="w-11 h-11 rounded-2xl bg-[#F7E1EA] text-[#9E486E] flex items-center justify-center shrink-0">
          <KeyRound className="w-5 h-5" aria-hidden="true" />
        </div>
        <div className="space-y-1.5 min-w-0">
          <p className="text-xs font-semibold text-[#9E486E]">TMDB Server Configuration Needed</p>
          <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#493C43]">
            Connect your TMDB API token to load live Asian TV dramas
          </h2>
          <p className="text-xs sm:text-sm text-[#76656E] leading-relaxed max-w-3xl">
            Dorama Bloom&rsquo;s secure server proxy is ready, but{' '}
            <code className="px-1.5 py-0.5 rounded bg-[#FFF9F6] border border-[#E8A6BF]/40 text-[#493C43] text-xs">
              TMDB_API_READ_ACCESS_TOKEN
            </code>{' '}
            (or{' '}
            <code className="px-1.5 py-0.5 rounded bg-[#FFF9F6] border border-[#E8A6BF]/40 text-[#493C43] text-xs">
              TMDB_API_KEY
            </code>
            ) is not set in server environment secrets yet. Keys stay strictly on the server and are
            never exposed to the browser.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 pt-1">
        <button
          type="button"
          onClick={onRetryConnection}
          className="min-h-[42px] px-4 py-2 rounded-full bg-[#9E486E] text-white text-xs sm:text-sm font-medium inline-flex items-center gap-2 hover:bg-[#863B5C] transition-colors cursor-pointer"
        >
          <RefreshCw className="w-4 h-4" aria-hidden="true" />
          Check Connection
        </button>

        {onEnableSamplePreview && !isUsingSamplePreview && (
          <button
            type="button"
            onClick={onEnableSamplePreview}
            className="min-h-[42px] px-4 py-2 rounded-full bg-[#FFF9F6] border border-[#E8A6BF]/55 text-xs sm:text-sm font-medium text-[#493C43] hover:border-[#C66F95] transition-colors cursor-pointer"
          >
            Preview UI with Sample Data
          </button>
        )}

        <a
          href="https://www.themoviedb.org/settings/api"
          target="_blank"
          rel="noopener noreferrer"
          className="min-h-[42px] px-3 py-2 inline-flex items-center gap-1 text-xs sm:text-sm font-medium text-[#9E486E] hover:text-[#493C43] transition-colors"
        >
          Get a TMDB API Token
          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
        </a>
      </div>
    </section>
  );
}
