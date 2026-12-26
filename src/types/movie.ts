export type MediaType = 'movie' | 'tv';

export type MediaFilter = 'all' | 'movie' | 'tv';

export type TabId = 'home' | 'watchlist' | 'watched';

export type SortOption = 'dateAdded' | 'rating' | 'ratingLow' | 'year' | 'title';

export type DiscoverSortOption = 'popular' | 'rating' | 'newest' | 'title';

export interface MovieReminder {
  id: string;
  userId: string;
  movieId: string;
  mediaType?: MediaType;
  movieTitle: string;
  remindAt: number;
  sent: boolean;
  createdAt: number;
}

export interface MovieReview {
  id: string;
  movieId: string;
  mediaType?: MediaType;
  userId: string;
  userName: string;
  userEmail: string;
  userPhotoURL?: string;
  rating: number;
  comment: string;
  createdAt: number;
}

export type PosterArtworkVariant =
  | 'inception'
  | 'dark-knight'
  | 'whiplash'
  | 'ex-machina'
  | 'past-lives'
  | 'her'
  | 'godfather'
  | 'no-country'
  | 'spirited-away';

export interface WatchProvider {
  id: number;
  name: string;
  logoUrl?: string;
  directUrl: string;
}

export interface WatchProvidersData {
  region: string;
  isFallbackRegion?: boolean;
  link?: string;
  flatrate: WatchProvider[];
  rent: WatchProvider[];
  buy: WatchProvider[];
}

export interface Movie {
  id: string;
  tmdbId?: number;
  mediaType?: MediaType;
  source?: 'tmdb' | 'local';
  title: string;
  tagline: string;
  year: number;
  rating: number;
  votes: string;
  runtime: string;
  runtimeMinutes: number;
  seasonsCount?: number;
  episodesCount?: number;
  genres: string[];
  director: string;
  cast: string[];
  synopsis: string;
  certification: string;
  language: string;
  posterUrl?: string;
  posterFocus?: string;
  backdropUrl?: string;
  posterVariant?: PosterArtworkVariant;
  accentColor: string;
  trailerDuration: string;
  trailerPreviewText: string;
  trailerKey?: string;
  watchProviders?: WatchProvidersData | null;
  isSpotlight?: boolean;
}

export interface ListEntry {
  movieId: string;
  mediaType?: MediaType;
  addedAt: number;
  movie?: Movie;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  initials: string;
  photoURL?: string;
  provider: 'google';
}

export interface ToastMessage {
  id: string;
  title: string;
  subtitle?: string;
  tone: 'neutral' | 'success' | 'info';
}
