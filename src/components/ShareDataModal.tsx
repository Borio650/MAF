import React, { useState, useEffect } from 'react';
import {
  Share2,
  Copy,
  Check,
  Smartphone,
  ExternalLink,
  MessageCircle,
  Database,
  Download,
  X,
  Info,
  Sparkles,
} from 'lucide-react';
import { storageService } from '../services/storage';
import { useSweetAlert } from './SweetAlert';

interface ShareDataModalProps {
  isOpen: boolean;
  onClose: () => void;
  cellName: string;
}

export const ShareDataModal: React.FC<ShareDataModalProps> = ({
  isOpen,
  onClose,
  cellName,
}) => {
  const { toast } = useSweetAlert();
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCleanLink, setCopiedCleanLink] = useState(false);
  const [shareUrl, setShareUrl] = useState('');
  const [stats, setStats] = useState({ countWednesday: 0, countSunday: 0, sizeKb: 0 });
  const [isGenerating, setIsGenerating] = useState(false);

  const cleanAppUrl = window.location.origin + window.location.pathname;

  useEffect(() => {
    if (isOpen) {
      setIsGenerating(true);
      storageService
        .generateShareableDataUrl()
        .then((res) => {
          setShareUrl(res.url);
          setStats({
            countWednesday: res.countWednesday,
            countSunday: res.countSunday,
            sizeKb: res.sizeKb,
          });
        })
        .finally(() => setIsGenerating(false));
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      toast({
        title: 'Lien avec données copié dans le presse-papier !',
        type: 'success',
      });
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      toast({
        title: 'Impossible de copier automatiquement. Veuillez sélectionner et copier le texte.',
        type: 'error',
      });
    }
  };

  const handleCopyCleanLink = async () => {
    try {
      await navigator.clipboard.writeText(cleanAppUrl);
      setCopiedCleanLink(true);
      toast({
        title: 'Lien standard copié !',
        type: 'success',
      });
      setTimeout(() => setCopiedCleanLink(false), 2500);
    } catch {
      toast({
        title: 'Erreur de copie.',
        type: 'error',
      });
    }
  };

  const handleShareWhatsApp = () => {
    const text = encodeURIComponent(
      `Shalom ! Voici l'application de la cellule ${cellName} avec toutes les réunions et statistiques à jour :\n\n${shareUrl}\n\n(Ouvre ce lien pour synchroniser automatiquement les données sur ton téléphone)`
    );
    window.open(`https://api.whatsapp.com/send?text=${text}`, '_blank');
  };

  const handleDownloadBackup = () => {
    const json = storageService.exportBackupJson();
    const blob = new Blob([json], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Donnees_${cellName.replace(/[^a-zA-Z0-9]/g, '_')}_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    toast({ title: 'Fichier de sauvegarde téléchargé !', type: 'success' });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-blue-950/70 backdrop-blur-xs animate-fadeIn">
      <div className="bg-white rounded-3xl border border-blue-100 shadow-2xl max-w-xl w-full p-6 sm:p-7 space-y-6 text-blue-950 relative max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-blue-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-blue-700 text-white flex items-center justify-center shadow-md">
              <Share2 className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="text-lg font-extrabold text-blue-950 tracking-tight">
                Partager la Plateforme &amp; les Données
              </h3>
              <p className="text-xs text-blue-600 font-medium">
                {cellName} · Synchronisation instantanée multi-appareils
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-blue-400 hover:text-blue-900 hover:bg-blue-50 rounded-xl transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Section 1: Magic Link with Embedded Data */}
        <div className="p-5 bg-blue-50/70 rounded-2xl border border-blue-200 space-y-3.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-blue-950 font-bold text-sm">
              <Database className="w-4 h-4 text-blue-700" />
              <span>1. Lien Unique avec Données Intégrées</span>
            </div>
            <span className="text-xs font-bold text-blue-700 uppercase tracking-wider">
              Recommandé
            </span>
          </div>

          <p className="text-xs text-blue-900 leading-relaxed">
            Ce lien contient <strong>toutes vos réunions et statistiques actuelles</strong> compressées. Toute personne ou téléphone qui ouvrira ce lien pourra <strong>charger et synchroniser instantanément l'intégralité des données</strong> en 1 clic !
          </p>

          {/* Stats pills */}
          <div className="grid grid-cols-3 gap-2 text-center text-xs">
            <div className="bg-white p-2 rounded-xl border border-blue-100">
              <span className="text-[10px] text-blue-600 block">Mercredis</span>
              <span className="font-bold text-blue-950">{stats.countWednesday} réunions</span>
            </div>
            <div className="bg-white p-2 rounded-xl border border-blue-100">
              <span className="text-[10px] text-blue-600 block">Dimanches</span>
              <span className="font-bold text-blue-950">{stats.countSunday} cultes</span>
            </div>
            <div className="bg-white p-2 rounded-xl border border-blue-100">
              <span className="text-[10px] text-blue-600 block">Poids</span>
              <span className="font-bold text-blue-950">~{stats.sizeKb} Ko</span>
            </div>
          </div>

          {/* URL Box */}
          <div className="relative">
            <input
              type="text"
              readOnly
              value={isGenerating ? 'Génération du lien compressé...' : shareUrl}
              className="w-full pl-3 pr-24 py-2.5 bg-white border border-blue-200 rounded-xl text-xs font-mono text-blue-950 truncate focus:outline-hidden"
            />
            <button
              onClick={handleCopyShareLink}
              disabled={isGenerating || !shareUrl}
              className="absolute right-1.5 top-1.5 bottom-1.5 px-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
            >
              {copiedLink ? (
                <>
                  <Check className="w-3.5 h-3.5 text-white" />
                  <span>Copié !</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-white" />
                  <span>Copier</span>
                </>
              )}
            </button>
          </div>

          {/* Action buttons: WhatsApp & Copy */}
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              onClick={handleShareWhatsApp}
              disabled={isGenerating || !shareUrl}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 bg-blue-800 hover:bg-blue-900 text-white rounded-xl text-xs font-bold shadow-xs transition-colors cursor-pointer"
            >
              <MessageCircle className="w-4 h-4 text-white" />
              <span>Partager sur WhatsApp</span>
            </button>

            <button
              onClick={handleCopyShareLink}
              disabled={isGenerating || !shareUrl}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 bg-white hover:bg-blue-50 text-blue-900 border border-blue-300 rounded-xl text-xs font-bold transition-colors cursor-pointer"
            >
              <Copy className="w-4 h-4 text-blue-700" />
              <span>Copier le lien complet</span>
            </button>
          </div>
        </div>

        {/* Section 2: Clean Base URL */}
        <div className="p-4 bg-white rounded-2xl border border-blue-200 space-y-2.5">
          <div className="flex items-center gap-2 text-blue-950 font-bold text-xs">
            <Smartphone className="w-4 h-4 text-blue-600" />
            <span>2. Lien Standard de l'Application (Vierge)</span>
          </div>
          <p className="text-[11px] text-blue-700 leading-tight">
            Pour ouvrir l'application sur un nouvel appareil sans précharger de données.
          </p>

          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              value={cleanAppUrl}
              className="flex-1 px-3 py-2 bg-blue-50/40 border border-blue-200 rounded-xl text-xs font-mono text-blue-950 truncate focus:outline-hidden"
            />
            <button
              onClick={handleCopyCleanLink}
              className="px-3 py-2 bg-blue-50 hover:bg-blue-100 text-blue-900 border border-blue-200 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              {copiedCleanLink ? <Check className="w-3.5 h-3.5 text-blue-700" /> : <Copy className="w-3.5 h-3.5 text-blue-700" />}
              <span>{copiedCleanLink ? 'Copié' : 'Copier'}</span>
            </button>
          </div>
        </div>

        {/* Section 3: File backup */}
        <div className="flex items-center justify-between p-3.5 bg-blue-50/30 rounded-2xl border border-blue-100 text-xs text-blue-900">
          <div className="flex items-center gap-2">
            <Download className="w-4 h-4 text-blue-600" />
            <div>
              <span className="font-bold text-blue-950 block">Besoin d'un fichier de sauvegarde ?</span>
              <span className="text-[11px] text-blue-600">Téléchargez toutes vos données au format JSON</span>
            </div>
          </div>
          <button
            onClick={handleDownloadBackup}
            className="px-3 py-1.5 bg-white hover:bg-blue-50 text-blue-800 border border-blue-200 rounded-xl text-xs font-bold transition-colors cursor-pointer"
          >
            Télécharger .json
          </button>
        </div>

        {/* Modal Footer */}
        <div className="flex justify-end pt-2 border-t border-blue-100">
          <button
            onClick={onClose}
            className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer shadow-xs"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
};
