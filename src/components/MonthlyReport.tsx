import React, { useState, useMemo, useRef } from 'react';
import {
  Download,
  Printer,
  Calendar,
  Coins,
  Smile,
  AlertTriangle,
  Lightbulb,
  Church,
  TrendingUp,
  Heart,
  CalendarDays,
  BarChart3,
  BookOpen,
} from 'lucide-react';
import { storageService } from '../services/storage';
import { CellSettings, User } from '../types';
import { useSweetAlert } from './SweetAlert';
import jsPDF from 'jspdf';
import { toPng } from 'html-to-image';
import { OfficialReportHeader, ReportHeaderEditor, BookletPage } from './ReportHeaderBlock';
import {
  MiniSparkCard,
  TrendEvolutionChart,
  DemographicDonutDiagram,
} from './ReportCharts';
import { RiseTitle, Magnetic } from './ui/fernly-project-dashboard';

interface MonthlyReportProps {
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

const formatShortDate = (dateStr: string) => {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    const day = parts[2];
    const month = parseInt(parts[1], 10);
    const months = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sep', 'Oct', 'Nov', 'Déc'];
    return `${day} ${months[month - 1]}`;
  }
  return dateStr;
};

const formatFullDate = (dateStr: string) => {
  if (!dateStr) return '';
  const d = new Date(dateStr + 'T00:00:00');
  return new Intl.DateTimeFormat('fr-FR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(d);
};

export const MonthlyReport: React.FC<MonthlyReportProps> = ({
  settings,
  currentUser,
  syncTick,
  onUpdateSettings,
}) => {
  const { toast } = useSweetAlert();
  const currentDate = new Date();
  const [selectedMonth, setSelectedMonth] = useState<number>(currentDate.getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState<number>(currentDate.getFullYear());
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  const printAreaRef = useRef<HTMLDivElement>(null);

  const monthNames = [
    'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
    'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre',
  ];

  const wednesdayStats = useMemo(() => {
    return storageService.getMonthlyWednesdayStats(selectedMonth, selectedYear);
  }, [selectedMonth, selectedYear, syncTick]);

  const sundayStats = useMemo(() => {
    return storageService.getMonthlySundayStats(selectedMonth, selectedYear);
  }, [selectedMonth, selectedYear, syncTick]);

  const monthWednesdayReports = useMemo(() => {
    return storageService
      .getFilteredWednesdayReports(undefined, undefined, selectedMonth, selectedYear)
      .sort((a, b) => a.meetingDate.localeCompare(b.meetingDate));
  }, [selectedMonth, selectedYear, syncTick]);

  const monthSundayReports = useMemo(() => {
    return storageService
      .getFilteredSundayReports(undefined, undefined, selectedMonth, selectedYear)
      .sort((a, b) => a.meetingDate.localeCompare(b.meetingDate));
  }, [selectedMonth, selectedYear, syncTick]);

  const positiveNotes = useMemo(() => {
    return storageService.getMonthlyPositiveNotes(selectedMonth, selectedYear);
  }, [selectedMonth, selectedYear, syncTick]);

  const negativeNotes = useMemo(() => {
    return storageService.getMonthlyNegativeNotes(selectedMonth, selectedYear);
  }, [selectedMonth, selectedYear, syncTick]);

  const improvements = useMemo(() => {
    return storageService.getMonthlyImprovements(selectedMonth, selectedYear);
  }, [selectedMonth, selectedYear, syncTick]);

  const generationDate = new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'medium',
  }).format(new Date());

  // PDF A4 Landscape Booklet export (one clean sheet per .report-page)
  const handleDownloadPdf = async () => {
    if (!printAreaRef.current) return;
    setIsGeneratingPdf(true);

    try {
      const pages = Array.from(
        printAreaRef.current.querySelectorAll<HTMLElement>('.report-page')
      );
      if (pages.length === 0) {
        throw new Error('Aucune page à exporter.');
      }

      const pdf = new jsPDF({
        orientation: 'landscape',
        unit: 'mm',
        format: 'a4',
      });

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

      const filename = `Cahier_Mensuel_${settings.cellName.replace(/[^a-zA-Z0-9]/g, '_')}_${monthNames[selectedMonth - 1]}_${selectedYear}.pdf`;
      pdf.save(filename);

      toast({
        title: 'Cahier mensuel (format paysage A4) téléchargé !',
        type: 'success',
      });
    } catch (err) {
      console.error('PDF Generation Error:', err);
      toast({
        title: 'Erreur lors de la création du PDF. Utilisez l’impression directe du navigateur.',
        type: 'error',
      });
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  // Curves data
  const attendanceCurveData = useMemo(() => {
    return monthWednesdayReports.map((r, idx) => ({
      label: `S${idx + 1} (${formatShortDate(r.meetingDate)})`,
      date: r.meetingDate,
      total: Number(r.totalPeople) || 0,
      offerings: Number(r.offerings) || 0,
      newPeople: Number(r.newPeople) || 0,
      acceptedJesus: Number(r.acceptedJesus) || 0,
    }));
  }, [monthWednesdayReports]);

  const sundayCurveData = useMemo(() => {
    return monthSundayReports.map((r, idx) => ({
      label: `D${idx + 1} (${formatShortDate(r.meetingDate)})`,
      date: r.meetingDate,
      total: Number(r.totalPeople) || 0,
      bacinta: Number(r.bacintaTotal) || 0,
    }));
  }, [monthSundayReports]);

  const peakAttendance = useMemo(() => {
    if (attendanceCurveData.length === 0) return null;
    return attendanceCurveData.reduce((max, cur) => (cur.total > max.total ? cur : max), attendanceCurveData[0]);
  }, [attendanceCurveData]);

  const lowestAttendance = useMemo(() => {
    if (attendanceCurveData.length === 0) return null;
    return attendanceCurveData.reduce((min, cur) => (cur.total < min.total ? cur : min), attendanceCurveData[0]);
  }, [attendanceCurveData]);

  const peakOffering = useMemo(() => {
    if (attendanceCurveData.length === 0) return null;
    return attendanceCurveData.reduce((max, cur) => (cur.offerings > max.offerings ? cur : max), attendanceCurveData[0]);
  }, [attendanceCurveData]);

  const avgOfferingPerPerson = useMemo(() => {
    if (wednesdayStats.totalParticipants === 0) return 0;
    return Math.round(wednesdayStats.totalOfferings / wednesdayStats.totalParticipants);
  }, [wednesdayStats]);

  const conversionRatio = useMemo(() => {
    if (wednesdayStats.totalNewPeople === 0) return 0;
    return Math.round((wednesdayStats.totalAcceptedJesus / wednesdayStats.totalNewPeople) * 100);
  }, [wednesdayStats]);

  // Rise/Drop summary for attendance
  const attendanceVariationSummary = useMemo(() => {
    if (attendanceCurveData.length < 2) return null;
    const first = attendanceCurveData[0].total;
    const last = attendanceCurveData[attendanceCurveData.length - 1].total;
    const delta = last - first;
    return { first, last, delta };
  }, [attendanceCurveData]);

  const cellDisplayName = settings.cellName || 'MAISON DE GRACE AZITO FERME';
  const periodLabel = `${monthNames[selectedMonth - 1]} ${selectedYear}`;

  return (
    <div className="space-y-5 text-blue-950 dark:text-slate-100">
      {/* Screen Controls Bar */}
      <div className="no-print bg-slate-50/80 dark:bg-slate-800/50 p-4 sm:p-5 rounded-[22px] border border-blue-100 dark:border-blue-900/40 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <RiseTitle
            text="Rapport Mensuel"
            as="h2"
            className="text-xl sm:text-2xl font-extrabold text-blue-950 dark:text-white tracking-tight"
          />
          <p className="text-xs sm:text-sm text-blue-700 dark:text-blue-300 mt-0.5 flex items-center gap-1.5">
            <BookOpen className="w-3.5 h-3.5 shrink-0" />
            <span>Format cahier A4 Paysage (3 pages prêtes pour impression et reliure)</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5 bg-white dark:bg-slate-900 p-1 rounded-full border border-blue-200 dark:border-blue-800">
            <Calendar className="w-4 h-4 text-blue-700 dark:text-blue-300 ml-2.5" />
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(Number(e.target.value))}
              className="px-2 py-1.5 text-xs sm:text-sm font-bold bg-transparent text-blue-950 dark:text-white focus:outline-hidden cursor-pointer"
            >
              {monthNames.map((m, idx) => (
                <option key={idx + 1} value={idx + 1} className="dark:bg-slate-900">
                  {m}
                </option>
              ))}
            </select>

            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="px-2.5 py-1.5 text-xs sm:text-sm font-bold bg-transparent text-blue-950 dark:text-white focus:outline-hidden border-l border-blue-200 dark:border-blue-800 cursor-pointer"
            >
              <option value={2025} className="dark:bg-slate-900">2025</option>
              <option value={2026} className="dark:bg-slate-900">2026</option>
              <option value={2027} className="dark:bg-slate-900">2027</option>
            </select>
          </div>

          <Magnetic
            onClick={handleDownloadPdf}
            disabled={isGeneratingPdf}
            className="flex items-center gap-2 px-4 py-2.5 fy-primary rounded-full text-xs sm:text-sm font-bold disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4 text-white" />
            <span>{isGeneratingPdf ? 'Génération Cahier PDF...' : 'Télécharger Cahier PDF'}</span>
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

      {/* Collapsible Header Customizer (Logo + Size, Cell Name, Responsables, Localisation) */}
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
            totalPages={3}
            cellName={cellDisplayName}
            reportLabel={`Rapport Mensuel · ${periodLabel}`}
          >
            <OfficialReportHeader
              settings={settings}
              reportTitle="RAPPORT MENSUEL D'ACTIVITÉ"
              periodLabel={periodLabel}
              generationDate={generationDate}
            />

            {/* Mini-Diagrammes (4 Cards en ligne) */}
            <section className="space-y-2.5">
              <div className="flex items-center justify-between border-b border-blue-100 pb-1">
                <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-blue-900 flex items-center gap-1.5">
                  <BarChart3 className="w-3.5 h-3.5 text-blue-600" />
                  <span>Vue Synthétique &amp; Mini-Diagrammes de Tendance</span>
                </h3>
                <span className="text-[11px] font-semibold text-blue-600">
                  {wednesdayStats.count} séance(s) Maison de Grâce · {sundayStats.count} culte(s) dimanche
                </span>
              </div>

              <div className="grid grid-cols-4 gap-3">
                <MiniSparkCard
                  title="Présences Maison de Grâce"
                  mainValue={String(wednesdayStats.totalParticipants)}
                  subtitle={`Moy. ${wednesdayStats.avgPerMeeting} pers. / séance`}
                  series={attendanceCurveData.map((d) => d.total)}
                  accentColor="#1D4ED8"
                />
                <MiniSparkCard
                  title="Offrandes Collectées"
                  mainValue={formatMoney(wednesdayStats.totalOfferings)}
                  subtitle={`Moy. ${formatMoney(avgOfferingPerPerson)} / pers.`}
                  series={attendanceCurveData.map((d) => d.offerings)}
                  accentColor="#1E3A8A"
                />
                <MiniSparkCard
                  title="Nouvelles Âmes & Salut"
                  mainValue={`${wednesdayStats.totalNewPeople} / ${wednesdayStats.totalAcceptedJesus}`}
                  subtitle={`Taux d'acceptation : ${conversionRatio}%`}
                  series={attendanceCurveData.map((d) => d.newPeople)}
                  accentColor="#0284C7"
                />
                <MiniSparkCard
                  title="Culte du Dimanche"
                  mainValue={String(sundayStats.totalParticipants)}
                  subtitle={`Dont ${sundayStats.totalBacinta} via BACINTA`}
                  series={sundayCurveData.map((d) => d.total)}
                  accentColor="#2563EB"
                />
              </div>
            </section>

            {/* Courbes 1 & 2 côte à côte */}
            <div className="grid grid-cols-2 gap-4">
              <TrendEvolutionChart
                title="1. Évolution de la Fréquentation (Maison de Grâce)"
                subtitle="Suivi hebdomadaire des montées et descentes de participation"
                icon={<TrendingUp className="w-4 h-4" />}
                badgeText={
                  peakAttendance
                    ? `Pic : ${peakAttendance.total} pers. (${formatShortDate(peakAttendance.date)})`
                    : undefined
                }
                data={attendanceCurveData.map((d) => ({
                  label: d.label,
                  value: d.total,
                }))}
                primaryLabel="Participants"
                valueFormatter={(v) => `${v}`}
                analysis={
                  monthWednesdayReports.length === 0 ? (
                    <span>Aucune séance enregistrée pour {periodLabel}.</span>
                  ) : (
                    <>
                      <strong>Lecture de la courbe :</strong> Sur {wednesdayStats.count} séance(s), le pic a été atteint le{' '}
                      <strong>{peakAttendance ? formatFullDate(peakAttendance.date) : ''}</strong> ({peakAttendance?.total} pers.)
                      {lowestAttendance && monthWednesdayReports.length > 1 && (
                        <>
                          {' '}et le point bas le <strong>{formatFullDate(lowestAttendance.date)}</strong> ({lowestAttendance.total} pers.)
                        </>
                      )}
                      .
                      {attendanceVariationSummary && (
                        <>
                          {' '}Tendance globale :{' '}
                          <strong>
                            {attendanceVariationSummary.delta > 0
                              ? `hausse de +${attendanceVariationSummary.delta} pers.`
                              : attendanceVariationSummary.delta < 0
                                ? `baisse de ${attendanceVariationSummary.delta} pers.`
                                : 'parfaite stabilité'}
                          </strong>
                          .
                        </>
                      )}
                    </>
                  )
                }
              />

              <TrendEvolutionChart
                title="2. Évolution des Offrandes Hebdomadaires (FCFA)"
                subtitle="Mouvements financiers semaine par semaine"
                icon={<Coins className="w-4 h-4" />}
                badgeText={
                  peakOffering
                    ? `Pic : ${formatMoney(peakOffering.offerings)}`
                    : undefined
                }
                data={attendanceCurveData.map((d) => ({
                  label: d.label,
                  value: d.offerings,
                }))}
                primaryLabel="Offrandes (FCFA)"
                valueFormatter={(v) => formatShortMoney(v)}
                analysis={
                  monthWednesdayReports.length === 0 ? (
                    <span>Aucune collecte financière saisie pour ce mois.</span>
                  ) : (
                    <>
                      <strong>Analyse financière :</strong> Le cumul du mois s&apos;élève à{' '}
                      <strong>{formatMoney(wednesdayStats.totalOfferings)}</strong>, soit{' '}
                      <strong>{formatMoney(avgOfferingPerPerson)}</strong> par participant.
                      {peakOffering && (
                        <>
                          {' '}Meilleure collecte le <strong>{formatFullDate(peakOffering.date)}</strong> ({formatMoney(peakOffering.offerings)}).
                        </>
                      )}
                    </>
                  )
                }
              />
            </div>
          </BookletPage>

          {/* ==================== PAGE 2 : COURBES 3-4, DONUT DÉMOGRAPHIQUE & BILAN ==================== */}
          <BookletPage
            pageNumber={2}
            totalPages={3}
            cellName={cellDisplayName}
            reportLabel={`Rapport Mensuel · ${periodLabel}`}
            subHeaderTitle="RAPPORT MENSUEL — ANALYSE & BILAN"
          >
            {/* Courbes 3 & 4 côte à côte */}
            <div className="grid grid-cols-2 gap-4">
              <TrendEvolutionChart
                title="3. Courbe d'Évangélisation (Nouveaux &amp; Acceptations)"
                subtitle="Nouvelles personnes accueillies vs conversions à Jésus"
                icon={<Heart className="w-4 h-4" />}
                badgeText={`Conversion : ${conversionRatio}%`}
                data={attendanceCurveData.map((d) => ({
                  label: d.label,
                  value: d.newPeople,
                  secondary: d.acceptedJesus,
                }))}
                primaryLabel="Nouvelles personnes"
                secondaryLabel="Acceptations de Jésus"
                valueFormatter={(v) => `${v}`}
                analysis={
                  <>
                    <strong>Bilan spirituel :</strong> <strong>{wednesdayStats.totalNewPeople}</strong> nouveaux visiteurs accueillis ce mois-ci et{' '}
                    <strong>{wednesdayStats.totalAcceptedJesus} âme(s)</strong> ont accepté Jésus-Christ (taux d&apos;engagement de{' '}
                    <strong>{conversionRatio}%</strong>).
                  </>
                }
              />

              <TrendEvolutionChart
                title="4. Mobilisation Culte du Dimanche &amp; BACINTA"
                subtitle="Présence dominicale totale et transport BACINTA"
                icon={<Church className="w-4 h-4" />}
                badgeText={`Total : ${sundayStats.totalParticipants} pers.`}
                data={sundayCurveData.map((d) => ({
                  label: d.label,
                  value: d.total,
                  secondary: d.bacinta,
                }))}
                primaryLabel="Total Dimanche"
                secondaryLabel="Effectif BACINTA"
                valueFormatter={(v) => `${v}`}
                analysis={
                  monthSundayReports.length === 0 ? (
                    <span>Aucun culte dominical enregistré pour ce mois.</span>
                  ) : (
                    <>
                      <strong>Suivi dominical :</strong> Sur <strong>{sundayStats.count} culte(s)</strong>,{' '}
                      <strong>{sundayStats.totalParticipants} fidèles</strong> ont participé au culte, dont{' '}
                      <strong>{sundayStats.totalBacinta} via BACINTA</strong> ({sundayStats.totalNewPeople} nouvelle(s) personne(s)).
                    </>
                  )
                }
              />
            </div>

            {/* Bottom Landscape Spread: Donut + Observations */}
            <div className="grid grid-cols-12 gap-4 items-stretch">
              <div className="col-span-5">
                <DemographicDonutDiagram
                  women={wednesdayStats.totalWomen}
                  men={wednesdayStats.totalMen}
                  teenagers={wednesdayStats.totalTeenagers}
                  children={wednesdayStats.totalChildren}
                />
              </div>

              <div className="col-span-7 grid grid-cols-3 gap-3 text-[11px]">
                <div className="p-3.5 bg-blue-50/50 rounded-2xl border border-blue-100 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-blue-900 font-bold">
                    <Smile className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                    <span>Points positifs</span>
                  </div>
                  {positiveNotes.length === 0 ? (
                    <p className="text-blue-400 italic">Aucun point positif renseigné.</p>
                  ) : (
                    <ul className="space-y-1 text-blue-950/85 leading-snug list-disc list-inside">
                      {positiveNotes.map((note, i) => (
                        <li key={i}>{note}</li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="p-3.5 bg-blue-50/50 rounded-2xl border border-blue-100 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-blue-900 font-bold">
                    <AlertTriangle className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                    <span>Points d&apos;attention</span>
                  </div>
                  {negativeNotes.length === 0 ? (
                    <p className="text-blue-400 italic">Aucune difficulté signalée.</p>
                  ) : (
                    <ul className="space-y-1 text-blue-950/85 leading-snug list-disc list-inside">
                      {negativeNotes.map((note, i) => (
                        <li key={i}>{note}</li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="p-3.5 bg-blue-50/50 rounded-2xl border border-blue-100 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-blue-900 font-bold">
                    <Lightbulb className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                    <span>Axes d&apos;amélioration</span>
                  </div>
                  {improvements.length === 0 ? (
                    <p className="text-blue-400 italic">Aucun axe spécifié.</p>
                  ) : (
                    <ul className="space-y-1 text-blue-950/85 leading-snug list-disc list-inside">
                      {improvements.map((note, i) => (
                        <li key={i}>{note}</li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          </BookletPage>

          {/* ==================== PAGE 3 : REGISTRES CHRONOLOGIQUES ==================== */}
          <BookletPage
            pageNumber={3}
            totalPages={3}
            cellName={cellDisplayName}
            reportLabel={`Rapport Mensuel · ${periodLabel}`}
            subHeaderTitle="RAPPORT MENSUEL — REGISTRES DES SÉANCES"
          >
            {/* Table Maison de Grâce */}
            <section className="space-y-2">
              <div className="flex items-center justify-between border-b border-blue-100 pb-1">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-blue-900">
                  Détail Chronologique — Maison de Grâce ({periodLabel})
                </h3>
                <span className="text-[11px] text-blue-600 font-semibold">
                  {monthWednesdayReports.length} séance(s)
                </span>
              </div>

              {monthWednesdayReports.length === 0 ? (
                <div className="p-4 bg-blue-50/30 rounded-2xl border border-blue-100 text-center text-xs text-blue-700 space-y-1">
                  <CalendarDays className="w-5 h-5 text-blue-400 mx-auto" />
                  <p className="font-semibold text-blue-900">
                    Aucune séance Maison de Grâce enregistrée pour {periodLabel}.
                  </p>
                </div>
              ) : (
                <div className="border border-blue-100 rounded-2xl overflow-hidden">
                  <table className="w-full text-left text-[11px] text-blue-950">
                    <thead className="bg-blue-50/80 text-[10px] text-blue-900 font-bold uppercase tracking-wider border-b border-blue-200">
                      <tr>
                        <th className="py-2 px-2.5">Date</th>
                        <th className="py-2 px-2 text-center">Femmes</th>
                        <th className="py-2 px-2 text-center">Hommes</th>
                        <th className="py-2 px-2 text-center">Ados</th>
                        <th className="py-2 px-2 text-center">Enfants</th>
                        <th className="py-2 px-2 text-center bg-blue-100/60 font-black">Total</th>
                        <th className="py-2 px-2 text-center">Nouv.</th>
                        <th className="py-2 px-2 text-center">Salut</th>
                        <th className="py-2 px-2.5 text-right">Offrande</th>
                        <th className="py-2 px-2.5">Remarques</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-blue-100/70">
                      {monthWednesdayReports.map((report, idx) => (
                        <tr key={report.id || idx}>
                          <td className="py-1.5 px-2.5 font-semibold whitespace-nowrap">
                            <span className="text-blue-950">{formatFullDate(report.meetingDate)}</span>
                            <span className="ml-1.5 text-[10px] text-blue-600">(S{idx + 1})</span>
                          </td>
                          <td className="py-1.5 px-2 text-center tabular-nums">{report.women}</td>
                          <td className="py-1.5 px-2 text-center tabular-nums">{report.men}</td>
                          <td className="py-1.5 px-2 text-center tabular-nums">{report.teenagers}</td>
                          <td className="py-1.5 px-2 text-center tabular-nums">{report.children}</td>
                          <td className="py-1.5 px-2 text-center font-bold text-blue-900 bg-blue-50/70 tabular-nums">
                            {report.totalPeople}
                          </td>
                          <td className="py-1.5 px-2 text-center tabular-nums font-semibold text-blue-700">
                            {report.newPeople}
                          </td>
                          <td className="py-1.5 px-2 text-center tabular-nums font-semibold text-blue-800">
                            {report.acceptedJesus}
                          </td>
                          <td className="py-1.5 px-2.5 text-right font-mono font-bold tabular-nums text-blue-950 whitespace-nowrap">
                            {formatMoney(report.offerings)}
                          </td>
                          <td className="py-1.5 px-2.5 text-[10px] text-blue-800 max-w-[220px] truncate">
                            {report.positiveNotes || report.improvements || (
                              <span className="text-blue-300 italic">—</span>
                            )}
                          </td>
                        </tr>
                      ))}
                      <tr className="bg-blue-100/40 font-bold border-t-2 border-blue-300 text-blue-950">
                        <td className="py-2 px-2.5 uppercase text-[10px] tracking-wider text-blue-900">
                          Total ({monthWednesdayReports.length} séances)
                        </td>
                        <td className="py-2 px-2 text-center tabular-nums">{wednesdayStats.totalWomen}</td>
                        <td className="py-2 px-2 text-center tabular-nums">{wednesdayStats.totalMen}</td>
                        <td className="py-2 px-2 text-center tabular-nums">{wednesdayStats.totalTeenagers}</td>
                        <td className="py-2 px-2 text-center tabular-nums">{wednesdayStats.totalChildren}</td>
                        <td className="py-2 px-2 text-center font-black text-blue-950 bg-blue-200/50 tabular-nums text-xs">
                          {wednesdayStats.totalParticipants}
                        </td>
                        <td className="py-2 px-2 text-center tabular-nums font-black text-blue-900">
                          {wednesdayStats.totalNewPeople}
                        </td>
                        <td className="py-2 px-2 text-center tabular-nums font-black text-blue-900">
                          {wednesdayStats.totalAcceptedJesus}
                        </td>
                        <td className="py-2 px-2.5 text-right font-mono font-black text-blue-950 tabular-nums whitespace-nowrap">
                          {formatMoney(wednesdayStats.totalOfferings)}
                        </td>
                        <td className="py-2 px-2.5 text-[10px] text-blue-700 font-semibold">
                          Moy. {wednesdayStats.avgPerMeeting} / séance
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* Table Culte du Dimanche */}
            <section className="space-y-2">
              <div className="flex items-center justify-between border-b border-blue-100 pb-1">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-blue-900">
                  Détail Chronologique — Culte du Dimanche (BACINTA)
                </h3>
                <span className="text-[11px] text-blue-600 font-semibold">
                  {monthSundayReports.length} culte(s)
                </span>
              </div>

              {monthSundayReports.length === 0 ? (
                <div className="p-4 bg-blue-50/30 rounded-2xl border border-blue-100 text-center text-xs text-blue-700 space-y-1">
                  <CalendarDays className="w-5 h-5 text-blue-400 mx-auto" />
                  <p className="font-semibold text-blue-900">
                    Aucun culte dominical enregistré pour {periodLabel}.
                  </p>
                </div>
              ) : (
                <div className="border border-blue-100 rounded-2xl overflow-hidden">
                  <table className="w-full text-left text-[11px] text-blue-950">
                    <thead className="bg-blue-50/80 text-[10px] text-blue-900 font-bold uppercase tracking-wider border-b border-blue-200">
                      <tr>
                        <th className="py-2 px-2.5">Date du Culte</th>
                        <th className="py-2 px-2.5 text-center">BACINTA</th>
                        <th className="py-2 px-2.5 text-center">Anciennes</th>
                        <th className="py-2 px-2.5 text-center">Nouvelles</th>
                        <th className="py-2 px-2.5 text-center bg-blue-100/60 font-black">Total</th>
                        <th className="py-2 px-2.5">Observations</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-blue-100/70">
                      {monthSundayReports.map((report, idx) => (
                        <tr key={report.id || idx}>
                          <td className="py-1.5 px-2.5 font-semibold whitespace-nowrap">
                            <span className="text-blue-950">{formatFullDate(report.meetingDate)}</span>
                            <span className="ml-1.5 text-[10px] text-blue-600">(D{idx + 1})</span>
                          </td>
                          <td className="py-1.5 px-2.5 text-center tabular-nums font-semibold text-blue-800">
                            {report.bacintaTotal}
                          </td>
                          <td className="py-1.5 px-2.5 text-center tabular-nums">{report.oldPeople}</td>
                          <td className="py-1.5 px-2.5 text-center tabular-nums font-semibold text-blue-700">
                            {report.newPeople}
                          </td>
                          <td className="py-1.5 px-2.5 text-center font-bold text-blue-950 bg-blue-50/70 tabular-nums">
                            {report.totalPeople}
                          </td>
                          <td className="py-1.5 px-2.5 text-[10px] text-blue-800 max-w-sm truncate">
                            {report.notes || <span className="text-blue-300 italic">—</span>}
                          </td>
                        </tr>
                      ))}
                      <tr className="bg-blue-100/40 font-bold border-t-2 border-blue-300 text-blue-950">
                        <td className="py-2 px-2.5 uppercase text-[10px] tracking-wider text-blue-900">
                          Total ({monthSundayReports.length} cultes)
                        </td>
                        <td className="py-2 px-2.5 text-center tabular-nums font-black text-blue-900">
                          {sundayStats.totalBacinta}
                        </td>
                        <td className="py-2 px-2.5 text-center tabular-nums font-bold">
                          {sundayStats.totalOldPeople}
                        </td>
                        <td className="py-2 px-2.5 text-center tabular-nums font-bold text-blue-800">
                          {sundayStats.totalNewPeople}
                        </td>
                        <td className="py-2 px-2.5 text-center font-black text-blue-950 bg-blue-200/50 tabular-nums text-xs">
                          {sundayStats.totalParticipants}
                        </td>
                        <td className="py-2 px-2.5 text-[10px] text-blue-700 font-semibold">
                          Moy. {Math.round(sundayStats.totalParticipants / (sundayStats.count || 1))} pers. / dimanche
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </BookletPage>
        </div>
      </div>
    </div>
  );
};
