/**
 * Cine Vault Movie API Service Layer
 * ----------------------------------
 * Calls The Movie Database (TMDB) v3 API directly from the browser using
 * `import.meta.env.VITE_TMDB_READ_TOKEN` as a Bearer token so static deployments
 * (such as Vercel) work without any `/api` proxy backend.
 * Falls back gracefully to the curated local catalog if `VITE_TMDB_READ_TOKEN`
 * is not configured yet.
 */

export const TMDB_BASE_URL = 'https://api.themoviedb.org/3';
const TMDB_IMAGE_BASE = 'https://image.tmdb.org/t/p';

/** Official TMDB genre catalog for consistent filtering across Browse & Lists */
export const TMDB_GENRES = [
  { id: 'All', name: 'All' },
  { id: '28', name: 'Action' },
  { id: '12', name: 'Adventure' },
  { id: '16', name: 'Animation' },
  { id: '35', name: 'Comedy' },
  { id: '80', name: 'Crime' },
  { id: '99', name: 'Documentary' },
  { id: '18', name: 'Drama' },
  { id: '14', name: 'Fantasy' },
  { id: '27', name: 'Horror' },
  { id: '9648', name: 'Mystery' },
  { id: '10749', name: 'Romance' },
  { id: '878', name: 'Sci-Fi' },
  { id: '53', name: 'Thriller' },
];

const SORT_TO_TMDB = {
  popular: 'popularity.desc',
  rating: 'vote_average.desc',
  newest: 'primary_release_date.desc',
  title: 'title.asc',
};

/** @type {import('../types/movie').Movie[]} */
export const MOCK_MOVIES = [
  {
    id: 'dune-part-two',
    title: 'Dune: Part Two',
    tagline: 'Long live the fighters.',
    year: 2024,
    rating: 8.6,
    votes: '518K',
    runtime: '2h 46m',
    runtimeMinutes: 166,
    genres: ['Sci-Fi', 'Adventure', 'Drama'],
    director: 'Denis Villeneuve',
    cast: ['Timothée Chalamet', 'Zendaya', 'Rebecca Ferguson', 'Austin Butler', 'Javier Bardem'],
    synopsis:
      'Paul Atreides unites with Chani and the Fremen while seeking revenge against the conspirators who destroyed his family. Facing a choice between the love of his life and the fate of the universe, he endeavors to prevent a terrible future only he can foresee.',
    certification: 'PG-13',
    language: 'English',
    posterUrl: '/src/assets/images/hero_dune_backdrop_1798267657243.jpg',
    posterFocus: 'object-[78%_center]',
    backdropUrl: '/src/assets/images/hero_dune_backdrop_1798267657243.jpg',
    accentColor: '#d97706',
    trailerDuration: '2:56',
    trailerPreviewText: 'Sweeping IMAX desert sequences, monumental sandworm sound design, and Hans Zimmer’s thunderous Arrakis score.',
    isSpotlight: true,
  },
  {
    id: 'interstellar',
    title: 'Interstellar',
    tagline: 'Mankind was born on Earth. It was never meant to die here.',
    year: 2014,
    rating: 8.7,
    votes: '2.2M',
    runtime: '2h 49m',
    runtimeMinutes: 169,
    genres: ['Sci-Fi', 'Drama', 'Adventure'],
    director: 'Christopher Nolan',
    cast: ['Matthew McConaughey', 'Anne Hathaway', 'Jessica Chastain', 'Michael Caine'],
    synopsis:
      'As Earth’s climate nears collapse, a former NASA pilot is recruited to lead a small crew through a newly discovered wormhole near Saturn, searching across distant galaxies for a habitable home while grappling with the relentless cost of relativistic time.',
    certification: 'PG-13',
    language: 'English',
    posterUrl: '/src/assets/images/poster_interstellar_1798267658281.jpg',
    posterFocus: 'object-center',
    backdropUrl: '/src/assets/images/poster_interstellar_1798267658281.jpg',
    accentColor: '#f59e0b',
    trailerDuration: '2:32',
    trailerPreviewText: 'Relativistic horizons, Gargantua’s golden accretion disk, and the unforgettable organ pulse of “No Time for Caution.”',
    isSpotlight: true,
  },
  {
    id: 'oppenheimer',
    title: 'Oppenheimer',
    tagline: 'The world forever changes.',
    year: 2023,
    rating: 8.3,
    votes: '812K',
    runtime: '3h 00m',
    runtimeMinutes: 180,
    genres: ['Biography', 'Drama', 'History'],
    director: 'Christopher Nolan',
    cast: ['Cillian Murphy', 'Emily Blunt', 'Matt Damon', 'Robert Downey Jr.', 'Florence Pugh'],
    synopsis:
      'The story of American theoretical physicist J. Robert Oppenheimer and his pivotal role leading the Los Alamos Laboratory during the Manhattan Project, culminating in the Trinity test and the moral reckoning that reshaped modern history.',
    certification: 'R',
    language: 'English',
    posterUrl: '/src/assets/images/poster_oppenheimer_1798267659167.jpg',
    posterFocus: 'object-center',
    backdropUrl: '/src/assets/images/poster_oppenheimer_1798267659167.jpg',
    accentColor: '#ea580c',
    trailerDuration: '3:06',
    trailerPreviewText: 'Shot on 70mm IMAX film with practical ignition imagery, razor-sharp editing, and Ludwig Göransson’s relentless violin score.',
  },
  {
    id: 'blade-runner-2049',
    title: 'Blade Runner 2049',
    tagline: 'The key to the future is finally unearthed.',
    year: 2017,
    rating: 8.0,
    votes: '684K',
    runtime: '2h 44m',
    runtimeMinutes: 164,
    genres: ['Sci-Fi', 'Mystery', 'Thriller'],
    director: 'Denis Villeneuve',
    cast: ['Ryan Gosling', 'Harrison Ford', 'Ana de Armas', 'Sylvia Hoeks', 'Robin Wright'],
    synopsis:
      'Young blade runner K unearths a long-buried secret with the potential to plunge what remains of society into chaos. His investigation leads him on a quiet, haunting search for Rick Deckard, a former LAPD officer missing for thirty years.',
    certification: 'R',
    language: 'English',
    posterUrl: '/src/assets/images/poster_blade_runner_1798267660306.jpg',
    posterFocus: 'object-center',
    backdropUrl: '/src/assets/images/poster_blade_runner_1798267660306.jpg',
    accentColor: '#d97706',
    trailerDuration: '2:24',
    trailerPreviewText: 'Monumental brutalist architecture bathed in amber haze and rain, framed by Roger Deakins’ Oscar-winning cinematography.',
    isSpotlight: true,
  },
  {
    id: 'arrival',
    title: 'Arrival',
    tagline: 'Why are they here?',
    year: 2016,
    rating: 7.9,
    votes: '795K',
    runtime: '1h 56m',
    runtimeMinutes: 116,
    genres: ['Sci-Fi', 'Drama', 'Mystery'],
    director: 'Denis Villeneuve',
    cast: ['Amy Adams', 'Jeremy Renner', 'Forest Whitaker', 'Michael Stuhlbarg'],
    synopsis:
      'When twelve enigmatic spacecraft appear across the globe, linguist Louise Banks is enlisted by the military to decipher their circular visual language before mounting global tensions spiral into irreversible conflict.',
    certification: 'PG-13',
    language: 'English',
    posterUrl: '/src/assets/images/poster_arrival_1798267661129.jpg',
    posterFocus: 'object-center',
    backdropUrl: '/src/assets/images/poster_arrival_1798267661129.jpg',
    accentColor: '#64748b',
    trailerDuration: '2:28',
    trailerPreviewText: 'Low fog rolling over quiet alpine valleys as humanity confronts a language that bends perception and memory.',
  },
  {
    id: 'parasite',
    title: 'Parasite',
    tagline: 'Act like you own the place.',
    year: 2019,
    rating: 8.5,
    votes: '998K',
    runtime: '2h 12m',
    runtimeMinutes: 132,
    genres: ['Thriller', 'Drama', 'Comedy'],
    director: 'Bong Joon-ho',
    cast: ['Song Kang-ho', 'Lee Sun-kyun', 'Cho Yeo-jeong', 'Choi Woo-shik', 'Park So-dam'],
    synopsis:
      'Greed and class discrimination threaten a newly formed symbiotic relationship between the wealthy Park family and the destitute Kim clan, spiraling from darkly comic precision into an unforgettable nocturnal thriller.',
    certification: 'R',
    language: 'Korean',
    posterUrl: '/src/assets/images/poster_parasite_1798267660189.jpg',
    posterFocus: 'object-center',
    backdropUrl: '/src/assets/images/poster_parasite_1798267660189.jpg',
    accentColor: '#3b82f6',
    trailerDuration: '2:16',
    trailerPreviewText: 'Symmetrical architectural framing, torrential monsoon lighting, and a razor-sharp tonal pivot that redefined modern cinema.',
  },
  {
    id: 'inception',
    title: 'Inception',
    tagline: 'Your mind is the scene of the crime.',
    year: 2010,
    rating: 8.8,
    votes: '2.6M',
    runtime: '2h 28m',
    runtimeMinutes: 148,
    genres: ['Sci-Fi', 'Action', 'Thriller'],
    director: 'Christopher Nolan',
    cast: ['Leonardo DiCaprio', 'Joseph Gordon-Levitt', 'Elliot Page', 'Tom Hardy', 'Marion Cotillard'],
    synopsis:
      'Dom Cobb is a skilled thief who steals secrets from deep within the subconscious during the dream state. Offered a rare shot at redemption, he must assemble a team for an impossible task: planting an idea instead of taking one.',
    certification: 'PG-13',
    language: 'English',
    posterVariant: 'inception',
    accentColor: '#3b82f6',
    trailerDuration: '2:29',
    trailerPreviewText: 'Folding Parisian boulevards, zero-gravity hotel corridors, and layered dream timelines synchronized to a single drop.',
  },
  {
    id: 'the-dark-knight',
    title: 'The Dark Knight',
    tagline: 'Welcome to a world without rules.',
    year: 2008,
    rating: 9.0,
    votes: '2.9M',
    runtime: '2h 32m',
    runtimeMinutes: 152,
    genres: ['Action', 'Crime', 'Drama'],
    director: 'Christopher Nolan',
    cast: ['Christian Bale', 'Heath Ledger', 'Aaron Eckhart', 'Maggie Gyllenhaal', 'Gary Oldman'],
    synopsis:
      'When a brilliant and unpredictable criminal mastermind known as the Joker plunges Gotham City into calculated anarchy, Batman is forced to confront the thin line separating justice from obsession.',
    certification: 'PG-13',
    language: 'English',
    posterVariant: 'dark-knight',
    accentColor: '#60a5fa',
    trailerDuration: '2:35',
    trailerPreviewText: 'Nocturnal Chicago skyscrapers rendered as mythic neo-noir steel and glass under towering storm clouds.',
  },
  {
    id: 'whiplash',
    title: 'Whiplash',
    tagline: 'The road to greatness can take you to the edge.',
    year: 2014,
    rating: 8.5,
    votes: '1.0M',
    runtime: '1h 46m',
    runtimeMinutes: 106,
    genres: ['Drama', 'Music'],
    director: 'Damien Chazelle',
    cast: ['Miles Teller', 'J.K. Simmons', 'Paul Reiser', 'Melissa Benoist'],
    synopsis:
      'An ambitious young jazz drummer enrolls at a cutthroat music conservatory where his obsession with perfection is pushed past every humane boundary by a relentless and terrifyingly demanding instructor.',
    certification: 'R',
    language: 'English',
    posterVariant: 'whiplash',
    accentColor: '#f59e0b',
    trailerDuration: '2:09',
    trailerPreviewText: 'Sweat, brass cymbals, and metronomic precision cut together like a psychological heist film.',
  },
  {
    id: 'ex-machina',
    title: 'Ex Machina',
    tagline: 'To erase the line between man and machine is to obscure the line between men and gods.',
    year: 2014,
    rating: 7.7,
    votes: '612K',
    runtime: '1h 48m',
    runtimeMinutes: 108,
    genres: ['Sci-Fi', 'Thriller', 'Drama'],
    director: 'Alex Garland',
    cast: ['Domhnall Gleeson', 'Alicia Vikander', 'Oscar Isaac', 'Sonoya Mizuno'],
    synopsis:
      'A young programmer is flown to a secluded mountain estate to evaluate the consciousness and emotional intelligence of Ava, a strikingly advanced humanoid AI created by his enigmatic CEO.',
    certification: 'R',
    language: 'English',
    posterVariant: 'ex-machina',
    accentColor: '#10b981',
    trailerDuration: '2:18',
    trailerPreviewText: 'Cold frosted-glass minimalism, whispered interrogation sessions, and escalating unease inside an alpine bunker.',
  },
  {
    id: 'past-lives',
    title: 'Past Lives',
    tagline: 'Destiny awaits.',
    year: 2023,
    rating: 7.8,
    votes: '142K',
    runtime: '1h 46m',
    runtimeMinutes: 106,
    genres: ['Drama', 'Romance'],
    director: 'Celine Song',
    cast: ['Greta Lee', 'Teo Yoo', 'John Magaro'],
    synopsis:
      'Nora and Hae Sung, two deeply connected childhood sweethearts, are wrested apart after Nora’s family emigrates from South Korea. Twenty years later, they reunite in New York for one fateful week to confront destiny and choices.',
    certification: 'PG-13',
    language: 'English / Korean',
    posterVariant: 'past-lives',
    accentColor: '#8b5cf6',
    trailerDuration: '2:14',
    trailerPreviewText: 'Luminous blue-hour skyline walks, lingering silences, and quiet longing across oceans and decades.',
  },
  {
    id: 'her',
    title: 'Her',
    tagline: 'A Spike Jonze love story.',
    year: 2013,
    rating: 8.0,
    votes: '688K',
    runtime: '2h 06m',
    runtimeMinutes: 126,
    genres: ['Drama', 'Romance', 'Sci-Fi'],
    director: 'Spike Jonze',
    cast: ['Joaquin Phoenix', 'Scarlett Johansson', 'Amy Adams', 'Rooney Mara'],
    synopsis:
      'In a sun-washed near future, a lonely writer develops an unexpected, deeply intimate bond with an adaptive operating system designed to learn, converse, and evolve alongside him.',
    certification: 'R',
    language: 'English',
    posterVariant: 'her',
    accentColor: '#e11d48',
    trailerDuration: '2:31',
    trailerPreviewText: 'Soft pastel-amber futurism, warm tungsten apartments, and tender late-night conversations over glowing glass.',
  },
  {
    id: 'the-godfather',
    title: 'The Godfather',
    tagline: 'An offer you can’t refuse.',
    year: 1972,
    rating: 9.2,
    votes: '2.1M',
    runtime: '2h 55m',
    runtimeMinutes: 175,
    genres: ['Crime', 'Drama'],
    director: 'Francis Ford Coppola',
    cast: ['Marlon Brando', 'Al Pacino', 'James Caan', 'Robert Duvall', 'Diane Keaton'],
    synopsis:
      'The aging patriarch of an organized crime dynasty transfers control of his clandestine empire to his reluctant youngest son, chronicling a decade-long transformation of family loyalty and absolute power.',
    certification: 'R',
    language: 'English',
    posterVariant: 'godfather',
    accentColor: '#ca8a04',
    trailerDuration: '2:11',
    trailerPreviewText: 'Gordon Willis’ iconic top-lit shadows, hushed study interiors, and Nino Rota’s haunting brass lament.',
  },
  {
    id: 'no-country-for-old-men',
    title: 'No Country for Old Men',
    tagline: 'There are no clean getaways.',
    year: 2007,
    rating: 8.2,
    votes: '1.1M',
    runtime: '2h 02m',
    runtimeMinutes: 122,
    genres: ['Crime', 'Thriller', 'Drama'],
    director: 'Joel Coen, Ethan Coen',
    cast: ['Tommy Lee Jones', 'Javier Bardem', 'Josh Brolin', 'Kelly Macdonald'],
    synopsis:
      'Violence and mayhem ensue after a hunter stumbles upon a drug deal gone wrong and more than two million dollars in cash near the Rio Grande, drawing the relentless pursuit of an implacable killer.',
    certification: 'R',
    language: 'English',
    posterVariant: 'no-country',
    accentColor: '#94a3b8',
    trailerDuration: '2:04',
    trailerPreviewText: 'Minimalist West Texas emptiness, almost no musical score, and unbearable silence echoing across desert dusk.',
  },
  {
    id: 'spirited-away',
    title: 'Spirited Away',
    tagline: 'Nothing that happens is ever forgotten.',
    year: 2001,
    rating: 8.6,
    votes: '882K',
    runtime: '2h 05m',
    runtimeMinutes: 125,
    genres: ['Animation', 'Adventure', 'Drama'],
    director: 'Hayao Miyazaki',
    cast: ['Rumi Hiiragi', 'Miyu Irino', 'Mari Natsuki', 'Bunta Sugawara'],
    synopsis:
      'During her family’s move to the suburbs, ten-year-old Chihiro wanders into a realm ruled by gods, witches, and spirits where humans are transformed into beasts—and must summon quiet courage to free her parents.',
    certification: 'PG',
    language: 'Japanese',
    posterVariant: 'spirited-away',
    accentColor: '#dc2626',
    trailerDuration: '2:22',
    trailerPreviewText: 'Glowing crimson paper lanterns, twilight trains skimming mirror-still seas, and Joe Hisaishi’s luminous piano motifs.',
  },
];

const GENRE_MAP = {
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

const MOVIE_TO_TV_GENRE = {
  28: '10759', // Action -> Action & Adventure
  12: '10759', // Adventure -> Action & Adventure
  878: '10765', // Sci-Fi -> Sci-Fi & Fantasy
  14: '10765', // Fantasy -> Sci-Fi & Fantasy
  53: '9648', // Thriller -> Mystery (closest TMDB TV genre)
  27: '9648', // Horror -> Mystery (closest TMDB TV genre)
  10752: '10768', // War -> War & Politics
};

const LANGUAGE_MAP = {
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

const ALLOWED_DISCOVER_SORTS = new Set([
  'popularity.desc',
  'vote_average.desc',
  'primary_release_date.desc',
  'title.asc',
]);

function normalizeMediaFilter(raw) {
  if (raw === 'movie' || raw === 'tv' || raw === 'all') return raw;
  return 'all';
}

function getTmdbReadToken() {
  const token = import.meta.env.VITE_TMDB_READ_TOKEN;
  return typeof token === 'string' && token.trim() ? token.trim() : null;
}

function formatRuntime(minutes) {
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

function formatVotes(count) {
  if (!count || !Number.isFinite(count) || count <= 0) return '0';
  if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1)}M`;
  if (count >= 1_000) return `${Math.round(count / 1_000)}K`;
  return String(count);
}

function buildDirectProviderUrl(providerName, title, fallbackUrl) {
  const name = String(providerName || '').toLowerCase();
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
  if (name.includes('sonyliv') || name.includes('sony liv')) {
    return `https://www.sonyliv.com/search?searchTerm=${q}`;
  }
  if (name.includes('jiocinema') || name.includes('jio cinema')) {
    return `https://www.jiocinema.com/search/${q}`;
  }
  if (name.includes('mubi')) return `https://mubi.com/en/search/films?query=${q}`;
  if (name.includes('max')) return `https://play.max.com/search/result?q=${q}`;
  if (name.includes('hulu')) return `https://www.hulu.com/search?q=${q}`;
  if (name.includes('paramount')) return `https://www.paramountplus.com/search/?q=${q}`;

  if (fallbackUrl && /^https:\/\//i.test(fallbackUrl)) {
    return fallbackUrl;
  }
  return `https://www.themoviedb.org/search?query=${q}`;
}

function mapProviderList(list, title, regionLink) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  return list
    .filter((item) => {
      const id = Number(item?.provider_id);
      if (!Number.isFinite(id) || seen.has(id) || typeof item?.provider_name !== 'string') {
        return false;
      }
      seen.add(id);
      return true;
    })
    .slice(0, 8)
    .map((item) => ({
      id: Number(item.provider_id),
      name: item.provider_name,
      logoUrl:
        typeof item.logo_path === 'string' && item.logo_path.startsWith('/')
          ? `${TMDB_IMAGE_BASE}/w92${item.logo_path}`
          : undefined,
      directUrl: buildDirectProviderUrl(item.provider_name, title, regionLink),
    }));
}

function extractWatchProviders(rawWatchProviders, title) {
  const results = rawWatchProviders?.results;
  if (!results || typeof results !== 'object') return null;

  const candidateRegions = ['IN', 'US', 'GB', 'CA', 'AU', ...Object.keys(results)];
  const checked = new Set();

  for (const code of candidateRegions) {
    if (checked.has(code)) continue;
    checked.add(code);
    const entry = results[code];
    if (!entry || typeof entry !== 'object') continue;

    const rawLink =
      typeof entry.link === 'string' && /^https:\/\//i.test(entry.link) ? entry.link : undefined;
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

function mapTmdbSummary(raw, explicitType) {
  const mediaType =
    explicitType || (raw.media_type === 'tv' || (!raw.title && Boolean(raw.name)) ? 'tv' : 'movie');

  const rawTitle =
    mediaType === 'tv' ? raw.name || raw.original_name : raw.title || raw.original_title;
  const title = typeof rawTitle === 'string' && rawTitle.trim() ? rawTitle.trim() : 'Untitled';

  const rawDate = mediaType === 'tv' ? raw.first_air_date : raw.release_date;
  const releaseYear =
    typeof rawDate === 'string' && /^\d{4}/.test(rawDate) ? Number(rawDate.slice(0, 4)) : 0;

  const genreNames = Array.isArray(raw.genre_ids)
    ? raw.genre_ids.map((id) => GENRE_MAP[id]).filter(Boolean)
    : Array.isArray(raw.genres)
      ? raw.genres.map((g) => GENRE_MAP[Number(g.id)] || g.name).filter(Boolean)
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
  let seasonsCount;
  let episodesCount;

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
    genres:
      uniqueGenres.length > 0 ? uniqueGenres.slice(0, 3) : [mediaType === 'tv' ? 'Series' : 'Cinema'],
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

async function fetchFromTmdb(endpoint, params = {}, signal) {
  const token = getTmdbReadToken();
  if (!token) {
    return { configured: false, data: null };
  }

  const url = new URL(`${TMDB_BASE_URL}${endpoint}`);
  url.searchParams.set('include_adult', 'false');
  url.searchParams.set('language', 'en-US');
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') {
      url.searchParams.set(k, String(v));
    }
  }

  const response = await fetch(url.toString(), {
    method: 'GET',
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    },
    signal,
  });

  if (!response.ok) {
    throw new Error(`TMDB returned HTTP ${response.status}`);
  }

  const data = await response.json();
  return { configured: true, data };
}

/**
 * Fetch trending movies and/or web series directly from TMDB v3.
 */
export async function fetchTrendingMovies(mediaFilter = 'all') {
  const safeFilter = normalizeMediaFilter(mediaFilter);
  const endpoint =
    safeFilter === 'movie'
      ? '/trending/movie/week'
      : safeFilter === 'tv'
        ? '/trending/tv/week'
        : '/trending/all/week';

  try {
    const result = await fetchFromTmdb(endpoint, { page: '1' });
    if (!result.configured) {
      const localFiltered =
        safeFilter === 'tv' ? [] : MOCK_MOVIES.map((m) => ({ ...m, mediaType: 'movie' }));
      return {
        movies: safeFilter === 'all' ? MOCK_MOVIES : localFiltered,
        configured: false,
        error: false,
      };
    }

    const rawResults = Array.isArray(result.data?.results) ? result.data.results : [];
    const list = rawResults
      .filter((item) =>
        safeFilter === 'all' ? item.media_type === 'movie' || item.media_type === 'tv' : true
      )
      .slice(0, 20)
      .map((item) => mapTmdbSummary(item, safeFilter === 'all' ? undefined : safeFilter));

    if (list.length === 0) {
      const localFiltered =
        safeFilter === 'tv' ? [] : MOCK_MOVIES.map((m) => ({ ...m, mediaType: 'movie' }));
      return {
        movies: safeFilter === 'all' ? MOCK_MOVIES : localFiltered,
        configured: true,
        error: false,
      };
    }

    const curatedSpotlights = MOCK_MOVIES.filter((m) => m.isSpotlight);
    const live = list.map((m, idx) => ({
      ...m,
      mediaType: m.mediaType === 'tv' ? 'tv' : 'movie',
      isSpotlight: idx < 3 && Boolean(m.backdropUrl),
    }));
    const liveSpotlights = live.filter((m) => m.isSpotlight);

    return {
      movies: live,
      spotlights: liveSpotlights.length >= 2 ? liveSpotlights : curatedSpotlights,
      configured: true,
      error: false,
    };
  } catch {
    return {
      movies: safeFilter === 'tv' ? [] : MOCK_MOVIES,
      configured: Boolean(getTmdbReadToken()),
      error: true,
    };
  }
}

export async function fetchMovies() {
  const result = await fetchTrendingMovies('all');
  return result.movies;
}

/**
 * Search movies & web series directly via TMDB (`/search/multi`, `/search/movie`, `/search/tv`).
 */
export async function searchMoviesLive(query, signal, mediaFilter = 'all') {
  const clean = query.trim().slice(0, 100);
  if (!clean) {
    return { configured: Boolean(getTmdbReadToken()), results: [], totalResults: 0, error: null };
  }

  const safeFilter = normalizeMediaFilter(mediaFilter);
  const endpoint =
    safeFilter === 'movie'
      ? '/search/movie'
      : safeFilter === 'tv'
        ? '/search/tv'
        : '/search/multi';

  try {
    const result = await fetchFromTmdb(endpoint, { query: clean, page: '1' }, signal);
    if (!result.configured) {
      return { configured: false, results: [], totalResults: 0, error: null };
    }

    const rawResults = Array.isArray(result.data?.results) ? result.data.results : [];
    const list = rawResults
      .filter((item) =>
        safeFilter === 'all' ? item.media_type === 'movie' || item.media_type === 'tv' : true
      )
      .slice(0, 24)
      .map((item) => mapTmdbSummary(item, safeFilter === 'all' ? undefined : safeFilter));

    return {
      configured: true,
      results: list,
      totalResults: Number(result.data?.total_results || list.length),
      error: null,
    };
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw err;
    }
    return {
      configured: Boolean(getTmdbReadToken()),
      results: [],
      totalResults: 0,
      error: 'Unable to reach TMDB search right now.',
    };
  }
}

/**
 * Discover movies and/or web series directly via TMDB using official genre ID, sort option, and media type.
 */
export async function discoverMoviesByGenre(genreName = 'All', sortKey = 'popular', mediaFilter = 'all') {
  const safeFilter = normalizeMediaFilter(mediaFilter);
  const genreEntry = TMDB_GENRES.find((g) => g.name === genreName);
  const validGenre = genreEntry && genreEntry.id !== 'All' && /^\d{1,5}$/.test(genreEntry.id)
    ? genreEntry.id
    : '';
  const requestedSort = SORT_TO_TMDB[sortKey] || 'popularity.desc';
  const baseSort = ALLOWED_DISCOVER_SORTS.has(requestedSort) ? requestedSort : 'popularity.desc';

  const buildMovieParams = () => {
    const params = { sort_by: baseSort, page: '1' };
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
    const params = { sort_by: tvSort, page: '1' };
    if (validGenre) params.with_genres = MOVIE_TO_TV_GENRE[validGenre] || validGenre;
    if (baseSort === 'vote_average.desc') params['vote_count.gte'] = '200';
    return params;
  };

  try {
    if (safeFilter === 'movie') {
      const resMovie = await fetchFromTmdb('/discover/movie', buildMovieParams());
      if (!resMovie.configured) return { configured: false, results: [], error: null };
      const list = (Array.isArray(resMovie.data?.results) ? resMovie.data.results : [])
        .slice(0, 20)
        .map((item) => mapTmdbSummary(item, 'movie'));
      return { configured: true, results: list, error: null };
    }

    if (safeFilter === 'tv') {
      const resTv = await fetchFromTmdb('/discover/tv', buildTvParams());
      if (!resTv.configured) return { configured: false, results: [], error: null };
      const list = (Array.isArray(resTv.data?.results) ? resTv.data.results : [])
        .slice(0, 20)
        .map((item) => mapTmdbSummary(item, 'tv'));
      return { configured: true, results: list, error: null };
    }

    const [resMovie, resTv] = await Promise.all([
      fetchFromTmdb('/discover/movie', buildMovieParams()),
      fetchFromTmdb('/discover/tv', buildTvParams()),
    ]);
    if (!resMovie.configured || !resTv.configured) {
      return { configured: false, results: [], error: null };
    }

    const movies = (Array.isArray(resMovie.data?.results) ? resMovie.data.results : [])
      .slice(0, 12)
      .map((item) => mapTmdbSummary(item, 'movie'));
    const series = (Array.isArray(resTv.data?.results) ? resTv.data.results : [])
      .slice(0, 12)
      .map((item) => mapTmdbSummary(item, 'tv'));

    // Interleave movies and series cleanly for balanced "All" discovery
    const merged = [];
    const maxLen = Math.max(movies.length, series.length);
    for (let i = 0; i < maxLen; i += 1) {
      if (movies[i]) merged.push(movies[i]);
      if (series[i]) merged.push(series[i]);
    }

    return { configured: true, results: merged.slice(0, 20), error: null };
  } catch {
    return {
      configured: Boolean(getTmdbReadToken()),
      results: [],
      error: 'Unable to load genre results.',
    };
  }
}

/**
 * Hydrate full TMDB movie or TV series details directly (credits, trailer, certification, watch providers).
 */
export async function fetchMediaDetails(tmdbId, mediaType = 'movie') {
  const safeType = mediaType === 'tv' ? 'tv' : 'movie';
  const rawId = String(tmdbId || '').trim();
  if (!rawId || !/^\d{1,12}$/.test(rawId)) return null;

  const appendFields =
    safeType === 'tv'
      ? 'credits,videos,content_ratings,watch/providers'
      : 'credits,videos,release_dates,watch/providers';

  try {
    const result = await fetchFromTmdb(`/${safeType}/${rawId}`, {
      append_to_response: appendFields,
    });
    if (!result.configured || !result.data) return null;

    const raw = result.data;
    const base = mapTmdbSummary(raw, safeType);

    let directorLabel = '—';
    if (safeType === 'tv') {
      const creators = Array.isArray(raw.created_by)
        ? raw.created_by.map((c) => c.name).filter((n) => typeof n === 'string')
        : [];
      directorLabel = creators.length > 0 ? creators.slice(0, 2).join(', ') : '—';
    } else {
      const crew = Array.isArray(raw.credits?.crew) ? raw.credits.crew : [];
      const directors = crew
        .filter((person) => person.job === 'Director' && typeof person.name === 'string')
        .map((person) => person.name);
      directorLabel = directors.length > 0 ? directors.slice(0, 2).join(', ') : '—';
    }

    const cast = Array.isArray(raw.credits?.cast)
      ? raw.credits.cast
          .slice(0, 6)
          .map((member) => member.name)
          .filter((name) => typeof name === 'string')
      : [];

    const videos = Array.isArray(raw.videos?.results) ? raw.videos.results : [];
    const trailer =
      videos.find(
        (v) =>
          v.site === 'YouTube' &&
          v.type === 'Trailer' &&
          v.official === true &&
          typeof v.key === 'string' &&
          /^[A-Za-z0-9_-]{6,20}$/.test(v.key)
      ) ||
      videos.find(
        (v) =>
          v.site === 'YouTube' &&
          (v.type === 'Trailer' || v.type === 'Teaser') &&
          typeof v.key === 'string' &&
          /^[A-Za-z0-9_-]{6,20}$/.test(v.key)
      );

    let certification = base.certification;
    if (safeType === 'tv') {
      const ratings = Array.isArray(raw.content_ratings?.results)
        ? raw.content_ratings.results
        : [];
      const match =
        ratings.find((r) => r.iso_3166_1 === 'IN' && r.rating) ||
        ratings.find((r) => r.iso_3166_1 === 'US' && r.rating);
      if (match) certification = String(match.rating).trim();
    } else {
      const releaseResults = Array.isArray(raw.release_dates?.results)
        ? raw.release_dates.results
        : [];
      const usRelease = releaseResults.find((r) => r.iso_3166_1 === 'US');
      if (usRelease && Array.isArray(usRelease.release_dates)) {
        const match = usRelease.release_dates.find(
          (entry) => typeof entry.certification === 'string' && entry.certification.trim()
        );
        if (match) certification = match.certification.trim();
      }
    }

    const watchProviders = extractWatchProviders(raw['watch/providers'], base.title);

    return {
      ...base,
      director: directorLabel,
      cast,
      certification,
      trailerKey: trailer ? trailer.key : undefined,
      watchProviders,
    };
  } catch {
    return null;
  }
}

export async function fetchMovieDetails(tmdbId, mediaType = 'movie') {
  return fetchMediaDetails(tmdbId, mediaType);
}

/**
 * Local filter across title, genre, director, cast, release year, and mediaType.
 */
export function filterMovies(movies, query, selectedGenre = 'All', mediaFilter = 'all') {
  const q = query.trim().toLowerCase();
  return movies.filter((movie) => {
    const type = movie.mediaType === 'tv' ? 'tv' : 'movie';
    if (mediaFilter !== 'all' && type !== mediaFilter) return false;
    const matchesGenre =
      selectedGenre === 'All' || movie.genres.includes(selectedGenre);
    if (!matchesGenre) return false;
    if (!q) return true;
    return (
      movie.title.toLowerCase().includes(q) ||
      String(movie.year).includes(q) ||
      movie.director.toLowerCase().includes(q) ||
      movie.genres.some((g) => g.toLowerCase().includes(q)) ||
      movie.cast.some((c) => c.toLowerCase().includes(q))
    );
  });
}

/**
 * Collect sorted unique genres for interactive filter controls.
 */
export function getAllGenres(movies) {
  const set = new Set();
  movies.forEach((m) => m.genres.forEach((g) => set.add(g)));
  return ['All', ...Array.from(set).sort()];
}

/**
 * Lookup a single curated movie by id.
 */
export function getMovieById(id) {
  return MOCK_MOVIES.find((m) => m.id === id) || null;
}
