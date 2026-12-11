import React from 'react';
import { motion } from 'motion/react';
import {
  LayoutDashboard,
  Calendar,
  SunMedium,
  FileText,
  TrendingUp,
  Users,
  Settings,
  LogOut,
  Church,
  Home,
  Shield,
  UserCheck,
  Eye,
  ChevronRight,
  Sparkles,
  X,
} from 'lucide-react';
import { User } from '../types';
import { PWAInstallButton } from './PWAInstallButton';
import { FY_EASE, Magnetic } from './ui/fernly-project-dashboard';

interface SidebarProps {
  currentPage: string;
  setCurrentPage: (page: string) => void;
  currentUser: User | null;
  onLogout: () => void;
  isOpenMobile: boolean;
  setIsOpenMobile: (open: boolean) => void;
  cellName: string;
  wednesdayCount?: number;
  sundayCount?: number;
  monthlyParticipants?: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentPage,
  setCurrentPage,
  currentUser,
  onLogout,
  isOpenMobile,
  setIsOpenMobile,
  cellName,
  wednesdayCount = 0,
  sundayCount = 0,
  monthlyParticipants = 0,
}) => {
  const menuItems = [
    { id: 'dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
    { id: 'mercredi', label: 'Maison de Grace', icon: Calendar, badge: wednesdayCount },
    { id: 'dimanche', label: 'Culte du Dimanche', icon: SunMedium, badge: sundayCount },
    { id: 'rapport-mensuel', label: 'Rapport mensuel', icon: FileText },
    { id: 'rapport-annuel', label: 'Rapport annuel', icon: TrendingUp },
    ...(currentUser?.role === 'Administrateur'
      ? [{ id: 'utilisateurs', label: 'Utilisateurs', icon: Users }]
      : []),
    { id: 'parametres', label: 'Paramètres', icon: Settings },
  ];

  const handleNav = (id: string) => {
    setCurrentPage(id);
    setIsOpenMobile(false);
  };

  return (
    <>
      {/* Mobile backdrop */}
      {isOpenMobile && (
        <div
          className="fixed inset-0 bg-blue-950/55 backdrop-blur-xs z-40 lg:hidden"
          onClick={() => setIsOpenMobile(false)}
        />
      )}

      {/* Fernly-styled Floating Rounded Sidebar */}
      <aside
        className={`no-print fixed top-3 bottom-3 left-3 z-50 w-[264px] lg:static lg:sticky lg:top-3 lg:h-[calc(100vh-1.5rem)] lg:w-[258px] shrink-0 rounded-[26px] bg-white dark:bg-[#0f1a33] text-blue-950 dark:text-slate-100 border border-blue-100/90 dark:border-blue-900/50 shadow-lg lg:shadow-xs flex flex-col transition-transform duration-300 ease-out lg:translate-x-0 overflow-hidden ${
          isOpenMobile ? 'translate-x-0' : '-translate-x-[115%]'
        }`}
      >
        {/* Header / Brand */}
        <div className="px-5 pt-5 pb-4 border-b border-blue-100/80 dark:border-blue-900/40 flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-blue-600 to-blue-900 text-white flex items-center justify-center shadow-md shadow-blue-700/20 shrink-0">
              <Church className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <h1 className="font-display font-bold text-sm tracking-wide text-blue-950 dark:text-white truncate">
                {cellName}
              </h1>
              <span className="text-[11px] text-blue-600 dark:text-blue-300 font-semibold tracking-wider uppercase block">
                Cellule de Prière
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsOpenMobile(false)}
            className="p-1.5 rounded-full text-blue-700 dark:text-slate-300 hover:bg-blue-50 dark:hover:bg-slate-800 lg:hidden"
            aria-label="Fermer le menu"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* User profile pill */}
        {currentUser && (
          <div className="mx-4 mt-4 p-2.5 bg-blue-50/80 dark:bg-slate-800/70 rounded-2xl border border-blue-100/80 dark:border-blue-900/40 flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-700 text-white flex items-center justify-center font-bold text-sm shrink-0 shadow-xs">
              {currentUser.name.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-blue-950 dark:text-white truncate">
                {currentUser.name}
              </p>
              <div className="flex items-center gap-1 mt-0.5 text-[11px] text-blue-700 dark:text-blue-300 font-semibold">
                {currentUser.role === 'Administrateur' && <Shield className="w-3 h-3 shrink-0" />}
                {currentUser.role === 'Responsable' && <UserCheck className="w-3 h-3 shrink-0" />}
                {currentUser.role === 'Lecteur' && <Eye className="w-3 h-3 shrink-0" />}
                <span className="truncate">{currentUser.role}</span>
              </div>
            </div>
          </div>
        )}

        {/* Navigation list */}
        <div className="flex-1 overflow-y-auto fy-scroll px-3 py-4 space-y-1">
          <div className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">
            Gestion Cellule
          </div>
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentPage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`relative w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-2xl text-[13px] font-semibold transition-colors text-left cursor-pointer ${
                  isActive
                    ? 'bg-blue-50 dark:bg-blue-900/40 text-blue-900 dark:text-white font-bold'
                    : 'text-slate-600 dark:text-slate-300 hover:text-blue-950 dark:hover:text-white hover:bg-blue-50/50 dark:hover:bg-slate-800/50'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="mdg-sidebar-rail"
                    transition={{ duration: 0.28, ease: FY_EASE }}
                    className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-blue-700 dark:bg-blue-400"
                  />
                )}
                <div className="flex items-center gap-3 min-w-0">
                  <Icon
                    className={`w-[18px] h-[18px] shrink-0 transition-colors ${
                      isActive
                        ? 'text-blue-700 dark:text-blue-300'
                        : 'text-slate-400 dark:text-slate-400'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </div>
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold tabular-nums shrink-0 ${
                      isActive
                        ? 'bg-blue-700 text-white'
                        : 'bg-blue-100/90 dark:bg-slate-800 text-blue-800 dark:text-blue-300'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}

          <div className="pt-3 px-3 pb-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">
            Accès rapide
          </div>
          <button
            type="button"
            onClick={() => handleNav('accueil')}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-[13px] font-semibold transition-colors text-left cursor-pointer ${
              currentPage === 'accueil'
                ? 'bg-blue-50 dark:bg-blue-900/40 text-blue-900 dark:text-white font-bold'
                : 'text-slate-600 dark:text-slate-300 hover:text-blue-950 dark:hover:text-white hover:bg-blue-50/50 dark:hover:bg-slate-800/50'
            }`}
          >
            <Home className="w-[18px] h-[18px] text-slate-400 dark:text-slate-400 shrink-0" />
            <span className="truncate">Page Publique</span>
          </button>

          {/* Signature Fernly Swirl Monthly Spotlight Card */}
          <div className="pt-3 px-1">
            <div className="rounded-[20px] fy-swirl p-4 text-white space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-blue-100 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-blue-200" />
                  Bilan du mois
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/15 font-bold">
                  {wednesdayCount} séances
                </span>
              </div>
              <div>
                <div className="text-lg font-extrabold leading-tight tabular-nums">
                  {new Intl.NumberFormat('fr-FR').format(monthlyParticipants)} pers.
                </div>
                <p className="text-[11px] text-blue-100/85 mt-0.5">
                  Participation cumulée ce mois
                </p>
              </div>
              <Magnetic
                onClick={() => handleNav('rapport-mensuel')}
                className="w-full py-2 px-3 rounded-full bg-white hover:bg-blue-50 text-blue-950 text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
              >
                <span>Rapport Mensuel</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Magnetic>
            </div>
          </div>
        </div>

        {/* Footer / Install App & Logout */}
        <div className="p-3.5 border-t border-blue-100/80 dark:border-blue-900/40 space-y-1.5">
          <PWAInstallButton variant="sidebar" />
          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-[13px] font-semibold text-slate-600 dark:text-slate-300 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50/70 dark:hover:bg-red-950/30 transition-colors text-left cursor-pointer"
          >
            <LogOut className="w-[18px] h-[18px] shrink-0" />
            <span>Déconnexion</span>
          </button>
        </div>
      </aside>
    </>
  );
};
