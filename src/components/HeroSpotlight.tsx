import { Plus, Check, Star, Info } from 'lucide-react';
import type { Movie } from '../types/movie';
import { PosterArtwork } from './PosterArtwork';

interface HeroSpotlightProps {
  movies: Movie[];
  activeIndex: number;
  onSelectIndex: (index: number) => void;
  isInWatchlist: (id: string) => boolean;
  isWatched: (id: string) => boolean;
  onToggleWatchlist: (movie: Movie) => void;
  onViewDetails: (movie: Movie) => void;
}

export function HeroSpotlight({
  movies,
  activeIndex,
  onSelectIndex,
  isInWatchlist,
  isWatched,
  onToggleWatchlist,
  onViewDetails,
}: HeroSpotlightProps) {
  const movie = movies[activeIndex] || movies[0];
  if (!movie) return null;

  const saved = isInWatchlist(movie.id);
  const completed = isWatched(movie.id);

  return (
    <section className="relative w-full min-h-[470px] sm:min-h-[580px] lg:min-h-[650px] flex items-end overflow-hidden bg-[#050505]">
      {/* Widescreen Backdrop */}
      <div className="absolute inset-0">
        <PosterArtwork movie={movie} mode="backdrop" className="w-full h-full" />
        {/* Measured scrims for high-contrast legibility */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#050505] via-[#050505]/60 to-[#050505]/40" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#050505]/95 via-[#050505]/65 to-transparent" />
      </div>

      {/* Content */}
      <div className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 sm:pt-32 pb-10 sm:pb-16 flex flex-col md:flex-row md:items-end justify-between gap-6 sm:gap-8">
        <div className="max-w-2xl animate-fade-up" key={movie.id}>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-[13px] font-medium text-zinc-300 mb-2.5 sm:mb-3">
            <span className="inline-flex items-center gap-1.5 text-amber-300 font-semibold tabular-nums">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              {movie.rating.toFixed(1)}
              <span className="text-zinc-400 font-normal">/ 10</span>
            </span>
            <span className="text-zinc-600" aria-hidden="true">·</span>
            <span className="tabular-nums">{movie.year}</span>
            <span className="text-zinc-600" aria-hidden="true">·</span>
            <span>{movie.genres.join(', ')}</span>
            {movie.runtime && movie.runtime !== '—' && (
              <>
                <span className="text-zinc-600" aria-hidden="true">·</span>
                <span className="tabular-nums">{movie.runtime}</span>
              </>
            )}
          </div>

          <h1
            className="font-display text-3xl sm:text-5xl lg:text-6xl font-semibold tracking-tight text-white leading-[1.08] mb-3 sm:mb-4"
            style={{ textWrap: 'balance' }}
          >
            {movie.title}
          </h1>

          <p className="text-sm sm:text-base text-zinc-300/95 leading-relaxed max-w-xl mb-6 sm:mb-7 line-clamp-3">
            {movie.synopsis}
          </p>

          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => onToggleWatchlist(movie)}
              className={`inline-flex items-center justify-center gap-2 min-h-[44px] px-5 sm:px-6 py-2.5 sm:py-3 rounded-full text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 ${
                saved ? 'glass-button text-white' : 'glass-button-primary'
              }`}
            >
              {saved ? (
                <>
                  <Check className="w-4 h-4 text-emerald-300" />
                  <span>In Watchlist</span>
                </>
              ) : completed ? (
                <>
                  <Plus className="w-4 h-4" />
                  <span>Move to Watchlist</span>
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
              onClick={() => onViewDetails(movie)}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 sm:px-6 py-2.5 sm:py-3 rounded-full glass-button text-sm font-medium text-white whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
            >
              <Info className="w-4 h-4 text-zinc-300" />
              <span>View Details</span>
            </button>
          </div>
        </div>

        {/* Spotlight Switcher */}
        {movies.length > 1 && (
          <div className="flex items-center gap-2 self-start md:self-end">
            {movies.map((item, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectIndex(idx)}
                  aria-label={`Feature ${item.title}`}
                  className={`group flex flex-col items-start gap-1 text-left transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50 rounded-md p-1 ${
                    isActive ? 'opacity-100' : 'opacity-50 hover:opacity-85'
                  }`}
                >
                  <span
                    className={`block h-[2px] rounded-full transition-all duration-300 ${
                      isActive ? 'w-12 bg-white' : 'w-6 bg-white/40 group-hover:bg-white/70'
                    }`}
                  />
                  <span className="text-[11px] font-medium text-zinc-200 whitespace-nowrap max-w-[96px] truncate hidden sm:block">
                    {item.title}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
