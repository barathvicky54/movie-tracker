import { useState, useRef, useEffect } from 'react';
import { Clapperboard, Search, LogOut, ChevronDown, Compass, Bookmark, CheckCircle2 } from 'lucide-react';
import type { TabId, UserProfile } from '../types/movie';

interface NavbarProps {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
  watchlistCount: number;
  watchedCount: number;
  user: UserProfile | null;
  onOpenSignIn: () => void;
  onSignOut: () => void;
  onSearchTrigger: () => void;
}

export function Navbar({
  activeTab,
  onTabChange,
  watchlistCount,
  watchedCount,
  user,
  onOpenSignIn,
  onSignOut,
  onSearchTrigger,
}: NavbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const tabs: { id: TabId; label: string; count?: number; icon: typeof Compass }[] = [
    { id: 'home', label: 'Home', icon: Compass },
    { id: 'watchlist', label: 'Watchlist', count: watchlistCount, icon: Bookmark },
    { id: 'watched', label: 'Watched', count: watchedCount, icon: CheckCircle2 },
  ];

  return (
    <>
      {/* Top Floating Glass Pill Bar */}
      <header className="fixed top-3 sm:top-4 inset-x-0 z-40 px-3 sm:px-6 pointer-events-none">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-3 sm:gap-6 px-3.5 sm:px-5 h-14 rounded-full glass-pill-nav pointer-events-auto">
          {/* Brand */}
          <button
            type="button"
            onClick={() => onTabChange('home')}
            className="flex items-center gap-2 text-white font-display font-semibold tracking-tight text-base sm:text-lg whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 rounded-full px-1 cursor-pointer"
          >
            <Clapperboard className="w-[18px] h-[18px] text-amber-400" strokeWidth={2.2} />
            <span>Cine Vault</span>
          </button>

          {/* Desktop Centered Navigation Pill Tabs */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-1 bg-black/30 p-1 rounded-full border border-white/[0.08]"
          >
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onTabChange(tab.id)}
                  className={`relative flex items-center gap-1.5 px-4 py-1.5 rounded-full text-[13px] font-medium whitespace-nowrap shrink-0 transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 ${
                    active
                      ? 'bg-white/[0.14] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]'
                      : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.05]'
                  }`}
                >
                  <span>{tab.label}</span>
                  {typeof tab.count === 'number' && (
                    <span
                      className={`tabular-nums text-[11px] font-semibold leading-none px-1.5 py-0.5 rounded-full transition-colors ${
                        active ? 'bg-white/20 text-white' : 'bg-white/[0.08] text-zinc-300'
                      }`}
                    >
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right Controls */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onSearchTrigger}
              aria-label="Search movies"
              className="flex items-center justify-center w-9 h-9 rounded-full text-zinc-300 hover:text-white bg-white/[0.04] hover:bg-white/[0.11] border border-white/[0.08] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
            >
              <Search className="w-4 h-4" />
            </button>

            {user ? (
              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  className="flex items-center gap-2 pl-1 pr-2.5 h-9 rounded-full glass-button text-xs font-medium text-white whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
                >
                  {user.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt={user.displayName}
                      referrerPolicy="no-referrer"
                      className="w-7 h-7 rounded-full object-cover border border-white/15"
                    />
                  ) : (
                    <span className="w-7 h-7 rounded-full bg-gradient-to-br from-amber-300/90 to-amber-600/90 text-[#09090b] font-semibold text-[11px] flex items-center justify-center">
                      {user.initials}
                    </span>
                  )}
                  <span className="hidden sm:inline max-w-[100px] truncate">
                    {user.displayName.split(' ')[0]}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
                </button>

                {menuOpen && (
                  <div className="absolute right-0 mt-2.5 w-60 rounded-2xl glass-modal p-2 animate-modal-enter z-50">
                    <div className="px-3 py-2 border-b border-white/[0.08]">
                      <p className="text-sm font-medium text-white truncate">{user.displayName}</p>
                      <p className="text-xs text-zinc-400 truncate">{user.email}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onSignOut();
                      }}
                      className="mt-1.5 w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-medium text-zinc-300 hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Sign out</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenSignIn}
                className="flex items-center gap-2 h-9 px-3.5 sm:px-4 rounded-full glass-button-primary text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
              >
                <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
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
                <span>Sign In</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Floating Bottom Glass Tab Bar */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-3 inset-x-3 z-40 rounded-full glass-pill-nav p-1.5 flex items-center justify-between gap-1"
      >
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={`flex-1 flex items-center justify-center gap-1.5 min-h-[42px] px-2 rounded-full text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
                active
                  ? 'bg-white/[0.16] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]'
                  : 'text-zinc-400 hover:text-zinc-100'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{tab.label}</span>
              {typeof tab.count === 'number' && (
                <span
                  className={`tabular-nums text-[10px] font-semibold leading-none px-1.5 py-0.5 rounded-full ${
                    active ? 'bg-white/20 text-white' : 'bg-white/[0.08] text-zinc-300'
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </>
  );
}
