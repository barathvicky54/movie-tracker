import { useState, useEffect, useMemo } from 'react';
import { Star, Trash2, MessageSquare, Send, Loader2 } from 'lucide-react';
import type { MediaType, MovieReview, UserProfile } from '../types/movie';
import {
  subscribeToMovieReviews,
  addMovieReview,
  deleteMovieReview,
} from '../services/firebaseConfig';

interface MovieReviewsProps {
  movieId: string;
  mediaType?: MediaType;
  user: UserProfile | null;
  onRequestSignIn: () => void;
  onNotify: (title: string, subtitle?: string, tone?: 'success' | 'info') => void;
}

function formatRelativeDate(timestamp: number): string {
  const diffSec = Math.floor((Date.now() - timestamp) / 1000);
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return new Date(timestamp).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function MovieReviews({
  movieId,
  mediaType = 'movie',
  user,
  onRequestSignIn,
  onNotify,
}: MovieReviewsProps) {
  const [reviews, setReviews] = useState<MovieReview[]>([]);
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    setReviews([]);
    setFormError(null);
    const unsub = subscribeToMovieReviews(movieId, (items: MovieReview[]) => {
      setReviews(items);
    });
    return () => unsub();
  }, [movieId]);

  const avgRating = useMemo(() => {
    if (reviews.length === 0) return null;
    const sum = reviews.reduce((acc, r) => acc + Number(r.rating || 0), 0);
    return (sum / reviews.length).toFixed(1);
  }, [reviews]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onRequestSignIn();
      return;
    }
    const trimmed = comment.trim();
    if (!trimmed) {
      setFormError('Please write a comment before posting.');
      return;
    }
    setSubmitting(true);
    setFormError(null);
    try {
      const saved = (await addMovieReview(movieId, user, rating, trimmed, mediaType)) as MovieReview;
      // Ensure immediate display even before snapshot echo
      setReviews((prev) =>
        prev.some((r) => r.id === saved.id) ? prev : [saved, ...prev]
      );
      setComment('');
      setRating(5);
      onNotify(
        'Review posted',
        `Visible to everyone on this ${mediaType === 'tv' ? 'series' : 'movie'} page`,
        'success'
      );
    } catch (err) {
      setFormError((err as Error)?.message || 'Unable to post review.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (review: MovieReview) => {
    if (!user || review.userId !== user.uid) return;
    setReviews((prev) => prev.filter((r) => r.id !== review.id));
    await deleteMovieReview(movieId, review.id, user.uid);
    onNotify('Review deleted', undefined, 'info');
  };

  const displayedStars = hoverRating || rating;

  return (
    <div className="mt-7 pt-6 border-t border-white/[0.08] space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-amber-300" />
          <h3 className="font-display text-base font-semibold text-white">
            Ratings & Reviews
          </h3>
          <span className="text-xs text-zinc-400 tabular-nums">
            · {reviews.length} {reviews.length === 1 ? 'review' : 'reviews'}
          </span>
        </div>

        {avgRating && (
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300 tabular-nums">
            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
            <span>{avgRating}</span>
            <span className="text-zinc-400 font-normal">/ 5 community</span>
          </div>
        )}
      </div>

      {/* Review Composer */}
      {user ? (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl bg-white/[0.03] border border-white/[0.08] p-4 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-medium text-zinc-300">Your rating</span>
            <div className="flex items-center gap-1" role="radiogroup" aria-label="Star rating">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  role="radio"
                  aria-checked={rating === star}
                  aria-label={`Rate ${star} star${star > 1 ? 's' : ''}`}
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  onClick={() => setRating(star)}
                  className="p-1 cursor-pointer transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/60 rounded"
                >
                  <Star
                    className={`w-5 h-5 transition-colors ${
                      star <= displayedStars
                        ? 'fill-amber-400 text-amber-400'
                        : 'text-zinc-600 hover:text-zinc-400'
                    }`}
                  />
                </button>
              ))}
              <span className="ml-1.5 text-xs font-semibold text-zinc-300 tabular-nums">
                {rating}/5
              </span>
            </div>
          </div>

          <textarea
            value={comment}
            onChange={(e) => {
              setComment(e.target.value);
              if (formError) setFormError(null);
            }}
            rows={3}
            maxLength={1000}
            placeholder={
              mediaType === 'tv'
                ? 'Share your thoughts on this web series...'
                : 'Share your thoughts on this film...'
            }
            aria-label={mediaType === 'tv' ? 'Write a series review' : 'Write a movie review'}
            className="w-full rounded-xl bg-black/40 border border-white/[0.1] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-white/25 resize-none"
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            {formError ? (
              <p className="text-xs text-rose-300">{formError}</p>
            ) : (
              <span className="text-[11px] text-zinc-500 tabular-nums">
                {comment.length}/1000
              </span>
            )}
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full glass-button-primary text-xs font-semibold cursor-pointer disabled:opacity-60"
            >
              {submitting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Send className="w-3.5 h-3.5" />
              )}
              <span>Post Review</span>
            </button>
          </div>
        </form>
      ) : (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl bg-white/[0.03] border border-white/[0.08] p-4">
          <p className="text-xs sm:text-sm text-zinc-400">
            Sign in with Google to rate this {mediaType === 'tv' ? 'series' : 'movie'} and share a public review.
          </p>
          <button
            type="button"
            onClick={onRequestSignIn}
            className="px-4 py-2 rounded-full glass-button text-xs font-medium text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            Sign in to review
          </button>
        </div>
      )}

      {/* Public Review List */}
      {reviews.length === 0 ? (
        <p className="text-xs text-zinc-500 py-2">
          No reviews yet. Be the first to share what you thought.
        </p>
      ) : (
        <ul className="space-y-3">
          {reviews.map((review) => {
            const isOwner = Boolean(user && review.userId === user.uid);
            return (
              <li
                key={review.id}
                className="rounded-2xl bg-white/[0.025] border border-white/[0.07] p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {review.userPhotoURL ? (
                      <img
                        src={review.userPhotoURL}
                        alt={review.userName}
                        referrerPolicy="no-referrer"
                        className="w-8 h-8 rounded-full object-cover border border-white/15 shrink-0"
                      />
                    ) : (
                      <span className="w-8 h-8 rounded-full bg-white/10 text-zinc-200 text-xs font-semibold flex items-center justify-center shrink-0">
                        {(review.userName || 'U').slice(0, 1).toUpperCase()}
                      </span>
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-white truncate">
                        {review.userName}
                      </p>
                      <div className="flex items-center gap-2 text-[11px] text-zinc-400">
                        <span className="inline-flex items-center gap-0.5 text-amber-300">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star
                              key={i}
                              className={`w-3 h-3 ${
                                i < review.rating
                                  ? 'fill-amber-400 text-amber-400'
                                  : 'text-zinc-600'
                              }`}
                            />
                          ))}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{formatRelativeDate(review.createdAt)}</span>
                      </div>
                    </div>
                  </div>

                  {isOwner && (
                    <button
                      type="button"
                      onClick={() => handleDelete(review)}
                      aria-label="Delete your review"
                      className="p-2 rounded-full text-zinc-500 hover:text-rose-300 hover:bg-rose-500/10 transition-colors shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <p className="mt-2.5 text-sm text-zinc-200 leading-relaxed whitespace-pre-wrap break-words">
                  {review.comment}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
