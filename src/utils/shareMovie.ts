import type { Movie } from '../types/movie';

export function getMediaType(movie: Movie): 'movie' | 'tv' {
  return movie.mediaType === 'tv' ? 'tv' : 'movie';
}

export function getReviewDocKey(movie: Movie): string {
  const type = getMediaType(movie);
  if (movie.tmdbId) {
    return type === 'tv' ? `tv_${movie.tmdbId}` : String(movie.tmdbId);
  }
  return movie.id;
}

export function buildMovieShareUrl(movie: Movie): string {
  const type = getMediaType(movie);
  const shareId = movie.tmdbId ? String(movie.tmdbId) : movie.id;
  const url = new URL(window.location.origin + window.location.pathname);
  url.searchParams.set('type', type);
  url.searchParams.set('id', shareId);
  return url.toString();
}

export function buildWhatsAppShareUrl(movie: Movie): string {
  const link = buildMovieShareUrl(movie);
  const label = getMediaType(movie) === 'tv' ? 'series' : 'movie';
  const text = `Check out the ${label} "${movie.title}" (${movie.year}) on Cine Vault — ${link}`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export async function shareMovieLink(movie: Movie): Promise<'shared' | 'copied' | 'cancelled' | 'failed'> {
  const url = buildMovieShareUrl(movie);
  const label = getMediaType(movie) === 'tv' ? 'Web Series' : 'Movie';
  const shareData = {
    title: `${movie.title} (${label}) — Cine Vault`,
    text: `Check out "${movie.title}" (${movie.year}) on Cine Vault`,
    url,
  };

  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share(shareData);
      return 'shared';
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') {
        return 'cancelled';
      }
    }
  }

  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(url);
      return 'copied';
    }
  } catch {
    // Fall through
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = url;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok ? 'copied' : 'failed';
  } catch {
    return 'failed';
  }
}
