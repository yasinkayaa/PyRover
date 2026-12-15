import React from 'react';
import { StudentProfile } from '../types/game';

export type AppView = 'play' | 'map' | 'leaderboard' | 'badges' | 'profile';

interface TopNavProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  profile: StudentProfile;
  authLoading: boolean;
  onSignIn: () => void;
}

export const TopNav: React.FC<TopNavProps> = ({
  activeView,
  onNavigate,
  profile,
  authLoading,
  onSignIn,
}) => {
  const navItems: { id: AppView; label: string }[] = [
    { id: 'play', label: 'Oyun Alanı' },
    { id: 'map', label: 'Bölümler' },
    { id: 'leaderboard', label: 'Sıralama' },
    { id: 'badges', label: 'Rozetler' },
    { id: 'profile', label: 'Profil' },
  ];

  return (
    <header className="h-14 bg-white border-b border-slate-200 px-5 sm:px-6 flex items-center justify-between gap-8 shrink-0">
      {/* Zone 1: Single-line brand wordmark */}
      <button
        type="button"
        onClick={() => onNavigate('play')}
        className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 rounded"
      >
        PyRover Akademi
      </button>

      {/* Zone 2: 4 clean single-line navigation links */}
      <nav aria-label="Ana menü" className="flex items-center gap-5 sm:gap-7 overflow-x-auto">
        {navItems.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isActive
                  ? 'text-blue-600'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {item.label}
              {isActive && (
                <span className="absolute left-0 right-0 -bottom-[17px] h-0.5 bg-blue-600" />
              )}
            </button>
          );
        })}
      </nav>

      {/* Zone 3: 1 primary action */}
      <div className="shrink-0">
        {profile.isGuest ? (
          <button
            type="button"
            disabled={authLoading}
            onClick={onSignIn}
            className="px-4 py-2 text-xs sm:text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {authLoading ? 'Bağlanıyor...' : 'Giriş Yap'}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className="px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 max-w-[160px] truncate cursor-pointer"
          >
            {profile.displayName}
          </button>
        )}
      </div>
    </header>
  );
};
