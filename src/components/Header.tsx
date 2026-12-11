import React from 'react';
import { Menu, Calendar, LogOut, Share2, Search, Sun, Moon, X } from 'lucide-react';
import { User } from '../types';
import { PWAInstallButton } from './PWAInstallButton';

interface HeaderProps {
  pageTitle: string;
  currentPage: string;
  currentUser: User | null;
  onLogout: () => void;
  onToggleMobileMenu: () => void;
  onOpenShareModal?: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
}

export const Header: React.FC<HeaderProps> = ({
  pageTitle,
  currentUser,
  onLogout,
  onToggleMobileMenu,
  onOpenShareModal,
  theme,
  onToggleTheme,
  searchQuery,
  onSearchChange,
}) => {
  const todayFormatted = new Intl.DateTimeFormat('fr-FR', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date());

  const capitalize = (str: string) => str.charAt(0).toUpperCase() + str.slice(1);

  return (
    <header className="no-print sticky top-3 z-30 rounded-[24px] bg-white/95 dark:bg-[#0f1a33]/95 backdrop-blur-md border border-blue-100/90 dark:border-blue-900/50 px-4 sm:px-5 py-3 flex items-center justify-between gap-3 shadow-xs transition-colors">
      {/* Left: Mobile menu + Title + Live Search Pill */}
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <button
          type="button"
          onClick={onToggleMobileMenu}
          className="p-2 -ml-1 rounded-full text-blue-900 dark:text-white hover:bg-blue-50 dark:hover:bg-slate-800 lg:hidden focus:outline-hidden focus:ring-2 focus:ring-blue-600 shrink-0 cursor-pointer"
          aria-label="Ouvrir le menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="min-w-0 hidden sm:block">
          <h2 className="text-base sm:text-lg font-extrabold text-blue-950 dark:text-white tracking-tight truncate">
            {pageTitle}
          </h2>
          <div className="flex items-center gap-1.5 text-[11px] text-blue-600 dark:text-blue-300 font-semibold whitespace-nowrap">
            <Calendar className="w-3 h-3 shrink-0" />
            <span>{capitalize(todayFormatted)}</span>
          </div>
        </div>

        {/* Fernly Pill Search Input */}
        <div className="relative flex-1 max-w-xs sm:ml-2">
          <Search className="w-4 h-4 text-slate-400 dark:text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Rechercher une séance..."
            aria-label="Rechercher une séance ou une note"
            className="w-full pl-9 pr-8 py-2 rounded-full bg-slate-100/90 dark:bg-slate-800/90 border border-transparent focus:border-blue-400 dark:focus:border-blue-500 text-xs font-medium text-blue-950 dark:text-white placeholder:text-slate-400 outline-hidden transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Effacer la recherche"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 rounded-full text-slate-400 hover:text-blue-700 dark:hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Right: Theme Toggle, Share, Install App & User Profile */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onToggleTheme}
          title={theme === 'dark' ? 'Passer au mode clair' : 'Passer au mode sombre'}
          aria-label="Changer le thème"
          className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-slate-700 text-blue-900 dark:text-blue-200 flex items-center justify-center transition-colors cursor-pointer shrink-0"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        {onOpenShareModal && (
          <button
            type="button"
            onClick={onOpenShareModal}
            title="Partager la plateforme et ses données"
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-full fy-ghost text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
          >
            <Share2 className="w-3.5 h-3.5 text-blue-700 dark:text-blue-300 shrink-0" />
            <span className="hidden md:inline">Partager</span>
          </button>
        )}

        <div className="shrink-0">
          <PWAInstallButton variant="compact" />
        </div>

        {currentUser && (
          <div className="flex items-center gap-2 pl-1.5 border-l border-blue-100 dark:border-blue-900/50 shrink-0">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-600 to-blue-800 text-white flex items-center justify-center font-bold text-xs shadow-xs shrink-0">
              {currentUser.name.charAt(0).toUpperCase()}
            </div>
            <div className="hidden xl:block text-left">
              <div className="text-xs font-bold text-blue-950 dark:text-white leading-tight whitespace-nowrap">
                {currentUser.name}
              </div>
              <div className="text-[10px] text-blue-600 dark:text-blue-300 font-semibold whitespace-nowrap">
                {currentUser.role}
              </div>
            </div>
            <button
              type="button"
              onClick={onLogout}
              title="Se déconnecter"
              aria-label="Se déconnecter"
              className="w-9 h-9 rounded-full text-slate-500 dark:text-slate-300 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </header>
  );
};
