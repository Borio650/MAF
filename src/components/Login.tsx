import React, { useState } from 'react';
import { Church, AlertCircle, Smartphone, RefreshCw, ShieldCheck } from 'lucide-react';
import { firebaseSyncService } from '../services/firebaseSync';
import { CellSettings } from '../types';
import { PWAInstallButton } from './PWAInstallButton';

interface LoginProps {
  onBackToHome: () => void;
  settings: CellSettings;
  authError?: string | null;
}

export const Login: React.FC<LoginProps> = ({ onBackToHome, settings, authError }) => {
  const [localError, setLocalError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const displayedError = localError || authError || null;

  const handleGoogleSignIn = async () => {
    setLocalError(null);
    setLoading(true);
    try {
      await firebaseSyncService.signInWithGoogle();
    } catch (err: any) {
      const code = err?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setLocalError('Connexion annulée. Veuillez réessayer avec votre compte Google.');
      } else if (code === 'auth/popup-blocked') {
        setLocalError('La fenêtre Google a été bloquée par votre navigateur. Autorisez les fenêtres contextuelles puis réessayez.');
      } else {
        setLocalError('Impossible de finaliser la connexion Google. Vérifiez votre connexion Internet.');
      }
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-blue-950 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden selection:bg-blue-100 selection:text-blue-900">
      {/* Background soft blue radial glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[500px] bg-blue-900/40 rounded-full blur-3xl pointer-events-none" />

      <div className="sm:mx-auto sm:w-full sm:max-w-md relative z-10 text-center">
        <button
          onClick={onBackToHome}
          className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-white text-blue-950 font-bold shadow-xl mb-4 hover:scale-105 transition-transform cursor-pointer"
        >
          <Church className="w-8 h-8 text-blue-950" />
        </button>

        <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
          {settings.cellName}
        </h2>
        <p className="mt-1 text-sm text-blue-200 font-medium">
          Espace de Gestion &amp; Synchronisation Cloud
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md relative z-10">
        <div className="bg-white py-8 px-6 shadow-2xl rounded-3xl sm:px-10 border border-blue-100 space-y-6">
          <div className="text-center space-y-2">
            <h3 className="text-lg font-extrabold text-blue-950">
              Connexion Sécurisée
            </h3>
            <p className="text-xs text-blue-700 leading-relaxed">
              Connectez-vous avec votre compte Google sur votre téléphone et votre ordinateur pour synchroniser automatiquement toutes les réunions en temps réel.
            </p>
          </div>

          {displayedError && (
            <div className="p-3.5 bg-blue-50 border border-blue-300 rounded-xl flex items-start gap-2.5 text-blue-950 text-xs sm:text-sm">
              <AlertCircle className="w-4 h-4 shrink-0 text-blue-700 mt-0.5" />
              <span>{displayedError}</span>
            </div>
          )}

          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={loading}
            className="w-full flex items-center justify-center gap-3 py-3.5 px-4 border border-blue-200 rounded-2xl shadow-md text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 focus:outline-hidden focus:ring-2 focus:ring-offset-2 focus:ring-blue-600 transition-all disabled:opacity-60 cursor-pointer"
          >
            {loading ? (
              <>
                <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Connexion en cours...</span>
              </>
            ) : (
              <>
                <span className="w-6 h-6 rounded-full bg-white flex items-center justify-center shrink-0">
                  <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#1D4ED8"
                      d="M21.35 11.1H12v2.98h5.35c-.23 1.47-1.74 4.31-5.35 4.31-3.22 0-5.85-2.67-5.85-5.95s2.63-5.95 5.85-5.95c1.83 0 3.06.78 3.76 1.45l2.57-2.48C16.68 3.92 14.54 3 12 3 7.03 3 3 7.03 3 12s4.03 9 9 9c5.2 0 8.64-3.65 8.64-8.79 0-.59-.06-1.04-.15-1.11z"
                    />
                  </svg>
                </span>
                <span>Se connecter avec Google</span>
              </>
            )}
          </button>

          <div className="space-y-2.5 pt-2 border-t border-blue-100 text-xs text-blue-800">
            <div className="flex items-center gap-2.5">
              <RefreshCw className="w-4 h-4 text-blue-600 shrink-0" />
              <span>Les ajouts sur téléphone apparaissent automatiquement ici</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Smartphone className="w-4 h-4 text-blue-600 shrink-0" />
              <span>Fonctionne même hors connexion avec synchronisation différée</span>
            </div>
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0" />
              <span>Accès réservé aux membres autorisés de la cellule</span>
            </div>
          </div>

          <div className="pt-1 flex justify-center">
            <PWAInstallButton variant="primary" className="w-full" />
          </div>
        </div>

        <div className="mt-4 text-center">
          <button
            onClick={onBackToHome}
            className="text-xs text-blue-200 hover:text-white transition-colors cursor-pointer"
          >
            ← Retour à la page d’accueil publique
          </button>
        </div>
      </div>
    </div>
  );
};
