import { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  CheckCircle2,
  ArrowLeft,
  SlidersHorizontal,
  Bell,
  BellOff,
  Loader2,
} from 'lucide-react';
import type { ListEntry, MediaFilter, Movie, MovieReminder, SortOption } from '../types/movie';
import { getMediaType } from '../utils/shareMovie';
import { MovieCard } from './MovieCard';

interface ListViewProps {
  mode: 'watchlist' | 'watched';
  entries: ListEntry[];
  allMovies: Movie[];
  watchlistCount: number;
  watchedCount: number;
  getReminderForMovie: (movie: Movie) => MovieReminder | null;
  notificationsEnabled: boolean;
  isLoading?: boolean;
  isInWatchlist: (id: string) => boolean;
  isWatched: (id: string) => boolean;
  onOpenDetails: (movie: Movie) => void;
  onToggleWatchlist: (movie: Movie) => void;
  onMarkWatched: (movie: Movie) => void;
  onMoveToWatchlist: (movie: Movie) => void;
  onRemove: (movie: Movie) => void;
  onNotifyMovie: (movie: Movie) => void;
  onShareMovie: (movie: Movie) => void;
  onToggleNotifications: () => void;
  onExploreHome: () => void;
}

const SORT_LABELS: { value: SortOption; label: string }[] = [
  { value: 'dateAdded', label: 'Date Added' },
  { value: 'rating', label: 'Highest Rated' },
  { value: 'ratingLow', label: 'Lowest Rated' },
  { value: 'year', label: 'Release Year' },
  { value: 'title', label: 'Title A–Z' },
];

const MEDIA_FILTERS: { value: MediaFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'movie', label: 'Movies' },
  { value: 'tv', label: 'Web Series' },
];

const VALID_SORTS = new Set<SortOption>(['dateAdded', 'rating', 'ratingLow', 'year', 'title']);
const VALID_MEDIA_FILTERS = new Set<MediaFilter>(['all', 'movie', 'tv']);

function readListUiState(mode: 'watchlist' | 'watched') {
  try {
    const raw = window.sessionStorage.getItem(`cinevault.ui.${mode}`);
    if (!raw) return { sortBy: 'dateAdded' as SortOption, genreFilter: 'All', mediaFilter: 'all' as MediaFilter };
    const parsed = JSON.parse(raw);
    return {
      sortBy: VALID_SORTS.has(parsed.sortBy) ? (parsed.sortBy as SortOption) : ('dateAdded' as SortOption),
      genreFilter: typeof parsed.genreFilter === 'string' && parsed.genreFilter ? parsed.genreFilter : 'All',
      mediaFilter: VALID_MEDIA_FILTERS.has(parsed.mediaFilter) ? (parsed.mediaFilter as MediaFilter) : ('all' as MediaFilter),
    };
  } catch {
    return { sortBy: 'dateAdded' as SortOption, genreFilter: 'All', mediaFilter: 'all' as MediaFilter };
  }
}

export function ListView({
  mode,
  entries,
  allMovies,
  watchlistCount,
  watchedCount,
  getReminderForMovie,
  notificationsEnabled,
  isLoading = false,
  isInWatchlist,
  isWatched,
  onOpenDetails,
  onToggleWatchlist,
  onMarkWatched,
  onMoveToWatchlist,
  onRemove,
  onNotifyMovie,
  onShareMovie,
  onToggleNotifications,
  onExploreHome,
}: ListViewProps) {
  const [sortBy, setSortBy] = useState<SortOption>(() => readListUiState(mode).sortBy);
  const [genreFilter, setGenreFilter] = useState<string>(() => readListUiState(mode).genreFilter);
  const [mediaFilter, setMediaFilter] = useState<MediaFilter>(() => readListUiState(mode).mediaFilter);

  useEffect(() => {
    const saved = readListUiState(mode);
    setSortBy(saved.sortBy);
    setGenreFilter(saved.genreFilter);
    setMediaFilter(saved.mediaFilter);
  }, [mode]);

  useEffect(() => {
    try {
      window.sessionStorage.setItem(
        `cinevault.ui.${mode}`,
        JSON.stringify({ sortBy, genreFilter, mediaFilter })
      );
    } catch {
      // Ignore storage errors
    }
  }, [mode, sortBy, genreFilter, mediaFilter]);

  const populatedMovies = useMemo(() => {
    const movieMap = new Map(allMovies.map((m) => [m.id, m]));
    return entries
      .map((entry) => {
        const movie = entry.movie || movieMap.get(entry.movieId);
        return movie ? { movie, addedAt: entry.addedAt } : null;
      })
      .filter((item): item is { movie: Movie; addedAt: number } => Boolean(item));
  }, [entries, allMovies]);

  const availableGenres = useMemo(() => {
    const set = new Set<string>();
    populatedMovies.forEach(({ movie }) => movie.genres.forEach((g) => set.add(g)));
    return ['All', ...Array.from(set).sort()];
  }, [populatedMovies]);

  const totalHours = useMemo(() => {
    const mins = populatedMovies.reduce((acc, { movie }) => acc + movie.runtimeMinutes, 0);
    return (mins / 60).toFixed(1);
  }, [populatedMovies]);

  const sortedItems = useMemo(() => {
    const filtered = populatedMovies.filter(({ movie }) => {
      const matchesMedia = mediaFilter === 'all' || getMediaType(movie) === mediaFilter;
      const matchesGenre = genreFilter === 'All' || movie.genres.includes(genreFilter);
      return matchesMedia && matchesGenre;
    });
    return [...filtered].sort((a, b) => {
      switch (sortBy) {
        case 'rating':
          return b.movie.rating - a.movie.rating;
        case 'ratingLow':
          return a.movie.rating - b.movie.rating;
        case 'year':
          return b.movie.year - a.movie.year;
        case 'title':
          return a.movie.title.localeCompare(b.movie.title);
        case 'dateAdded':
        default:
          return b.addedAt - a.addedAt;
      }
    });
  }, [populatedMovies, mediaFilter, genreFilter, sortBy]);

  const isWatchlist = mode === 'watchlist';

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 sm:pt-32 pb-28 md:pb-20 animate-fade-up">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 sm:gap-6 mb-7 sm:mb-8">
        <div>
          <h1 className="font-display text-2xl sm:text-4xl font-semibold tracking-tight text-white">
            {isWatchlist ? 'Your Watchlist' : 'Watched Library'}
          </h1>
          <p className="mt-1.5 sm:mt-2 text-sm text-zinc-400">
            {isWatchlist
              ? 'Movies and web series queued for next time. Schedule a reminder or mark them watched anytime.'
              : 'Every movie and web series you have finished. Revisit favorites or send one back to your queue.'}
          </p>

          {isWatchlist && (
            <button
              type="button"
              onClick={onToggleNotifications}
              className={`mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-medium cursor-pointer transition-colors ${
                notificationsEnabled
                  ? 'bg-amber-500/15 border border-amber-400/35 text-amber-200 hover:bg-amber-500/20'
                  : 'glass-button text-zinc-200 hover:text-white'
              }`}
            >
              {notificationsEnabled ? (
                <>
                  <Bell className="w-3.5 h-3.5 fill-amber-300 text-amber-300" />
                  <span>Weekend & movie push alerts On</span>
                </>
              ) : (
                <>
                  <BellOff className="w-3.5 h-3.5" />
                  <span>Enable Weekend & Reminder Alerts</span>
                </>
              )}
            </button>
          )}
        </div>

        {/* Clean Stats Strip */}
        <div className="grid grid-cols-3 gap-4 sm:flex sm:items-center sm:gap-6 px-4 sm:px-5 py-3.5 rounded-2xl glass-surface w-full md:w-auto shrink-0">
          <div className="text-center sm:text-left">
            <p className="text-[11px] text-zinc-400">Watchlist</p>
            <p className="text-lg font-display font-semibold text-white tabular-nums">{watchlistCount}</p>
          </div>
          <div className="hidden sm:block w-px h-8 bg-white/10" aria-hidden="true" />
          <div className="text-center sm:text-left border-x border-white/10 sm:border-x-0">
            <p className="text-[11px] text-zinc-400">Watched</p>
            <p className="text-lg font-display font-semibold text-white tabular-nums">{watchedCount}</p>
          </div>
          <div className="hidden sm:block w-px h-8 bg-white/10" aria-hidden="true" />
          <div className="text-center sm:text-left">
            <p className="text-[11px] text-zinc-400">{isWatchlist ? 'Queue hrs' : 'Total hrs'}</p>
            <p className="text-lg font-display font-semibold text-amber-300 tabular-nums">{totalHours}</p>
          </div>
        </div>
      </div>

      {/* Filter & Sort Toolbar */}
      {populatedMovies.length > 0 && (
        <div className="space-y-3.5 pb-5 sm:pb-6 mb-6 sm:mb-8 border-b border-white/[0.08]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div
              role="tablist"
              aria-label="Filter list by media type"
              className="inline-flex items-center p-1 rounded-full bg-white/[0.05] border border-white/[0.1] self-start shrink-0"
            >
              {MEDIA_FILTERS.map((opt) => {
                const active = mediaFilter === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setMediaFilter(opt.value)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 ${
                      active
                        ? 'bg-white text-[#09090b] font-semibold shadow-sm'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2.5 w-full sm:w-auto shrink-0">
              <SlidersHorizontal className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
              <label htmlFor={`sort-${mode}`} className="sr-only">
                Sort titles
              </label>
              <select
                id={`sort-${mode}`}
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="flex-1 sm:flex-initial h-10 px-3.5 pr-8 rounded-full glass-surface text-xs font-medium text-zinc-200 focus:outline-none focus:border-white/25 cursor-pointer bg-[#121215]"
              >
                {SORT_LABELS.map((opt) => (
                  <option key={opt.value} value={opt.value} className="bg-[#0e0e11] text-white">
                    Sort: {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0 no-scrollbar">
            {availableGenres.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGenreFilter(g)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                  genreFilter === g
                    ? 'bg-white text-[#09090b] font-semibold'
                    : 'bg-white/[0.04] text-zinc-400 hover:text-white border border-white/[0.08]'
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Grid or Empty State */}
      {populatedMovies.length === 0 && isLoading ? (
        <div className="rounded-3xl glass-surface py-16 sm:py-20 px-6 flex flex-col items-center justify-center text-center">
          <Loader2 className="w-6 h-6 text-zinc-400 animate-spin mb-3" />
          <p className="text-sm text-zinc-400">Syncing your library...</p>
        </div>
      ) : populatedMovies.length === 0 ? (
        <div className="rounded-3xl glass-surface py-16 sm:py-20 px-6 flex flex-col items-center justify-center text-center">
          <div className="w-14 h-14 rounded-2xl bg-white/[0.06] border border-white/[0.1] flex items-center justify-center mb-5">
            {isWatchlist ? (
              <Bookmark className="w-6 h-6 text-zinc-300" />
            ) : (
              <CheckCircle2 className="w-6 h-6 text-zinc-300" />
            )}
          </div>
          <h2 className="font-display text-xl font-semibold text-white">
            {isWatchlist ? 'Your Watchlist is empty' : 'No watched titles yet'}
          </h2>
          <p className="mt-2 text-sm text-zinc-400 max-w-sm leading-relaxed">
            {isWatchlist
              ? 'Search and explore movies and web series on Home to save them into your personal Watchlist.'
              : 'Once you finish a movie or series from your Watchlist or discovery feed, it will appear here.'}
          </p>
          <button
            type="button"
            onClick={onExploreHome}
            className="mt-7 inline-flex items-center gap-2 min-h-[44px] px-6 py-3 rounded-full glass-button-primary text-sm font-semibold cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Explore Titles</span>
          </button>
        </div>
      ) : sortedItems.length === 0 ? (
        <div className="rounded-3xl glass-surface py-16 px-6 text-center">
          <p className="text-sm text-zinc-300">No titles match the selected filters.</p>
          <button
            type="button"
            onClick={() => {
              setGenreFilter('All');
              setMediaFilter('all');
            }}
            className="mt-4 px-5 py-2 rounded-full glass-button text-xs font-medium text-white cursor-pointer"
          >
            Show all
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-5">
          {sortedItems.map(({ movie }) => (
            <MovieCard
              key={movie.id}
              movie={movie}
              variant={mode}
              isInWatchlist={isInWatchlist(movie.id)}
              isWatched={isWatched(movie.id)}
              activeReminder={getReminderForMovie(movie)}
              onOpenDetails={onOpenDetails}
              onToggleWatchlist={onToggleWatchlist}
              onMarkWatched={onMarkWatched}
              onMoveToWatchlist={onMoveToWatchlist}
              onRemove={onRemove}
              onNotify={onNotifyMovie}
              onShare={onShareMovie}
            />
          ))}
        </div>
      )}
    </section>
  );
}
