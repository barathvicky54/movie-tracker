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

function mapTmdbSummary(raw: any) {
  const releaseYear =
    typeof raw.release_date === 'string' && /^\d{4}/.test(raw.release_date)
      ? Number(raw.release_date.slice(0, 4))
      : 0;
  const genres = Array.isArray(raw.genre_ids)
    ? raw.genre_ids.map((id: number) => GENRE_MAP[id]).filter(Boolean)
    : Array.isArray(raw.genres)
      ? raw.genres.map((g: any) => g.name).filter(Boolean)
      : ['Cinema'];

  const langCode = typeof raw.original_language === 'string' ? raw.original_language : 'en';
  const posterPath =
    typeof raw.poster_path === 'string' && raw.poster_path.startsWith('/')
      ? `${TMDB_IMAGE_BASE}/w500${raw.poster_path}`
      : undefined;
  const backdropPath =
    typeof raw.backdrop_path === 'string' && raw.backdrop_path.startsWith('/')
      ? `${TMDB_IMAGE_BASE}/w1280${raw.backdrop_path}`
      : posterPath;

  const rt = formatRuntime(raw.runtime);

  return {
    id: `tmdb-${raw.id}`,
    tmdbId: Number(raw.id),
    source: 'tmdb',
    title: typeof raw.title === 'string' ? raw.title : 'Untitled',
    tagline: typeof raw.tagline === 'string' && raw.tagline.trim() ? raw.tagline.trim() : `${releaseYear || 'Feature'} Film`,
    year: releaseYear || new Date().getFullYear(),
    rating: typeof raw.vote_average === 'number' ? Number(raw.vote_average.toFixed(1)) : 0,
    votes: formatVotes(raw.vote_count),
    runtime: rt.label,
    runtimeMinutes: rt.minutes,
    genres: genres.length > 0 ? genres.slice(0, 3) : ['Cinema'],
    director: '—',
    cast: [],
    synopsis:
      typeof raw.overview === 'string' && raw.overview.trim()
        ? raw.overview.trim()
        : 'Synopsis unavailable for this title.',
    certification: raw.adult ? 'R' : 'PG-13',
    language: LANGUAGE_MAP[langCode] || langCode.toUpperCase(),
    posterUrl: posterPath,
    posterFocus: 'object-center',
    backdropUrl: backdropPath,
    accentColor: '#f59e0b',
    trailerDuration: 'Trailer',
    trailerPreviewText:
      typeof raw.overview === 'string' && raw.overview.trim()
        ? raw.overview.trim()
        : 'Official theatrical preview.',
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

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json());

  // Health/config status without exposing secret values
  app.get('/api/tmdb/status', (_req: Request, res: Response) => {
    res.json({ configured: Boolean(getTmdbKey()) });
  });

  // Trending movies for Home discovery
  app.get('/api/tmdb/trending', async (_req: Request, res: Response) => {
    try {
      const result = await fetchFromTmdb('/trending/movie/week', { page: '1' });
      if (!result.configured) {
        return res.json({ configured: false, results: [] });
      }
      const list = Array.isArray(result.data?.results)
        ? result.data.results.slice(0, 20).map(mapTmdbSummary)
        : [];
      return res.json({ configured: true, results: list });
    } catch {
      return res.status(502).json({
        configured: true,
        error: 'Unable to fetch trending movies from TMDB right now.',
        results: [],
      });
    }
  });

  // Live movie search
  app.get('/api/tmdb/search', async (req: Request, res: Response) => {
    const rawQuery = typeof req.query.query === 'string' ? req.query.query : '';
    const query = rawQuery.trim().slice(0, 100);

    if (!query) {
      return res.json({ configured: Boolean(getTmdbKey()), results: [], totalResults: 0 });
    }

    try {
      const result = await fetchFromTmdb('/search/movie', {
        query,
        page: '1',
      });
      if (!result.configured) {
        return res.json({ configured: false, results: [], totalResults: 0 });
      }
      const list = Array.isArray(result.data?.results)
        ? result.data.results.slice(0, 20).map(mapTmdbSummary)
        : [];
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

  // Live TMDB discover endpoint (genre filter + sort)
  const ALLOWED_DISCOVER_SORTS = new Set([
    'popularity.desc',
    'vote_average.desc',
    'primary_release_date.desc',
    'title.asc',
  ]);

  app.get('/api/tmdb/discover', async (req: Request, res: Response) => {
    const rawGenre = typeof req.query.genreId === 'string' ? req.query.genreId.trim() : '';
    const rawSort = typeof req.query.sortBy === 'string' ? req.query.sortBy.trim() : 'popularity.desc';
    const sortBy = ALLOWED_DISCOVER_SORTS.has(rawSort) ? rawSort : 'popularity.desc';

    const params: Record<string, string> = {
      sort_by: sortBy,
      page: '1',
    };
    if (rawGenre && /^\d{1,5}$/.test(rawGenre)) {
      params.with_genres = rawGenre;
    }
    if (sortBy === 'vote_average.desc') {
      params['vote_count.gte'] = '300';
    }

    try {
      const result = await fetchFromTmdb('/discover/movie', params);
      if (!result.configured) {
        return res.json({ configured: false, results: [] });
      }
      const list = Array.isArray(result.data?.results)
        ? result.data.results.slice(0, 20).map(mapTmdbSummary)
        : [];
      return res.json({ configured: true, results: list });
    } catch {
      return res.status(502).json({
        configured: true,
        error: 'Unable to discover movies from TMDB right now.',
        results: [],
      });
    }
  });

function buildDirectProviderUrl(providerName: string, movieTitle: string, fallbackUrl?: string): string {
  const name = providerName.toLowerCase();
  const q = encodeURIComponent(movieTitle);

  if (name.includes('netflix')) return `https://www.netflix.com/search?q=${q}`;
  if (name.includes('amazon') || name.includes('prime video')) {
    return `https://www.primevideo.com/search/ref=atv_nb_sr?phrase=${q}`;
  }
  if (name.includes('hotstar')) return `https://www.hotstar.com/in/explore?search_query=${q}`;
  if (name.includes('disney')) return `https://www.disneyplus.com/search?q=${q}`;
  if (name.includes('apple tv')) return `https://tv.apple.com/search?term=${q}`;
  if (name.includes('youtube')) return `https://www.youtube.com/results?search_query=${encodeURIComponent(`${movieTitle} full movie`)}`;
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

function mapProviderList(list: any, movieTitle: string, regionLink?: string) {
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
      directUrl: buildDirectProviderUrl(item.provider_name, movieTitle, regionLink),
    }));
}

function extractWatchProviders(rawWatchProviders: any, movieTitle: string) {
  const results = rawWatchProviders?.results;
  if (!results || typeof results !== 'object') return null;

  // Prefer India (IN), gracefully fall back to US, then first available region with providers
  const candidateRegions = ['IN', 'US', 'GB', 'CA', 'AU', ...Object.keys(results)];
  const checked = new Set<string>();

  for (const code of candidateRegions) {
    if (checked.has(code)) continue;
    checked.add(code);
    const entry = results[code];
    if (!entry || typeof entry !== 'object') continue;

    const rawLink = typeof entry.link === 'string' && /^https:\/\//i.test(entry.link) ? entry.link : undefined;
    const flatrate = mapProviderList(entry.flatrate, movieTitle, rawLink);
    const rent = mapProviderList(entry.rent, movieTitle, rawLink);
    const buy = mapProviderList(entry.buy, movieTitle, rawLink);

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

  // Movie details hydration (director, cast, runtime, YouTube trailer key, watch providers)
  app.get('/api/tmdb/movie/:id', async (req: Request, res: Response) => {
    const rawId = typeof req.params.id === 'string' ? req.params.id : '';
    if (!/^\d{1,12}$/.test(rawId)) {
      return res.status(400).json({ error: 'Invalid movie ID.' });
    }

    try {
      const result = await fetchFromTmdb(`/movie/${rawId}`, {
        append_to_response: 'credits,videos,release_dates,watch/providers',
      });
      if (!result.configured) {
        return res.json({ configured: false, movie: null });
      }
      const raw = result.data;
      const base = mapTmdbSummary(raw);

      const crew = Array.isArray(raw.credits?.crew) ? raw.credits.crew : [];
      const directors = crew
        .filter((person: any) => person.job === 'Director' && typeof person.name === 'string')
        .map((person: any) => person.name);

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
            v.type === 'Trailer' &&
            typeof v.key === 'string' &&
            /^[A-Za-z0-9_-]{6,20}$/.test(v.key)
        );

      // Extract US certification if available
      let certification = base.certification;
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

      const watchProviders = extractWatchProviders(raw['watch/providers'], base.title);

      return res.json({
        configured: true,
        movie: {
          ...base,
          director: directors.length > 0 ? directors.slice(0, 2).join(', ') : '—',
          cast,
          certification,
          trailerKey: trailer ? trailer.key : undefined,
          watchProviders,
        },
      });
    } catch {
      return res.status(502).json({
        configured: true,
        error: 'Unable to fetch movie details from TMDB right now.',
        movie: null,
      });
    }
  });

  // Unknown API route handler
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
