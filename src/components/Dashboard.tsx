import React, { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import {
  Users,
  UserCheck,
  Heart,
  Coins,
  Calendar,
  Filter,
  PlusCircle,
  FileText,
  ArrowUpRight,
  SunMedium,
  CheckCircle2,
  Share2,
  Bus,
  Search,
} from 'lucide-react';
import { storageService } from '../services/storage';
import { TimeFilter, User } from '../types';
import { PWAInstallButton } from './PWAInstallButton';
import {
  RiseTitle,
  Magnetic,
  CountUp,
  SegmentedControl,
  FernlyBarsChart,
  FernlyGauge,
  fyCardVariants,
  type BarDatum,
} from './ui/fernly-project-dashboard';

interface DashboardProps {
  onNavigate: (page: string) => void;
  currentUser: User | null;
  cellName: string;
  onOpenShareModal?: () => void;
  syncTick?: number;
  searchQuery?: string;
}

type ChartMetric = 'attendance' | 'new_people' | 'offerings' | 'sunday';

export const Dashboard: React.FC<DashboardProps> = ({
  onNavigate,
  currentUser,
  cellName,
  onOpenShareModal,
  syncTick,
  searchQuery = '',
}) => {
  const [filterType, setFilterType] = useState<TimeFilter>('this_month');
  const [selectedMonth, setSelectedMonth] = useState<number>(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [customStartDate, setCustomStartDate] = useState<string>('');
  const [customEndDate, setCustomEndDate] = useState<string>('');
  const [chartMetric, setChartMetric] = useState<ChartMetric>('attendance');

  const allWednesdayReports = useMemo(() => storageService.getWednesdayReports(), [syncTick]);
  const allSundayReports = useMemo(() => storageService.getSundayReports(), [syncTick]);

  // Filter Wednesday reports
  const filteredWednesdayReports = useMemo(() => {
    return allWednesdayReports.filter((r) => {
      const d = new Date(r.meetingDate);
      const rMonth = d.getMonth() + 1;
      const rYear = d.getFullYear();

      if (filterType === 'today') {
        const todayStr = new Date().toISOString().split('T')[0];
        return r.meetingDate === todayStr;
      }
      if (filterType === 'this_week') {
        const now = new Date();
        const startOfWeek = new Date(now);
        startOfWeek.setDate(now.getDate() - now.getDay());
        const endOfWeek = new Date(now);
        endOfWeek.setDate(now.getDate() - now.getDay() + 6);
        return d >= startOfWeek && d <= endOfWeek;
      }
      if (filterType === 'this_month') {
        return rMonth === selectedMonth && rYear === selectedYear;
      }
      if (filterType === 'last_month') {
        const lastMonth = selectedMonth === 1 ? 12 : selectedMonth - 1;
        const lastYear = selectedMonth === 1 ? selectedYear - 1 : selectedYear;
        return rMonth === lastMonth && rYear === lastYear;
      }
      if (filterType === 'this_year') {
        return rYear === selectedYear;
      }
      if (filterType === 'custom') {
        if (customStartDate && r.meetingDate < customStartDate) return false;
        if (customEndDate && r.meetingDate > customEndDate) return false;
        return true;
      }
      return true;
    });
  }, [allWednesdayReports, filterType, selectedMonth, selectedYear, customStartDate, customEndDate]);

  // Filter Sunday reports
  const filteredSundayReports = useMemo(() => {
    return allSundayReports.filter((r) => {
      const d = new Date(r.meetingDate);
      const rMonth = d.getMonth() + 1;
      const rYear = d.getFullYear();

      if (filterType === 'today') {
        const todayStr = new Date().toISOString().split('T')[0];
        return r.meetingDate === todayStr;
      }
      if (filterType === 'this_week') {
        const now = new Date();
        const startOfWeek = new Date(now);
        startOfWeek.setDate(now.getDate() - now.getDay());
        const endOfWeek = new Date(now);
        endOfWeek.setDate(now.getDate() - now.getDay() + 6);
        return d >= startOfWeek && d <= endOfWeek;
      }
      if (filterType === 'this_month') {
        return rMonth === selectedMonth && rYear === selectedYear;
      }
      if (filterType === 'last_month') {
        const lastMonth = selectedMonth === 1 ? 12 : selectedMonth - 1;
        const lastYear = selectedMonth === 1 ? selectedYear - 1 : selectedYear;
        return rMonth === lastMonth && rYear === lastYear;
      }
      if (filterType === 'this_year') {
        return rYear === selectedYear;
      }
      if (filterType === 'custom') {
        if (customStartDate && r.meetingDate < customStartDate) return false;
        if (customEndDate && r.meetingDate > customEndDate) return false;
        return true;
      }
      return true;
    });
  }, [allSundayReports, filterType, selectedMonth, selectedYear, customStartDate, customEndDate]);

  // Aggregate stats
  const stats = useMemo(() => {
    const totalWomen = filteredWednesdayReports.reduce((acc, r) => acc + r.women, 0);
    const totalMen = filteredWednesdayReports.reduce((acc, r) => acc + r.men, 0);
    const totalTeenagers = filteredWednesdayReports.reduce((acc, r) => acc + r.teenagers, 0);
    const totalChildren = filteredWednesdayReports.reduce((acc, r) => acc + r.children, 0);
    const totalPeople = totalWomen + totalMen + totalTeenagers + totalChildren;
    const totalNewPeople = filteredWednesdayReports.reduce((acc, r) => acc + r.newPeople, 0);
    const totalAcceptedJesus = filteredWednesdayReports.reduce((acc, r) => acc + r.acceptedJesus, 0);
    const totalOfferings = filteredWednesdayReports.reduce((acc, r) => acc + r.offerings, 0);

    const sundayTotalBacinta = filteredSundayReports.reduce((acc, r) => acc + r.bacintaTotal, 0);
    const sundayTotalOld = filteredSundayReports.reduce((acc, r) => acc + r.oldPeople, 0);
    const sundayTotalNew = filteredSundayReports.reduce((acc, r) => acc + r.newPeople, 0);
    const sundayTotalParticipants = filteredSundayReports.reduce((acc, r) => acc + r.totalPeople, 0);

    return {
      totalWomen,
      totalMen,
      totalTeenagers,
      totalChildren,
      totalPeople,
      totalNewPeople,
      totalAcceptedJesus,
      totalOfferings,
      wednesdayCount: filteredWednesdayReports.length,
      sundayCount: filteredSundayReports.length,
      sundayTotalBacinta,
      sundayTotalOld,
      sundayTotalNew,
      sundayTotalParticipants,
    };
  }, [filteredWednesdayReports, filteredSundayReports]);

  // Period label
  const periodLabel = useMemo(() => {
    const months = [
      'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
      'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre',
    ];
    if (filterType === 'this_month') return `Statistiques de ${months[selectedMonth - 1]} ${selectedYear}`;
    if (filterType === 'last_month') return `Statistiques du mois précédent (${selectedYear})`;
    if (filterType === 'this_year') return `Statistiques annuelles ${selectedYear}`;
    if (filterType === 'today') return `Statistiques d'aujourd'hui`;
    if (filterType === 'this_week') return `Statistiques de cette semaine`;
    return `Statistiques du ${customStartDate || '...'} au ${customEndDate || '...'}`;
  }, [filterType, selectedMonth, selectedYear, customStartDate, customEndDate]);

  // Chronologically sorted reports
  const chartWedReports = useMemo(() => {
    return [...filteredWednesdayReports].sort((a, b) => a.meetingDate.localeCompare(b.meetingDate));
  }, [filteredWednesdayReports]);

  const chartSunReports = useMemo(() => {
    return [...filteredSundayReports].sort((a, b) => a.meetingDate.localeCompare(b.meetingDate));
  }, [filteredSundayReports]);

  const barChartData: BarDatum[] = useMemo(() => {
    if (chartMetric === 'sunday') {
      return chartSunReports.map((r) => ({
        id: String(r.id),
        label: r.meetingDate.slice(5),
        value: r.totalPeople,
        detail: `${r.meetingDate} : ${r.totalPeople} pers. (BACINTA ${r.bacintaTotal})`,
      }));
    }
    return chartWedReports.map((r) => {
      const value =
        chartMetric === 'attendance'
          ? r.totalPeople
          : chartMetric === 'new_people'
            ? r.newPeople
            : r.offerings;
      return {
        id: String(r.id),
        label: r.meetingDate.slice(5),
        value,
        detail: `${r.meetingDate} : ${new Intl.NumberFormat('fr-FR').format(value)}`,
      };
    });
  }, [chartMetric, chartWedReports, chartSunReports]);

  // Combined recent sessions (respecting header searchQuery when entered)
  const recentSessions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const wed = allWednesdayReports.map((r) => ({
      id: r.id,
      type: 'mercredi' as const,
      label: 'Maison de Grace',
      date: r.meetingDate,
      count: r.totalPeople,
      extra: `${r.newPeople} nouv. · ${new Intl.NumberFormat('fr-FR').format(r.offerings)} FCFA`,
      notes: [r.positiveNotes, r.negativeNotes, r.improvements].filter(Boolean).join(' '),
    }));
    const sun = allSundayReports.map((r) => ({
      id: r.id,
      type: 'dimanche' as const,
      label: 'Culte du Dimanche',
      date: r.meetingDate,
      count: r.totalPeople,
      extra: `BACINTA : ${r.bacintaTotal} · ${r.newPeople} nouv.`,
      notes: r.notes || '',
    }));

    const merged = [...wed, ...sun].sort((a, b) => b.date.localeCompare(a.date));
    if (q) {
      return merged
        .filter(
          (item) =>
            item.date.toLowerCase().includes(q) ||
            item.label.toLowerCase().includes(q) ||
            item.extra.toLowerCase().includes(q) ||
            item.notes.toLowerCase().includes(q)
        )
        .slice(0, 6);
    }
    return merged.slice(0, 5);
  }, [allWednesdayReports, allSundayReports, searchQuery]);

  const pctOfTotal = (part: number) =>
    stats.totalPeople > 0 ? Math.round((part / stats.totalPeople) * 100) : 0;

  return (
    <div className="space-y-6 text-blue-950 dark:text-slate-100">
      {/* Fernly ViewHead */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-2 border-b border-blue-100/80 dark:border-blue-900/40">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 border border-blue-200/70 dark:border-blue-800/60 text-[11px] font-bold">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Cellule de prière active</span>
          </div>
          <RiseTitle
            text={`Bienvenue dans ${cellName}`}
            className="text-2xl sm:text-3xl font-extrabold font-display tracking-tight text-blue-950 dark:text-white"
          />
          <p className="text-xs sm:text-sm text-blue-600 dark:text-blue-300 font-semibold">
            {periodLabel}
          </p>
        </div>

        {/* Magnetic Pill Quick Actions */}
        <div className="flex flex-wrap items-center gap-2">
          {currentUser?.role !== 'Lecteur' && (
            <>
              <Magnetic
                onClick={() => onNavigate('mercredi')}
                className="px-4 py-2.5 rounded-full fy-primary text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>+ Maison de Grace</span>
              </Magnetic>
              <Magnetic
                onClick={() => onNavigate('dimanche')}
                className="px-4 py-2.5 rounded-full fy-ghost text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <SunMedium className="w-3.5 h-3.5 text-blue-700 dark:text-blue-300" />
                <span>+ Culte du Dimanche</span>
              </Magnetic>
            </>
          )}
          <Magnetic
            onClick={() => onNavigate('rapport-mensuel')}
            className="px-4 py-2.5 rounded-full fy-ghost text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <FileText className="w-3.5 h-3.5 text-blue-700 dark:text-blue-300" />
            <span>Rapport Mensuel</span>
          </Magnetic>
          {onOpenShareModal && (
            <Magnetic
              onClick={onOpenShareModal}
              className="px-4 py-2.5 rounded-full fy-ghost text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Share2 className="w-3.5 h-3.5 text-blue-700 dark:text-blue-300" />
              <span>Partager</span>
            </Magnetic>
          )}
        </div>
      </div>

      {/* Real Phone PWA Install Prompt Banner (automatically hides when already installed) */}
      <PWAInstallButton variant="banner" />

      {/* Live Search Banner when Header search is active */}
      {searchQuery.trim() !== '' && (
        <div className="rounded-[20px] bg-blue-50/90 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800/60 p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs font-semibold text-blue-900 dark:text-blue-200">
            <Search className="w-4 h-4 text-blue-600 dark:text-blue-300 shrink-0" />
            <span>
              Recherche active : <strong>&laquo; {searchQuery} &raquo;</strong> — {recentSessions.length} séance(s) correspondante(s) affichée(s) ci-dessous.
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('mercredi')}
            className="text-xs font-bold text-blue-700 dark:text-blue-300 hover:underline whitespace-nowrap cursor-pointer"
          >
            Ouvrir la liste
          </button>
        </div>
      )}

      {/* PWA Mobile App Install Banner */}
      <PWAInstallButton variant="banner" />

      {/* Fernly Segmented Period Filter Bar */}
      <div className="rounded-[20px] bg-slate-50/90 dark:bg-slate-800/45 border border-blue-100/90 dark:border-blue-900/40 p-4 space-y-3">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="flex items-center gap-2 shrink-0">
            <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 flex items-center justify-center">
              <Filter className="w-3.5 h-3.5" />
            </div>
            <span className="text-xs font-extrabold uppercase tracking-wider text-blue-950 dark:text-slate-200">
              Période
            </span>
          </div>

          <SegmentedControl<TimeFilter>
            layoutId="mdg-dash-period"
            value={filterType}
            onChange={setFilterType}
            options={[
              { id: 'today', label: "Aujourd'hui" },
              { id: 'this_week', label: 'Semaine' },
              { id: 'this_month', label: 'Ce mois' },
              { id: 'last_month', label: 'Mois préc.' },
              { id: 'this_year', label: 'Année' },
              { id: 'custom', label: 'Personnalisée' },
            ]}
          />

          <div className="flex items-center gap-2 shrink-0">
            <select
              value={selectedMonth}
              onChange={(e) => {
                setSelectedMonth(Number(e.target.value));
                setFilterType('this_month');
              }}
              className="px-3.5 py-2 rounded-full bg-white dark:bg-slate-900 border border-blue-200 dark:border-blue-800 text-xs font-semibold text-blue-950 dark:text-white outline-hidden focus:ring-2 focus:ring-blue-600 cursor-pointer"
            >
              {[
                { v: 1, l: 'Janvier' },
                { v: 2, l: 'Février' },
                { v: 3, l: 'Mars' },
                { v: 4, l: 'Avril' },
                { v: 5, l: 'Mai' },
                { v: 6, l: 'Juin' },
                { v: 7, l: 'Juillet' },
                { v: 8, l: 'Août' },
                { v: 9, l: 'Septembre' },
                { v: 10, l: 'Octobre' },
                { v: 11, l: 'Novembre' },
                { v: 12, l: 'Décembre' },
              ].map((m) => (
                <option key={m.v} value={m.v}>
                  {m.l}
                </option>
              ))}
            </select>

            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="px-3.5 py-2 rounded-full bg-white dark:bg-slate-900 border border-blue-200 dark:border-blue-800 text-xs font-semibold text-blue-950 dark:text-white outline-hidden focus:ring-2 focus:ring-blue-600 cursor-pointer"
            >
              {[2024, 2025, 2026, 2027, 2028].map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
        </div>

        {filterType === 'custom' && (
          <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-blue-100 dark:border-blue-900/50 text-xs">
            <span className="font-semibold">Du :</span>
            <input
              type="date"
              value={customStartDate}
              onChange={(e) => setCustomStartDate(e.target.value)}
              className="px-3.5 py-1.5 rounded-full bg-white dark:bg-slate-900 border border-blue-200 dark:border-blue-800 text-blue-950 dark:text-white"
            />
            <span className="font-semibold">Au :</span>
            <input
              type="date"
              value={customEndDate}
              onChange={(e) => setCustomEndDate(e.target.value)}
              className="px-3.5 py-1.5 rounded-full bg-white dark:bg-slate-900 border border-blue-200 dark:border-blue-800 text-blue-950 dark:text-white"
            />
          </div>
        )}
      </div>

      {/* Fernly KPI Cards Grid (2x4 Balanced Matrix) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* 1. Spotlight Total Personnes (.fy-hero) */}
        <motion.div
          custom={0}
          variants={fyCardVariants}
          initial="hidden"
          animate="show"
          className="rounded-[22px] fy-hero p-5 text-white flex flex-col justify-between group"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-100">
              Total Personnes
            </span>
            <button
              type="button"
              onClick={() => onNavigate('mercredi')}
              aria-label="Voir Maison de Grace"
              className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-transform group-hover:rotate-12 cursor-pointer"
            >
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>
          <div className="my-3 text-3xl sm:text-4xl font-extrabold tracking-tight">
            <CountUp value={stats.totalPeople} />
          </div>
          <div className="text-[11px] font-medium text-blue-100/90">
            Sur {stats.wednesdayCount} séance(s) Maison de Grace
          </div>
        </motion.div>

        {/* 2. Femmes */}
        <motion.div
          custom={1}
          variants={fyCardVariants}
          initial="hidden"
          animate="show"
          className="rounded-[22px] bg-slate-50/75 dark:bg-slate-800/50 border border-blue-100/90 dark:border-blue-900/40 p-5 flex flex-col justify-between hover:border-blue-300 dark:hover:border-blue-700 transition-colors group"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-300">
              Femmes
            </span>
            <span className="w-8 h-8 rounded-full bg-blue-100/80 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </span>
          </div>
          <div className="my-3 text-3xl font-extrabold text-blue-950 dark:text-white">
            <CountUp value={stats.totalWomen} />
          </div>
          <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            {pctOfTotal(stats.totalWomen)}% de l&apos;assemblée
          </div>
        </motion.div>

        {/* 3. Hommes */}
        <motion.div
          custom={2}
          variants={fyCardVariants}
          initial="hidden"
          animate="show"
          className="rounded-[22px] bg-slate-50/75 dark:bg-slate-800/50 border border-blue-100/90 dark:border-blue-900/40 p-5 flex flex-col justify-between hover:border-blue-300 dark:hover:border-blue-700 transition-colors"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-300">
              Hommes
            </span>
            <span className="w-8 h-8 rounded-full bg-blue-100/80 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </span>
          </div>
          <div className="my-3 text-3xl font-extrabold text-blue-950 dark:text-white">
            <CountUp value={stats.totalMen} />
          </div>
          <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            {pctOfTotal(stats.totalMen)}% de l&apos;assemblée
          </div>
        </motion.div>

        {/* 4. Adolescents & Enfants */}
        <motion.div
          custom={3}
          variants={fyCardVariants}
          initial="hidden"
          animate="show"
          className="rounded-[22px] bg-slate-50/75 dark:bg-slate-800/50 border border-blue-100/90 dark:border-blue-900/40 p-5 flex flex-col justify-between hover:border-blue-300 dark:hover:border-blue-700 transition-colors"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-300">
              Ados &amp; Enfants
            </span>
            <span className="w-8 h-8 rounded-full bg-blue-100/80 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </span>
          </div>
          <div className="my-3 text-3xl font-extrabold text-blue-950 dark:text-white">
            <CountUp value={stats.totalTeenagers + stats.totalChildren} />
          </div>
          <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            {stats.totalTeenagers} ados · {stats.totalChildren} enfants
          </div>
        </motion.div>

        {/* 5. Nouvelles Personnes */}
        <motion.div
          custom={4}
          variants={fyCardVariants}
          initial="hidden"
          animate="show"
          className="rounded-[22px] bg-slate-50/75 dark:bg-slate-800/50 border border-blue-100/90 dark:border-blue-900/40 p-5 flex flex-col justify-between hover:border-blue-300 dark:hover:border-blue-700 transition-colors"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-300">
              Nouvelles Pers.
            </span>
            <span className="w-8 h-8 rounded-full bg-blue-100/80 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 flex items-center justify-center">
              <UserCheck className="w-4 h-4" />
            </span>
          </div>
          <div className="my-3 text-3xl font-extrabold text-blue-700 dark:text-blue-300">
            <CountUp value={stats.totalNewPeople} />
          </div>
          <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            +{stats.sundayTotalNew} au Culte du Dimanche
          </div>
        </motion.div>

        {/* 6. Acceptations Jésus */}
        <motion.div
          custom={5}
          variants={fyCardVariants}
          initial="hidden"
          animate="show"
          className="rounded-[22px] bg-slate-50/75 dark:bg-slate-800/50 border border-blue-100/90 dark:border-blue-900/40 p-5 flex flex-col justify-between hover:border-blue-300 dark:hover:border-blue-700 transition-colors"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-300">
              Acceptations Jésus
            </span>
            <span className="w-8 h-8 rounded-full bg-blue-100/80 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 flex items-center justify-center">
              <Heart className="w-4 h-4" />
            </span>
          </div>
          <div className="my-3 text-3xl font-extrabold text-blue-700 dark:text-blue-300">
            <CountUp value={stats.totalAcceptedJesus} />
          </div>
          <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            Âmes conduites à Christ
          </div>
        </motion.div>

        {/* 7. Offrandes Totales */}
        <motion.div
          custom={6}
          variants={fyCardVariants}
          initial="hidden"
          animate="show"
          className="rounded-[22px] bg-slate-50/75 dark:bg-slate-800/50 border border-blue-100/90 dark:border-blue-900/40 p-5 flex flex-col justify-between hover:border-blue-300 dark:hover:border-blue-700 transition-colors group"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-300">
              Offrandes Totales
            </span>
            <button
              type="button"
              onClick={() => onNavigate('rapport-mensuel')}
              aria-label="Voir le rapport mensuel"
              className="w-8 h-8 rounded-full bg-blue-100/80 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 flex items-center justify-center transition-transform group-hover:rotate-12 cursor-pointer"
            >
              <Coins className="w-4 h-4" />
            </button>
          </div>
          <div className="my-3 text-2xl sm:text-3xl font-extrabold text-blue-950 dark:text-white truncate">
            <CountUp value={stats.totalOfferings} suffix=" F" />
          </div>
          <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            Dons &amp; offrandes (FCFA)
          </div>
        </motion.div>

        {/* 8. Culte du Dimanche */}
        <motion.div
          custom={7}
          variants={fyCardVariants}
          initial="hidden"
          animate="show"
          className="rounded-[22px] bg-slate-50/75 dark:bg-slate-800/50 border border-blue-100/90 dark:border-blue-900/40 p-5 flex flex-col justify-between hover:border-blue-300 dark:hover:border-blue-700 transition-colors group"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-300">
              Culte Dimanche
            </span>
            <button
              type="button"
              onClick={() => onNavigate('dimanche')}
              aria-label="Gérer Culte du Dimanche"
              className="w-8 h-8 rounded-full bg-blue-100/80 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 flex items-center justify-center transition-transform group-hover:rotate-12 cursor-pointer"
            >
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>
          <div className="my-3 text-3xl font-extrabold text-blue-950 dark:text-white">
            <CountUp value={stats.sundayTotalParticipants} />
          </div>
          <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            BACINTA : {stats.sundayTotalBacinta} · {stats.sundayCount} culte(s)
          </div>
        </motion.div>
      </div>

      {/* Fernly Interactive Analytics Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Interactive Animated Bar Chart */}
        <motion.div
          custom={2}
          variants={fyCardVariants}
          initial="hidden"
          animate="show"
          className="lg:col-span-7 rounded-[24px] bg-slate-50/75 dark:bg-slate-800/45 border border-blue-100/90 dark:border-blue-900/40 p-5 sm:p-6 flex flex-col justify-between"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-extrabold text-blue-950 dark:text-white">
                Dynamique des Séances
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Survolez ou touchez une barre pour afficher la valeur exacte
              </p>
            </div>

            <SegmentedControl<ChartMetric>
              layoutId="mdg-chart-metric"
              value={chartMetric}
              onChange={setChartMetric}
              options={[
                { id: 'attendance', label: 'Présences' },
                { id: 'new_people', label: 'Nouveaux' },
                { id: 'offerings', label: 'Offrandes' },
                { id: 'sunday', label: 'Dimanche' },
              ]}
            />
          </div>

          <FernlyBarsChart
            data={barChartData}
            unit={chartMetric === 'offerings' ? 'F' : 'pers.'}
            emptyTitle="Aucune séance enregistrée pour cette période"
            emptySubtitle="Ajoutez une réunion Maison de Grace ou un Culte du Dimanche pour visualiser l'évolution."
          />
        </motion.div>

        {/* Right: Fernly Semi-Circle Demographic Gauge */}
        <motion.div
          custom={3}
          variants={fyCardVariants}
          initial="hidden"
          animate="show"
          className="lg:col-span-5 rounded-[24px] bg-slate-50/75 dark:bg-slate-800/45 border border-blue-100/90 dark:border-blue-900/40 p-5 sm:p-6 flex flex-col justify-between"
        >
          <div className="flex items-center justify-between gap-2 mb-2">
            <div>
              <h3 className="text-base font-extrabold text-blue-950 dark:text-white">
                Répartition Démographique
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Maison de Grace — Structure de l&apos;assemblée
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('rapport-mensuel')}
              className="w-8 h-8 rounded-full bg-white dark:bg-slate-800 border border-blue-100 dark:border-blue-900/50 text-blue-700 dark:text-blue-300 flex items-center justify-center hover:bg-blue-50 cursor-pointer"
              title="Voir le rapport détaillé"
            >
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>

          <FernlyGauge
            centerLabel="Participants"
            totalOverride={stats.totalPeople}
            slices={[
              { label: 'Femmes', value: stats.totalWomen, color: '#1e3a8a' },
              { label: 'Hommes', value: stats.totalMen, color: '#1d4ed8' },
              { label: 'Ados', value: stats.totalTeenagers, color: '#3b82f6' },
              { label: 'Enfants', value: stats.totalChildren, color: '#93c5fd' },
            ]}
          />
        </motion.div>
      </div>

      {/* Bottom Row: Culte du Dimanche BACINTA & Recent Sessions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Culte du Dimanche & BACINTA Card */}
        <motion.div
          custom={4}
          variants={fyCardVariants}
          initial="hidden"
          animate="show"
          className="lg:col-span-5 rounded-[24px] bg-slate-50/75 dark:bg-slate-800/45 border border-blue-100/90 dark:border-blue-900/40 p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-2xl bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 flex items-center justify-center shrink-0">
                <Bus className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-blue-950 dark:text-white">
                  Culte du Dimanche &amp; BACINTA
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {stats.sundayCount} culte(s) enregistré(s)
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('dimanche')}
              className="text-xs font-bold text-blue-700 dark:text-blue-300 hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>Gérer</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900/70 border border-blue-100/80 dark:border-blue-900/40">
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
                Total BACINTA
              </span>
              <span className="text-xl font-extrabold text-blue-950 dark:text-white mt-0.5 block">
                <CountUp value={stats.sundayTotalBacinta} />
              </span>
            </div>
            <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900/70 border border-blue-100/80 dark:border-blue-900/40">
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
                Anciennes pers.
              </span>
              <span className="text-xl font-extrabold text-blue-950 dark:text-white mt-0.5 block">
                <CountUp value={stats.sundayTotalOld} />
              </span>
            </div>
            <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900/70 border border-blue-100/80 dark:border-blue-900/40">
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
                Nouvelles pers.
              </span>
              <span className="text-xl font-extrabold text-blue-700 dark:text-blue-300 mt-0.5 block">
                <CountUp value={stats.sundayTotalNew} />
              </span>
            </div>
            <div className="p-3.5 rounded-2xl fy-hero text-white">
              <span className="text-[11px] font-semibold text-blue-100 block">
                Total Dimanche
              </span>
              <span className="text-xl font-extrabold text-white mt-0.5 block">
                <CountUp value={stats.sundayTotalParticipants} />
              </span>
            </div>
          </div>
        </motion.div>

        {/* Recent Sessions Feed */}
        <motion.div
          custom={5}
          variants={fyCardVariants}
          initial="hidden"
          animate="show"
          className="lg:col-span-7 rounded-[24px] bg-slate-50/75 dark:bg-slate-800/45 border border-blue-100/90 dark:border-blue-900/40 p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold text-blue-950 dark:text-white">
                {searchQuery.trim() ? 'Résultats de recherche' : 'Dernières Séances Enregistrées'}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Historique récent Maison de Grace &amp; Culte du Dimanche
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('mercredi')}
              className="px-3 py-1.5 rounded-full fy-ghost text-[11px] font-bold cursor-pointer"
            >
              Tout voir
            </button>
          </div>

          {recentSessions.length === 0 ? (
            <div className="py-10 rounded-2xl fy-hatch border border-blue-100 dark:border-blue-900/40 flex flex-col items-center justify-center text-center px-4">
              <Calendar className="w-6 h-6 text-blue-400 mb-2" />
              <span className="text-xs font-bold text-blue-950 dark:text-white">
                {searchQuery.trim()
                  ? 'Aucune séance trouvée pour cette recherche'
                  : 'Aucune séance enregistrée pour le moment'}
              </span>
            </div>
          ) : (
            <div className="space-y-2.5">
              {recentSessions.map((item) => (
                <button
                  key={`${item.type}-${item.id}`}
                  type="button"
                  onClick={() => onNavigate(item.type)}
                  className="w-full flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-white dark:bg-slate-900/75 border border-blue-100/80 dark:border-blue-900/40 hover:border-blue-300 dark:hover:border-blue-700 transition-all text-left cursor-pointer group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        item.type === 'mercredi'
                          ? 'bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300'
                          : 'bg-blue-700 text-white'
                      }`}
                    >
                      {item.type === 'mercredi' ? (
                        <Calendar className="w-4 h-4" />
                      ) : (
                        <SunMedium className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-extrabold text-blue-950 dark:text-white truncate">
                          {item.label}
                        </span>
                        <span className="text-[11px] font-semibold text-blue-600 dark:text-blue-300">
                          {item.date}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {item.extra}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-900/40 text-blue-900 dark:text-blue-200 text-xs font-extrabold tabular-nums">
                      {item.count} pers.
                    </span>
                    <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-blue-700 dark:group-hover:text-blue-300 transition-colors" />
                  </div>
                </button>
              ))}
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
};
