import React, { useState, useEffect } from 'react';
import {
  Church,
  MapPin,
  UserCheck,
  Shield,
  ImagePlus,
  Trash2,
  Save,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  Maximize2,
} from 'lucide-react';
import { CellSettings, User } from '../types';
import { storageService } from '../services/storage';
import { firebaseSyncService } from '../services/firebaseSync';
import { auth } from '../firebase';
import { useSweetAlert } from './SweetAlert';

/**
 * Compresses an uploaded image file cleanly up to 320x320px (< 80 KB)
 * so enlarged church logos remain sharp in Landscape PDF exports and sync reliably.
 */
export async function compressLogoFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Impossible de lire le fichier image.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format d’image non pris en charge.'));
      img.onload = () => {
        const maxSide = 320;
        let width = img.width;
        let height = img.height;
        if (width > maxSide || height > maxSide) {
          if (width >= height) {
            height = Math.round((height * maxSide) / width);
            width = maxSide;
          } else {
            width = Math.round((width * maxSide) / height);
            height = maxSide;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Contexte graphique indisponible.'));
          return;
        }
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        let dataUrl = canvas.toDataURL('image/png');
        if (dataUrl.length > 75000) {
          dataUrl = canvas.toDataURL('image/jpeg', 0.84);
        }
        if (dataUrl.length > 85000) {
          dataUrl = canvas.toDataURL('image/jpeg', 0.65);
        }
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

interface OfficialReportHeaderProps {
  settings: CellSettings;
  reportTitle: string;
  periodLabel: string;
  generationDate?: string;
}

export const OfficialReportHeader: React.FC<OfficialReportHeaderProps> = ({
  settings,
  reportTitle,
  periodLabel,
  generationDate,
}) => {
  const logoSize = Math.min(200, Math.max(56, Number(settings.churchLogoSize) || 96));

  return (
    <header className="space-y-2.5 border-b-2 border-blue-700 pb-3.5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          {settings.churchLogo ? (
            <div
              style={{ width: `${logoSize}px`, height: `${logoSize}px` }}
              className="rounded-2xl border border-blue-200 bg-white p-0.5 flex items-center justify-center shrink-0 overflow-hidden shadow-2xs"
            >
              <img
                src={settings.churchLogo}
                alt={`Logo ${settings.cellName}`}
                className="w-full h-full object-contain"
              />
            </div>
          ) : (
            <div
              style={{ width: `${logoSize}px`, height: `${logoSize}px` }}
              className="rounded-2xl bg-blue-950 text-white flex flex-col items-center justify-center shrink-0 border border-blue-800"
            >
              <Church className="w-8 h-8 text-white" />
              <span className="text-[9px] font-bold uppercase tracking-wider text-blue-200 mt-1">
                Logo
              </span>
            </div>
          )}

          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-block text-[10px] font-extrabold uppercase tracking-widest text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-full">
                Cellule de Prière
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-800">
                <MapPin className="w-3 h-3 text-blue-600 shrink-0" />
                <span>{settings.location || 'Localisation à renseigner'}</span>
              </span>
            </div>

            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-blue-950 leading-tight">
              {settings.cellName || 'MAISON DE GRACE AZITO FERME'}
            </h1>

            {/* Compact Leadership Info Strip inline under title for landscape efficiency */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 pt-0.5 text-xs">
              <div className="inline-flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-blue-700 shrink-0" />
                <span className="text-blue-600 font-semibold">Premier Responsable :</span>
                <span className="font-extrabold text-blue-950">
                  {settings.firstResponsible?.trim() || 'Non renseigné'}
                </span>
              </div>
              <div className="inline-flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5 text-blue-700 shrink-0" />
                <span className="text-blue-600 font-semibold">Responsable en charge :</span>
                <span className="font-extrabold text-blue-950">
                  {settings.responsibleInCharge?.trim() || 'Non renseigné'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Period Stamp */}
        <div className="bg-blue-950 text-white rounded-2xl px-4 py-2.5 text-right shrink-0 shadow-xs">
          <div className="text-[10px] font-bold uppercase tracking-widest text-blue-300">
            {reportTitle}
          </div>
          <div className="text-base font-extrabold tracking-tight text-white mt-0.5">
            {periodLabel}
          </div>
          {generationDate && (
            <div className="text-[10px] text-blue-200/80 mt-0.5">
              Édité le {generationDate}
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

interface BookletPageProps {
  children: React.ReactNode;
  pageNumber: number;
  totalPages: number;
  cellName: string;
  reportLabel: string;
  subHeaderTitle?: string;
}

/**
 * Represents one A4 Landscape sheet (297:210 aspect ratio) styled as a clean printable
 * & bindable booklet page with a left binding gutter.
 */
export const BookletPage: React.FC<BookletPageProps> = ({
  children,
  pageNumber,
  totalPages,
  cellName,
  reportLabel,
  subHeaderTitle,
}) => {
  return (
    <section className="report-page bg-white text-blue-950 w-full min-w-[1020px] max-w-[1122px] print:min-w-0 mx-auto rounded-2xl border border-blue-200/90 shadow-md px-6 py-5 pl-9 flex flex-col justify-between gap-4 min-h-[735px]">
      <div className="space-y-4">
        {subHeaderTitle && (
          <div className="flex items-center justify-between border-b border-blue-200 pb-2 text-xs">
            <div className="font-extrabold text-blue-950 uppercase tracking-wider">
              {cellName} — {subHeaderTitle}
            </div>
            <div className="text-[11px] font-bold text-blue-700">
              {reportLabel}
            </div>
          </div>
        )}
        {children}
      </div>

      {/* Subtle Booklet Page Footer */}
      <div className="pt-2 border-t border-blue-100 flex items-center justify-between text-[10px] text-blue-500 font-semibold">
        <span>{cellName} · {reportLabel}</span>
        <span>Page {pageNumber} / {totalPages}</span>
      </div>
    </section>
  );
};

interface ReportHeaderEditorProps {
  settings: CellSettings;
  currentUser: User | null;
  onUpdateSettings?: (newSettings: CellSettings) => void;
}

export const ReportHeaderEditor: React.FC<ReportHeaderEditorProps> = ({
  settings,
  currentUser,
  onUpdateSettings,
}) => {
  const { toast } = useSweetAlert();
  const [isOpen, setIsOpen] = useState(false);
  const [cellName, setCellName] = useState(settings.cellName || 'MAISON DE GRACE AZITO FERME');
  const [firstResponsible, setFirstResponsible] = useState(settings.firstResponsible || '');
  const [responsibleInCharge, setResponsibleInCharge] = useState(settings.responsibleInCharge || '');
  const [location, setLocation] = useState(settings.location || '');
  const [churchLogo, setChurchLogo] = useState(settings.churchLogo || '');
  const [churchLogoSize, setChurchLogoSize] = useState<number>(
    Math.min(200, Math.max(56, Number(settings.churchLogoSize) || 96))
  );
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setCellName(settings.cellName || 'MAISON DE GRACE AZITO FERME');
    setFirstResponsible(settings.firstResponsible || '');
    setResponsibleInCharge(settings.responsibleInCharge || '');
    setLocation(settings.location || '');
    setChurchLogo(settings.churchLogo || '');
    setChurchLogoSize(Math.min(200, Math.max(56, Number(settings.churchLogoSize) || 96)));
  }, [settings]);

  const handleLogoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressLogoFile(file);
      setChurchLogo(compressed);
      toast({ title: 'Logo chargé ! Ajustez sa taille puis cliquez sur Enregistrer.', type: 'info' });
    } catch (err: any) {
      toast({ title: err?.message || 'Erreur lors du chargement du logo.', type: 'error' });
    }
    e.target.value = '';
  };

  const handleSaveHeader = async (e: React.FormEvent) => {
    e.preventDefault();
    const updated: CellSettings = {
      ...settings,
      cellName: cellName.trim() || 'MAISON DE GRACE AZITO FERME',
      firstResponsible: firstResponsible.trim(),
      responsibleInCharge: responsibleInCharge.trim(),
      location: location.trim(),
      churchLogo,
      churchLogoSize,
    };

    if (auth.currentUser && currentUser?.role === 'Administrateur') {
      setIsSaving(true);
      try {
        await firebaseSyncService.saveSettingsToCloud(updated);
      } catch {
        setIsSaving(false);
        toast({
          title: 'Erreur lors de la synchronisation de l’en-tête vers le Cloud.',
          type: 'error',
        });
        return;
      }
      setIsSaving(false);
    }

    storageService.saveSettings(updated);
    if (onUpdateSettings) {
      onUpdateSettings(updated);
    }
    toast({
      title: 'En-tête et taille du logo enregistrés avec succès !',
      type: 'success',
    });
    setIsOpen(false);
  };

  return (
    <div className="no-print bg-blue-50/70 dark:bg-slate-800/50 border border-blue-200/80 dark:border-blue-900/50 rounded-2xl overflow-hidden max-w-[1122px] mx-auto">
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-blue-100/50 dark:hover:bg-slate-800 transition-colors"
      >
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-blue-700 text-white flex items-center justify-center shrink-0">
            <SlidersHorizontal className="w-4 h-4" />
          </div>
          <div>
            <div className="text-xs font-extrabold text-blue-950 dark:text-white">
              Personnaliser l&apos;en-tête &amp; la taille du logo
            </div>
            <div className="text-[11px] text-blue-700 dark:text-blue-300">
              Logo de l&apos;église (taille ajustable : {churchLogoSize}px), cellule, responsables et lieu
            </div>
          </div>
        </div>
        {isOpen ? (
          <ChevronUp className="w-4 h-4 text-blue-700 dark:text-blue-300 shrink-0" />
        ) : (
          <ChevronDown className="w-4 h-4 text-blue-700 dark:text-blue-300 shrink-0" />
        )}
      </button>

      {isOpen && (
        <form onSubmit={handleSaveHeader} className="p-4 sm:p-5 border-t border-blue-200/70 dark:border-blue-900/40 bg-white dark:bg-[#0f1a33] space-y-4">
          {/* Logo Upload + Live Adjustable Size */}
          <div className="flex flex-col md:flex-row md:items-center gap-5 p-4 rounded-2xl bg-blue-50/50 dark:bg-slate-800/60 border border-blue-100 dark:border-blue-900/40">
            <div
              style={{ width: `${churchLogoSize}px`, height: `${churchLogoSize}px` }}
              className="rounded-2xl border-2 border-dashed border-blue-300 dark:border-blue-700 bg-white flex items-center justify-center overflow-hidden shrink-0 transition-all"
            >
              {churchLogo ? (
                <img src={churchLogo} alt="Aperçu logo" className="w-full h-full object-contain p-0.5" />
              ) : (
                <Church className="w-8 h-8 text-blue-400" />
              )}
            </div>

            <div className="flex-1 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold cursor-pointer transition-colors">
                  <ImagePlus className="w-3.5 h-3.5" />
                  <span>{churchLogo ? 'Changer le logo' : 'Importer le logo de l’église'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleLogoChange}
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
                    <span>Retirer</span>
                  </button>
                )}
              </div>

              {/* Size Slider & Presets */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-blue-950 dark:text-white flex items-center gap-1.5">
                    <Maximize2 className="w-3.5 h-3.5 text-blue-600" />
                    <span>Ajuster la taille du logo : <strong>{churchLogoSize} px</strong></span>
                  </span>
                  <div className="flex items-center gap-1.5">
                    {[
                      { label: 'Moyen', val: 88 },
                      { label: 'Grand', val: 120 },
                      { label: 'Très grand', val: 156 },
                    ].map((preset) => (
                      <button
                        key={preset.val}
                        type="button"
                        onClick={() => setChurchLogoSize(preset.val)}
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border transition-colors cursor-pointer ${
                          churchLogoSize === preset.val
                            ? 'bg-blue-700 text-white border-blue-700'
                            : 'bg-white dark:bg-slate-900 text-blue-800 dark:text-blue-200 border-blue-200 dark:border-blue-800 hover:bg-blue-50'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-blue-900 dark:text-blue-200 mb-1">
                Nom de la cellule de prière
              </label>
              <input
                type="text"
                required
                value={cellName}
                onChange={(e) => setCellName(e.target.value)}
                placeholder="Ex: MAISON DE GRACE AZITO FERME"
                className="w-full px-3 py-2 rounded-xl bg-blue-50/40 dark:bg-slate-800 border border-blue-200 dark:border-blue-800 text-xs sm:text-sm font-semibold text-blue-950 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-blue-900 dark:text-blue-200 mb-1">
                Lieu / Localisation de la cellule
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Ex: Azito Ferme, Abidjan"
                className="w-full px-3 py-2 rounded-xl bg-blue-50/40 dark:bg-slate-800 border border-blue-200 dark:border-blue-800 text-xs sm:text-sm text-blue-950 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-blue-900 dark:text-blue-200 mb-1">
                Nom du Premier Responsable
              </label>
              <input
                type="text"
                value={firstResponsible}
                onChange={(e) => setFirstResponsible(e.target.value)}
                placeholder="Ex: Pasteur / Superviseur..."
                className="w-full px-3 py-2 rounded-xl bg-blue-50/40 dark:bg-slate-800 border border-blue-200 dark:border-blue-800 text-xs sm:text-sm text-blue-950 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-blue-900 dark:text-blue-200 mb-1">
                Nom du Responsable en charge
              </label>
              <input
                type="text"
                value={responsibleInCharge}
                onChange={(e) => setResponsibleInCharge(e.target.value)}
                placeholder="Ex: Responsable de la cellule..."
                className="w-full px-3 py-2 rounded-xl bg-blue-50/40 dark:bg-slate-800 border border-blue-200 dark:border-blue-800 text-xs sm:text-sm text-blue-950 dark:text-white"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold shadow-sm cursor-pointer disabled:opacity-60"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{isSaving ? 'Enregistrement...' : 'Enregistrer l’en-tête'}</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
