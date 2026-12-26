import { useState, useRef, useEffect } from 'react';
import { Search, X, Clock, ArrowUpRight, Loader2, SlidersHorizontal } from 'lucide-react';
import type { DiscoverSortOption, MediaFilter } from '../types/movie';

interface SearchBarProps {
  inputRef: React.RefObject<HTMLInputElement | null>;
  query: string;
  onQueryChange: (value: string) => void;
  onCommitSearch: (value: string) => void;
  searchHistory: string[];
  onRemoveHistoryItem: (term: string) => void;
  onClearHistory: () => void;
  genres: string[];
  selectedGenre: string;
  onGenreChange: (genre: string) => void;
  mediaFilter: MediaFilter;
  onMediaFilterChange: (value: MediaFilter) => void;
  sortBy: DiscoverSortOption;
  onSortChange: (sort: DiscoverSortOption) => void;
  resultCount: number;
  isSearching?: boolean;
  statusLabel?: string;
}

const MEDIA_FILTERS: { value: MediaFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'movie', label: 'Movies' },
  { value: 'tv', label: 'Web Series' },
];

const DISCOVER_SORTS: { value: DiscoverSortOption; label: string }[] = [
  { value: 'popular', label: 'Popular' },
  { value: 'rating', label: 'Highest Rated' },
  { value: 'newest', label: 'Newest First' },
  { value: 'title', label: 'Title A–Z' },
];

export function SearchBar({
  inputRef,
  query,
  onQueryChange,
  onCommitSearch,
  searchHistory,
  onRemoveHistoryItem,
  onClearHistory,
  genres,
  selectedGenre,
  onGenreChange,
  mediaFilter,
  onMediaFilterChange,
  sortBy,
  onSortChange,
  resultCount,
  isSearching = false,
  statusLabel,
}: SearchBarProps) {
  const [focused, setFocused] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setFocused(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (query.trim()) {
      onCommitSearch(query.trim());
    }
    setFocused(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Search Input with History Dropdown */}
        <div className="relative w-full md:max-w-lg" ref={wrapperRef}>
          <form onSubmit={handleSubmit} className="relative">
            <Search className="w-4 h-4 text-zinc-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onFocus={() => setFocused(true)}
              onChange={(e) => onQueryChange(e.target.value)}
              placeholder="Search movies, web series, genres, or years..."
              aria-label="Search movies and web series"
              className="w-full h-12 pl-11 pr-16 rounded-full glass-surface text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-white/25 focus:bg-white/[0.08] transition-all"
            />
            <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1">
              {isSearching && (
                <Loader2 className="w-4 h-4 text-zinc-400 animate-spin" aria-label="Searching movies" />
              )}
              {query && (
                <button
                  type="button"
                  onClick={() => onQueryChange('')}
                  aria-label="Clear search"
                  className="p-1 rounded-full text-zinc-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </form>

          {focused && searchHistory.length > 0 && (
            <div className="absolute left-0 right-0 mt-2 rounded-2xl glass-modal p-2 z-30 animate-modal-enter">
              <div className="flex items-center justify-between px-3 py-1.5">
                <span className="text-[11px] font-medium text-zinc-400">Recent searches</span>
                <button
                  type="button"
                  onClick={onClearHistory}
                  className="text-[11px] font-medium text-zinc-400 hover:text-white transition-colors cursor-pointer"
                >
                  Clear all
                </button>
              </div>
              <ul className="space-y-0.5">
                {searchHistory.map((term) => (
                  <li key={term} className="flex items-center justify-between gap-2 rounded-xl hover:bg-white/[0.07] transition-colors">
                    <button
                      type="button"
                      onClick={() => {
                        onQueryChange(term);
                        onCommitSearch(term);
                        setFocused(false);
                      }}
                      className="flex-1 flex items-center gap-2.5 px-3 py-2 text-left text-sm text-zinc-200 hover:text-white cursor-pointer"
                    >
                      <Clock className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                      <span className="truncate">{term}</span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-zinc-500 ml-auto shrink-0" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Remove ${term} from search history`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemoveHistoryItem(term);
                      }}
                      className="p-2 mr-1 rounded-lg text-zinc-500 hover:text-white transition-colors cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between md:justify-end gap-3 shrink-0">
          <p className="text-xs sm:text-sm text-zinc-400 tabular-nums whitespace-nowrap">
            {statusLabel || `${resultCount} ${resultCount === 1 ? 'title' : 'titles'} available`}
          </p>

          <div className="flex items-center gap-2 shrink-0">
            <SlidersHorizontal className="w-3.5 h-3.5 text-zinc-400" />
            <label htmlFor="discover-sort" className="sr-only">
              Sort discovery results
            </label>
            <select
              id="discover-sort"
              value={sortBy}
              onChange={(e) => onSortChange(e.target.value as DiscoverSortOption)}
              className="h-9 px-3.5 pr-8 rounded-full glass-surface text-xs font-medium text-zinc-200 focus:outline-none focus:border-white/25 cursor-pointer bg-[#121215]"
            >
              {DISCOVER_SORTS.map((opt) => (
                <option key={opt.value} value={opt.value} className="bg-[#0e0e11] text-white">
                  Sort: {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Media Type Toggle & Genre Filter Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div
          role="tablist"
          aria-label="Filter by media type"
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
                onClick={() => onMediaFilterChange(opt.value)}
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

        <div className="hidden sm:block w-px h-5 bg-white/10 shrink-0" aria-hidden="true" />

        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0 no-scrollbar min-w-0">
        {genres.map((genre) => {
          const active = selectedGenre === genre;
          return (
            <button
              key={genre}
              type="button"
              onClick={() => onGenreChange(genre)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap shrink-0 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 ${
                active
                  ? 'bg-white text-[#09090b] font-semibold shadow-sm'
                  : 'bg-white/[0.04] text-zinc-400 hover:text-white hover:bg-white/[0.1] border border-white/[0.08]'
              }`}
            >
              {genre}
            </button>
          );
        })}
        </div>
      </div>
    </div>
  );
}
