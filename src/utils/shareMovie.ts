import type { Movie } from '../types/movie';

export function buildMovieShareUrl(movie: Movie): string {
  const shareId = movie.tmdbId ? String(movie.tmdbId) : movie.id;
  const url = new URL(window.location.origin + window.location.pathname);
  url.searchParams.set('movie', shareId);
  return url.toString();
}

export function buildWhatsAppShareUrl(movie: Movie): string {
  const link = buildMovieShareUrl(movie);
  const text = `Check out "${movie.title}" (${movie.year}) on Cine Vault — ${link}`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export async function shareMovieLink(movie: Movie): Promise<'shared' | 'copied' | 'cancelled' | 'failed'> {
  const url = buildMovieShareUrl(movie);
  const shareData = {
    title: `${movie.title} — Cine Vault`,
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
      // Fall through to clipboard copy
    }
  }

  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(url);
      return 'copied';
    }
  } catch {
    // Fall through to legacy textarea copy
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
