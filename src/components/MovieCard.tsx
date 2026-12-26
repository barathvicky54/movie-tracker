import { Plus, Check, Star, Trash2, RotateCcw, Eye, Bell, Share2 } from 'lucide-react';
import type { Movie, MovieReminder } from '../types/movie';
import { PosterArtwork } from './PosterArtwork';

interface MovieCardProps {
  movie: Movie;
  variant?: 'discover' | 'watchlist' | 'watched';
  isInWatchlist: boolean;
  isWatched: boolean;
  activeReminder?: MovieReminder | null;
  onOpenDetails: (movie: Movie) => void;
  onToggleWatchlist: (movie: Movie) => void;
  onMarkWatched?: (movie: Movie) => void;
  onMoveToWatchlist?: (movie: Movie) => void;
  onRemove?: (movie: Movie) => void;
  onNotify?: (movie: Movie) => void;
  onShare?: (movie: Movie) => void;
}

export function MovieCard({
  movie,
  variant = 'discover',
  isInWatchlist,
  isWatched,
  activeReminder,
  onOpenDetails,
  onToggleWatchlist,
  onMarkWatched,
  onMoveToWatchlist,
  onRemove,
  onNotify,
  onShare,
}: MovieCardProps) {
  const hasUpcomingReminder = Boolean(activeReminder && !activeReminder.sent);

  return (
    <article className="group relative flex flex-col rounded-2xl bg-white/[0.03] border border-white/[0.08] overflow-hidden transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-1 hover:border-white/[0.18] hover:shadow-[0_24px_60px_-20px_rgba(0,0,0,0.9)]">
      {/* Poster Container */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => onOpenDetails(movie)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onOpenDetails(movie);
          }
        }}
        className="relative aspect-[2/3] w-full overflow-hidden cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/50"
      >
        <div className="w-full h-full transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.045]">
          <PosterArtwork movie={movie} mode="poster" />
        </div>

        {/* Subtle Top Rating Badge */}
        <div className="absolute top-3 right-3 inline-flex items-center gap-1 px-2 py-1 rounded-full bg-black/60 backdrop-blur-md border border-white/12 text-[11px] font-semibold text-white tabular-nums">
          <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
          <span>{movie.rating.toFixed(1)}</span>
        </div>

        {/* Active Reminder, Watched, or Web Series Marker */}
        {isWatched && variant === 'watched' ? (
          <div className="absolute top-3 left-3 inline-flex items-center gap-1 px-2 py-1 rounded-full bg-emerald-500/20 backdrop-blur-md border border-emerald-400/35 text-[11px] font-medium text-emerald-200">
            <Check className="w-3 h-3" />
            <span>Watched</span>
          </div>
        ) : hasUpcomingReminder && variant === 'watchlist' ? (
          <div
            title={`Reminder set for ${new Date(activeReminder!.remindAt).toLocaleString()}`}
            className="absolute top-3 left-3 inline-flex items-center gap-1 px-2 py-1 rounded-full bg-amber-500/25 backdrop-blur-md border border-amber-400/40 text-[10px] font-medium text-amber-100"
          >
            <Bell className="w-3 h-3 fill-amber-300 text-amber-300" />
            <span>Set</span>
          </div>
        ) : movie.mediaType === 'tv' ? (
          <div className="absolute top-3 left-3 inline-flex items-center px-2 py-1 rounded-full bg-black/65 backdrop-blur-md border border-white/15 text-[10px] font-semibold tracking-wide text-sky-200 uppercase">
            Series
          </div>
        ) : null}

        {/* Hover Liquid-Glass Overlay (Discover view) */}
        {variant === 'discover' && (
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-transparent opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-250 flex flex-col justify-end p-3 gap-2">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleWatchlist(movie);
              }}
              className={`w-full inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-full text-xs font-semibold whitespace-nowrap cursor-pointer transition-all ${
                isInWatchlist
                  ? 'bg-white/20 backdrop-blur-md border border-white/25 text-white hover:bg-white/28'
                  : 'bg-white text-[#09090b] hover:bg-zinc-100'
              }`}
            >
              {isInWatchlist ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-300" />
                  <span>In Watchlist</span>
                </>
              ) : (
                <>
                  <Plus className="w-3.5 h-3.5" />
                  <span>Watchlist</span>
                </>
              )}
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenDetails(movie);
                }}
                className="flex-1 inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-full glass-button text-xs font-medium text-white whitespace-nowrap cursor-pointer"
              >
                <span>Details</span>
              </button>
              {onShare && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onShare(movie);
                  }}
                  aria-label={`Share ${movie.title}`}
                  className="w-9 h-9 inline-flex items-center justify-center rounded-full glass-button text-zinc-200 hover:text-white shrink-0 cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Metadata Footer */}
      <div className="p-3 sm:p-3.5 flex flex-col gap-2 sm:gap-2.5 flex-1">
        <div className="flex items-start justify-between gap-2">
          <button
            type="button"
            onClick={() => onOpenDetails(movie)}
            className="text-left focus-visible:outline-none group/title cursor-pointer min-w-0 flex-1"
          >
            <h3 className="font-display text-[13px] sm:text-[15px] font-semibold text-white group-hover/title:text-amber-200 transition-colors truncate">
              {movie.title}
            </h3>
            <div className="mt-0.5 sm:mt-1 flex items-center gap-1.5 text-[11px] sm:text-xs text-zinc-400">
              <span className="tabular-nums">{movie.year || '—'}</span>
              <span aria-hidden="true">·</span>
              <span className="truncate">
                {movie.mediaType === 'tv'
                  ? movie.genres[0] || 'Series'
                  : movie.genres[0] || 'Movie'}
              </span>
            </div>
          </button>

          {variant === 'discover' && onShare && (
            <button
              type="button"
              onClick={() => onShare(movie)}
              aria-label={`Share ${movie.title}`}
              className="md:hidden w-8 h-8 inline-flex items-center justify-center rounded-full bg-white/[0.05] text-zinc-400 hover:text-white shrink-0 cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Contextual Watchlist Actions */}
        {variant === 'watchlist' && (
          <div className="mt-auto pt-1 space-y-1.5">
            <button
              type="button"
              onClick={() => onMarkWatched?.(movie)}
              className="w-full inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-full glass-button-primary text-xs font-semibold whitespace-nowrap cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5 shrink-0" />
              <span>Watched</span>
            </button>

            <div className="flex items-center gap-1.5">
              {onNotify && (
                <button
                  type="button"
                  onClick={() => onNotify(movie)}
                  aria-label={`Set reminder for ${movie.title}`}
                  className={`flex-1 inline-flex items-center justify-center gap-1 h-8 px-2 rounded-full text-[11px] font-medium whitespace-nowrap cursor-pointer transition-colors ${
                    hasUpcomingReminder
                      ? 'bg-amber-500/20 border border-amber-400/35 text-amber-200 hover:bg-amber-500/25'
                      : 'glass-button text-zinc-200 hover:text-white'
                  }`}
                >
                  <Bell className={`w-3 h-3 shrink-0 ${hasUpcomingReminder ? 'fill-amber-300 text-amber-300' : ''}`} />
                  <span>{hasUpcomingReminder ? 'Remind On' : 'Notify Me'}</span>
                </button>
              )}
              {onShare && (
                <button
                  type="button"
                  onClick={() => onShare(movie)}
                  aria-label={`Share ${movie.title}`}
                  className="w-8 h-8 inline-flex items-center justify-center rounded-full glass-button text-zinc-300 hover:text-white shrink-0 cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => onRemove?.(movie)}
                aria-label={`Remove ${movie.title} from Watchlist`}
                className="w-8 h-8 inline-flex items-center justify-center rounded-full glass-button text-zinc-400 hover:text-rose-300 shrink-0 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Contextual Watched Actions */}
        {variant === 'watched' && (
          <div className="mt-auto pt-1 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onMoveToWatchlist?.(movie)}
              className="flex-1 inline-flex items-center justify-center gap-1 h-9 px-2.5 rounded-full glass-button text-[11px] sm:text-xs font-medium text-white whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" />
              <span>Watchlist</span>
            </button>
            {onShare && (
              <button
                type="button"
                onClick={() => onShare(movie)}
                aria-label={`Share ${movie.title}`}
                className="w-9 h-9 inline-flex items-center justify-center rounded-full glass-button text-zinc-300 hover:text-white shrink-0 cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => onRemove?.(movie)}
              aria-label={`Remove ${movie.title} from Watched`}
              className="w-9 h-9 inline-flex items-center justify-center rounded-full glass-button text-zinc-400 hover:text-rose-300 shrink-0 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </article>
  );
}
