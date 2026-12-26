/**
 * Cine Vault Movie API Service Layer
 * ----------------------------------
 * Uses same-origin backend proxy routes (`/api/tmdb/*`) so your TMDB API key
 * stays safely on the server via `process.env.TMDB_API_KEY`.
 * Falls back gracefully to the curated local catalog if `TMDB_API_KEY` is not
 * yet configured in AI Studio Settings -> Secrets.
 */

export const TMDB_PROXY_BASE = '/api/tmdb';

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

/**
 * Fetch trending movies and/or web series from the secure backend TMDB proxy.
 */
export async function fetchTrendingMovies(mediaFilter = 'all') {
  try {
    const res = await fetch(`${TMDB_PROXY_BASE}/trending?type=${encodeURIComponent(mediaFilter)}`);
    if (!res.ok) {
      return { movies: MOCK_MOVIES, configured: true, error: true };
    }
    const data = await res.json();
    if (!data.configured || !Array.isArray(data.results) || data.results.length === 0) {
      const localFiltered =
        mediaFilter === 'tv' ? [] : MOCK_MOVIES.map((m) => ({ ...m, mediaType: 'movie' }));
      return {
        movies: mediaFilter === 'all' ? MOCK_MOVIES : localFiltered,
        configured: Boolean(data.configured),
        error: false,
      };
    }
    const curatedSpotlights = MOCK_MOVIES.filter((m) => m.isSpotlight);
    const live = data.results.map((m, idx) => ({
      ...m,
      mediaType: m.mediaType === 'tv' ? 'tv' : 'movie',
      isSpotlight: idx < 3 && Boolean(m.backdropUrl),
    }));
    return {
      movies: live,
      spotlights:
        live.filter((m) => m.isSpotlight).length >= 2
          ? live.filter((m) => m.isSpotlight)
          : curatedSpotlights,
      configured: true,
      error: false,
    };
  } catch {
    return { movies: MOCK_MOVIES, configured: false, error: true };
  }
}

export async function fetchMovies() {
  const result = await fetchTrendingMovies('all');
  return result.movies;
}

/**
 * Search movies & web series live through the backend TMDB proxy (`/search/multi`, `/search/movie`, `/search/tv`).
 */
export async function searchMoviesLive(query, signal, mediaFilter = 'all') {
  const clean = query.trim();
  if (!clean) {
    return { configured: true, results: [], totalResults: 0, error: null };
  }

  try {
    const params = new URLSearchParams({
      query: clean,
      type: mediaFilter,
    });
    const res = await fetch(`${TMDB_PROXY_BASE}/search?${params.toString()}`, { signal });
    if (!res.ok) {
      return {
        configured: true,
        results: [],
        totalResults: 0,
        error: 'Unable to reach TMDB search right now.',
      };
    }
    const data = await res.json();
    return {
      configured: Boolean(data.configured),
      results: Array.isArray(data.results) ? data.results : [],
      totalResults: Number(data.totalResults || 0),
      error: data.error || null,
    };
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw err;
    }
    return {
      configured: false,
      results: [],
      totalResults: 0,
      error: 'Search request failed.',
    };
  }
}

/**
 * Discover movies and/or web series via backend TMDB proxy using official genre ID, sort option, and media type.
 */
export async function discoverMoviesByGenre(genreName = 'All', sortKey = 'popular', mediaFilter = 'all') {
  const genreEntry = TMDB_GENRES.find((g) => g.name === genreName);
  const genreId = genreEntry && genreEntry.id !== 'All' ? genreEntry.id : '';
  const sortBy = SORT_TO_TMDB[sortKey] || 'popularity.desc';

  try {
    const params = new URLSearchParams({ sortBy, type: mediaFilter });
    if (genreId) params.set('genreId', genreId);
    const res = await fetch(`${TMDB_PROXY_BASE}/discover?${params.toString()}`);
    if (!res.ok) {
      return { configured: true, results: [], error: 'Unable to load genre results.' };
    }
    const data = await res.json();
    return {
      configured: Boolean(data.configured),
      results: Array.isArray(data.results) ? data.results : [],
      error: data.error || null,
    };
  } catch {
    return { configured: false, results: [], error: null };
  }
}

/**
 * Hydrate full TMDB movie or TV series details (credits, trailer, watch providers).
 */
export async function fetchMediaDetails(tmdbId, mediaType = 'movie') {
  const safeType = mediaType === 'tv' ? 'tv' : 'movie';
  if (!tmdbId || !/^\d+$/.test(String(tmdbId))) return null;
  try {
    const res = await fetch(`${TMDB_PROXY_BASE}/details/${safeType}/${tmdbId}`);
    if (!res.ok) return null;
    const data = await res.json();
    return data.configured && data.movie ? data.movie : null;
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
