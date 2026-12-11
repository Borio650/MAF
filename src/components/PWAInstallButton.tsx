import React, { useState } from 'react';
import {
  Download,
  Smartphone,
  Share,
  PlusSquare,
  X,
  CheckCircle2,
  RefreshCw,
  Copy,
  Check,
  ExternalLink,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'primary' | 'compact' | 'sidebar' | 'banner' | 'mobile-tile';
  className?: string;
  onActionClick?: () => void;
}

const PUBLIC_APP_URL =
  'https://ais-pre-wi77uhbwpkkfo2cebr3vf5-945763839292.europe-west2.run.app';

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'primary',
  className = '',
  onActionClick,
}) => {
  const { isInstallable, isInstalled, isIOS, isInIframe, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // If already running in standalone mode (already installed as a phone app), hide button
  if (isInstalled) {
    return null;
  }

  const directInstallUrl =
    typeof window !== 'undefined' &&
    !window.location.hostname.includes('ais-dev-')
      ? window.location.origin
      : PUBLIC_APP_URL;

  const handleClick = async () => {
    if (onActionClick) onActionClick();

    if (isInstallable) {
      const accepted = await install();
      if (!accepted) {
        setShowGuide(true);
      }
    } else {
      setShowGuide(true);
    }
  };

  const handleCopyInstallUrl = async () => {
    try {
      await navigator.clipboard.writeText(directInstallUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      // Fallback ignored if clipboard permission denied
    }
  };

  return (
    <>
      {/* Banner Variant (Prominent Card on Dashboard) */}
      {variant === 'banner' && (
        <div
          className={`p-4 sm:p-5 bg-gradient-to-r from-blue-900 via-blue-800 to-blue-900 rounded-[22px] border border-blue-700 text-white shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${className}`}
        >
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-white text-blue-900 flex items-center justify-center shrink-0 shadow-md font-bold">
              <Smartphone className="w-6 h-6 text-blue-800" />
            </div>
            <div>
              <h4 className="text-sm font-extrabold text-white flex flex-wrap items-center gap-2">
                <span>Installer sur mon téléphone</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/15 text-blue-100 font-bold">
                  Sync Site ↔ Téléphone
                </span>
              </h4>
              <p className="text-xs text-blue-100/90 mt-0.5">
                {isInstallable
                  ? 'Installation directe disponible : ajoutez l’application à votre écran d’accueil avec synchronisation automatique.'
                  : 'Installez l’application sur Android ou iPhone pour saisir et synchroniser vos données en temps réel.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClick}
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-2.5 bg-white hover:bg-blue-50 text-blue-950 rounded-full font-extrabold text-xs shadow-md transition-all shrink-0 cursor-pointer"
          >
            <Download className="w-4 h-4 text-blue-800" />
            <span>{isInstallable ? 'Installer maintenant' : 'Installer l’App'}</span>
          </button>
        </div>
      )}

      {/* Sidebar Variant */}
      {variant === 'sidebar' && (
        <button
          type="button"
          onClick={handleClick}
          className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs font-bold text-white bg-blue-700 hover:bg-blue-800 shadow-xs transition-all text-left cursor-pointer ${className}`}
        >
          <Smartphone className="w-4 h-4 text-white shrink-0" />
          <span className="truncate">
            {isInstallable ? 'Installer sur téléphone' : 'Installer l’application'}
          </span>
        </button>
      )}

      {/* Mobile Bottom Sheet Tile Variant */}
      {variant === 'mobile-tile' && (
        <button
          type="button"
          onClick={handleClick}
          className={`flex items-center gap-2.5 p-3 rounded-2xl bg-blue-700 text-white text-xs font-bold text-left shadow-xs cursor-pointer ${className}`}
        >
          <Smartphone className="w-4 h-4 text-white shrink-0" />
          <span>Installer l&apos;App</span>
        </button>
      )}

      {/* Compact Header Variant (Always visible on mobile & desktop) */}
      {variant === 'compact' && (
        <button
          type="button"
          onClick={handleClick}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-full bg-blue-700 hover:bg-blue-800 text-white font-bold text-xs shadow-xs transition-all cursor-pointer shrink-0 whitespace-nowrap ${className}`}
          title="Installer l'application sur votre téléphone"
        >
          <Download className="w-3.5 h-3.5 text-white shrink-0" />
          <span>Installer</span>
        </button>
      )}

      {/* Primary Variant */}
      {variant === 'primary' && (
        <button
          type="button"
          onClick={handleClick}
          className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-blue-700 hover:bg-blue-800 text-white font-bold text-xs sm:text-sm shadow-md transition-all cursor-pointer ${className}`}
        >
          <Smartphone className="w-4 h-4 text-white shrink-0" />
          <span>
            {isInstallable ? 'Installer sur mon téléphone' : 'Installer l’application'}
          </span>
        </button>
      )}

      {/* Guided Installation & Bidirectional Sync Modal */}
      {showGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-blue-950/75 backdrop-blur-xs animate-fadeIn">
          <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-blue-100 p-6 sm:p-7 text-blue-950 space-y-4 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-blue-100">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-blue-700 text-white flex items-center justify-center font-bold shrink-0">
                  <Smartphone className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-blue-950">
                    Installer sur votre téléphone
                  </h3>
                  <p className="text-xs text-blue-600 font-semibold">
                    MAISON DE GRACE AZITO FERME
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="text-blue-400 hover:text-blue-900 p-1.5 rounded-full hover:bg-blue-50 cursor-pointer"
                aria-label="Fermer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Direct URL copy helper when inside preview iframe */}
            {isInIframe && (
              <div className="p-3.5 rounded-2xl bg-blue-50 border border-blue-200 space-y-2.5 text-xs">
                <div className="font-bold text-blue-950 flex items-center gap-1.5">
                  <ExternalLink className="w-4 h-4 text-blue-700 shrink-0" />
                  <span>Ouvrez ce lien directement sur votre téléphone :</span>
                </div>
                <p className="text-[11px] text-blue-800 leading-relaxed">
                  L&apos;aperçu intégré bloque l&apos;installation directe. Ouvrez le lien ci-dessous dans <strong>Chrome (Android)</strong> ou <strong>Safari (iPhone)</strong> pour installer la vraie application en 1 clic :
                </p>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={directInstallUrl}
                    className="flex-1 px-2.5 py-1.5 rounded-xl bg-white border border-blue-200 text-[11px] font-mono text-blue-900"
                  />
                  <button
                    type="button"
                    onClick={handleCopyInstallUrl}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-[11px] font-bold shrink-0 cursor-pointer"
                  >
                    {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedLink ? 'Copié' : 'Copier'}</span>
                  </button>
                </div>
              </div>
            )}

            {/* iOS Safari Guide */}
            {isIOS ? (
              <div className="space-y-3 text-xs">
                <div className="p-3 bg-blue-50 rounded-2xl border border-blue-200 text-blue-950 font-semibold">
                  Installation sur <strong>iPhone ou iPad (Safari)</strong> :
                </div>

                <div className="space-y-2.5">
                  <div className="flex items-start gap-3 p-3 bg-blue-50/50 rounded-xl border border-blue-100">
                    <div className="w-6 h-6 rounded-lg bg-blue-700 text-white flex items-center justify-center font-bold text-xs shrink-0">
                      1
                    </div>
                    <div>
                      <p className="font-semibold text-blue-950">
                        Appuyez sur <Share className="w-4 h-4 inline-block text-blue-700 mx-1" /> <strong>Partager</strong> en bas de Safari
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 p-3 bg-blue-50/50 rounded-xl border border-blue-100">
                    <div className="w-6 h-6 rounded-lg bg-blue-800 text-white flex items-center justify-center font-bold text-xs shrink-0">
                      2
                    </div>
                    <div>
                      <p className="font-semibold text-blue-950">
                        Choisissez <PlusSquare className="w-4 h-4 inline-block text-blue-700 mx-1" /> « <strong>Sur l&apos;écran d&apos;accueil</strong> » puis « Ajouter »
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              /* Android / Chrome Guide */
              <div className="space-y-3 text-xs">
                <div className="p-3 bg-blue-50 rounded-2xl border border-blue-200 text-blue-950 font-semibold">
                  Installation sur <strong>Android (Chrome / Samsung Internet)</strong> :
                </div>

                <div className="space-y-2.5">
                  <div className="flex items-start gap-3 p-3 bg-blue-50/50 rounded-xl border border-blue-100">
                    <div className="w-6 h-6 rounded-lg bg-blue-700 text-white flex items-center justify-center font-bold text-xs shrink-0">
                      1
                    </div>
                    <p className="font-semibold text-blue-950">
                      Ouvrez le menu du navigateur (<strong>⋮</strong> en haut à droite) dans Chrome
                    </p>
                  </div>

                  <div className="flex items-start gap-3 p-3 bg-blue-50/50 rounded-xl border border-blue-100">
                    <div className="w-6 h-6 rounded-lg bg-blue-800 text-white flex items-center justify-center font-bold text-xs shrink-0">
                      2
                    </div>
                    <p className="font-semibold text-blue-950">
                      Appuyez sur « <strong>Installer l&apos;application</strong> » ou « <strong>Ajouter à l&apos;écran d&apos;accueil</strong> »
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Bidirectional Sync Explanation */}
            <div className="p-3.5 rounded-2xl bg-emerald-50/80 border border-emerald-200 space-y-1.5 text-xs">
              <div className="flex items-center gap-2 font-extrabold text-emerald-900">
                <RefreshCw className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>Synchronisation Site ↔ Téléphone activée</span>
              </div>
              <p className="text-[11px] text-emerald-900/90 leading-relaxed">
                Connectez-vous avec le <strong>même compte Google</strong> sur le site et sur l&apos;application installée : toute séance ajoutée sur votre téléphone apparaît sur le site, et inversement (même après une coupure réseau).
              </p>
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-800 pt-0.5">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>Icône officielle installable sur votre écran d&apos;accueil</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full py-2.5 bg-blue-950 hover:bg-blue-900 text-white font-bold text-xs rounded-full shadow-xs transition-colors cursor-pointer"
            >
              J&apos;ai compris
            </button>
          </div>
        </div>
      )}
    </>
  );
};
