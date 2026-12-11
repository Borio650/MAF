import React, { useState, useEffect } from 'react';
import {
  Settings as SettingsIcon,
  Save,
  Download,
  Upload,
  Smartphone,
  Database,
  RotateCcw,
  Church,
  Phone,
  Share2,
  RefreshCw,
  ImagePlus,
  Trash2,
  Maximize2,
} from 'lucide-react';
import { storageService } from '../services/storage';
import { firebaseSyncService } from '../services/firebaseSync';
import { auth } from '../firebase';
import { CellSettings, User } from '../types';
import { useSweetAlert } from './SweetAlert';
import { compressLogoFile } from './ReportHeaderBlock';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsProps {
  settings: CellSettings;
  onUpdateSettings: (newSettings: CellSettings) => void;
  onSyncComplete?: () => void;
  currentUser: User | null;
  onOpenShareModal?: () => void;
}

export const Settings: React.FC<SettingsProps> = ({
  settings,
  onUpdateSettings,
  onSyncComplete,
  currentUser,
  onOpenShareModal,
}) => {
  const { fire, toast } = useSweetAlert();
  const [cellName, setCellName] = useState(settings.cellName);
  const [currency, setCurrency] = useState(settings.currency);
  const [subtitle, setSubtitle] = useState(settings.subtitle);
  const [verse, setVerse] = useState(settings.verse);
  const [contactPhone, setContactPhone] = useState(settings.contactPhone);
  const [contactEmail, setContactEmail] = useState(settings.contactEmail);
  const [location, setLocation] = useState(settings.location);
  const [footerText, setFooterText] = useState(settings.footerText);
  const [churchLogo, setChurchLogo] = useState(settings.churchLogo || '');
  const [churchLogoSize, setChurchLogoSize] = useState<number>(
    Math.min(200, Math.max(56, Number(settings.churchLogoSize) || 96))
  );
  const [firstResponsible, setFirstResponsible] = useState(settings.firstResponsible || '');
  const [responsibleInCharge, setResponsibleInCharge] = useState(settings.responsibleInCharge || '');
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [isSyncingCloud, setIsSyncingCloud] = useState(false);

  useEffect(() => {
    setCellName(settings.cellName);
    setCurrency(settings.currency);
    setSubtitle(settings.subtitle);
    setVerse(settings.verse);
    setContactPhone(settings.contactPhone);
    setContactEmail(settings.contactEmail);
    setLocation(settings.location);
    setFooterText(settings.footerText);
    setChurchLogo(settings.churchLogo || '');
    setChurchLogoSize(Math.min(200, Math.max(56, Number(settings.churchLogoSize) || 96)));
    setFirstResponsible(settings.firstResponsible || '');
    setResponsibleInCharge(settings.responsibleInCharge || '');
  }, [settings]);

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressLogoFile(file);
      setChurchLogo(compressed);
      toast({ title: 'Logo importé ! Ajustez sa taille et enregistrez.', type: 'info' });
    } catch (err: any) {
      toast({ title: err?.message || 'Erreur lors du chargement du logo.', type: 'error' });
    }
    e.target.value = '';
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const updated: CellSettings = {
      cellName: cellName.trim() || 'MAISON DE GRACE AZITO FERME',
      currency: currency.trim() || 'FCFA',
      subtitle: subtitle.trim(),
      verse: verse.trim(),
      contactPhone: contactPhone.trim(),
      contactEmail: contactEmail.trim(),
      location: location.trim(),
      footerText: footerText.trim(),
      churchLogo,
      churchLogoSize,
      firstResponsible: firstResponsible.trim(),
      responsibleInCharge: responsibleInCharge.trim(),
    };

    if (auth.currentUser && currentUser?.role === 'Administrateur') {
      setIsSavingSettings(true);
      try {
        await firebaseSyncService.saveSettingsToCloud(updated);
      } catch {
        setIsSavingSettings(false);
        toast({
          title: 'Erreur lors de la sauvegarde des paramètres dans le Cloud.',
          type: 'error',
        });
        return;
      }
      setIsSavingSettings(false);
    }

    storageService.saveSettings(updated);
    onUpdateSettings(updated);

    toast({
      title: 'Paramètres enregistrés et synchronisés avec succès.',
      type: 'success',
    });
  };

  const handleSyncLocalToCloud = async () => {
    if (!auth.currentUser || !currentUser) {
      toast({
        title: 'Connectez-vous avec Google pour synchroniser entre le site et le téléphone.',
        type: 'warning',
      });
      return;
    }

    setIsSyncingCloud(true);
    try {
      const res = await firebaseSyncService.syncBidirectional(
        auth.currentUser.uid,
        currentUser.role
      );
      if (onSyncComplete) {
        onSyncComplete();
      }
      toast({
        title: `Synchronisation Site ↔ Téléphone réussie (${res.totalWednesday} mercredis, ${res.totalSunday} dimanches à jour).`,
        type: 'success',
      });
    } catch {
      toast({
        title: 'Erreur lors de la synchronisation avec le Cloud.',
        type: 'error',
      });
    } finally {
      setIsSyncingCloud(false);
    }
  };

  // Export full JSON backup
  const handleExportJson = () => {
    const jsonContent = storageService.exportBackupJson();
    const blob = new Blob([jsonContent], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `maison_de_grace_kp_backup_${new Date().toISOString().slice(0, 10)}.json`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    toast({
      title: 'Sauvegarde complète JSON téléchargée !',
      type: 'success',
    });
  };

  // Import full JSON backup from file
  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      const content = event.target?.result as string;
      if (!content) return;

      const conf = await fire({
        title: 'Restaurer cette sauvegarde sur ce téléphone ?',
        text: 'Les réunions, membres et paramètres existants sur cet appareil seront mis à jour avec les données du fichier.',
        showCancelButton: true,
        confirmButtonText: 'Oui, restaurer',
        cancelButtonText: 'Annuler',
      });

      if (conf.isConfirmed) {
        const res = storageService.importBackupJson(content);
        if (res.success) {
          if (auth.currentUser && currentUser && (currentUser.role === 'Administrateur' || currentUser.role === 'Responsable')) {
            try {
              await firebaseSyncService.migrateLocalReportsIfNeeded(
                auth.currentUser.uid,
                currentUser.role,
                true
              );
            } catch {
              toast({ title: 'Sauvegarde chargée localement, mais échec d’envoi Cloud.', type: 'warning' });
            }
          }
          onUpdateSettings(storageService.getSettings());
          fire({
            title: 'Sauvegarde restaurée !',
            text: 'Toutes les données ont été chargées et synchronisées avec succès.',
            confirmButtonText: 'OK',
          });
        } else {
          fire({
            title: 'Erreur de restauration',
            text: res.message,
            confirmButtonText: 'OK',
          });
        }
      }
    };
    reader.readAsText(file);
    // Reset input
    e.target.value = '';
  };

  // Export current MySQL database
  const handleExportSql = () => {
    const sqlContent = storageService.exportToSql();
    const blob = new Blob([sqlContent], { type: 'text/sql;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `maison_de_grace_kp_dump_${new Date().toISOString().slice(0, 10)}.sql`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    toast({
      title: 'Fichier SQL exporté avec succès !',
      type: 'success',
    });
  };

  // Vider toutes les réunions enregistrées (remise à zéro propre)
  const handleClearAllData = async () => {
    const conf = await fire({
      title: 'Vider l’historique des réunions ?',
      text: 'Toutes les séances Maison de Grace, du Culte du Dimanche et les synthèses mensuelles seront effacées.',
      showCancelButton: true,
      confirmButtonText: 'Oui, vider les données',
      cancelButtonText: 'Annuler',
    });

    if (conf.isConfirmed) {
      if (auth.currentUser) {
        try {
          await firebaseSyncService.clearAllMeetingsFromCloud();
        } catch {
          toast({ title: 'Impossible de vider les données du Cloud.', type: 'error' });
          return;
        }
      } else {
        storageService.clearAllMeetings();
      }
      fire({
        title: 'Données effacées',
        text: 'L’historique des réunions a été entièrement vidé.',
        confirmButtonText: 'OK',
      });
    }
  };

  return (
    <div className="space-y-6 text-blue-950">
      <div>
        <h2 className="text-xl sm:text-2xl font-bold text-blue-950 tracking-tight flex items-center gap-2">
          <SettingsIcon className="w-6 h-6 text-blue-600" />
          <span>Paramètres de la Cellule</span>
        </h2>
        <p className="text-xs sm:text-sm text-blue-700">
          Configuration des informations publiques, coordonnées, devise et maintenance des données
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Formulaire Principal (2 colonnes) */}
        <div className="lg:col-span-2 bg-white p-6 sm:p-8 rounded-3xl border border-blue-100 shadow-xs">
          <form onSubmit={handleSave} className="space-y-5">
            <h3 className="text-sm font-bold uppercase tracking-wider text-blue-900 border-b border-blue-100 pb-2 flex items-center gap-2">
              <Church className="w-4 h-4 text-blue-600" />
              <span>Identité, Logo &amp; Responsables (En-tête des Rapports)</span>
            </h3>

            {/* Church Logo Upload & Size */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-2xl bg-blue-50/40 border border-blue-100">
              <div
                style={{ width: `${churchLogoSize}px`, height: `${churchLogoSize}px` }}
                className="rounded-2xl border-2 border-dashed border-blue-300 bg-white flex items-center justify-center overflow-hidden shrink-0 transition-all"
              >
                {churchLogo ? (
                  <img src={churchLogo} alt="Logo de l'église" className="w-full h-full object-contain p-0.5" />
                ) : (
                  <Church className="w-7 h-7 text-blue-400" />
                )}
              </div>
              <div className="flex-1 space-y-2.5">
                <span className="block text-xs font-bold text-blue-950 uppercase tracking-wider">
                  Logo de l&apos;église (taille : {churchLogoSize} px)
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold cursor-pointer transition-colors">
                    <ImagePlus className="w-3.5 h-3.5" />
                    <span>{churchLogo ? 'Changer le logo' : 'Importer le logo'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleLogoUpload}
                      className="hidden"
                    />
                  </label>
                  {churchLogo && (
                    <button
                      type="button"
                      onClick={() => setChurchLogo('')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Supprimer</span>
                    </button>
                  )}
                </div>
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] text-blue-900 font-semibold">
                    <span className="inline-flex items-center gap-1">
                      <Maximize2 className="w-3 h-3 text-blue-600" />
                      Taille sur les rapports
                    </span>
                    <span>{churchLogoSize} px</span>
                  </div>
                  <input
                    type="range"
                    min={56}
                    max={180}
                    step={4}
                    value={churchLogoSize}
                    onChange={(e) => setChurchLogoSize(Number(e.target.value))}
                    className="w-full accent-blue-700 cursor-pointer"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-blue-950 uppercase tracking-wider mb-1">
                Nom officiel de la cellule de prière
              </label>
              <input
                type="text"
                required
                value={cellName}
                onChange={(e) => setCellName(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-blue-50/40 border border-blue-200 rounded-xl text-blue-950 focus:ring-2 focus:ring-blue-600 focus:bg-white font-semibold"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-blue-950 uppercase tracking-wider mb-1">
                  Nom du Premier Responsable
                </label>
                <input
                  type="text"
                  value={firstResponsible}
                  onChange={(e) => setFirstResponsible(e.target.value)}
                  placeholder="Ex: Pasteur / Premier Responsable"
                  className="w-full px-3.5 py-2 text-sm bg-blue-50/40 border border-blue-200 rounded-xl text-blue-950 focus:ring-2 focus:ring-blue-600 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-blue-950 uppercase tracking-wider mb-1">
                  Nom du Responsable en charge
                </label>
                <input
                  type="text"
                  value={responsibleInCharge}
                  onChange={(e) => setResponsibleInCharge(e.target.value)}
                  placeholder="Ex: Responsable de cellule"
                  className="w-full px-3.5 py-2 text-sm bg-blue-50/40 border border-blue-200 rounded-xl text-blue-950 focus:ring-2 focus:ring-blue-600 focus:bg-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-blue-950 uppercase tracking-wider mb-1">
                  Devise monétaire (par défaut : FCFA)
                </label>
                <input
                  type="text"
                  required
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm bg-blue-50/40 border border-blue-200 rounded-xl text-blue-950 focus:ring-2 focus:ring-blue-600 focus:bg-white font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-blue-950 uppercase tracking-wider mb-1">
                  Sous-titre / Slogan
                </label>
                <input
                  type="text"
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm bg-blue-50/40 border border-blue-200 rounded-xl text-blue-950 focus:ring-2 focus:ring-blue-600 focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-blue-950 uppercase tracking-wider mb-1">
                Verset biblique de référence
              </label>
              <textarea
                rows={2}
                value={verse}
                onChange={(e) => setVerse(e.target.value)}
                className="w-full p-3 text-xs sm:text-sm bg-blue-50/40 border border-blue-200 rounded-xl text-blue-950 focus:ring-2 focus:ring-blue-600 focus:bg-white italic"
              />
            </div>

            <h3 className="text-sm font-bold uppercase tracking-wider text-blue-900 border-b border-blue-100 pb-2 pt-2 flex items-center gap-2">
              <Phone className="w-4 h-4 text-blue-600" />
              <span>Coordonnées &amp; Localisation</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-blue-950 uppercase tracking-wider mb-1">
                  Numéro de téléphone
                </label>
                <input
                  type="text"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm bg-blue-50/40 border border-blue-200 rounded-xl text-blue-950 focus:ring-2 focus:ring-blue-600 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-blue-950 uppercase tracking-wider mb-1">
                  Adresse e-mail
                </label>
                <input
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm bg-blue-50/40 border border-blue-200 rounded-xl text-blue-950 focus:ring-2 focus:ring-blue-600 focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-blue-950 uppercase tracking-wider mb-1">
                Localisation / Quartier
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-blue-50/40 border border-blue-200 rounded-xl text-blue-950 focus:ring-2 focus:ring-blue-600 focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-blue-950 uppercase tracking-wider mb-1">
                Texte du pied de page
              </label>
              <input
                type="text"
                value={footerText}
                onChange={(e) => setFooterText(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-blue-50/40 border border-blue-200 rounded-xl text-blue-950 focus:ring-2 focus:ring-blue-600 focus:bg-white"
              />
            </div>

            <div className="flex justify-end pt-3">
              <button
                type="submit"
                disabled={isSavingSettings || currentUser?.role !== 'Administrateur'}
                className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs sm:text-sm shadow-md transition-all disabled:opacity-60 cursor-pointer"
              >
                <Save className="w-4 h-4 text-white" />
                <span>{isSavingSettings ? 'Synchronisation...' : 'Enregistrer les paramètres'}</span>
              </button>
            </div>
          </form>
        </div>

        {/* Panneau Base de données & Sauvegarde */}
        <div className="space-y-6">
          {/* Synchronisation Cloud & Sauvegarde Mobile */}
          <div className="bg-white p-6 rounded-3xl border border-blue-200 shadow-xs space-y-4">
            <div className="flex items-center gap-2 text-blue-950 font-bold">
              <Smartphone className="w-5 h-5 text-blue-600" />
              <span>Synchronisation Cloud &amp; Téléphone</span>
            </div>

            <p className="text-xs text-blue-800/80 leading-relaxed">
              Vos données sont synchronisées automatiquement en temps réel entre votre téléphone et votre ordinateur via votre compte Google, avec sauvegarde locale hors ligne.
            </p>

            <div className="space-y-2.5 pt-1">
              <PWAInstallButton variant="primary" className="w-full" />

              <button
                type="button"
                onClick={handleSyncLocalToCloud}
                disabled={isSyncingCloud}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-md cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className={`w-4 h-4 text-white ${isSyncingCloud ? 'animate-spin' : ''}`} />
                <span>
                  {isSyncingCloud
                    ? 'Synchronisation en cours...'
                    : 'Synchroniser Site ↔ Téléphone maintenant'}
                </span>
              </button>

              {onOpenShareModal && (
                <button
                  type="button"
                  onClick={onOpenShareModal}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-700 hover:bg-blue-800 text-white rounded-xl text-xs font-bold transition-all shadow-md cursor-pointer"
                >
                  <Share2 className="w-4 h-4 text-white" />
                  <span>Générer le lien de partage avec toutes mes données</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleExportJson}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-50 hover:bg-blue-100 text-blue-900 border border-blue-200 rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer"
              >
                <Download className="w-4 h-4 text-blue-700" />
                <span>Télécharger la sauvegarde complète (.json)</span>
              </button>

              <label className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-50 hover:bg-blue-100 text-blue-950 border border-blue-200 rounded-xl text-xs font-bold transition-all cursor-pointer">
                <Upload className="w-4 h-4 text-blue-700" />
                <span>Restaurer / Importer sur ce téléphone</span>
                <input
                  type="file"
                  accept=".json,application/json"
                  onChange={handleImportJson}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <div className="bg-white p-6 rounded-3xl border border-blue-100 shadow-xs space-y-4">
            <div className="flex items-center gap-2 text-blue-950 font-bold">
              <Database className="w-5 h-5 text-blue-600" />
              <span>Base de données MySQL</span>
            </div>

            <p className="text-xs text-blue-800/80 leading-relaxed">
              Toutes les données saisies peuvent être exportées sous forme de fichier d'insertion SQL pour votre base <code>maison_de_grace_kp</code>.
            </p>

            <button
              type="button"
              onClick={handleExportSql}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-50 hover:bg-blue-100 text-blue-950 border border-blue-200 rounded-xl text-xs font-bold transition-all"
            >
              <Download className="w-4 h-4 text-blue-700" />
              <span>Exporter le dump SQL (.sql)</span>
            </button>
          </div>

          <div className="bg-white p-6 rounded-3xl border border-blue-100 shadow-xs space-y-4">
            <div className="flex items-center gap-2 text-blue-950 font-bold">
              <RotateCcw className="w-5 h-5 text-blue-600" />
              <span>Vider l’historique des réunions</span>
            </div>

            <p className="text-xs text-blue-800/80 leading-relaxed">
              Effacer toutes les réunions saisies et réinitialiser les compteurs à zéro pour repartir sur une base vierge.
            </p>

            <button
              type="button"
              onClick={handleClearAllData}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-100/60 hover:bg-blue-100 text-blue-950 border border-blue-200 rounded-xl text-xs font-bold transition-all"
            >
              <RotateCcw className="w-4 h-4 text-blue-700" />
              <span>Vider toutes les réunions</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
