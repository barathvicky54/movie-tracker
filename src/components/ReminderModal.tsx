import { useState, useEffect } from 'react';
import { X, Bell, Trash2, CalendarClock } from 'lucide-react';
import type { Movie, MovieReminder } from '../types/movie';
import { PosterArtwork } from './PosterArtwork';

interface ReminderModalProps {
  movie: Movie | null;
  existingReminder?: MovieReminder | null;
  onClose: () => void;
  onSave: (movie: Movie, remindAtMs: number) => void;
  onDelete: (reminderId: string) => void;
}

function toLocalDateTimeInput(ms: number): string {
  const date = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function getPresetMs(preset: 'tonight' | 'tomorrow' | 'weekend'): number {
  const now = new Date();
  const target = new Date(now);
  if (preset === 'tonight') {
    target.setHours(21, 0, 0, 0);
    if (target.getTime() <= now.getTime() + 60_000) {
      target.setDate(target.getDate() + 1);
    }
    return target.getTime();
  }
  if (preset === 'tomorrow') {
    target.setDate(now.getDate() + 1);
    target.setHours(20, 0, 0, 0);
    return target.getTime();
  }
  // Upcoming Saturday 7:00 PM
  const day = now.getDay();
  const daysUntilSat = day === 6 ? 7 : (6 - day + 7) % 7;
  target.setDate(now.getDate() + daysUntilSat);
  target.setHours(19, 0, 0, 0);
  return target.getTime();
}

export function ReminderModal({
  movie,
  existingReminder,
  onClose,
  onSave,
  onDelete,
}: ReminderModalProps) {
  const [dateTimeValue, setDateTimeValue] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!movie) return;
    const initialMs =
      existingReminder && !existingReminder.sent && existingReminder.remindAt > Date.now()
        ? existingReminder.remindAt
        : getPresetMs('tomorrow');
    setDateTimeValue(toLocalDateTimeInput(initialMs));
    setError(null);
  }, [movie, existingReminder]);

  useEffect(() => {
    if (!movie) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [movie, onClose]);

  if (!movie) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = new Date(dateTimeValue).getTime();
    if (!Number.isFinite(parsed)) {
      setError('Please pick a valid date and time.');
      return;
    }
    if (parsed <= Date.now() + 30_000) {
      setError('Please select a time in the future.');
      return;
    }
    setError(null);
    onSave(movie, parsed);
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reminder-modal-title"
    >
      <div className="absolute inset-0 bg-black/75 backdrop-blur-md" onClick={onClose} />

      <div className="relative z-10 w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl glass-modal p-6 animate-modal-enter">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close reminder dialog"
          className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] flex items-center justify-center text-zinc-400 hover:text-white transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-3.5 pr-8 mb-5">
          <div className="w-12 aspect-[2/3] rounded-xl overflow-hidden border border-white/15 shrink-0 bg-black">
            <PosterArtwork movie={movie} mode="poster" />
          </div>
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-amber-300 mb-0.5">
              <Bell className="w-3 h-3" />
              <span>Movie Reminder</span>
            </div>
            <h2
              id="reminder-modal-title"
              className="font-display text-lg font-semibold text-white truncate"
            >
              {movie.title}
            </h2>
            <p className="text-xs text-zinc-400 tabular-nums">{movie.year}</p>
          </div>
        </div>

        {/* Quick Presets */}
        <div className="grid grid-cols-3 gap-2 mb-4">
          {[
            { key: 'tonight' as const, label: 'Tonight 9 PM' },
            { key: 'tomorrow' as const, label: 'Tomorrow 8 PM' },
            { key: 'weekend' as const, label: 'This Weekend' },
          ].map((preset) => (
            <button
              key={preset.key}
              type="button"
              onClick={() => {
                setDateTimeValue(toLocalDateTimeInput(getPresetMs(preset.key)));
                setError(null);
              }}
              className="px-2.5 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.11] border border-white/[0.08] text-[11px] font-medium text-zinc-200 transition-colors cursor-pointer whitespace-nowrap"
            >
              {preset.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="reminder-datetime"
              className="flex items-center gap-1.5 text-xs font-medium text-zinc-300 mb-1.5"
            >
              <CalendarClock className="w-3.5 h-3.5 text-zinc-400" />
              <span>Remind me on</span>
            </label>
            <input
              id="reminder-datetime"
              type="datetime-local"
              value={dateTimeValue}
              onChange={(e) => {
                setDateTimeValue(e.target.value);
                setError(null);
              }}
              className="w-full h-12 px-4 rounded-2xl glass-surface text-sm text-white bg-[#121215] focus:outline-none focus:border-white/30 [color-scheme:dark]"
              required
            />
            {error && <p className="mt-1.5 text-xs text-rose-300">{error}</p>}
          </div>

          <div className="flex items-center gap-2.5 pt-1">
            <button
              type="submit"
              className="flex-1 inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-full glass-button-primary text-sm font-semibold cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              <span>{existingReminder && !existingReminder.sent ? 'Update Reminder' : 'Set Reminder'}</span>
            </button>

            {existingReminder && (
              <button
                type="button"
                onClick={() => onDelete(existingReminder.id)}
                aria-label="Remove reminder"
                className="w-11 h-11 inline-flex items-center justify-center rounded-full glass-button text-zinc-400 hover:text-rose-300 shrink-0 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </form>

        <p className="mt-4 text-[11px] text-zinc-500 leading-relaxed">
          Reminders sync to Firestore and deliver a notification at the exact scheduled time on enabled browsers.
        </p>
      </div>
    </div>
  );
}
