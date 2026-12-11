import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  LayoutDashboard,
  Calendar,
  SunMedium,
  FileText,
  MoreHorizontal,
  Share2,
  TrendingUp,
  Users,
  Settings,
  Home,
  LogOut,
  Sun,
  Moon,
  X,
} from 'lucide-react';
import { User } from '../types';
import { FY_EASE } from './ui/fernly-project-dashboard';
import { PWAInstallButton } from './PWAInstallButton';

interface BottomNavProps {
  currentPage: string;
  setCurrentPage: (page: string) => void;
  currentUser: User | null;
  onOpenShareModal: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onLogout: () => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  currentPage,
  setCurrentPage,
  currentUser,
  onOpenShareModal,
  theme,
  onToggleTheme,
  onLogout,
}) => {
  const [moreOpen, setMoreOpen] = useState(false);

  const navItems = [
    { id: 'dashboard', label: 'Accueil', icon: LayoutDashboard },
    { id: 'mercredi', label: 'Maison', icon: Calendar },
    { id: 'dimanche', label: 'Dimanche', icon: SunMedium },
    { id: 'rapport-mensuel', label: 'Mensuel', icon: FileText },
  ];

  const isMoreActive = ['rapport-annuel', 'utilisateurs', 'parametres'].includes(currentPage);

  const handleNavigate = (page: string) => {
    setCurrentPage(page);
    setMoreOpen(false);
  };

  return (
    <>
      {/* Fernly-style "Plus" Sheet on Mobile */}
      <AnimatePresence>
        {moreOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMoreOpen(false)}
              className="fixed inset-0 z-40 bg-blue-950/50 backdrop-blur-xs lg:hidden"
            />
            <motion.div
              initial={{ y: '100%', opacity: 0.6 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: '100%', opacity: 0.6 }}
              transition={{ duration: 0.28, ease: FY_EASE }}
              className="no-print fixed bottom-20 left-3 right-3 z-50 rounded-[26px] bg-white dark:bg-[#0f1a33] border border-blue-100 dark:border-blue-900/60 shadow-2xl p-4 lg:hidden space-y-3"
            >
              <div className="flex items-center justify-between px-1">
                <span className="text-xs font-extrabold uppercase tracking-wider text-blue-700 dark:text-blue-300">
                  Plus d&apos;options
                </span>
                <button
                  type="button"
                  onClick={() => setMoreOpen(false)}
                  className="p-1.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleNavigate('rapport-annuel')}
                  className="flex items-center gap-2.5 p-3 rounded-2xl bg-blue-50/70 dark:bg-slate-800/70 text-blue-950 dark:text-white text-xs font-bold text-left"
                >
                  <TrendingUp className="w-4 h-4 text-blue-700 dark:text-blue-300 shrink-0" />
                  <span>Rapport Annuel</span>
                </button>

                {currentUser?.role === 'Administrateur' && (
                  <button
                    type="button"
                    onClick={() => handleNavigate('utilisateurs')}
                    className="flex items-center gap-2.5 p-3 rounded-2xl bg-blue-50/70 dark:bg-slate-800/70 text-blue-950 dark:text-white text-xs font-bold text-left"
                  >
                    <Users className="w-4 h-4 text-blue-700 dark:text-blue-300 shrink-0" />
                    <span>Utilisateurs</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => handleNavigate('parametres')}
                  className="flex items-center gap-2.5 p-3 rounded-2xl bg-blue-50/70 dark:bg-slate-800/70 text-blue-950 dark:text-white text-xs font-bold text-left"
                >
                  <Settings className="w-4 h-4 text-blue-700 dark:text-blue-300 shrink-0" />
                  <span>Paramètres</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMoreOpen(false);
                    onOpenShareModal();
                  }}
                  className="flex items-center gap-2.5 p-3 rounded-2xl bg-blue-50/70 dark:bg-slate-800/70 text-blue-950 dark:text-white text-xs font-bold text-left"
                >
                  <Share2 className="w-4 h-4 text-blue-700 dark:text-blue-300 shrink-0" />
                  <span>Partager données</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onToggleTheme();
                    setMoreOpen(false);
                  }}
                  className="flex items-center gap-2.5 p-3 rounded-2xl bg-blue-50/70 dark:bg-slate-800/70 text-blue-950 dark:text-white text-xs font-bold text-left"
                >
                  {theme === 'dark' ? (
                    <Sun className="w-4 h-4 text-blue-300 shrink-0" />
                  ) : (
                    <Moon className="w-4 h-4 text-blue-700 shrink-0" />
                  )}
                  <span>{theme === 'dark' ? 'Mode Clair' : 'Mode Sombre'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleNavigate('accueil')}
                  className="flex items-center gap-2.5 p-3 rounded-2xl bg-blue-50/70 dark:bg-slate-800/70 text-blue-950 dark:text-white text-xs font-bold text-left"
                >
                  <Home className="w-4 h-4 text-blue-700 dark:text-blue-300 shrink-0" />
                  <span>Page Publique</span>
                </button>

                <PWAInstallButton
                  variant="mobile-tile"
                  onActionClick={() => setMoreOpen(false)}
                />
              </div>

              <button
                type="button"
                onClick={() => {
                  setMoreOpen(false);
                  onLogout();
                }}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-2xl bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400 text-xs font-bold"
              >
                <LogOut className="w-4 h-4" />
                <span>Déconnexion</span>
              </button>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Floating Fernly Pill Bottom TabBar */}
      <nav className="no-print fixed bottom-3 left-3 right-3 z-40 rounded-[24px] bg-white/95 dark:bg-[#0f1a33]/95 backdrop-blur-xl border border-blue-100/90 dark:border-blue-900/60 shadow-xl lg:hidden safe-bottom">
        <div className="flex items-center justify-around px-1.5 py-1.5 max-w-md mx-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentPage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setMoreOpen(false);
                  setCurrentPage(item.id);
                }}
                className={`relative flex flex-col items-center justify-center flex-1 py-1.5 px-1 rounded-2xl transition-colors cursor-pointer ${
                  isActive
                    ? 'text-white font-bold'
                    : 'text-slate-500 dark:text-slate-400 hover:text-blue-900 dark:hover:text-white font-semibold'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="mdg-mobile-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0.5 rounded-2xl bg-blue-700 dark:bg-blue-600 shadow-xs"
                  />
                )}
                <Icon className="w-4 h-4 relative z-10" />
                <span className="text-[10px] leading-tight mt-1 tracking-tight text-center truncate max-w-[68px] relative z-10">
                  {item.label}
                </span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setMoreOpen((v) => !v)}
            className={`relative flex flex-col items-center justify-center flex-1 py-1.5 px-1 rounded-2xl transition-colors cursor-pointer ${
              moreOpen || isMoreActive
                ? 'text-blue-800 dark:text-blue-300 font-bold bg-blue-50 dark:bg-slate-800'
                : 'text-slate-500 dark:text-slate-400 hover:text-blue-900 dark:hover:text-white font-semibold'
            }`}
          >
            <MoreHorizontal className="w-4 h-4" />
            <span className="text-[10px] leading-tight mt-1 tracking-tight">Plus</span>
          </button>
        </div>
      </nav>
    </>
  );
};
