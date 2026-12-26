import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const TMDB_BASE_URL = 'https://api.themoviedb.org/3';
const TMDB_IMAGE_BASE = 'https://image.tmdb.org/t/p';

type MediaType = 'movie' | 'tv';
type MediaFilter = 'all' | 'movie' | 'tv';

const GENRE_MAP: Record<number, string> = {
  28: 'Action',
  12: 'Adventure',
  16: 'Animation',
  35: 'Comedy',
  80: 'Crime',
  99: 'Documentary',
  18: 'Drama',
  10751: 'Family',
  14: 'Fantasy',
  36: 'History',
  27: 'Horror',
  10402: 'Music',
  9648: 'Mystery',
  10749: 'Romance',
  878: 'Sci-Fi',
  10770: 'TV Movie',
  53: 'Thriller',
  10752: 'War',
  37: 'Western',
  // TV-specific TMDB genre IDs normalized cleanly to match filter chips
  10759: 'Action',
  10762: 'Family',
  10763: 'Documentary',
  10764: 'Reality',
  10765: 'Sci-Fi',
  10766: 'Drama',
  10767: 'Talk',
  10768: 'Drama',
};

const MOVIE_TO_TV_GENRE: Record<string, string> = {
  '28': '10759', // Action -> Action & Adventure
  '12': '10759', // Adventure -> Action & Adventure
  '878': '10765', // Sci-Fi -> Sci-Fi & Fantasy
  '14': '10765', // Fantasy -> Sci-Fi & Fantasy
  '53': '9648', // Thriller -> Mystery (closest TMDB TV genre)
  '27': '9648', // Horror -> Mystery (closest TMDB TV genre)
  '10752': '10768', // War -> War & Politics
};

const LANGUAGE_MAP: Record<string, string> = {
  en: 'English',
  ko: 'Korean',
  ja: 'Japanese',
  fr: 'French',
  es: 'Spanish',
  hi: 'Hindi',
  ta: 'Tamil',
  te: 'Telugu',
  ml: 'Malayalam',
  kn: 'Kannada',
  de: 'German',
  it: 'Italian',
  zh: 'Chinese',
};

function normalizeMediaFilter(raw: unknown): MediaFilter {
  if (raw === 'movie' || raw === 'tv' || raw === 'all') return raw;
  return 'all';
}

function formatRuntime(minutes?: number | null): { label: string; minutes: number } {
  if (!minutes || !Number.isFinite(minutes) || minutes <= 0) {
    return { label: '—', minutes: 0 };
  }
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return {
    label: h > 0 ? `${h}h ${String(m).padStart(2, '0')}m` : `${m}m`,
    minutes,
  };
}

function formatVotes(count?: number | null): string {
  if (!count || !Number.isFinite(count) || count <= 0) return '0';
  if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1)}M`;
  if (count >= 1_000) return `${Math.round(count / 1_000)}K`;
  return String(count);
}

function buildDirectProviderUrl(providerName: string, title: string, fallbackUrl?: string): string {
  const name = providerName.toLowerCase();
  const q = encodeURIComponent(title);

  if (name.includes('netflix')) return `https://www.netflix.com/search?q=${q}`;
  if (name.includes('amazon') || name.includes('prime video')) {
    return `https://www.primevideo.com/search/ref=atv_nb_sr?phrase=${q}`;
  }
  if (name.includes('hotstar')) return `https://www.hotstar.com/in/explore?search_query=${q}`;
  if (name.includes('disney')) return `https://www.disneyplus.com/search?q=${q}`;
  if (name.includes('apple tv')) return `https://tv.apple.com/search?term=${q}`;
  if (name.includes('youtube')) {
    return `https://www.youtube.com/results?search_query=${encodeURIComponent(`${title} trailer`)}`;
  }
  if (name.includes('google play')) return `https://play.google.com/store/search?q=${q}&c=movies`;
  if (name.includes('zee5')) return `https://www.zee5.com/search?q=${q}`;
  if (name.includes('sonyliv') || name.includes('sony liv')) return `https://www.sonyliv.com/search?searchTerm=${q}`;
  if (name.includes('jiocinema') || name.includes('jio cinema')) return `https://www.jiocinema.com/search/${q}`;
  if (name.includes('mubi')) return `https://mubi.com/en/search/films?query=${q}`;
  if (name.includes('max')) return `https://play.max.com/search/result?q=${q}`;
  if (name.includes('hulu')) return `https://www.hulu.com/search?q=${q}`;
  if (name.includes('paramount')) return `https://www.paramountplus.com/search/?q=${q}`;

  if (fallbackUrl && /^https:\/\//i.test(fallbackUrl)) {
    return fallbackUrl;
  }
  return `https://www.themoviedb.org/search?query=${q}`;
}

function mapProviderList(list: any, title: string, regionLink?: string) {
  if (!Array.isArray(list)) return [];
  const seen = new Set<number>();
  return list
    .filter((item: any) => {
      const id = Number(item?.provider_id);
      if (!Number.isFinite(id) || seen.has(id) || typeof item?.provider_name !== 'string') {
        return false;
      }
      seen.add(id);
      return true;
    })
    .slice(0, 8)
    .map((item: any) => ({
      id: Number(item.provider_id),
      name: item.provider_name,
      logoUrl:
        typeof item.logo_path === 'string' && item.logo_path.startsWith('/')
          ? `${TMDB_IMAGE_BASE}/w92${item.logo_path}`
          : undefined,
      directUrl: buildDirectProviderUrl(item.provider_name, title, regionLink),
    }));
}

function extractWatchProviders(rawWatchProviders: any, title: string) {
  const results = rawWatchProviders?.results;
  if (!results || typeof results !== 'object') return null;

  const candidateRegions = ['IN', 'US', 'GB', 'CA', 'AU', ...Object.keys(results)];
  const checked = new Set<string>();

  for (const code of candidateRegions) {
    if (checked.has(code)) continue;
    checked.add(code);
    const entry = results[code];
    if (!entry || typeof entry !== 'object') continue;

    const rawLink = typeof entry.link === 'string' && /^https:\/\//i.test(entry.link) ? entry.link : undefined;
    const flatrate = mapProviderList(entry.flatrate, title, rawLink);
    const rent = mapProviderList(entry.rent, title, rawLink);
    const buy = mapProviderList(entry.buy, title, rawLink);

    if (flatrate.length > 0 || rent.length > 0 || buy.length > 0) {
      return {
        region: code,
        isFallbackRegion: code !== 'IN',
        link: rawLink,
        flatrate,
        rent,
        buy,
      };
    }
  }

  return null;
}

function mapTmdbSummary(raw: any, explicitType?: MediaType) {
  const mediaType: MediaType =
    explicitType || (raw.media_type === 'tv' || (!raw.title && Boolean(raw.name)) ? 'tv' : 'movie');

  const rawTitle = mediaType === 'tv' ? raw.name || raw.original_name : raw.title || raw.original_title;
  const title = typeof rawTitle === 'string' && rawTitle.trim() ? rawTitle.trim() : 'Untitled';

  const rawDate = mediaType === 'tv' ? raw.first_air_date : raw.release_date;
  const releaseYear =
    typeof rawDate === 'string' && /^\d{4}/.test(rawDate) ? Number(rawDate.slice(0, 4)) : 0;

  const genreNames = Array.isArray(raw.genre_ids)
    ? raw.genre_ids.map((id: number) => GENRE_MAP[id]).filter(Boolean)
    : Array.isArray(raw.genres)
      ? raw.genres.map((g: any) => GENRE_MAP[Number(g.id)] || g.name).filter(Boolean)
      : [];
  const uniqueGenres = Array.from(new Set(genreNames));

  const langCode = typeof raw.original_language === 'string' ? raw.original_language : 'en';
  const posterPath =
    typeof raw.poster_path === 'string' && raw.poster_path.startsWith('/')
      ? `${TMDB_IMAGE_BASE}/w500${raw.poster_path}`
      : undefined;
  const backdropPath =
    typeof raw.backdrop_path === 'string' && raw.backdrop_path.startsWith('/')
      ? `${TMDB_IMAGE_BASE}/w1280${raw.backdrop_path}`
      : posterPath;

  let runtimeLabel = '—';
  let runtimeMinutes = 0;
  let seasonsCount: number | undefined;
  let episodesCount: number | undefined;

  if (mediaType === 'tv') {
    seasonsCount = typeof raw.number_of_seasons === 'number' ? raw.number_of_seasons : undefined;
    episodesCount = typeof raw.number_of_episodes === 'number' ? raw.number_of_episodes : undefined;
    if (seasonsCount && seasonsCount > 0) {
      runtimeLabel = `${seasonsCount} ${seasonsCount === 1 ? 'Season' : 'Seasons'}`;
    } else if (Array.isArray(raw.episode_run_time) && typeof raw.episode_run_time[0] === 'number') {
      runtimeLabel = `${raw.episode_run_time[0]}m / ep`;
      runtimeMinutes = raw.episode_run_time[0];
    } else {
      runtimeLabel = 'Series';
    }
    if (episodesCount && episodesCount > 0 && runtimeMinutes === 0) {
      const avgEp =
        Array.isArray(raw.episode_run_time) && typeof raw.episode_run_time[0] === 'number'
          ? raw.episode_run_time[0]
          : 45;
      runtimeMinutes = episodesCount * avgEp;
    }
  } else {
    const rt = formatRuntime(raw.runtime);
    runtimeLabel = rt.label;
    runtimeMinutes = rt.minutes;
  }

  return {
    // Keep movie IDs as tmdb-<id> for backwards compatibility with existing saved watchlists;
    // prefix TV IDs as tmdb-tv-<id> so movies & series with the same TMDB numeric ID never collide.
    id: mediaType === 'tv' ? `tmdb-tv-${raw.id}` : `tmdb-${raw.id}`,
    tmdbId: Number(raw.id),
    mediaType,
    source: 'tmdb',
    title,
    tagline:
      typeof raw.tagline === 'string' && raw.tagline.trim()
        ? raw.tagline.trim()
        : `${releaseYear || 'Featured'} ${mediaType === 'tv' ? 'Web Series' : 'Film'}`,
    year: releaseYear || new Date().getFullYear(),
    rating: typeof raw.vote_average === 'number' ? Number(raw.vote_average.toFixed(1)) : 0,
    votes: formatVotes(raw.vote_count),
    runtime: runtimeLabel,
    runtimeMinutes,
    seasonsCount,
    episodesCount,
    genres: uniqueGenres.length > 0 ? uniqueGenres.slice(0, 3) : [mediaType === 'tv' ? 'Series' : 'Cinema'],
    director: '—',
    cast: [],
    synopsis:
      typeof raw.overview === 'string' && raw.overview.trim()
        ? raw.overview.trim()
        : 'Synopsis unavailable for this title.',
    certification: mediaType === 'tv' ? 'TV-14' : raw.adult ? 'R' : 'PG-13',
    language: LANGUAGE_MAP[langCode] || langCode.toUpperCase(),
    posterUrl: posterPath,
    posterFocus: 'object-center',
    backdropUrl: backdropPath,
    accentColor: mediaType === 'tv' ? '#3b82f6' : '#f59e0b',
    trailerDuration: 'Trailer',
    trailerPreviewText:
      typeof raw.overview === 'string' && raw.overview.trim()
        ? raw.overview.trim()
        : 'Official preview.',
  };
}

function getTmdbKey(): string | null {
  const key = process.env.TMDB_API_KEY?.trim();
  return key ? key : null;
}

async function fetchFromTmdb(endpoint: string, params: Record<string, string>) {
  const apiKey = getTmdbKey();
  if (!apiKey) {
    return { configured: false as const, data: null };
  }

  const url = new URL(`${TMDB_BASE_URL}${endpoint}`);
  url.searchParams.set('api_key', apiKey);
  url.searchParams.set('include_adult', 'false');
  url.searchParams.set('language', 'en-US');
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, v);
  }

  const response = await fetch(url.toString(), {
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    throw new Error(`TMDB returned HTTP ${response.status}`);
  }

  const data = await response.json();
  return { configured: true as const, data };
}

async function fetchMediaDetailsResponse(mediaType: MediaType, rawId: string) {
  const appendFields =
    mediaType === 'tv'
      ? 'credits,videos,content_ratings,watch/providers'
      : 'credits,videos,release_dates,watch/providers';

  const result = await fetchFromTmdb(`/${mediaType}/${rawId}`, {
    append_to_response: appendFields,
  });

  if (!result.configured) {
    return { configured: false as const, movie: null };
  }

  const raw = result.data;
  const base = mapTmdbSummary(raw, mediaType);

  let directorLabel = '—';
  if (mediaType === 'tv') {
    const creators = Array.isArray(raw.created_by)
      ? raw.created_by.map((c: any) => c.name).filter((n: any) => typeof n === 'string')
      : [];
    directorLabel = creators.length > 0 ? creators.slice(0, 2).join(', ') : '—';
  } else {
    const crew = Array.isArray(raw.credits?.crew) ? raw.credits.crew : [];
    const directors = crew
      .filter((person: any) => person.job === 'Director' && typeof person.name === 'string')
      .map((person: any) => person.name);
    directorLabel = directors.length > 0 ? directors.slice(0, 2).join(', ') : '—';
  }

  const cast = Array.isArray(raw.credits?.cast)
    ? raw.credits.cast
        .slice(0, 6)
        .map((member: any) => member.name)
        .filter((name: any) => typeof name === 'string')
    : [];

  const videos = Array.isArray(raw.videos?.results) ? raw.videos.results : [];
  const trailer =
    videos.find(
      (v: any) =>
        v.site === 'YouTube' &&
        v.type === 'Trailer' &&
        v.official === true &&
        typeof v.key === 'string' &&
        /^[A-Za-z0-9_-]{6,20}$/.test(v.key)
    ) ||
    videos.find(
      (v: any) =>
        v.site === 'YouTube' &&
        (v.type === 'Trailer' || v.type === 'Teaser') &&
        typeof v.key === 'string' &&
        /^[A-Za-z0-9_-]{6,20}$/.test(v.key)
    );

  let certification = base.certification;
  if (mediaType === 'tv') {
    const ratings = Array.isArray(raw.content_ratings?.results)
      ? raw.content_ratings.results
      : [];
    const match =
      ratings.find((r: any) => r.iso_3166_1 === 'IN' && r.rating) ||
      ratings.find((r: any) => r.iso_3166_1 === 'US' && r.rating);
    if (match) certification = String(match.rating).trim();
  } else {
    const releaseResults = Array.isArray(raw.release_dates?.results)
      ? raw.release_dates.results
      : [];
    const usRelease = releaseResults.find((r: any) => r.iso_3166_1 === 'US');
    if (usRelease && Array.isArray(usRelease.release_dates)) {
      const match = usRelease.release_dates.find(
        (entry: any) => typeof entry.certification === 'string' && entry.certification.trim()
      );
      if (match) certification = match.certification.trim();
    }
  }

  const watchProviders = extractWatchProviders(raw['watch/providers'], base.title);

  return {
    configured: true as const,
    movie: {
      ...base,
      director: directorLabel,
      cast,
      certification,
      trailerKey: trailer ? trailer.key : undefined,
      watchProviders,
    },
  };
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json());

  app.get('/api/tmdb/status', (_req: Request, res: Response) => {
    res.json({ configured: Boolean(getTmdbKey()) });
  });

  // Trending movies & web series (`?type=all|movie|tv`)
  app.get('/api/tmdb/trending', async (req: Request, res: Response) => {
    const mediaFilter = normalizeMediaFilter(req.query.type);
    const endpoint =
      mediaFilter === 'movie'
        ? '/trending/movie/week'
        : mediaFilter === 'tv'
          ? '/trending/tv/week'
          : '/trending/all/week';

    try {
      const result = await fetchFromTmdb(endpoint, { page: '1' });
      if (!result.configured) {
        return res.json({ configured: false, results: [] });
      }
      const rawResults = Array.isArray(result.data?.results) ? result.data.results : [];
      const list = rawResults
        .filter((item: any) =>
          mediaFilter === 'all' ? item.media_type === 'movie' || item.media_type === 'tv' : true
        )
        .slice(0, 20)
        .map((item: any) =>
          mapTmdbSummary(item, mediaFilter === 'all' ? undefined : mediaFilter)
        );

      return res.json({ configured: true, results: list });
    } catch {
      return res.status(502).json({
        configured: true,
        error: 'Unable to fetch trending titles from TMDB right now.',
        results: [],
      });
    }
  });

  // Multi-search supporting both Movies & Web Series (`?query=...&type=all|movie|tv`)
  app.get('/api/tmdb/search', async (req: Request, res: Response) => {
    const rawQuery = typeof req.query.query === 'string' ? req.query.query : '';
    const query = rawQuery.trim().slice(0, 100);
    const mediaFilter = normalizeMediaFilter(req.query.type);

    if (!query) {
      return res.json({ configured: Boolean(getTmdbKey()), results: [], totalResults: 0 });
    }

    const endpoint =
      mediaFilter === 'movie'
        ? '/search/movie'
        : mediaFilter === 'tv'
          ? '/search/tv'
          : '/search/multi';

    try {
      const result = await fetchFromTmdb(endpoint, { query, page: '1' });
      if (!result.configured) {
        return res.json({ configured: false, results: [], totalResults: 0 });
      }
      const rawResults = Array.isArray(result.data?.results) ? result.data.results : [];
      const list = rawResults
        .filter((item: any) =>
          mediaFilter === 'all' ? item.media_type === 'movie' || item.media_type === 'tv' : true
        )
        .slice(0, 24)
        .map((item: any) =>
          mapTmdbSummary(item, mediaFilter === 'all' ? undefined : mediaFilter)
        );

      return res.json({
        configured: true,
        results: list,
        totalResults: Number(result.data?.total_results || list.length),
      });
    } catch {
      return res.status(502).json({
        configured: true,
        error: 'Unable to complete TMDB search right now.',
        results: [],
        totalResults: 0,
      });
    }
  });

  // Discover endpoint supporting genre + sort across Movies, Web Series, or All
  const ALLOWED_DISCOVER_SORTS = new Set([
    'popularity.desc',
    'vote_average.desc',
    'primary_release_date.desc',
    'title.asc',
  ]);

  app.get('/api/tmdb/discover', async (req: Request, res: Response) => {
    const mediaFilter = normalizeMediaFilter(req.query.type);
    const rawGenre = typeof req.query.genreId === 'string' ? req.query.genreId.trim() : '';
    const validGenre = /^\d{1,5}$/.test(rawGenre) ? rawGenre : '';
    const rawSort = typeof req.query.sortBy === 'string' ? req.query.sortBy.trim() : 'popularity.desc';
    const baseSort = ALLOWED_DISCOVER_SORTS.has(rawSort) ? rawSort : 'popularity.desc';

    const buildMovieParams = () => {
      const params: Record<string, string> = { sort_by: baseSort, page: '1' };
      if (validGenre) params.with_genres = validGenre;
      if (baseSort === 'vote_average.desc') params['vote_count.gte'] = '300';
      return params;
    };

    const buildTvParams = () => {
      const tvSort =
        baseSort === 'primary_release_date.desc'
          ? 'first_air_date.desc'
          : baseSort === 'title.asc'
            ? 'name.asc'
            : baseSort;
      const params: Record<string, string> = { sort_by: tvSort, page: '1' };
      if (validGenre) params.with_genres = MOVIE_TO_TV_GENRE[validGenre] || validGenre;
      if (baseSort === 'vote_average.desc') params['vote_count.gte'] = '200';
      return params;
    };

    try {
      if (mediaFilter === 'movie') {
        const resMovie = await fetchFromTmdb('/discover/movie', buildMovieParams());
        if (!resMovie.configured) return res.json({ configured: false, results: [] });
        const list = (Array.isArray(resMovie.data?.results) ? resMovie.data.results : [])
          .slice(0, 20)
          .map((item: any) => mapTmdbSummary(item, 'movie'));
        return res.json({ configured: true, results: list });
      }

      if (mediaFilter === 'tv') {
        const resTv = await fetchFromTmdb('/discover/tv', buildTvParams());
        if (!resTv.configured) return res.json({ configured: false, results: [] });
        const list = (Array.isArray(resTv.data?.results) ? resTv.data.results : [])
          .slice(0, 20)
          .map((item: any) => mapTmdbSummary(item, 'tv'));
        return res.json({ configured: true, results: list });
      }

      const [resMovie, resTv] = await Promise.all([
        fetchFromTmdb('/discover/movie', buildMovieParams()),
        fetchFromTmdb('/discover/tv', buildTvParams()),
      ]);
      if (!resMovie.configured || !resTv.configured) {
        return res.json({ configured: false, results: [] });
      }
      const movies = (Array.isArray(resMovie.data?.results) ? resMovie.data.results : [])
        .slice(0, 12)
        .map((item: any) => mapTmdbSummary(item, 'movie'));
      const series = (Array.isArray(resTv.data?.results) ? resTv.data.results : [])
        .slice(0, 12)
        .map((item: any) => mapTmdbSummary(item, 'tv'));

      // Interleave movies and series cleanly for balanced "All" discovery
      const merged: any[] = [];
      const maxLen = Math.max(movies.length, series.length);
      for (let i = 0; i < maxLen; i += 1) {
        if (movies[i]) merged.push(movies[i]);
        if (series[i]) merged.push(series[i]);
      }

      return res.json({ configured: true, results: merged.slice(0, 20) });
    } catch {
      return res.status(502).json({
        configured: true,
        error: 'Unable to discover titles from TMDB right now.',
        results: [],
      });
    }
  });

  // Unified details endpoint supporting both movies and web series
  app.get('/api/tmdb/details/:type/:id', async (req: Request, res: Response) => {
    const rawType = typeof req.params.type === 'string' ? req.params.type : '';
    const rawId = typeof req.params.id === 'string' ? req.params.id : '';
    if ((rawType !== 'movie' && rawType !== 'tv') || !/^\d{1,12}$/.test(rawId)) {
      return res.status(400).json({ error: 'Invalid media type or ID.' });
    }

    try {
      const payload = await fetchMediaDetailsResponse(rawType, rawId);
      return res.json(payload);
    } catch {
      return res.status(502).json({
        configured: true,
        error: 'Unable to fetch details from TMDB right now.',
        movie: null,
      });
    }
  });

  // Backwards-compatible movie details endpoint
  app.get('/api/tmdb/movie/:id', async (req: Request, res: Response) => {
    const rawId = typeof req.params.id === 'string' ? req.params.id : '';
    if (!/^\d{1,12}$/.test(rawId)) {
      return res.status(400).json({ error: 'Invalid movie ID.' });
    }

    try {
      const payload = await fetchMediaDetailsResponse('movie', rawId);
      return res.json(payload);
    } catch {
      return res.status(502).json({
        configured: true,
        error: 'Unable to fetch movie details from TMDB right now.',
        movie: null,
      });
    }
  });

  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Cine Vault server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Cine Vault server:', err);
  process.exit(1);
});
