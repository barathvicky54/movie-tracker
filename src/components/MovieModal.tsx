import { useState, useEffect } from 'react';
import {
  X,
  Star,
  Plus,
  Check,
  Eye,
  Play,
  Clock,
  Globe,
  Film,
  Tv,
  ExternalLink,
  Trash2,
  Bell,
  Share2,
} from 'lucide-react';
import type { Movie, MovieReminder, UserProfile, WatchProvider } from '../types/movie';
import { PosterArtwork } from './PosterArtwork';
import { MovieReviews } from './MovieReviews';
import { buildWhatsAppShareUrl, getMediaType, getReviewDocKey } from '../utils/shareMovie';

interface MovieModalProps {
  movie: Movie | null;
  user: UserProfile | null;
  loadingDetails?: boolean;
  isInWatchlist: boolean;
  isWatched: boolean;
  activeReminder?: MovieReminder | null;
  onClose: () => void;
  onToggleWatchlist: (movie: Movie) => void;
  onToggleWatched: (movie: Movie) => void;
  onOpenReminder: (movie: Movie) => void;
  onShare: (movie: Movie) => void;
  onRequestSignIn: () => void;
  onNotify: (title: string, subtitle?: string, tone?: 'success' | 'info') => void;
}

const VALID_YOUTUBE_KEY = /^[A-Za-z0-9_-]{6,20}$/;

function isSafeHttpsUrl(url?: string): boolean {
  return typeof url === 'string' && /^https:\/\//i.test(url);
}

function ProviderGroup({
  label,
  providers,
}: {
  label: string;
  providers: WatchProvider[];
}) {
  if (providers.length === 0) return null;

  return (
    <div className="space-y-2.5">
      <p className="text-[11px] font-medium text-zinc-400">{label}</p>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
        {providers.map((provider) => {
          const href = isSafeHttpsUrl(provider.directUrl)
            ? provider.directUrl
            : `https://www.themoviedb.org/search?query=${encodeURIComponent(provider.name)}`;
          return (
            <a
              key={`${label}-${provider.id}`}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-center gap-2.5 p-2.5 rounded-2xl bg-white/[0.04] hover:bg-white/[0.1] border border-white/[0.08] hover:border-white/[0.2] transition-all min-h-[48px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
            >
              {provider.logoUrl && isSafeHttpsUrl(provider.logoUrl) ? (
                <img
                  src={provider.logoUrl}
                  alt={provider.name}
                  referrerPolicy="no-referrer"
                  className="w-8 h-8 rounded-lg object-cover shrink-0 border border-white/10"
                />
              ) : (
                <div className="w-8 h-8 rounded-lg bg-white/[0.08] flex items-center justify-center shrink-0">
                  <Tv className="w-4 h-4 text-zinc-300" />
                </div>
              )}
              <span className="text-xs font-medium text-zinc-100 group-hover:text-white truncate flex-1">
                {provider.name}
              </span>
              <ExternalLink className="w-3 h-3 text-zinc-500 group-hover:text-zinc-200 shrink-0" />
            </a>
          );
        })}
      </div>
    </div>
  );
}

export function MovieModal({
  movie,
  user,
  loadingDetails = false,
  isInWatchlist,
  isWatched,
  activeReminder,
  onClose,
  onToggleWatchlist,
  onToggleWatched,
  onOpenReminder,
  onShare,
  onRequestSignIn,
  onNotify,
}: MovieModalProps) {
  const [showTrailerPreview, setShowTrailerPreview] = useState(false);

  useEffect(() => {
    setShowTrailerPreview(false);
  }, [movie?.id]);

  useEffect(() => {
    if (!movie) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [movie, onClose]);

  if (!movie) return null;

  const mediaType = getMediaType(movie);
  const isSeries = mediaType === 'tv';
  const wp = movie.watchProviders;
  const hasAnyProviders = Boolean(
    wp && (wp.flatrate.length > 0 || wp.rent.length > 0 || wp.buy.length > 0)
  );
  const tmdbSearchFallbackUrl = movie.tmdbId
    ? `https://www.themoviedb.org/${mediaType}/${movie.tmdbId}`
    : `https://www.themoviedb.org/search?query=${encodeURIComponent(movie.title)}`;
  const hasUpcomingReminder = Boolean(activeReminder && !activeReminder.sent);
  const whatsappUrl = buildWhatsAppShareUrl(movie);
  const tvSeasonsLabel = isSeries && movie.seasonsCount
    ? `${movie.seasonsCount} ${movie.seasonsCount === 1 ? 'Season' : 'Seasons'}${movie.episodesCount ? ` · ${movie.episodesCount} Eps` : ''}`
    : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="movie-modal-title"
    >
      <div
        className="absolute inset-0 bg-black/80 backdrop-blur-md transition-opacity"
        onClick={onClose}
      />

      <div className="relative z-10 w-full sm:max-w-4xl max-h-[92dvh] sm:max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl glass-modal animate-modal-enter">
        {/* Sticky mobile-friendly close button */}
        <div className="sticky top-0 z-30 flex justify-end p-3 sm:p-4 pointer-events-none h-0">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close movie details"
            className="pointer-events-auto w-10 h-10 rounded-full bg-black/70 backdrop-blur-xl border border-white/15 flex items-center justify-center text-zinc-200 hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Widescreen Backdrop / Trailer Preview */}
        <div className="relative aspect-[16/9] sm:aspect-[16/7] w-full overflow-hidden rounded-t-3xl bg-black">
          <PosterArtwork
            movie={movie}
            mode="backdrop"
            className={`w-full h-full transition-all duration-500 ${showTrailerPreview ? 'scale-105 brightness-50 blur-[2px]' : ''}`}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0d0d10] via-[#0d0d10]/35 to-black/25" />

          {showTrailerPreview && (
            movie.trailerKey && VALID_YOUTUBE_KEY.test(movie.trailerKey) ? (
              <div className="absolute inset-0 z-20 bg-black">
                <iframe
                  title={`${movie.title} official trailer`}
                  src={`https://www.youtube-nocookie.com/embed/${movie.trailerKey}?autoplay=1&rel=0`}
                  className="w-full h-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
                <button
                  type="button"
                  onClick={() => setShowTrailerPreview(false)}
                  className="absolute bottom-3 right-3 px-3.5 py-1.5 rounded-full bg-black/75 border border-white/20 text-xs font-medium text-white hover:bg-black cursor-pointer"
                >
                  Close trailer
                </button>
              </div>
            ) : (
              <div className="absolute inset-0 z-20 flex flex-col items-center justify-center p-5 text-center bg-black/50 backdrop-blur-sm animate-fade-up">
                <div className="w-12 h-12 rounded-full bg-white/15 border border-white/25 flex items-center justify-center mb-2.5 shadow-lg">
                  <Film className="w-5 h-5 text-amber-300" />
                </div>
                <p className="font-display text-base sm:text-lg font-semibold text-white mb-1">
                  {movie.title} — Theatrical Preview
                </p>
                <p className="max-w-md text-xs sm:text-sm text-zinc-300 leading-relaxed mb-3 line-clamp-3">
                  {movie.trailerPreviewText}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <span className="text-[11px] text-zinc-400 tabular-nums">
                    {movie.source === 'tmdb'
                      ? 'No YouTube trailer listed'
                      : `Duration ${movie.trailerDuration}`}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowTrailerPreview(false)}
                    className="px-3.5 py-1.5 rounded-full glass-button text-xs font-medium text-white cursor-pointer"
                  >
                    Hide
                  </button>
                </div>
              </div>
            )
          )}
        </div>

        {/* Details Body */}
        <div className="relative px-4 sm:px-8 pb-8 -mt-14 sm:-mt-24">
          <div className="flex flex-col sm:flex-row gap-4 sm:gap-7">
            <div className="w-24 sm:w-40 aspect-[2/3] rounded-2xl overflow-hidden shrink-0 border border-white/15 shadow-[0_20px_48px_-12px_rgba(0,0,0,0.9)] bg-[#09090b]">
              <PosterArtwork movie={movie} mode="poster" />
            </div>

            <div className="flex-1 pt-0 sm:pt-16 min-w-0">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs text-zinc-300 mb-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-400/15 border border-amber-400/30 text-amber-300 font-semibold tabular-nums">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  {movie.rating.toFixed(1)}
                  <span className="text-amber-200/60 font-normal">/ 10</span>
                </span>
                <span className={isSeries ? 'text-sky-300 font-medium' : 'text-zinc-300 font-medium'}>
                  {isSeries ? 'Web Series' : 'Movie'}
                </span>
                <span className="text-zinc-600" aria-hidden="true">·</span>
                <span className="text-zinc-400 tabular-nums">{movie.votes} votes</span>
                <span className="text-zinc-600" aria-hidden="true">·</span>
                <span className="tabular-nums">{movie.year || '—'}</span>
                {(tvSeasonsLabel || (movie.runtime && movie.runtime !== '—')) && (
                  <>
                    <span className="text-zinc-600" aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Clock className="w-3 h-3 text-zinc-400" />
                      {tvSeasonsLabel || movie.runtime}
                    </span>
                  </>
                )}
                <span className="text-zinc-600" aria-hidden="true">·</span>
                <span>{movie.certification}</span>
              </div>

              <h2
                id="movie-modal-title"
                className="font-display text-2xl sm:text-4xl font-semibold tracking-tight text-white leading-tight"
              >
                {movie.title}
              </h2>

              {movie.tagline && (
                <p className="mt-1 text-xs sm:text-sm text-zinc-400 italic">“{movie.tagline}”</p>
              )}

              <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-zinc-300">
                {movie.genres.map((genre, idx) => (
                  <span key={genre} className="inline-flex items-center gap-2">
                    {idx > 0 && <span className="text-zinc-600" aria-hidden="true">/</span>}
                    <span>{genre}</span>
                  </span>
                ))}
                <span className="text-zinc-600" aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-zinc-400">
                  <Globe className="w-3 h-3" />
                  {movie.language}
                </span>
              </div>

              {/* Action Buttons */}
              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onToggleWatchlist(movie)}
                  className={`inline-flex items-center justify-center gap-2 min-h-[42px] px-4 sm:px-5 py-2 rounded-full text-sm font-semibold whitespace-nowrap cursor-pointer ${
                    isInWatchlist ? 'glass-button text-rose-200 hover:text-rose-100' : 'glass-button-primary'
                  }`}
                >
                  {isInWatchlist ? (
                    <>
                      <Trash2 className="w-4 h-4" />
                      <span>Remove</span>
                    </>
                  ) : (
                    <>
                      <Plus className="w-4 h-4" />
                      <span>Add to Watchlist</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => onToggleWatched(movie)}
                  className={`inline-flex items-center justify-center gap-2 min-h-[42px] px-4 sm:px-5 py-2 rounded-full text-sm font-medium whitespace-nowrap cursor-pointer ${
                    isWatched
                      ? 'bg-emerald-500/20 border border-emerald-400/35 text-emerald-200 hover:bg-emerald-500/25'
                      : 'glass-button text-white'
                  }`}
                >
                  {isWatched ? <Check className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  <span>{isWatched ? 'Watched' : 'Mark Watched'}</span>
                </button>

                {isInWatchlist && (
                  <button
                    type="button"
                    onClick={() => onOpenReminder(movie)}
                    className={`inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap cursor-pointer ${
                      hasUpcomingReminder
                        ? 'bg-amber-500/20 border border-amber-400/35 text-amber-200 hover:bg-amber-500/25'
                        : 'glass-button text-zinc-100'
                    }`}
                  >
                    <Bell className={`w-4 h-4 ${hasUpcomingReminder ? 'fill-amber-300 text-amber-300' : ''}`} />
                    <span>{hasUpcomingReminder ? 'Edit Reminder' : 'Notify Me'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setShowTrailerPreview((prev) => !prev)}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 py-2 rounded-full glass-button text-sm font-medium text-zinc-200 hover:text-white whitespace-nowrap cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>{showTrailerPreview ? 'Close Trailer' : 'Trailer'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onShare(movie)}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 py-2 rounded-full glass-button text-sm font-medium text-zinc-200 hover:text-white whitespace-nowrap cursor-pointer"
                >
                  <Share2 className="w-4 h-4" />
                  <span>Share</span>
                </button>

                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 py-2 rounded-full bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/30 text-sm font-medium text-emerald-200 whitespace-nowrap transition-colors"
                >
                  <span>WhatsApp</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>

              {hasUpcomingReminder && activeReminder && (
                <p className="mt-3 text-xs text-amber-300/90 tabular-nums">
                  Reminder scheduled for{' '}
                  {new Date(activeReminder.remindAt).toLocaleString('en-IN', {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  })}
                </p>
              )}
            </div>
          </div>

          {/* Where to Watch (OTT Platforms) */}
          <div className="mt-7 pt-6 border-t border-white/[0.08] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Tv className="w-4 h-4 text-amber-300" />
                <h3 className="font-display text-base font-semibold text-white">
                  Where to Watch
                </h3>
                {wp?.region && (
                  <span className="text-[11px] font-medium text-zinc-400">
                    · {wp.region === 'IN' ? 'India' : `${wp.region} (fallback)`}
                  </span>
                )}
              </div>

              {wp?.link && isSafeHttpsUrl(wp.link) && (
                <a
                  href={wp.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-amber-300 hover:text-amber-200 transition-colors"
                >
                  <span>Full options</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>

            {loadingDetails && !hasAnyProviders ? (
              <p className="text-xs text-zinc-400">Checking streaming availability in India...</p>
            ) : hasAnyProviders && wp ? (
              <div className="space-y-4">
                <ProviderGroup label="Stream" providers={wp.flatrate} />
                <ProviderGroup label="Rent" providers={wp.rent} />
                <ProviderGroup label="Buy" providers={wp.buy} />
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl bg-white/[0.03] border border-white/[0.08] p-4">
                <p className="text-xs sm:text-sm text-zinc-400">
                  {movie.source === 'tmdb'
                    ? 'No India or global OTT streaming listings were returned by TMDB for this title.'
                    : 'Search this title with live TMDB data enabled to view regional OTT availability.'}
                </p>
                <a
                  href={tmdbSearchFallbackUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full glass-button text-xs font-medium text-white whitespace-nowrap shrink-0"
                >
                  <span>Check on TMDB</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            )}
          </div>

          {/* Synopsis & Credits */}
          <div className="mt-7 pt-6 border-t border-white/[0.08] grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-2 space-y-2">
              <h3 className="text-xs font-semibold text-zinc-400 tracking-wide">Overview</h3>
              <p className="text-sm sm:text-[15px] text-zinc-200 leading-relaxed max-w-prose">
                {movie.synopsis}
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <h3 className="text-xs font-semibold text-zinc-400 tracking-wide mb-1">
                  {isSeries ? 'Created by' : 'Director'}
                </h3>
                <p className="text-sm text-white font-medium">
                  {loadingDetails && movie.director === '—' ? 'Loading...' : movie.director}
                </p>
              </div>
              <div>
                <h3 className="text-xs font-semibold text-zinc-400 tracking-wide mb-1.5">Top Cast</h3>
                <p className="text-sm text-zinc-300 leading-relaxed">
                  {movie.cast.length > 0
                    ? movie.cast.join(', ')
                    : loadingDetails
                      ? 'Loading cast...'
                      : 'Cast details unavailable'}
                </p>
              </div>
            </div>
          </div>

          {/* Public Star Ratings & Reviews */}
          <MovieReviews
            movieId={getReviewDocKey(movie)}
            mediaType={mediaType}
            user={user}
            onRequestSignIn={onRequestSignIn}
            onNotify={onNotify}
          />
        </div>
      </div>
    </div>
  );
}
