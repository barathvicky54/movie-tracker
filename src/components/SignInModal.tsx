import { useEffect } from 'react';
import { X, Clapperboard, ShieldCheck, AlertCircle, Loader2 } from 'lucide-react';

interface SignInModalProps {
  open: boolean;
  loading: boolean;
  error: string | null;
  onClose: () => void;
  onConfirmGoogleSignIn: () => void;
}

export function SignInModal({
  open,
  loading,
  error,
  onClose,
  onConfirmGoogleSignIn,
}: SignInModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !loading) onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, loading, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="signin-modal-title"
    >
      <div
        className="absolute inset-0 bg-black/75 backdrop-blur-md"
        onClick={() => {
          if (!loading) onClose();
        }}
      />

      <div className="relative z-10 w-full max-w-md rounded-3xl glass-modal p-7 sm:p-8 animate-modal-enter">
        <button
          type="button"
          disabled={loading}
          onClick={onClose}
          aria-label="Close sign in dialog"
          className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] flex items-center justify-center text-zinc-400 hover:text-white transition-colors cursor-pointer disabled:opacity-50"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex flex-col items-center text-center">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-400/20 to-amber-500/5 border border-amber-400/25 flex items-center justify-center mb-5">
            <Clapperboard className="w-6 h-6 text-amber-300" />
          </div>

          <h2 id="signin-modal-title" className="font-display text-2xl font-semibold text-white tracking-tight">
            Sign in to Cine Vault
          </h2>
          <p className="mt-2 text-sm text-zinc-400 leading-relaxed max-w-xs">
            Sign in with your Google account to save your Watchlist, Watched library, and recent searches.
          </p>

          {error && (
            <div className="mt-5 w-full rounded-2xl bg-rose-500/10 border border-rose-400/25 px-4 py-3 text-left flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-rose-300 shrink-0 mt-0.5" />
              <p className="text-xs text-rose-100 leading-relaxed">{error}</p>
            </div>
          )}

          <button
            type="button"
            disabled={loading}
            onClick={onConfirmGoogleSignIn}
            className="mt-7 w-full h-12 rounded-full glass-button-primary flex items-center justify-center gap-3 text-sm font-semibold cursor-pointer disabled:opacity-70 disabled:cursor-wait"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Connecting to Google...</span>
              </>
            ) : (
              <>
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                <span>Continue with Google</span>
              </>
            )}
          </button>

          <div className="mt-5 flex items-center gap-2 text-xs text-zinc-500">
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
            <span>Secured with Firebase Authentication.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
