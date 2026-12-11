import React from 'react';
import { Database, CheckCircle2, X, Download, AlertCircle } from 'lucide-react';
import { storageService } from '../services/storage';
import { useSweetAlert } from './SweetAlert';

interface IncomingDataModalProps {
  payload: any;
  onClose: () => void;
  onImportSuccess: () => void;
}

export const IncomingDataModal: React.FC<IncomingDataModalProps> = ({
  payload,
  onClose,
  onImportSuccess,
}) => {
  const { toast } = useSweetAlert();

  if (!payload) return null;

  const wednesdayCount = Array.isArray(payload.wednesday)
    ? payload.wednesday.length
    : Array.isArray(payload.wednesdayReports)
    ? payload.wednesdayReports.length
    : 0;

  const sundayCount = Array.isArray(payload.sunday)
    ? payload.sunday.length
    : Array.isArray(payload.sundayReports)
    ? payload.sundayReports.length
    : 0;

  const cellName = payload.cellName || payload.settings?.cellName || 'MAISON DE GRACE AZITO FERME';

  const handleConfirmImport = () => {
    const res = storageService.applySharePayload(payload);
    if (res.success) {
      // Clean URL hash so refreshing doesn't re-trigger modal
      window.history.replaceState(null, '', window.location.pathname);
      toast({
        title: `Synchronisation réussie ! (${res.countWednesday} mercredis et ${res.countSunday} dimanches chargés)`,
        type: 'success',
      });
      onImportSuccess();
      onClose();
    } else {
      toast({
        title: 'Erreur lors de la synchronisation des données.',
        type: 'error',
      });
    }
  };

  const handleDismiss = () => {
    window.history.replaceState(null, '', window.location.pathname);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-blue-950/75 backdrop-blur-xs animate-fadeIn">
      <div className="bg-white rounded-3xl border border-blue-200 shadow-2xl max-w-lg w-full p-6 sm:p-7 space-y-5 text-blue-950">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-blue-700 text-white flex items-center justify-center shadow-md shrink-0">
            <Database className="w-6 h-6 text-white" />
          </div>
          <div>
            <span className="text-[11px] uppercase tracking-wider font-extrabold text-blue-600 block">
              Lien de Partage Reçu
            </span>
            <h3 className="text-lg sm:text-xl font-extrabold text-blue-950 tracking-tight">
              Synchroniser les Données de la Cellule
            </h3>
            <p className="text-xs text-blue-700 font-semibold mt-0.5">
              {cellName}
            </p>
          </div>
        </div>

        <p className="text-xs text-blue-900 leading-relaxed bg-blue-50/60 p-3.5 rounded-2xl border border-blue-100">
          Ce lien vous donne accès à la plateforme avec l'historique complet des réunions et statistiques partagées par le responsable.
        </p>

        {/* Content Recap */}
        <div className="grid grid-cols-2 gap-3 text-center text-xs">
          <div className="p-3 bg-blue-50/40 rounded-xl border border-blue-100">
            <span className="text-[11px] text-blue-600 block">Maison de Grace</span>
            <span className="text-xl font-bold text-blue-950 tabular-nums">
              {wednesdayCount} séances
            </span>
          </div>

          <div className="p-3 bg-blue-50/40 rounded-xl border border-blue-100">
            <span className="text-[11px] text-blue-600 block">Culte du Dimanche</span>
            <span className="text-xl font-bold text-blue-950 tabular-nums">
              {sundayCount} cultes
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center gap-2.5 pt-2 border-t border-blue-100">
          <button
            onClick={handleConfirmImport}
            className="w-full sm:flex-1 py-3 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4 text-white" />
            <span>Charger et synchroniser sur cet appareil</span>
          </button>

          <button
            onClick={handleDismiss}
            className="w-full sm:w-auto py-3 px-4 bg-blue-50 hover:bg-blue-100 text-blue-800 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
          >
            Ignorer
          </button>
        </div>
      </div>
    </div>
  );
};
