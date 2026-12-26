import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  TMDB_GENRES,
  fetchTrendingMovies,
  discoverMoviesByGenre,
  searchMoviesLive,
  fetchMediaDetails,
  filterMovies,
  MOCK_MOVIES,
} from './services/movieApi';
import {
  subscribeToAuthState,
  readCachedActiveUser,
  readCachedUserLists,
  readCachedUserReminders,
  readCachedUserSearchHistory,
  signInWithGoogle,
  signOutUser,
  formatAuthError,
  ensureUserProfile,
  markWelcomeSeen,
  requestPushNotificationPermission,
  disablePushNotifications,
  showBrowserNotification,
  subscribeToUserLists,
  upsertUserListItem,
  removeUserListItem,
  subscribeToUserReminders,
  saveMovieReminder,
  deleteMovieReminder,
  markReminderSent,
  loadUserSearchHistory,
  saveUserSearchHistory,
} from './services/firebaseConfig';
import { getMediaType, shareMovieLink } from './utils/shareMovie';
import type {
  DiscoverSortOption,
  ListEntry,
  MediaFilter,
  Movie,
  MovieReminder,
  TabId,
  ToastMessage,
  UserProfile,
} from './types/movie';
import { Navbar } from './components/Navbar';
import { HeroSpotlight } from './components/HeroSpotlight';
import { SearchBar } from './components/SearchBar';
import { MovieCard } from './components/MovieCard';
import { MovieModal } from './components/MovieModal';
import { SignInModal } from './components/SignInModal';
import { WelcomeModal } from './components/WelcomeModal';
import { ReminderModal } from './components/ReminderModal';
import { ListView } from './components/ListView';
import { ToastContainer } from './components/ToastContainer';

type PendingAction =
  | { type: 'watchlist'; movie: Movie }
  | { type: 'watched'; movie: Movie }
  | { type: 'reminder'; movie: Movie }
  | null;

const GENRE_NAMES = TMDB_GENRES.map((g) => g.name);
const ACTIVE_TAB_KEY = 'cinevault.ui.activeTab';
const HOME_UI_KEY = 'cinevault.ui.home';
const VALID_TABS = new Set<TabId>(['home', 'watchlist', 'watched']);
const VALID_MEDIA_FILTERS = new Set<MediaFilter>(['all', 'movie', 'tv']);
const VALID_DISCOVER_SORTS = new Set<DiscoverSortOption>(['popular', 'rating', 'newest', 'title']);

function readInitialTab(): TabId {
  if (typeof window === 'undefined') return 'home';
  const hash = window.location.hash.replace(/^#/, '').toLowerCase();
  if (VALID_TABS.has(hash as TabId)) {
    return hash as TabId;
  }
  try {
    const stored = window.sessionStorage.getItem(ACTIVE_TAB_KEY);
    if (stored && VALID_TABS.has(stored as TabId)) {
      return stored as TabId;
    }
  } catch {
    // Ignore storage errors
  }
  return 'home';
}

function readInitialHomeUi() {
  const defaults = {
    query: '',
    selectedGenre: 'All',
    mediaFilter: 'all' as MediaFilter,
    discoverSort: 'popular' as DiscoverSortOption,
  };
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.sessionStorage.getItem(HOME_UI_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    return {
      query: typeof parsed.query === 'string' ? parsed.query : '',
      selectedGenre:
        typeof parsed.selectedGenre === 'string' && GENRE_NAMES.includes(parsed.selectedGenre)
          ? parsed.selectedGenre
          : 'All',
      mediaFilter: VALID_MEDIA_FILTERS.has(parsed.mediaFilter)
        ? (parsed.mediaFilter as MediaFilter)
        : ('all' as MediaFilter),
      discoverSort: VALID_DISCOVER_SORTS.has(parsed.discoverSort)
        ? (parsed.discoverSort as DiscoverSortOption)
        : ('popular' as DiscoverSortOption),
    };
  } catch {
    return defaults;
  }
}

function syncTabLocation(tab: TabId) {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(ACTIVE_TAB_KEY, tab);
  } catch {
    // Ignore storage errors
  }
  const nextHash = tab === 'home' ? '' : `#${tab}`;
  const currentHash = window.location.hash;
  if (currentHash !== nextHash && !currentHash.startsWith('#movie=')) {
    const nextUrl = `${window.location.pathname}${window.location.search}${nextHash}`;
    window.history.replaceState(null, '', nextUrl);
  }
}

export default function App() {
  const initialHomeUi = useMemo(() => readInitialHomeUi(), []);
  const initialCachedUser = useMemo(() => readCachedActiveUser() as UserProfile | null, []);
  const initialCachedLists = useMemo(
    () => (initialCachedUser?.uid ? readCachedUserLists(initialCachedUser.uid) : { watchlist: [], watched: [] }),
    [initialCachedUser]
  );

  const [catalogMovies, setCatalogMovies] = useState<Movie[]>(MOCK_MOVIES as Movie[]);
  const [spotlightMovies, setSpotlightMovies] = useState<Movie[]>(
    () => (MOCK_MOVIES as Movie[]).filter((m) => m.isSpotlight)
  );
  const [tmdbConfigured, setTmdbConfigured] = useState<boolean>(true);
  const [liveSearchResults, setLiveSearchResults] = useState<Movie[] | null>(null);
  const [liveTotalResults, setLiveTotalResults] = useState<number>(0);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<TabId>(() => readInitialTab());
  const [spotlightIndex, setSpotlightIndex] = useState(0);
  const [query, setQuery] = useState<string>(initialHomeUi.query);
  const [selectedGenre, setSelectedGenre] = useState<string>(initialHomeUi.selectedGenre);
  const [mediaFilter, setMediaFilter] = useState<MediaFilter>(initialHomeUi.mediaFilter);
  const [discoverSort, setDiscoverSort] = useState<DiscoverSortOption>(initialHomeUi.discoverSort);

  // Strictly isolated per-user state — hydrates only the matching cached session on refresh
  // and always starts at 0 items for brand-new accounts.
  const [user, setUser] = useState<UserProfile | null>(initialCachedUser);
  const [authReady, setAuthReady] = useState(false);
  const [listsReady, setListsReady] = useState(false);
  const [watchlist, setWatchlist] = useState<ListEntry[]>(initialCachedLists.watchlist as ListEntry[]);
  const [watched, setWatched] = useState<ListEntry[]>(initialCachedLists.watched as ListEntry[]);
  const [reminders, setReminders] = useState<MovieReminder[]>(() =>
    initialCachedUser?.uid ? (readCachedUserReminders(initialCachedUser.uid) as MovieReminder[]) : []
  );
  const [searchHistory, setSearchHistory] = useState<string[]>(() =>
    initialCachedUser?.uid ? (readCachedUserSearchHistory(initialCachedUser.uid) as string[]) : []
  );
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const [detailCache, setDetailCache] = useState<Record<string, Movie>>({});

  const [selectedMovie, setSelectedMovie] = useState<Movie | null>(null);
  const [reminderMovie, setReminderMovie] = useState<Movie | null>(null);
  const [loadingMovieDetails, setLoadingMovieDetails] = useState(false);
  const [signInOpen, setSignInOpen] = useState(false);
  const [welcomeOpen, setWelcomeOpen] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const activeUidRef = useRef<string | null>(initialCachedUser?.uid || null);
  const pendingActionRef = useRef<PendingAction>(null);
  const deepLinkHandledRef = useRef(false);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const discoverSectionRef = useRef<HTMLElement | null>(null);

  const pushToast = useCallback((title: string, subtitle?: string, tone: ToastMessage['tone'] = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-2), { id, title, subtitle, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Load trending movies & web series whenever mediaFilter returns to default browse
  useEffect(() => {
    if (query.trim() || selectedGenre !== 'All' || discoverSort !== 'popular') return;

    let active = true;
    setIsSearching(true);
    fetchTrendingMovies(mediaFilter).then((result) => {
      if (!active) return;
      setIsSearching(false);
      setTmdbConfigured(result.configured);
      setCatalogMovies(result.movies as Movie[]);
      if (result.spotlights && result.spotlights.length > 0 && mediaFilter === 'all') {
        setSpotlightMovies(result.spotlights as Movie[]);
        setSpotlightIndex(0);
      }
    });
    return () => {
      active = false;
    };
  }, [mediaFilter, query, selectedGenre, discoverSort]);

  // Live TMDB discover when genre, sort, or mediaFilter changes (without active search text)
  useEffect(() => {
    if (query.trim()) return;
    if (selectedGenre === 'All' && discoverSort === 'popular') return;

    let active = true;
    setIsSearching(true);
    discoverMoviesByGenre(selectedGenre, discoverSort, mediaFilter).then((res) => {
      if (!active) return;
      setIsSearching(false);
      setTmdbConfigured(res.configured);
      if (res.configured) {
        setCatalogMovies(res.results as Movie[]);
      }
    });
    return () => {
      active = false;
    };
  }, [selectedGenre, discoverSort, mediaFilter, query]);

  // Persist active tab to URL hash / sessionStorage and sync on back/forward
  useEffect(() => {
    syncTabLocation(activeTab);
  }, [activeTab]);

  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.replace(/^#/, '').toLowerCase();
      if (VALID_TABS.has(hash as TabId)) {
        setActiveTab(hash as TabId);
      } else if (!hash) {
        setActiveTab('home');
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  // Persist Home browse/search filter state across refreshes
  useEffect(() => {
    try {
      window.sessionStorage.setItem(
        HOME_UI_KEY,
        JSON.stringify({ query, selectedGenre, mediaFilter, discoverSort })
      );
    } catch {
      // Ignore storage errors
    }
  }, [query, selectedGenre, mediaFilter, discoverSort]);

  // Strict user-specific auth listener, Firestore lists, reminders, and first-time welcome modal
  useEffect(() => {
    let unsubscribeLists: (() => void) | null = null;
    let unsubscribeReminders: (() => void) | null = null;

    const unsubscribeAuth = subscribeToAuthState(async (firebaseUser: UserProfile | null) => {
      if (unsubscribeLists) {
        unsubscribeLists();
        unsubscribeLists = null;
      }
      if (unsubscribeReminders) {
        unsubscribeReminders();
        unsubscribeReminders = null;
      }

      setAuthReady(true);

      if (!firebaseUser) {
        activeUidRef.current = null;
        setUser(null);
        setWatchlist([]);
        setWatched([]);
        setReminders([]);
        setSearchHistory([]);
        setNotificationsEnabled(false);
        setListsReady(true);
        setWelcomeOpen(false);
        return;
      }

      const isSameUser = activeUidRef.current === firebaseUser.uid;
      activeUidRef.current = firebaseUser.uid;
      setUser(firebaseUser);

      // Preserve the current user's cached lists seamlessly on refresh (no flash to 0),
      // and strictly swap to only the new user's lists when switching accounts.
      if (!isSameUser) {
        const cachedLists = readCachedUserLists(firebaseUser.uid);
        setWatchlist(cachedLists.watchlist as ListEntry[]);
        setWatched(cachedLists.watched as ListEntry[]);
        setReminders(readCachedUserReminders(firebaseUser.uid) as MovieReminder[]);
        setSearchHistory(readCachedUserSearchHistory(firebaseUser.uid) as string[]);
        setNotificationsEnabled(false);
      }

      setListsReady(false);

      // Profile check for first-time login Welcome popup (`hasSeenWelcome`)
      ensureUserProfile(firebaseUser).then((profile) => {
        if (activeUidRef.current !== firebaseUser.uid) return;
        setNotificationsEnabled(Boolean(profile.notificationsEnabled));
        if (!profile.hasSeenWelcome) {
          setWelcomeOpen(true);
        }
      });

      unsubscribeLists = subscribeToUserLists(
        firebaseUser.uid,
        (items: ListEntry[]) => {
          if (activeUidRef.current === firebaseUser.uid) setWatchlist(items);
        },
        (items: ListEntry[]) => {
          if (activeUidRef.current === firebaseUser.uid) setWatched(items);
        },
        () => {},
        () => {
          if (activeUidRef.current === firebaseUser.uid) setListsReady(true);
        }
      );

      unsubscribeReminders = subscribeToUserReminders(
        firebaseUser.uid,
        (items: MovieReminder[]) => {
          if (activeUidRef.current === firebaseUser.uid) setReminders(items);
        }
      );

      const history = await loadUserSearchHistory(firebaseUser.uid);
      if (activeUidRef.current === firebaseUser.uid) {
        setSearchHistory(history as string[]);
      }
    });

    return () => {
      if (unsubscribeLists) unsubscribeLists();
      if (unsubscribeReminders) unsubscribeReminders();
      unsubscribeAuth();
    };
  }, []);

  // Foreground watcher for due custom "Notify Me" reminders
  useEffect(() => {
    if (!user || reminders.length === 0) return;

    const checkDue = () => {
      const now = Date.now();
      reminders.forEach((rem) => {
        if (!rem.sent && rem.remindAt <= now) {
          markReminderSent(user.uid, rem.id);
          const safeType = rem.mediaType === 'tv' ? 'tv' : 'movie';
          const label = safeType === 'tv' ? 'Series' : 'Movie';
          const title = `${label} reminder: ${rem.movieTitle}`;
          const body = `Time to watch ${rem.movieTitle} on Cine Vault!`;
          pushToast(title, 'Scheduled reminder triggered', 'info');
          showBrowserNotification(title, body, rem.movieId, safeType);
        }
      });
    };

    checkDue();
    const timer = window.setInterval(checkDue, 30_000);
    return () => window.clearInterval(timer);
  }, [user, reminders, pushToast]);

  // Debounced live TMDB search
  useEffect(() => {
    const clean = query.trim();
    if (!clean) {
      setLiveSearchResults(null);
      setLiveTotalResults(0);
      setSearchError(null);
      setIsSearching(false);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setIsSearching(true);
      setSearchError(null);
      try {
        const res = await searchMoviesLive(clean, controller.signal, mediaFilter);
        setTmdbConfigured(res.configured);
        if (res.configured) {
          setLiveSearchResults(res.results as Movie[]);
          setLiveTotalResults(res.totalResults || res.results.length);
          if (res.error) setSearchError(res.error);
        } else {
          setLiveSearchResults(null);
          setLiveTotalResults(0);
        }
      } catch (err) {
        if ((err as Error)?.name !== 'AbortError') {
          setSearchError('Search failed. Showing local catalog.');
          setLiveSearchResults(null);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsSearching(false);
        }
      }
    }, 320);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, mediaFilter]);

  // Subtle automatic spotlight rotation on Home
  useEffect(() => {
    if (activeTab !== 'home' || spotlightMovies.length < 2 || selectedMovie || signInOpen || welcomeOpen || reminderMovie) {
      return;
    }
    const timer = window.setInterval(() => {
      setSpotlightIndex((prev) => (prev + 1) % spotlightMovies.length);
    }, 9000);
    return () => window.clearInterval(timer);
  }, [activeTab, spotlightMovies.length, selectedMovie, signInOpen, welcomeOpen, reminderMovie]);

  // Hydrate full TMDB details (director, cast, runtime, YouTube trailer, IN watch providers)
  const handleOpenMovie = useCallback(
    async (movie: Movie) => {
      const cached = detailCache[movie.id];
      const initial = cached || movie;
      setSelectedMovie(initial);

      const needsHydration =
        movie.source === 'tmdb' &&
        Boolean(movie.tmdbId) &&
        (!initial.cast?.length || initial.watchProviders === undefined);

      if (needsHydration && movie.tmdbId) {
        setLoadingMovieDetails(true);
        const hydrated = (await fetchMediaDetails(movie.tmdbId, getMediaType(movie))) as Movie | null;
        setLoadingMovieDetails(false);
        if (hydrated) {
          setDetailCache((prev) => ({ ...prev, [hydrated.id]: hydrated }));
          setSelectedMovie((curr) => (curr && curr.id === hydrated.id ? hydrated : curr));
        }
      } else {
        setLoadingMovieDetails(false);
      }
    },
    [detailCache]
  );

  // Deep-link support (`?type=tv&id=TMDB_ID`, `?type=movie&id=TMDB_ID`, legacy `?movie=...` / `#movie=...`)
  useEffect(() => {
    if (deepLinkHandledRef.current) return;
    const params = new URLSearchParams(window.location.search);
    const typeParam = params.get('type');
    const rawType: 'movie' | 'tv' = typeParam === 'tv' ? 'tv' : 'movie';
    let rawId = params.get('id') || params.get('movie');
    if (!rawId && window.location.hash.startsWith('#movie=')) {
      rawId = window.location.hash.slice(7);
    }
    if (!rawId || !/^[A-Za-z0-9_-]{1,80}$/.test(rawId)) return;

    deepLinkHandledRef.current = true;

    const curated = (MOCK_MOVIES as Movie[]).find(
      (m) => m.id === rawId || (m.tmdbId && String(m.tmdbId) === rawId && getMediaType(m) === rawType)
    );
    if (curated) {
      handleOpenMovie(curated);
      return;
    }

    if (/^\d{1,12}$/.test(rawId)) {
      setLoadingMovieDetails(true);
      fetchMediaDetails(rawId, rawType).then((hydrated) => {
        setLoadingMovieDetails(false);
        if (hydrated) {
          const mediaObj = hydrated as Movie;
          setDetailCache((prev) => ({ ...prev, [mediaObj.id]: mediaObj }));
          setSelectedMovie(mediaObj);
        }
      });
    }
  }, [handleOpenMovie]);

  const filteredMovies = useMemo(() => {
    const list =
      liveSearchResults !== null
        ? liveSearchResults.filter((movie) => {
            const matchesMedia = mediaFilter === 'all' || getMediaType(movie) === mediaFilter;
            const matchesGenre = selectedGenre === 'All' || movie.genres.includes(selectedGenre);
            return matchesMedia && matchesGenre;
          })
        : (filterMovies(catalogMovies, query, selectedGenre, mediaFilter) as Movie[]);

    return [...list].sort((a, b) => {
      switch (discoverSort) {
        case 'rating':
          return b.rating - a.rating;
        case 'newest':
          return b.year - a.year;
        case 'title':
          return a.title.localeCompare(b.title);
        case 'popular':
        default:
          return 0;
      }
    });
  }, [liveSearchResults, catalogMovies, query, selectedGenre, mediaFilter, discoverSort]);

  const allKnownMovies = useMemo(() => {
    const map = new Map<string, Movie>();
    (MOCK_MOVIES as Movie[]).forEach((m) => map.set(m.id, m));
    catalogMovies.forEach((m) => map.set(m.id, m));
    if (liveSearchResults) {
      liveSearchResults.forEach((m) => map.set(m.id, m));
    }
    watchlist.forEach((entry) => {
      if (entry.movie) map.set(entry.movieId, entry.movie);
    });
    watched.forEach((entry) => {
      if (entry.movie) map.set(entry.movieId, entry.movie);
    });
    Object.values(detailCache).forEach((m) => map.set(m.id, m));
    return Array.from(map.values());
  }, [catalogMovies, liveSearchResults, watchlist, watched, detailCache]);

  const watchlistIds = useMemo(() => new Set(watchlist.map((e) => e.movieId)), [watchlist]);
  const watchedIds = useMemo(() => new Set(watched.map((e) => e.movieId)), [watched]);

  const remindersByKey = useMemo(() => {
    const map: Record<string, MovieReminder> = {};
    reminders.forEach((rem) => {
      const type = rem.mediaType === 'tv' ? 'tv' : 'movie';
      map[`${type}:${rem.movieId}`] = rem;
      if (/^\d+$/.test(rem.movieId)) {
        map[type === 'tv' ? `${type}:tmdb-tv-${rem.movieId}` : `${type}:tmdb-${rem.movieId}`] = rem;
      }
    });
    return map;
  }, [reminders]);

  const isInWatchlist = useCallback((id: string) => watchlistIds.has(id), [watchlistIds]);
  const isWatched = useCallback((id: string) => watchedIds.has(id), [watchedIds]);

  const performToggleWatchlist = useCallback(
    async (activeUid: string, movie: Movie, currentlyInWatchlist: boolean) => {
      const snapshot = detailCache[movie.id] || movie;
      if (currentlyInWatchlist) {
        setWatchlist((prev) => prev.filter((e) => e.movieId !== movie.id));
        await removeUserListItem(activeUid, 'watchlist', movie.id);
        pushToast('Removed from Watchlist', movie.title, 'info');
      } else {
        const addedAt = Date.now();
        setWatched((prev) => prev.filter((e) => e.movieId !== movie.id));
        setWatchlist((prev) => [{ movieId: movie.id, addedAt, movie: snapshot }, ...prev]);
        await removeUserListItem(activeUid, 'watched', movie.id);
        await upsertUserListItem(activeUid, 'watchlist', snapshot, addedAt);
        pushToast('Added to Watchlist', movie.title, 'success');
      }
    },
    [detailCache, pushToast]
  );

  const performToggleWatched = useCallback(
    async (activeUid: string, movie: Movie, currentlyWatched: boolean) => {
      const snapshot = detailCache[movie.id] || movie;
      if (currentlyWatched) {
        setWatched((prev) => prev.filter((e) => e.movieId !== movie.id));
        await removeUserListItem(activeUid, 'watched', movie.id);
        pushToast('Removed from Watched', movie.title, 'info');
      } else {
        const addedAt = Date.now();
        setWatchlist((prev) => prev.filter((e) => e.movieId !== movie.id));
        setWatched((prev) => [{ movieId: movie.id, addedAt, movie: snapshot }, ...prev]);
        await removeUserListItem(activeUid, 'watchlist', movie.id);
        await upsertUserListItem(activeUid, 'watched', snapshot, addedAt);
        pushToast('Moved to Watched', movie.title, 'success');
      }
    },
    [detailCache, pushToast]
  );

  const handleToggleWatchlist = useCallback(
    (movie: Movie) => {
      if (!user) {
        pendingActionRef.current = { type: 'watchlist', movie };
        setAuthError(null);
        setSignInOpen(true);
        pushToast('Sign in required', 'Sign in with Google to save movies to your Watchlist', 'info');
        return;
      }
      performToggleWatchlist(user.uid, movie, watchlistIds.has(movie.id));
    },
    [user, watchlistIds, performToggleWatchlist, pushToast]
  );

  const handleMarkWatched = useCallback(
    (movie: Movie) => {
      if (!user) {
        pendingActionRef.current = { type: 'watched', movie };
        setAuthError(null);
        setSignInOpen(true);
        pushToast('Sign in required', 'Sign in with Google to track watched movies', 'info');
        return;
      }
      performToggleWatched(user.uid, movie, watchedIds.has(movie.id));
    },
    [user, watchedIds, performToggleWatched, pushToast]
  );

  const handleOpenReminder = useCallback(
    (movie: Movie) => {
      if (!user) {
        pendingActionRef.current = { type: 'reminder', movie };
        setAuthError(null);
        setSignInOpen(true);
        pushToast('Sign in required', 'Sign in to schedule movie reminders', 'info');
        return;
      }
      setReminderMovie(movie);
    },
    [user, pushToast]
  );

  const handleSaveReminder = useCallback(
    async (movie: Movie, remindAtMs: number) => {
      if (!user) return;

      // Prompt push permission cleanly if not granted yet
      if (!notificationsEnabled) {
        const perm = await requestPushNotificationPermission(user.uid);
        if (perm.granted) {
          setNotificationsEnabled(true);
        }
      }

      const targetId = movie.tmdbId ? String(movie.tmdbId) : movie.id;
      const saved = (await saveMovieReminder(
        user.uid,
        targetId,
        movie.title,
        remindAtMs,
        getMediaType(movie)
      )) as MovieReminder | null;

      if (saved) {
        setReminders((prev) => [
          ...prev.filter((r) => r.id !== saved.id),
          saved,
        ]);
      }

      setReminderMovie(null);
      pushToast(
        'Reminder scheduled',
        `${movie.title} · ${new Date(remindAtMs).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}`,
        'success'
      );
    },
    [user, notificationsEnabled, pushToast]
  );

  const handleDeleteReminder = useCallback(
    async (reminderId: string) => {
      if (!user) return;
      setReminders((prev) => prev.filter((r) => r.id !== reminderId));
      await deleteMovieReminder(user.uid, reminderId);
      setReminderMovie(null);
      pushToast('Reminder removed', undefined, 'info');
    },
    [user, pushToast]
  );

  const handleToggleNotifications = useCallback(async () => {
    if (!user) {
      setAuthError(null);
      setSignInOpen(true);
      return;
    }

    if (notificationsEnabled) {
      await disablePushNotifications(user.uid);
      setNotificationsEnabled(false);
      pushToast('Push alerts paused', 'You can re-enable them anytime', 'info');
      return;
    }

    const res = await requestPushNotificationPermission(user.uid);
    if (res.granted) {
      setNotificationsEnabled(true);
      pushToast(
        'Notifications enabled',
        'You will receive custom movie & weekend watchlist reminders',
        'success'
      );
    } else if (res.status === 'unsupported') {
      pushToast('Notifications unavailable', 'This browser does not support Web Push', 'info');
    } else {
      pushToast('Permission blocked', 'Allow notifications in browser settings to receive alerts', 'info');
    }
  }, [user, notificationsEnabled, pushToast]);

  const handleShareMovie = useCallback(
    async (movie: Movie) => {
      const outcome = await shareMovieLink(movie);
      if (outcome === 'copied') {
        pushToast('Link copied!', `Share ${movie.title} with friends`, 'success');
      } else if (outcome === 'shared') {
        pushToast('Shared', movie.title, 'success');
      } else if (outcome === 'failed') {
        pushToast('Could not copy link', 'Please copy the URL from your address bar', 'info');
      }
    },
    [pushToast]
  );

  const handleMoveToWatchlist = useCallback(
    async (movie: Movie) => {
      if (!user) return;
      const snapshot = detailCache[movie.id] || movie;
      const addedAt = Date.now();
      setWatched((prev) => prev.filter((e) => e.movieId !== movie.id));
      setWatchlist((prev) => [
        { movieId: movie.id, addedAt, movie: snapshot },
        ...prev.filter((e) => e.movieId !== movie.id),
      ]);
      await removeUserListItem(user.uid, 'watched', movie.id);
      await upsertUserListItem(user.uid, 'watchlist', snapshot, addedAt);
      pushToast('Moved to Watchlist', movie.title, 'success');
    },
    [user, detailCache, pushToast]
  );

  const handleRemoveFromWatchlist = useCallback(
    async (movie: Movie) => {
      if (!user) return;
      setWatchlist((prev) => prev.filter((e) => e.movieId !== movie.id));
      await removeUserListItem(user.uid, 'watchlist', movie.id);
      pushToast('Removed from Watchlist', movie.title, 'info');
    },
    [user, pushToast]
  );

  const handleRemoveFromWatched = useCallback(
    async (movie: Movie) => {
      if (!user) return;
      setWatched((prev) => prev.filter((e) => e.movieId !== movie.id));
      await removeUserListItem(user.uid, 'watched', movie.id);
      pushToast('Removed from Watched', movie.title, 'info');
    },
    [user, pushToast]
  );

  const handleCommitSearch = useCallback(
    (term: string) => {
      const clean = term.trim();
      if (!clean) return;
      setSearchHistory((prev) => {
        const deduped = prev.filter((item) => item.toLowerCase() !== clean.toLowerCase());
        const next = [clean, ...deduped].slice(0, 6);
        if (user) {
          saveUserSearchHistory(user.uid, next);
        }
        return next;
      });
    },
    [user]
  );

  const handleRemoveHistoryItem = useCallback(
    (term: string) => {
      setSearchHistory((prev) => {
        const next = prev.filter((item) => item !== term);
        if (user) saveUserSearchHistory(user.uid, next);
        return next;
      });
    },
    [user]
  );

  const handleClearHistory = useCallback(() => {
    setSearchHistory([]);
    if (user) saveUserSearchHistory(user.uid, []);
  }, [user]);

  const handleSearchTrigger = useCallback(() => {
    if (activeTab !== 'home') {
      setActiveTab('home');
      window.setTimeout(() => {
        discoverSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        searchInputRef.current?.focus();
      }, 120);
    } else {
      discoverSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      window.setTimeout(() => searchInputRef.current?.focus(), 220);
    }
  }, [activeTab]);

  const handleConfirmSignIn = useCallback(async () => {
    setAuthError(null);
    setAuthLoading(true);
    try {
      const signedIn = (await signInWithGoogle()) as UserProfile;
      setUser(signedIn);
      setSignInOpen(false);
      pushToast(`Welcome, ${signedIn.displayName.split(' ')[0]}`, 'Signed in with Google', 'success');

      const pending = pendingActionRef.current;
      pendingActionRef.current = null;
      if (pending) {
        if (pending.type === 'watchlist') {
          await performToggleWatchlist(signedIn.uid, pending.movie, false);
        } else if (pending.type === 'watched') {
          await performToggleWatched(signedIn.uid, pending.movie, false);
        } else if (pending.type === 'reminder') {
          setReminderMovie(pending.movie);
        }
      }
    } catch (error) {
      setAuthError(formatAuthError(error));
    } finally {
      setAuthLoading(false);
    }
  }, [pushToast, performToggleWatchlist, performToggleWatched]);

  const handleDismissWelcome = useCallback(async () => {
    setWelcomeOpen(false);
    if (user?.uid) {
      await markWelcomeSeen(user.uid);
    }
  }, [user]);

  const handleSignOut = useCallback(async () => {
    try {
      pendingActionRef.current = null;
      activeUidRef.current = null;
      await signOutUser();
      setUser(null);
      setWatchlist([]);
      setWatched([]);
      setReminders([]);
      setSearchHistory([]);
      setWelcomeOpen(false);
      setListsReady(true);
      setActiveTab('home');
      try {
        window.sessionStorage.removeItem(ACTIVE_TAB_KEY);
      } catch {
        // Ignore storage errors
      }
      window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
      pushToast('Signed out', 'Your account data is kept private', 'info');
    } catch {
      pushToast('Could not sign out', 'Please try again', 'info');
    }
  }, [pushToast]);

  const handleTabChange = useCallback((tab: TabId) => {
    setActiveTab(tab);
    syncTabLocation(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const searchStatusLabel = useMemo(() => {
    if (isSearching) return 'Loading...';
    if (liveSearchResults !== null) {
      return `${filteredMovies.length} shown${liveTotalResults > filteredMovies.length ? ` of ${liveTotalResults.toLocaleString()}` : ''} TMDB results`;
    }
    const noun =
      mediaFilter === 'movie'
        ? filteredMovies.length === 1 ? 'movie' : 'movies'
        : mediaFilter === 'tv'
          ? 'web series'
          : filteredMovies.length === 1 ? 'title' : 'titles';
    return `${filteredMovies.length} ${noun} available`;
  }, [isSearching, liveSearchResults, liveTotalResults, filteredMovies.length, mediaFilter]);

  const getReminderForMovie = useCallback(
    (movie: Movie | null): MovieReminder | null => {
      if (!movie) return null;
      const type = getMediaType(movie);
      return (
        remindersByKey[`${type}:${movie.id}`] ||
        (movie.tmdbId ? remindersByKey[`${type}:${movie.tmdbId}`] : null) ||
        null
      );
    },
    [remindersByKey]
  );

  return (
    <div className="relative min-h-screen bg-[#050505] text-zinc-100 overflow-x-clip">
      {/* Subtle Ambient Radial Glow Accents */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden -z-0" aria-hidden="true">
        <div className="absolute -top-40 -left-32 w-[520px] h-[520px] rounded-full bg-blue-600/[0.08] blur-[140px]" />
        <div className="absolute top-[38%] -right-44 w-[560px] h-[560px] rounded-full bg-violet-700/[0.08] blur-[160px]" />
        <div className="absolute -bottom-48 left-1/3 w-[520px] h-[520px] rounded-full bg-amber-600/[0.06] blur-[160px]" />
      </div>

      <Navbar
        activeTab={activeTab}
        onTabChange={handleTabChange}
        watchlistCount={watchlist.length}
        watchedCount={watched.length}
        user={user}
        onOpenSignIn={() => {
          pendingActionRef.current = null;
          setAuthError(null);
          setSignInOpen(true);
        }}
        onSignOut={handleSignOut}
        onSearchTrigger={handleSearchTrigger}
      />

      <main className="relative z-10">
        {activeTab === 'home' && (
          <>
            <HeroSpotlight
              movies={spotlightMovies}
              activeIndex={spotlightIndex}
              onSelectIndex={setSpotlightIndex}
              isInWatchlist={isInWatchlist}
              isWatched={isWatched}
              onToggleWatchlist={handleToggleWatchlist}
              onViewDetails={handleOpenMovie}
            />

            <section
              ref={discoverSectionRef}
              className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-10 pb-28 md:pb-24 scroll-mt-24"
            >
              <div className="mb-6 sm:mb-8">
                <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 mb-4 sm:mb-5">
                  <h2 className="font-display text-xl sm:text-3xl font-semibold tracking-tight text-white">
                    {liveSearchResults !== null
                      ? `Results for “${query.trim()}”`
                      : selectedGenre !== 'All'
                        ? `${selectedGenre} ${mediaFilter === 'tv' ? 'Web Series' : mediaFilter === 'movie' ? 'Movies' : 'Titles'}`
                        : mediaFilter === 'tv'
                          ? 'Trending Web Series'
                          : mediaFilter === 'movie'
                            ? 'Trending Movies'
                            : 'Discover Cinema & Series'}
                  </h2>
                  {!tmdbConfigured && (
                    <span className="text-xs text-amber-300/90">
                      Add <code className="font-mono text-amber-200">VITE_TMDB_READ_TOKEN</code> in your environment variables for live TMDB search & OTT providers.
                    </span>
                  )}
                  {searchError && (
                    <span className="text-xs text-rose-300">{searchError}</span>
                  )}
                </div>

                <SearchBar
                  inputRef={searchInputRef}
                  query={query}
                  onQueryChange={setQuery}
                  onCommitSearch={handleCommitSearch}
                  searchHistory={searchHistory}
                  onRemoveHistoryItem={handleRemoveHistoryItem}
                  onClearHistory={handleClearHistory}
                  genres={GENRE_NAMES}
                  selectedGenre={selectedGenre}
                  onGenreChange={setSelectedGenre}
                  mediaFilter={mediaFilter}
                  onMediaFilterChange={setMediaFilter}
                  sortBy={discoverSort}
                  onSortChange={setDiscoverSort}
                  resultCount={filteredMovies.length}
                  isSearching={isSearching}
                  statusLabel={searchStatusLabel}
                />
              </div>

              {filteredMovies.length === 0 ? (
                <div className="rounded-3xl glass-surface py-16 sm:py-20 px-6 text-center">
                  <p className="font-display text-lg font-medium text-white">
                    {isSearching ? 'Searching TMDB catalog...' : 'No matching titles found'}
                  </p>
                  <p className="mt-1.5 text-sm text-zinc-400">
                    Try switching between All, Movies, and Web Series or adjusting your search.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('');
                      setSelectedGenre('All');
                      setMediaFilter('all');
                      setDiscoverSort('popular');
                    }}
                    className="mt-6 px-5 py-2.5 rounded-full glass-button text-xs font-medium text-white cursor-pointer"
                  >
                    Reset filters
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-5 animate-fade-up">
                  {filteredMovies.map((movie) => (
                    <MovieCard
                      key={movie.id}
                      movie={movie}
                      variant="discover"
                      isInWatchlist={isInWatchlist(movie.id)}
                      isWatched={isWatched(movie.id)}
                      onOpenDetails={handleOpenMovie}
                      onToggleWatchlist={handleToggleWatchlist}
                      onShare={handleShareMovie}
                    />
                  ))}
                </div>
              )}
            </section>
          </>
        )}

        {activeTab === 'watchlist' && (
          <ListView
            mode="watchlist"
            entries={watchlist}
            allMovies={allKnownMovies}
            watchlistCount={watchlist.length}
            watchedCount={watched.length}
            getReminderForMovie={getReminderForMovie}
            notificationsEnabled={notificationsEnabled}
            isLoading={!authReady || (Boolean(user) && !listsReady)}
            isInWatchlist={isInWatchlist}
            isWatched={isWatched}
            onOpenDetails={handleOpenMovie}
            onToggleWatchlist={handleToggleWatchlist}
            onMarkWatched={handleMarkWatched}
            onMoveToWatchlist={handleMoveToWatchlist}
            onRemove={handleRemoveFromWatchlist}
            onNotifyMovie={handleOpenReminder}
            onShareMovie={handleShareMovie}
            onToggleNotifications={handleToggleNotifications}
            onExploreHome={() => handleTabChange('home')}
          />
        )}

        {activeTab === 'watched' && (
          <ListView
            mode="watched"
            entries={watched}
            allMovies={allKnownMovies}
            watchlistCount={watchlist.length}
            watchedCount={watched.length}
            getReminderForMovie={getReminderForMovie}
            notificationsEnabled={notificationsEnabled}
            isLoading={!authReady || (Boolean(user) && !listsReady)}
            isInWatchlist={isInWatchlist}
            isWatched={isWatched}
            onOpenDetails={handleOpenMovie}
            onToggleWatchlist={handleToggleWatchlist}
            onMarkWatched={handleMarkWatched}
            onMoveToWatchlist={handleMoveToWatchlist}
            onRemove={handleRemoveFromWatched}
            onNotifyMovie={handleOpenReminder}
            onShareMovie={handleShareMovie}
            onToggleNotifications={handleToggleNotifications}
            onExploreHome={() => handleTabChange('home')}
          />
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="relative z-10 border-t border-white/[0.07] py-8 px-4 sm:px-6 lg:px-8 pb-24 md:pb-8">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-left text-xs text-zinc-500">
          <span className="font-display font-medium text-zinc-300">Cine Vault</span>
          <span>User-isolated Firestore library · Reminders, Reviews & TMDB Watch Providers</span>
        </div>
      </footer>

      <MovieModal
        movie={selectedMovie}
        user={user}
        loadingDetails={loadingMovieDetails}
        isInWatchlist={selectedMovie ? isInWatchlist(selectedMovie.id) : false}
        isWatched={selectedMovie ? isWatched(selectedMovie.id) : false}
        activeReminder={getReminderForMovie(selectedMovie)}
        onClose={() => setSelectedMovie(null)}
        onToggleWatchlist={handleToggleWatchlist}
        onToggleWatched={handleMarkWatched}
        onOpenReminder={handleOpenReminder}
        onShare={handleShareMovie}
        onRequestSignIn={() => {
          setAuthError(null);
          setSignInOpen(true);
        }}
        onNotify={pushToast}
      />

      <ReminderModal
        movie={reminderMovie}
        existingReminder={getReminderForMovie(reminderMovie)}
        onClose={() => setReminderMovie(null)}
        onSave={handleSaveReminder}
        onDelete={handleDeleteReminder}
      />

      <WelcomeModal
        open={welcomeOpen}
        userName={user?.displayName}
        onDismiss={handleDismissWelcome}
      />

      <SignInModal
        open={signInOpen}
        loading={authLoading}
        error={authError}
        onClose={() => {
          pendingActionRef.current = null;
          setAuthError(null);
          setSignInOpen(false);
        }}
        onConfirmGoogleSignIn={handleConfirmSignIn}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
