import { useEffect } from 'react';
import {
  X,
  Search,
  Bookmark,
  Bell,
  Star,
  Share2,
  Clapperboard,
} from 'lucide-react';

interface WelcomeModalProps {
  open: boolean;
  userName?: string;
  onDismiss: () => void;
}

const HIGHLIGHTS = [
  {
    icon: Search,
    title: 'Discover movies & series',
    description: 'Search live titles, filter by genre, sort by rating, and check where to stream in India.',
  },
  {
    icon: Bookmark,
    title: 'Personal Watchlist & Watched',
    description: 'Save titles to watch later and move completed films to your synced Watched library.',
  },
  {
    icon: Bell,
    title: 'Custom reminders & weekend nudges',
    description: 'Schedule exact "Notify Me" alerts for any movie and get gentle weekend watchlist pushes.',
  },
  {
    icon: Star,
    title: 'Star ratings & public reviews',
    description: 'Rate films from 1 to 5 stars, share your thoughts, and read community reviews.',
  },
  {
    icon: Share2,
    title: 'Instant WhatsApp & link sharing',
    description: 'Share a direct link to any movie page so friends jump straight to its details.',
  },
];

export function WelcomeModal({ open, userName, onDismiss }: WelcomeModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDismiss();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onDismiss]);

  if (!open) return null;

  const firstName = userName ? userName.split(' ')[0] : '';

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-modal-title"
    >
      <div
        className="absolute inset-0 bg-black/80 backdrop-blur-md"
        onClick={onDismiss}
      />

      <div className="relative z-10 w-full sm:max-w-lg max-h-[92dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl glass-modal p-6 sm:p-8 animate-modal-enter">
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Close welcome dialog"
          className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] flex items-center justify-center text-zinc-400 hover:text-white transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-400/25 to-amber-500/5 border border-amber-400/30 flex items-center justify-center shrink-0">
            <Clapperboard className="w-5 h-5 text-amber-300" />
          </div>
          <div>
            <h2
              id="welcome-modal-title"
              className="font-display text-2xl font-semibold text-white tracking-tight"
            >
              Welcome{firstName ? `, ${firstName}` : ' to Cine Vault'}
            </h2>
            <p className="text-xs text-zinc-400">Your personal cinema tracker is ready.</p>
          </div>
        </div>

        <ul className="mt-5 space-y-3">
          {HIGHLIGHTS.map((item) => {
            const Icon = item.icon;
            return (
              <li
                key={item.title}
                className="flex items-start gap-3.5 p-3 rounded-2xl bg-white/[0.035] border border-white/[0.07]"
              >
                <span className="w-9 h-9 rounded-xl bg-white/[0.07] border border-white/[0.1] flex items-center justify-center text-amber-300 shrink-0 mt-0.5">
                  <Icon className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-white">{item.title}</p>
                  <p className="text-xs text-zinc-400 leading-relaxed mt-0.5">
                    {item.description}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>

        <button
          type="button"
          onClick={onDismiss}
          className="mt-6 w-full min-h-[46px] rounded-full glass-button-primary text-sm font-semibold cursor-pointer"
        >
          Got it
        </button>
      </div>
    </div>
  );
}
