import React, { useState, useEffect, useMemo } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from './firebase';
import { storageService } from './services/storage';
import { firebaseSyncService } from './services/firebaseSync';
import { User, CellSettings } from './types';
import { SweetAlertProvider } from './components/SweetAlert';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { PublicHome } from './components/PublicHome';
import { Login } from './components/Login';
import { Dashboard } from './components/Dashboard';
import { WednesdayMeetings } from './components/WednesdayMeetings';
import { SundayMeetings } from './components/SundayMeetings';
import { MonthlyReport } from './components/MonthlyReport';
import { AnnualReport } from './components/AnnualReport';
import { UserManagement } from './components/UserManagement';
import { Settings } from './components/Settings';
import { OfflineIndicator } from './components/OfflineIndicator';
import { ShareDataModal } from './components/ShareDataModal';
import { IncomingDataModal } from './components/IncomingDataModal';
import { BottomNav } from './components/BottomNav';
import { FY_EASE } from './components/ui/fernly-project-dashboard';

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [firebaseUid, setFirebaseUid] = useState<string | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<Error | null>(null);

  const [currentPage, setCurrentPage] = useState<string>('dashboard');
  const [settings, setSettings] = useState<CellSettings>(() => storageService.getSettings());
  const [isOpenMobile, setIsOpenMobile] = useState<boolean>(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState<boolean>(false);
  const [incomingSharePayload, setIncomingSharePayload] = useState<any>(null);
  const [dataVersion, setDataVersion] = useState<number>(0);

  // Fernly theme & top-bar search
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem('mdg_kp_theme');
      return saved === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });
  const [globalSearch, setGlobalSearch] = useState<string>('');

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('mdg_kp_theme', theme);
    } catch {
      // ignore storage quota errors
    }
  }, [theme]);

  if (syncError) {
    throw syncError;
  }

  useEffect(() => {
    storageService.init();
    setSettings(storageService.getSettings());

    const checkShareHash = () => {
      const hash = window.location.hash;
      if (hash && (hash.startsWith('#data=') || hash.includes('data='))) {
        storageService.parseSharePayload(hash).then((res) => {
          if (res.success && res.data) {
            setIncomingSharePayload(res.data);
          }
        });
      }
    };

    checkShareHash();
    window.addEventListener('hashchange', checkShareHash);

    let active = true;
    const unsubAuth = onAuthStateChanged(auth, async (fbUser) => {
      if (!active) return;

      if (!fbUser) {
        setFirebaseUid(null);
        setCurrentUser(null);
        setAuthReady(true);
        return;
      }

      try {
        const profileRes = await firebaseSyncService.ensureCellAndMemberProfile(fbUser);
        if (!active) return;

        if (!profileRes.authorized || !profileRes.user) {
          setAuthError(profileRes.error || 'Accès refusé pour ce compte Google.');
          await firebaseSyncService.signOutCloud();
          setFirebaseUid(null);
          setCurrentUser(null);
          setAuthReady(true);
          return;
        }

        setAuthError(null);
        await firebaseSyncService.migrateLocalReportsIfNeeded(
          fbUser.uid,
          profileRes.user.role,
          false
        );

        if (!active) return;
        setCurrentUser(profileRes.user);
        setFirebaseUid(fbUser.uid);
        setAuthReady(true);
      } catch (err) {
        if (!active) return;
        setSyncError(err instanceof Error ? err : new Error(String(err)));
        setAuthReady(true);
      }
    });

    return () => {
      active = false;
      unsubAuth();
      window.removeEventListener('hashchange', checkShareHash);
    };
  }, []);

  // Gate Firestore real-time listeners strictly on authReady && firebaseUid
  useEffect(() => {
    if (!authReady || !firebaseUid) return;

    const unsubData = firebaseSyncService.subscribeToCellData(
      firebaseUid,
      (kind, payload) => {
        if (kind === 'settings' && payload) {
          setSettings(payload);
          setDataVersion((v) => v + 1);
        } else if (kind === 'profile' && payload) {
          if (!payload.isActive) {
            setAuthError('Votre accès a été désactivé par l’administrateur.');
            firebaseSyncService.signOutCloud();
            return;
          }
          setCurrentUser(payload);
        } else {
          setDataVersion((v) => v + 1);
        }
      },
      (fatalErr) => {
        setSyncError(fatalErr);
      }
    );

    const handleReconnectSync = () => {
      if (!currentUser) return;
      firebaseSyncService
        .syncBidirectional(firebaseUid, currentUser.role)
        .then(() => {
          setSettings(storageService.getSettings());
          setDataVersion((v) => v + 1);
        })
        .catch(() => {});
    };
    window.addEventListener('online', handleReconnectSync);

    return () => {
      unsubData();
      window.removeEventListener('online', handleReconnectSync);
    };
  }, [authReady, firebaseUid]);

  const sidebarMetrics = useMemo(() => {
    const now = new Date();
    const month = now.getMonth() + 1;
    const year = now.getFullYear();
    const wStats = storageService.getMonthlyWednesdayStats(month, year);
    const sStats = storageService.getMonthlySundayStats(month, year);
    return {
      wednesdayCount: wStats.count,
      sundayCount: sStats.count,
      monthlyParticipants: wStats.totalParticipants,
    };
  }, [dataVersion]);

  const handleLogout = async () => {
    await firebaseSyncService.signOutCloud();
    setFirebaseUid(null);
    setCurrentUser(null);
    setCurrentPage('accueil');
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-blue-950 flex flex-col items-center justify-center text-white gap-3">
        <div className="w-8 h-8 border-4 border-blue-400 border-t-white rounded-full animate-spin" />
        <span className="text-xs font-semibold text-blue-200 tracking-wide">
          Synchronisation sécurisée...
        </span>
      </div>
    );
  }

  // Public Home page
  if (currentPage === 'accueil') {
    return (
      <SweetAlertProvider>
        <PublicHome
          settings={settings}
          onGoToLogin={() => setCurrentPage('login')}
          onGoToDashboard={() => setCurrentPage('dashboard')}
          isLoggedIn={!!currentUser}
        />
      </SweetAlertProvider>
    );
  }

  // Login page
  if (currentPage === 'login' || !currentUser) {
    return (
      <SweetAlertProvider>
        <Login
          settings={settings}
          authError={authError}
          onBackToHome={() => setCurrentPage('accueil')}
        />
      </SweetAlertProvider>
    );
  }

  // Page titles
  const getPageTitle = () => {
    switch (currentPage) {
      case 'dashboard':
        return 'Tableau de bord';
      case 'mercredi':
        return 'Maison de Grace';
      case 'dimanche':
        return 'Culte du Dimanche (BACINTA)';
      case 'rapport-mensuel':
        return 'Rapport Mensuel';
      case 'rapport-annuel':
        return 'Rapport Annuel';
      case 'utilisateurs':
        return 'Gestion des Utilisateurs';
      case 'parametres':
        return 'Paramètres & Sauvegarde';
      default:
        return 'Tableau de bord';
    }
  };

  return (
    <SweetAlertProvider>
      <MotionConfig reducedMotion="user">
        {/* Fernly Outer Calm Canvas */}
        <div className="min-h-screen bg-[#eef3fa] dark:bg-[#081022] text-blue-950 dark:text-slate-100 p-2.5 sm:p-3 flex gap-3 transition-colors duration-300">
          {/* Sidebar */}
          <Sidebar
            currentPage={currentPage}
            setCurrentPage={setCurrentPage}
            currentUser={currentUser}
            onLogout={handleLogout}
            isOpenMobile={isOpenMobile}
            setIsOpenMobile={setIsOpenMobile}
            cellName={settings.cellName}
            wednesdayCount={sidebarMetrics.wednesdayCount}
            sundayCount={sidebarMetrics.sundayCount}
            monthlyParticipants={sidebarMetrics.monthlyParticipants}
          />

          {/* Main Right Column */}
          <div className="flex-1 flex flex-col gap-3 min-w-0">
            {/* Floating Rounded Header */}
            <Header
              pageTitle={getPageTitle()}
              currentPage={currentPage}
              currentUser={currentUser}
              onLogout={handleLogout}
              onToggleMobileMenu={() => setIsOpenMobile(true)}
              onOpenShareModal={() => setIsShareModalOpen(true)}
              theme={theme}
              onToggleTheme={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
              searchQuery={globalSearch}
              onSearchChange={setGlobalSearch}
            />

            {/* Floating Rounded Main Workspace Card */}
            <main className="flex-1 rounded-[26px] bg-white dark:bg-[#0f1a33] border border-blue-100/90 dark:border-blue-900/50 shadow-xs p-4 sm:p-6 lg:p-7 pb-24 lg:pb-8 overflow-x-hidden transition-colors">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={currentPage}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.22, ease: FY_EASE }}
                  className="max-w-7xl w-full mx-auto"
                >
                  {currentPage === 'dashboard' && (
                    <Dashboard
                      onNavigate={(page) => setCurrentPage(page)}
                      currentUser={currentUser}
                      cellName={settings.cellName}
                      onOpenShareModal={() => setIsShareModalOpen(true)}
                      syncTick={dataVersion}
                      searchQuery={globalSearch}
                    />
                  )}

                  {currentPage === 'mercredi' && (
                    <WednesdayMeetings
                      currentUser={currentUser}
                      syncTick={dataVersion}
                      externalSearch={globalSearch}
                    />
                  )}

                  {currentPage === 'dimanche' && (
                    <SundayMeetings
                      currentUser={currentUser}
                      syncTick={dataVersion}
                      externalSearch={globalSearch}
                    />
                  )}

                  {currentPage === 'rapport-mensuel' && (
                    <MonthlyReport
                      settings={settings}
                      currentUser={currentUser}
                      syncTick={dataVersion}
                      onUpdateSettings={(newSet) => {
                        setSettings(newSet);
                        setDataVersion((v) => v + 1);
                      }}
                    />
                  )}

                  {currentPage === 'rapport-annuel' && (
                    <AnnualReport
                      settings={settings}
                      currentUser={currentUser}
                      syncTick={dataVersion}
                      onUpdateSettings={(newSet) => {
                        setSettings(newSet);
                        setDataVersion((v) => v + 1);
                      }}
                    />
                  )}

                  {currentPage === 'utilisateurs' && currentUser.role === 'Administrateur' && (
                    <UserManagement currentUser={currentUser} />
                  )}

                  {currentPage === 'parametres' && (
                    <Settings
                      settings={settings}
                      onUpdateSettings={(newSet) => {
                        setSettings(newSet);
                        setDataVersion((v) => v + 1);
                      }}
                      onSyncComplete={() => {
                        setSettings(storageService.getSettings());
                        setDataVersion((v) => v + 1);
                      }}
                      currentUser={currentUser}
                      onOpenShareModal={() => setIsShareModalOpen(true)}
                    />
                  )}
                </motion.div>
              </AnimatePresence>
            </main>
          </div>

          <OfflineIndicator />

          {/* Floating Mobile Bottom Navigation Bar */}
          <BottomNav
            currentPage={currentPage}
            setCurrentPage={setCurrentPage}
            currentUser={currentUser}
            onOpenShareModal={() => setIsShareModalOpen(true)}
            theme={theme}
            onToggleTheme={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
            onLogout={handleLogout}
          />

          {/* Share Data Modal */}
          <ShareDataModal
            isOpen={isShareModalOpen}
            onClose={() => setIsShareModalOpen(false)}
            cellName={settings.cellName}
          />

          {/* Incoming Shared Data Modal */}
          {incomingSharePayload && (
            <IncomingDataModal
              payload={incomingSharePayload}
              onClose={() => setIncomingSharePayload(null)}
              onImportSuccess={async () => {
                if (
                  firebaseUid &&
                  currentUser &&
                  (currentUser.role === 'Administrateur' || currentUser.role === 'Responsable')
                ) {
                  try {
                    await firebaseSyncService.migrateLocalReportsIfNeeded(
                      firebaseUid,
                      currentUser.role,
                      true
                    );
                  } catch (err) {
                    console.error('Failed to sync imported share payload to cloud:', err);
                  }
                }
                setSettings(storageService.getSettings());
                setDataVersion((v) => v + 1);
              }}
            />
          )}
        </div>
      </MotionConfig>
    </SweetAlertProvider>
  );
}
