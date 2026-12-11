import React, { useState, useMemo, useRef } from 'react';
import {
  TrendingUp,
  Download,
  Coins,
  Heart,
  Printer,
  BarChart3,
  FileSpreadsheet,
  BookOpen,
  Award,
} from 'lucide-react';
import { storageService } from '../services/storage';
import { CellSettings, User } from '../types';
import { useSweetAlert } from './SweetAlert';
import jsPDF from 'jspdf';
import { toPng } from 'html-to-image';
import { OfficialReportHeader, ReportHeaderEditor, BookletPage } from './ReportHeaderBlock';
import { MiniSparkCard, TrendEvolutionChart } from './ReportCharts';
import { RiseTitle, Magnetic } from './ui/fernly-project-dashboard';

interface AnnualReportProps {
  settings: CellSettings;
  currentUser: User | null;
  syncTick?: number;
  onUpdateSettings?: (newSettings: CellSettings) => void;
}

const formatMoney = (val: number) => {
  return new Intl.NumberFormat('fr-FR').format(val) + ' FCFA';
};

const formatShortMoney = (val: number) => {
  if (val >= 1000) {
    const k = Math.round((val / 1000) * 10) / 10;
    return `${k}k`;
  }
  return String(val);
};

export const AnnualReport: React.FC<AnnualReportProps> = ({
  settings,
  currentUser,
  syncTick,
  onUpdateSettings,
}) => {
  const { toast } = useSweetAlert();
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const printAreaRef = useRef<HTMLDivElement>(null);

  const monthNames = [
    'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
    'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre',
  ];
  const monthShort = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sep', 'Oct', 'Nov', 'Déc'];

  // 12-month data array
  const monthlyData = useMemo(() => {
    return monthNames.map((name, index) => {
      const month = index + 1;
      const wStats = storageService.getMonthlyWednesdayStats(month, selectedYear);
      const sStats = storageService.getMonthlySundayStats(month, selectedYear);

      return {
        month,
        monthName: name,
        shortName: monthShort[index],
        wednesdayCount: wStats.count,
        wednesdayParticipants: wStats.totalParticipants,
        sundayCount: sStats.count,
        sundayParticipants: sStats.totalParticipants,
        newPeople: wStats.totalNewPeople + sStats.totalNewPeople,
        acceptedJesus: wStats.totalAcceptedJesus,
        offerings: wStats.totalOfferings,
      };
    });
  }, [selectedYear, syncTick]);

  // Yearly totals
  const yearlyTotals = useMemo(() => {
    return monthlyData.reduce(
      (acc, m) => {
        acc.wednesdayCount += m.wednesdayCount;
        acc.wednesdayParticipants += m.wednesdayParticipants;
        acc.sundayCount += m.sundayCount;
        acc.sundayParticipants += m.sundayParticipants;
        acc.newPeople += m.newPeople;
        acc.acceptedJesus += m.acceptedJesus;
        acc.offerings += m.offerings;
        return acc;
      },
      {
        wednesdayCount: 0,
        wednesdayParticipants: 0,
        sundayCount: 0,
        sundayParticipants: 0,
        newPeople: 0,
        acceptedJesus: 0,
        offerings: 0,
      }
    );
  }, [monthlyData]);

  // Peak & low months among active months
  const activeAttendanceMonths = useMemo(
    () => monthlyData.filter((m) => m.wednesdayParticipants > 0),
    [monthlyData]
  );

  const peakMonth = useMemo(() => {
    if (activeAttendanceMonths.length === 0) return null;
    return activeAttendanceMonths.reduce(
      (max, cur) => (cur.wednesdayParticipants > max.wednesdayParticipants ? cur : max),
      activeAttendanceMonths[0]
    );
  }, [activeAttendanceMonths]);

  const lowestMonth = useMemo(() => {
    if (activeAttendanceMonths.length === 0) return null;
    return activeAttendanceMonths.reduce(
      (min, cur) => (cur.wednesdayParticipants < min.wednesdayParticipants ? cur : min),
      activeAttendanceMonths[0]
    );
  }, [activeAttendanceMonths]);

  const peakOfferingMonth = useMemo(() => {
    const active = monthlyData.filter((m) => m.offerings > 0);
    if (active.length === 0) return null;
    return active.reduce((max, cur) => (cur.offerings > max.offerings ? cur : max), active[0]);
  }, [monthlyData]);

  const generationDate = new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'medium',
  }).format(new Date());

  // PDF A4 Landscape Booklet export (one sheet per .report-page)
  const handleDownloadPdf = async () => {
    if (!printAreaRef.current) return;
    setIsGeneratingPdf(true);
    toast({ title: 'Génération du cahier annuel (format paysage)...', type: 'info' });

    try {
      const pages = Array.from(
        printAreaRef.current.querySelectorAll<HTMLElement>('.report-page')
      );
      if (pages.length === 0) {
        throw new Error('Aucune page à exporter.');
      }

      const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const margin = 4;
      const availW = pageWidth - margin * 2;
      const availH = pageHeight - margin * 2;

      for (let i = 0; i < pages.length; i++) {
        const pageEl = pages[i];
        const imgData = await toPng(pageEl, {
          quality: 0.96,
          backgroundColor: '#FFFFFF',
          pixelRatio: 2,
          skipFonts: true,
          fontEmbedCSS: '',
        });

        const img = new Image();
        img.src = imgData;
        await new Promise((resolve) => {
          img.onload = resolve;
        });

        const scale = Math.min(availW / img.width, availH / img.height);
        const w = img.width * scale;
        const h = img.height * scale;
        const x = (pageWidth - w) / 2;
        const y = (pageHeight - h) / 2;

        if (i > 0) {
          pdf.addPage('a4', 'landscape');
        }
        pdf.addImage(imgData, 'PNG', x, y, w, h);
      }

      pdf.save(`Cahier_Annuel_${settings.cellName.replace(/[^a-zA-Z0-9]/g, '_')}_${selectedYear}.pdf`);
      toast({ title: 'Cahier annuel (format paysage A4) téléchargé !', type: 'success' });
    } catch (err) {
      console.error('PDF Generation Error:', err);
      toast({ title: 'Erreur lors de la création du PDF. Utilisez l’impression directe du navigateur.', type: 'error' });
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const handleExportCsv = () => {
    let csv = 'Mois,Réunions Maison de Grace,Participants Maison de Grace,Cultes Dimanche,Participants Dimanche,Nouvelles Personnes,Acceptations Jésus,Offrandes (FCFA)\n';
    monthlyData.forEach((row) => {
      csv += `"${row.monthName}",${row.wednesdayCount},${row.wednesdayParticipants},${row.sundayCount},${row.sundayParticipants},${row.newPeople},${row.acceptedJesus},${row.offerings}\n`;
    });
    csv += `"TOTAL ANNUEL",${yearlyTotals.wednesdayCount},${yearlyTotals.wednesdayParticipants},${yearlyTotals.sundayCount},${yearlyTotals.sundayParticipants},${yearlyTotals.newPeople},${yearlyTotals.acceptedJesus},${yearlyTotals.offerings}\n`;

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Statistiques_Annuelles_${selectedYear}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast({ title: 'Fichier CSV exporté avec succès !', type: 'success' });
  };

  const annualConversionRate =
    yearlyTotals.newPeople > 0
      ? Math.round((yearlyTotals.acceptedJesus / yearlyTotals.newPeople) * 100)
      : 0;

  const avgMonthlyAttendance =
    activeAttendanceMonths.length > 0
      ? Math.round(yearlyTotals.wednesdayParticipants / activeAttendanceMonths.length)
      : 0;

  const cellDisplayName = settings.cellName || 'MAISON DE GRACE AZITO FERME';
  const periodLabel = `Exercice ${selectedYear}`;

  return (
    <div className="space-y-5 text-blue-950 dark:text-slate-100">
      {/* Header Controls */}
      <div className="no-print bg-slate-50/80 dark:bg-slate-800/50 p-4 sm:p-5 rounded-[22px] border border-blue-100 dark:border-blue-900/40 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <RiseTitle
            text="Rapport Annuel"
            as="h2"
            className="text-xl sm:text-2xl font-extrabold text-blue-950 dark:text-white tracking-tight"
          />
          <p className="text-xs sm:text-sm text-blue-700 dark:text-blue-300 mt-0.5 flex items-center gap-1.5">
            <BookOpen className="w-3.5 h-3.5 shrink-0" />
            <span>Format cahier A4 Paysage (2 pages prêtes pour impression et reliure)</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(Number(e.target.value))}
            className="px-4 py-2 text-xs sm:text-sm font-bold bg-white dark:bg-slate-900 border border-blue-200 dark:border-blue-800 rounded-full text-blue-950 dark:text-white focus:ring-2 focus:ring-blue-600 cursor-pointer"
          >
            <option value={2025}>Année 2025</option>
            <option value={2026}>Année 2026</option>
            <option value={2027}>Année 2027</option>
          </select>

          <button
            type="button"
            onClick={handleExportCsv}
            className="flex items-center gap-1.5 px-4 py-2 rounded-full fy-ghost text-xs sm:text-sm font-bold cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-blue-700 dark:text-blue-300" />
            <span>CSV</span>
          </button>

          <Magnetic
            onClick={handleDownloadPdf}
            disabled={isGeneratingPdf}
            className="flex items-center gap-2 px-4 py-2.5 fy-primary rounded-full text-xs sm:text-sm font-bold disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4 text-white" />
            <span>{isGeneratingPdf ? 'Génération...' : 'Télécharger Cahier PDF'}</span>
          </Magnetic>

          <button
            type="button"
            onClick={() => window.print()}
            title="Imprimer le cahier en A4 Paysage"
            className="p-2.5 rounded-full fy-ghost cursor-pointer"
          >
            <Printer className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Collapsible Header Customizer */}
      <ReportHeaderEditor
        settings={settings}
        currentUser={currentUser}
        onUpdateSettings={onUpdateSettings}
      />

      {/* Booklet Pages Container (A4 Landscape Sheets) */}
      <div className="overflow-x-auto pb-3 fy-scroll print:overflow-visible">
        <div ref={printAreaRef} className="space-y-6 print:space-y-0">
          {/* ==================== PAGE 1 : EN-TÊTE, MINI-DIAGRAMMES & COURBES 1-2 ==================== */}
          <BookletPage
            pageNumber={1}
            totalPages={2}
            cellName={cellDisplayName}
            reportLabel={`Rapport Annuel · ${periodLabel}`}
          >
            <OfficialReportHeader
              settings={settings}
              reportTitle="RAPPORT ANNUEL D'ACTIVITÉ"
              periodLabel={periodLabel}
              generationDate={generationDate}
            />

            {/* Mini-Diagrammes Annuels (4 Sparklines en ligne) */}
            <section className="space-y-2.5">
              <div className="flex items-center justify-between border-b border-blue-100 pb-1">
                <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-blue-900 flex items-center gap-1.5">
                  <BarChart3 className="w-3.5 h-3.5 text-blue-600" />
                  <span>Synthèse &amp; Mini-Diagrammes Annuels ({selectedYear})</span>
                </h3>
                <span className="text-[11px] font-semibold text-blue-600">
                  {yearlyTotals.wednesdayCount} séances · {yearlyTotals.sundayCount} cultes
                </span>
              </div>

              <div className="grid grid-cols-4 gap-3">
                <MiniSparkCard
                  title="Présences Maison de Grâce"
                  mainValue={String(yearlyTotals.wednesdayParticipants)}
                  subtitle={`${yearlyTotals.wednesdayCount} séance(s) sur l'année`}
                  series={monthlyData.map((m) => m.wednesdayParticipants)}
                  accentColor="#1D4ED8"
                />
                <MiniSparkCard
                  title="Présences Dimanche"
                  mainValue={String(yearlyTotals.sundayParticipants)}
                  subtitle={`${yearlyTotals.sundayCount} culte(s) dominicaux`}
                  series={monthlyData.map((m) => m.sundayParticipants)}
                  accentColor="#2563EB"
                />
                <MiniSparkCard
                  title="Nouvelles Âmes & Salut"
                  mainValue={`+${yearlyTotals.newPeople} / ${yearlyTotals.acceptedJesus}`}
                  subtitle={`Conversion : ${annualConversionRate}%`}
                  series={monthlyData.map((m) => m.newPeople)}
                  accentColor="#0284C7"
                />
                <MiniSparkCard
                  title="Offrandes Cumulées"
                  mainValue={formatMoney(yearlyTotals.offerings)}
                  subtitle={peakOfferingMonth ? `Pic : ${peakOfferingMonth.monthName}` : 'Aucune collecte'}
                  series={monthlyData.map((m) => m.offerings)}
                  accentColor="#1E3A8A"
                />
              </div>
            </section>

            {/* Courbes 1 & 2 côte à côte */}
            <div className="grid grid-cols-2 gap-4">
              <TrendEvolutionChart
                title="1. Courbe Annuelle des Présences (Maison de Grâce vs Dimanche)"
                subtitle="Comparaison mois par mois de Janvier à Décembre"
                icon={<TrendingUp className="w-4 h-4" />}
                badgeText={
                  peakMonth
                    ? `Pic : ${peakMonth.monthName} (${peakMonth.wednesdayParticipants})`
                    : undefined
                }
                data={monthlyData.map((m) => ({
                  label: m.shortName,
                  value: m.wednesdayParticipants,
                  secondary: m.sundayParticipants,
                }))}
                primaryLabel="Maison de Grâce"
                secondaryLabel="Culte du Dimanche"
                valueFormatter={(v) => `${v}`}
                analysis={
                  activeAttendanceMonths.length === 0 ? (
                    <span>Aucune donnée de présence enregistrée pour l&apos;année {selectedYear}.</span>
                  ) : (
                    <>
                      <strong>Évolution annuelle :</strong> Pic en cellule en{' '}
                      <strong>{peakMonth?.monthName}</strong> ({peakMonth?.wednesdayParticipants} pers.)
                      {lowestMonth && activeAttendanceMonths.length > 1 && (
                        <>
                          {' '}et creux en <strong>{lowestMonth.monthName}</strong> ({lowestMonth.wednesdayParticipants} pers.)
                        </>
                      )}
                      . Moyenne active : <strong>{avgMonthlyAttendance} pers./mois</strong>.
                    </>
                  )
                }
              />

              <TrendEvolutionChart
                title="2. Trajectoire Annuelle des Offrandes (FCFA)"
                subtitle="Hausses et baisses financières mois par mois"
                icon={<Coins className="w-4 h-4" />}
                badgeText={
                  peakOfferingMonth
                    ? `Meilleur mois : ${peakOfferingMonth.shortName}`
                    : undefined
                }
                data={monthlyData.map((m) => ({
                  label: m.shortName,
                  value: m.offerings,
                }))}
                primaryLabel="Offrandes Mensuelles (FCFA)"
                valueFormatter={(v) => formatShortMoney(v)}
                analysis={
                  yearlyTotals.offerings === 0 ? (
                    <span>Aucune offrande enregistrée pour l&apos;année {selectedYear}.</span>
                  ) : (
                    <>
                      <strong>Analyse financière :</strong> Cumul annuel de{' '}
                      <strong>{formatMoney(yearlyTotals.offerings)}</strong>.
                      {peakOfferingMonth && (
                        <>
                          {' '}Meilleur mois en <strong>{peakOfferingMonth.monthName}</strong> avec{' '}
                          <strong>{formatMoney(peakOfferingMonth.offerings)}</strong>.
                        </>
                      )}
                    </>
                  )
                }
              />
            </div>
          </BookletPage>

          {/* ==================== PAGE 2 : ÉVANGÉLISATION & TABLEAU CONSOLIDÉ 12 MOIS ==================== */}
          <BookletPage
            pageNumber={2}
            totalPages={2}
            cellName={cellDisplayName}
            reportLabel={`Rapport Annuel · ${periodLabel}`}
            subHeaderTitle="RAPPORT ANNUEL — ÉVANGÉLISATION & TABLEAU CONSOLIDÉ"
          >
            <div className="grid grid-cols-12 gap-4 items-start">
              {/* Left Column: Courbe 3 + Faits Marquants */}
              <div className="col-span-6 space-y-3.5">
                <TrendEvolutionChart
                  title="3. Dynamique Annuelle d'Évangélisation"
                  subtitle="Nouveaux arrivants &amp; acceptations de Jésus sur 12 mois"
                  icon={<Heart className="w-4 h-4" />}
                  badgeText={`Taux global : ${annualConversionRate}%`}
                  data={monthlyData.map((m) => ({
                    label: m.shortName,
                    value: m.newPeople,
                    secondary: m.acceptedJesus,
                  }))}
                  primaryLabel="Nouvelles personnes"
                  secondaryLabel="Acceptations de Jésus"
                  valueFormatter={(v) => `${v}`}
                  analysis={
                    <>
                      <strong>Impact spirituel :</strong> En {selectedYear}, la cellule a accueilli{' '}
                      <strong>{yearlyTotals.newPeople} nouvelle(s) personne(s)</strong> et enregistré{' '}
                      <strong>{yearlyTotals.acceptedJesus} décision(s) pour Jésus-Christ</strong> ({annualConversionRate}% de conversion).
                    </>
                  }
                />

                {/* Faits Marquants de l'Exercice */}
                <div className="p-4 rounded-2xl bg-blue-50/60 border border-blue-200/80 space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-blue-950 border-b border-blue-200/70 pb-1.5">
                    <Award className="w-4 h-4 text-blue-700" />
                    <span>Faits Marquants — Exercice {selectedYear}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 text-[11px]">
                    <div className="bg-white p-2.5 rounded-xl border border-blue-100">
                      <div className="text-[10px] font-bold uppercase text-blue-600">Meilleur Mois (Cellule)</div>
                      <div className="font-extrabold text-blue-950 mt-0.5">
                        {peakMonth ? `${peakMonth.monthName} (${peakMonth.wednesdayParticipants} pers.)` : 'Aucune donnée'}
                      </div>
                    </div>
                    <div className="bg-white p-2.5 rounded-xl border border-blue-100">
                      <div className="text-[10px] font-bold uppercase text-blue-600">Meilleur Mois (Offrandes)</div>
                      <div className="font-extrabold text-blue-950 mt-0.5">
                        {peakOfferingMonth ? `${peakOfferingMonth.monthName} (${formatShortMoney(peakOfferingMonth.offerings)} FCFA)` : 'Aucune donnée'}
                      </div>
                    </div>
                    <div className="bg-white p-2.5 rounded-xl border border-blue-100">
                      <div className="text-[10px] font-bold uppercase text-blue-600">Moyenne Mensuelle</div>
                      <div className="font-extrabold text-blue-950 mt-0.5">
                        {avgMonthlyAttendance} participants / mois actif
                      </div>
                    </div>
                    <div className="bg-white p-2.5 rounded-xl border border-blue-100">
                      <div className="text-[10px] font-bold uppercase text-blue-600">Mois Actifs Enregistrés</div>
                      <div className="font-extrabold text-blue-950 mt-0.5">
                        {activeAttendanceMonths.length} / 12 mois
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column: Tableau Récapitulatif 12 Mois */}
              <div className="col-span-6 space-y-2">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-blue-900 border-b border-blue-100 pb-1">
                  Tableau Récapitulatif Mois par Mois — {selectedYear}
                </h3>
                <div className="border border-blue-100 rounded-2xl overflow-hidden">
                  <table className="w-full text-left text-[11px]">
                    <thead className="bg-blue-50/80 text-[10px] font-bold text-blue-900 uppercase tracking-wider border-b border-blue-200">
                      <tr>
                        <th className="py-2 px-2.5">Mois</th>
                        <th className="py-2 px-2 text-right">M. Grâce</th>
                        <th className="py-2 px-2 text-right">Dimanche</th>
                        <th className="py-2 px-2 text-right text-blue-700">Nouv.</th>
                        <th className="py-2 px-2 text-right text-blue-700">Salut</th>
                        <th className="py-2 px-2.5 text-right text-blue-950">Offrandes</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-blue-100/70">
                      {monthlyData.map((m) => (
                        <tr key={m.month} className="hover:bg-blue-50/40">
                          <td className="py-1.5 px-2.5 font-semibold text-blue-950">
                            {m.monthName}
                          </td>
                          <td className="py-1.5 px-2 text-right tabular-nums text-blue-900">
                            {m.wednesdayParticipants > 0 ? m.wednesdayParticipants : '—'}
                          </td>
                          <td className="py-1.5 px-2 text-right tabular-nums text-blue-900">
                            {m.sundayParticipants > 0 ? m.sundayParticipants : '—'}
                          </td>
                          <td className="py-1.5 px-2 text-right tabular-nums text-blue-700 font-medium">
                            {m.newPeople > 0 ? `+${m.newPeople}` : '—'}
                          </td>
                          <td className="py-1.5 px-2 text-right tabular-nums text-blue-700 font-medium">
                            {m.acceptedJesus > 0 ? m.acceptedJesus : '—'}
                          </td>
                          <td className="py-1.5 px-2.5 text-right font-mono text-blue-950 tabular-nums whitespace-nowrap">
                            {m.offerings > 0 ? formatMoney(m.offerings) : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="bg-blue-950 text-white font-bold text-[11px]">
                      <tr>
                        <td className="py-2.5 px-2.5">CUMUL ANNUEL</td>
                        <td className="py-2.5 px-2 text-right tabular-nums">
                          {yearlyTotals.wednesdayParticipants}
                        </td>
                        <td className="py-2.5 px-2 text-right tabular-nums">
                          {yearlyTotals.sundayParticipants}
                        </td>
                        <td className="py-2.5 px-2 text-right text-blue-200 tabular-nums">
                          +{yearlyTotals.newPeople}
                        </td>
                        <td className="py-2.5 px-2 text-right text-blue-200 tabular-nums">
                          {yearlyTotals.acceptedJesus}
                        </td>
                        <td className="py-2.5 px-2.5 text-right text-white font-mono tabular-nums whitespace-nowrap">
                          {formatMoney(yearlyTotals.offerings)}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            </div>
          </BookletPage>
        </div>
      </div>
    </div>
  );
};
