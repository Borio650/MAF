import React, { useState, useMemo, useEffect } from 'react';
import {
  Calendar,
  Plus,
  Search,
  Filter,
  Eye,
  Edit2,
  Trash2,
  CheckCircle2,
  AlertCircle,
  X,
  Users,
  Coins,
  Heart,
  ChevronLeft,
  ChevronRight,
  Smile,
  Baby,
} from 'lucide-react';
import { storageService } from '../services/storage';
import { firebaseSyncService } from '../services/firebaseSync';
import { auth } from '../firebase';
import { WednesdayReport, User } from '../types';
import { useSweetAlert } from './SweetAlert';
import { RiseTitle, Magnetic } from './ui/fernly-project-dashboard';

interface WednesdayMeetingsProps {
  currentUser: User | null;
  syncTick?: number;
  externalSearch?: string;
}

export const WednesdayMeetings: React.FC<WednesdayMeetingsProps> = ({ currentUser, syncTick, externalSearch = '' }) => {
  const { fire, toast } = useSweetAlert();
  const [reports, setReports] = useState<WednesdayReport[]>([]);
  const [showFormModal, setShowFormModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState<WednesdayReport | null>(null);
  const [editingReport, setEditingReport] = useState<WednesdayReport | null>(null);

  // Search & Filter
  const [searchTerm, setSearchTerm] = useState('');
  const [filterMonth, setFilterMonth] = useState<string>('all');
  const [filterYear, setFilterYear] = useState<string>('2026');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Form Fields
  const [meetingDate, setMeetingDate] = useState('');
  const [women, setWomen] = useState<number | string>(0);
  const [men, setMen] = useState<number | string>(0);
  const [teenagers, setTeenagers] = useState<number | string>(0);
  const [children, setChildren] = useState<number | string>(0);
  const [newPeople, setNewPeople] = useState<number | string>(0);
  const [acceptedJesus, setAcceptedJesus] = useState<number | string>(0);
  const [offerings, setOfferings] = useState<number | string>(0);
  const [positiveNotes, setPositiveNotes] = useState('');
  const [negativeNotes, setNegativeNotes] = useState('');
  const [improvements, setImprovements] = useState('');

  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Reload reports
  const reloadReports = () => {
    setReports(storageService.getWednesdayReports());
  };

  useEffect(() => {
    reloadReports();
  }, [syncTick]);

  // Live Auto-Calculation of Total (TOTAL = FEMMES + HOMMES + ADOLESCENTS + ENFANTS)
  const computedTotal = useMemo(() => {
    const w = Math.max(0, Number(women) || 0);
    const m = Math.max(0, Number(men) || 0);
    const t = Math.max(0, Number(teenagers) || 0);
    const c = Math.max(0, Number(children) || 0);
    return w + m + t + c;
  }, [women, men, teenagers, children]);

  // Open Add modal
  const handleOpenAdd = () => {
    const d = new Date();
    const dateStr = d.toISOString().split('T')[0];

    setEditingReport(null);
    setMeetingDate(dateStr);
    setWomen(0);
    setMen(0);
    setTeenagers(0);
    setChildren(0);
    setNewPeople(0);
    setAcceptedJesus(0);
    setOfferings(0);
    setPositiveNotes('');
    setNegativeNotes('');
    setImprovements('');
    setFormError(null);
    setShowFormModal(true);
  };

  // Open Edit modal
  const handleOpenEdit = (report: WednesdayReport) => {
    setEditingReport(report);
    setMeetingDate(report.meetingDate);
    setWomen(report.women);
    setMen(report.men);
    setTeenagers(report.teenagers);
    setChildren(report.children);
    setNewPeople(report.newPeople);
    setAcceptedJesus(report.acceptedJesus);
    setOfferings(report.offerings);
    setPositiveNotes(report.positiveNotes || '');
    setNegativeNotes(report.negativeNotes || '');
    setImprovements(report.improvements || '');
    setFormError(null);
    setShowFormModal(true);
  };

  // Submit Handler
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!meetingDate) {
      setFormError('La date de la réunion est obligatoire.');
      return;
    }

    const payload = {
      meetingDate,
      women: Math.max(0, Number(women) || 0),
      men: Math.max(0, Number(men) || 0),
      teenagers: Math.max(0, Number(teenagers) || 0),
      children: Math.max(0, Number(children) || 0),
      newPeople: Math.max(0, Number(newPeople) || 0),
      acceptedJesus: Math.max(0, Number(acceptedJesus) || 0),
      offerings: Math.max(0, Number(offerings) || 0),
      positiveNotes: positiveNotes.trim(),
      negativeNotes: negativeNotes.trim(),
      improvements: improvements.trim(),
      recordedBy: currentUser ? currentUser.name : 'Responsable',
    };

    const result = storageService.saveWednesdayReport({
      ...payload,
      id: editingReport ? editingReport.id : undefined,
    });

    if (!result.success || !result.data) {
      setFormError(result.error || 'Erreur lors de l’enregistrement.');
      return;
    }

    if (auth.currentUser) {
      setIsSaving(true);
      try {
        const cloudRes = await firebaseSyncService.saveWednesdayReportToCloud(
          {
            id: result.data.id,
            ...payload,
          },
          editingReport?.meetingDate
        );
        if (!cloudRes.success) {
          setFormError(cloudRes.error || 'Erreur lors de la synchronisation Cloud.');
          setIsSaving(false);
          return;
        }
      } catch {
        setFormError('Permission refusée ou erreur de synchronisation avec le Cloud.');
        setIsSaving(false);
        return;
      }
      setIsSaving(false);
    }

    toast({
      title: editingReport ? 'Séance Maison de Grace mise à jour avec succès.' : 'Séance Maison de Grace enregistrée avec succès.',
      type: 'success',
    });

    reloadReports();
    setShowFormModal(false);
  };

  // Delete Handler
  const handleDelete = async (report: WednesdayReport) => {
    const confirmation = await fire({
      title: 'Êtes-vous sûr de vouloir supprimer cette réunion ?',
      text: `Date de la réunion : ${report.meetingDate}. Cette action est irréversible.`,
      showCancelButton: true,
      confirmButtonText: 'Oui, supprimer',
      cancelButtonText: 'Annuler',
    });

    if (confirmation.isConfirmed) {
      if (auth.currentUser) {
        try {
          await firebaseSyncService.deleteWednesdayReportFromCloud(report.meetingDate);
        } catch {
          toast({
            title: 'Impossible de supprimer cette réunion dans le Cloud.',
            type: 'error',
          });
          return;
        }
      }
      storageService.deleteWednesdayReport(report.id);
      reloadReports();
      toast({
        title: 'La réunion a été supprimée avec succès.',
        type: 'success',
      });
    }
  };

  // Filtered & Searched list
  const filteredList = useMemo(() => {
    return reports.filter((r) => {
      const d = new Date(r.meetingDate);
      const rMonth = (d.getMonth() + 1).toString();
      const rYear = d.getFullYear().toString();

      if (filterMonth !== 'all' && rMonth !== filterMonth) return false;
      if (filterYear !== 'all' && rYear !== filterYear) return false;

      const effectiveSearch = (searchTerm || externalSearch).trim();
      if (effectiveSearch) {
        const term = effectiveSearch.toLowerCase();
        const dateMatch = r.meetingDate.toLowerCase().includes(term);
        const notesMatch =
          r.positiveNotes.toLowerCase().includes(term) ||
          r.negativeNotes.toLowerCase().includes(term) ||
          r.improvements.toLowerCase().includes(term);
        if (!dateMatch && !notesMatch) return false;
      }

      return true;
    });
  }, [reports, filterMonth, filterYear, searchTerm, externalSearch]);

  // Pagination
  const totalPages = Math.ceil(filteredList.length / itemsPerPage) || 1;
  const paginatedList = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredList.slice(start, start + itemsPerPage);
  }, [filteredList, currentPage]);

  const canEdit = currentUser?.role !== 'Lecteur';

  const formatMoney = (val: number) => {
    return new Intl.NumberFormat('fr-FR').format(val) + ' FCFA';
  };

  return (
    <div className="space-y-6 text-blue-950">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <RiseTitle
            text="Maison de Grace"
            as="h2"
            className="text-xl sm:text-2xl font-extrabold text-blue-950 dark:text-white tracking-tight"
          />
          <p className="text-xs sm:text-sm text-blue-700 dark:text-blue-300 mt-0.5">
            Saisie, historique et gestion des séances hebdomadaires de la cellule
          </p>
        </div>

        {canEdit && (
          <Magnetic
            onClick={handleOpenAdd}
            className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-full fy-primary font-bold text-xs sm:text-sm shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4 text-white" />
            <span>+ Nouvelle Réunion</span>
          </Magnetic>
        )}
      </div>

      {/* Filter and Search Bar in Blue & White */}
      <div className="bg-white p-4 rounded-2xl border border-blue-100 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Search */}
        <div className="relative flex-1">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-blue-400">
            <Search className="w-4 h-4" />
          </div>
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Rechercher par date ou remarque..."
            className="w-full pl-10 pr-4 py-2 text-xs sm:text-sm bg-blue-50/40 border border-blue-200 rounded-xl text-blue-950 placeholder-blue-300 focus:outline-hidden focus:ring-2 focus:ring-blue-600 focus:bg-white"
          />
        </div>

        {/* Filters */}
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-blue-500 shrink-0" />
          <select
            value={filterMonth}
            onChange={(e) => {
              setFilterMonth(e.target.value);
              setCurrentPage(1);
            }}
            className="px-3 py-2 text-xs font-semibold bg-blue-50/40 border border-blue-200 rounded-xl text-blue-950 focus:ring-2 focus:ring-blue-600"
          >
            <option value="all">Tous les mois</option>
            <option value="1">Janvier</option>
            <option value="2">Février</option>
            <option value="3">Mars</option>
            <option value="4">Avril</option>
            <option value="5">Mai</option>
            <option value="6">Juin</option>
            <option value="7">Juillet</option>
            <option value="8">Août</option>
            <option value="9">Septembre</option>
            <option value="10">Octobre</option>
            <option value="11">Novembre</option>
            <option value="12">Décembre</option>
          </select>

          <select
            value={filterYear}
            onChange={(e) => {
              setFilterYear(e.target.value);
              setCurrentPage(1);
            }}
            className="px-3 py-2 text-xs font-semibold bg-blue-50/40 border border-blue-200 rounded-xl text-blue-950 focus:ring-2 focus:ring-blue-600"
          >
            <option value="all">Toutes années</option>
            <option value="2025">2025</option>
            <option value="2026">2026</option>
            <option value="2027">2027</option>
          </select>
        </div>
      </div>

      {/* Historique: Desktop Table in Blue & White */}
      <div className="hidden md:block bg-white rounded-2xl border border-blue-100 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-blue-50/70 text-[11px] font-bold text-blue-900 uppercase tracking-wider border-b border-blue-100">
              <tr>
                <th className="py-3.5 px-4">Date</th>
                <th className="py-3.5 px-3 text-right">Femmes</th>
                <th className="py-3.5 px-3 text-right">Hommes</th>
                <th className="py-3.5 px-3 text-right">Ados</th>
                <th className="py-3.5 px-3 text-right">Enfants</th>
                <th className="py-3.5 px-3 text-right font-bold text-blue-950">Total</th>
                <th className="py-3.5 px-3 text-right text-blue-700">Nouvelles</th>
                <th className="py-3.5 px-3 text-right text-blue-700">Jésus</th>
                <th className="py-3.5 px-4 text-right text-blue-900">Offrandes</th>
                <th className="py-3.5 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-blue-50">
              {paginatedList.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-xs text-blue-700 bg-blue-50/20">
                    <div className="max-w-xs mx-auto flex flex-col items-center gap-2">
                      <div className="w-12 h-12 rounded-2xl bg-blue-100/60 text-blue-700 flex items-center justify-center font-bold">
                        <Calendar className="w-6 h-6 text-blue-600" />
                      </div>
                      <p className="font-bold text-blue-950 text-sm">Aucune réunion trouvée</p>
                      <p className="text-blue-600/80 text-xs">
                        Aucune séance Maison de Grace n'a été enregistrée pour ce filtre.
                      </p>
                      {canEdit && (
                        <button
                          type="button"
                          onClick={handleOpenAdd}
                          className="mt-2 flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer active:scale-95"
                        >
                          <Plus className="w-4 h-4" />
                          <span>Ajouter une réunion</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedList.map((r) => (
                  <tr key={r.id} className="hover:bg-blue-50/40 transition-colors">
                    <td className="py-3.5 px-4 font-semibold text-blue-950 whitespace-nowrap">
                      {r.meetingDate}
                    </td>
                    <td className="py-3.5 px-3 text-right tabular-nums text-blue-900">
                      {r.women}
                    </td>
                    <td className="py-3.5 px-3 text-right tabular-nums text-blue-900">
                      {r.men}
                    </td>
                    <td className="py-3.5 px-3 text-right tabular-nums text-blue-900">
                      {r.teenagers}
                    </td>
                    <td className="py-3.5 px-3 text-right tabular-nums text-blue-900">
                      {r.children}
                    </td>
                    <td className="py-3.5 px-3 text-right font-extrabold text-blue-950 tabular-nums">
                      {r.totalPeople}
                    </td>
                    <td className="py-3.5 px-3 text-right font-semibold text-blue-700 tabular-nums">
                      +{r.newPeople}
                    </td>
                    <td className="py-3.5 px-3 text-right font-semibold text-blue-700 tabular-nums">
                      {r.acceptedJesus}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-medium text-blue-950 tabular-nums whitespace-nowrap">
                      {formatMoney(r.offerings)}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => setShowDetailModal(r)}
                          title="Voir les détails"
                          className="p-1.5 text-blue-600 hover:text-blue-950 hover:bg-blue-50 rounded-lg transition-colors"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {canEdit && (
                          <>
                            <button
                              onClick={() => handleOpenEdit(r)}
                              title="Modifier"
                              className="p-1.5 text-blue-600 hover:text-blue-950 hover:bg-blue-50 rounded-lg transition-colors"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDelete(r)}
                              title="Supprimer"
                              className="p-1.5 text-blue-500 hover:text-blue-900 hover:bg-blue-50 rounded-lg transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Historique: Mobile Cards in Blue & White */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:hidden">
        {paginatedList.length === 0 ? (
          <div className="col-span-full py-12 text-center text-xs text-blue-700 bg-white rounded-3xl border border-blue-100 p-6 shadow-xs">
            <div className="max-w-xs mx-auto flex flex-col items-center gap-2">
              <div className="w-12 h-12 rounded-2xl bg-blue-100/60 text-blue-700 flex items-center justify-center font-bold">
                <Calendar className="w-6 h-6 text-blue-600" />
              </div>
              <p className="font-bold text-blue-950 text-sm">Aucune réunion trouvée</p>
              <p className="text-blue-600/80 text-xs">
                Aucun enregistrement pour ce mois. Touchez ci-dessous pour ajouter.
              </p>
              {canEdit && (
                <button
                  type="button"
                  onClick={handleOpenAdd}
                  className="mt-2 flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer active:scale-95"
                >
                  <Plus className="w-4 h-4" />
                  <span>Ajouter une réunion</span>
                </button>
              )}
            </div>
          </div>
        ) : (
          paginatedList.map((r) => (
            <div key={r.id} className="bg-white p-4 rounded-2xl border border-blue-100 shadow-xs space-y-3">
              <div className="flex items-center justify-between border-b border-blue-50 pb-2">
                <span className="font-bold text-blue-950 text-sm">{r.meetingDate}</span>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-blue-600 text-white font-extrabold">
                  {r.totalPeople} pers.
                </span>
              </div>

              <div className="grid grid-cols-4 gap-2 text-center text-xs">
                <div className="p-1.5 bg-blue-50/50 rounded-lg">
                  <span className="text-[10px] text-blue-500 block">Femmes</span>
                  <span className="font-bold text-blue-950">{r.women}</span>
                </div>
                <div className="p-1.5 bg-blue-50/50 rounded-lg">
                  <span className="text-[10px] text-blue-500 block">Hommes</span>
                  <span className="font-bold text-blue-950">{r.men}</span>
                </div>
                <div className="p-1.5 bg-blue-50/50 rounded-lg">
                  <span className="text-[10px] text-blue-500 block">Ados</span>
                  <span className="font-bold text-blue-950">{r.teenagers}</span>
                </div>
                <div className="p-1.5 bg-blue-50/50 rounded-lg">
                  <span className="text-[10px] text-blue-500 block">Enfants</span>
                  <span className="font-bold text-blue-950">{r.children}</span>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs pt-1 border-t border-blue-50 text-blue-900">
                <span>Nouv. : <strong className="text-blue-700">+{r.newPeople}</strong></span>
                <span>Jésus : <strong className="text-blue-700">{r.acceptedJesus}</strong></span>
                <span className="font-semibold text-blue-950">{formatMoney(r.offerings)}</span>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-blue-50">
                <button
                  onClick={() => setShowDetailModal(r)}
                  className="px-2.5 py-1 text-xs bg-blue-50 hover:bg-blue-100 rounded-lg text-blue-900 font-medium"
                >
                  Voir
                </button>
                {canEdit && (
                  <>
                    <button
                      onClick={() => handleOpenEdit(r)}
                      className="px-2.5 py-1 text-xs bg-blue-50 hover:bg-blue-100 rounded-lg text-blue-900 font-medium"
                    >
                      Modifier
                    </button>
                    <button
                      onClick={() => handleDelete(r)}
                      className="px-2.5 py-1 text-xs bg-blue-100 hover:bg-blue-200 rounded-lg text-blue-950 font-medium"
                    >
                      Supprimer
                    </button>
                  </>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Pagination Bar in Blue & White */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between bg-white px-4 py-3 rounded-2xl border border-blue-100 text-xs text-blue-900">
          <span>
            Page {currentPage} sur {totalPages} ({filteredList.length} réunions)
          </span>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="p-1.5 rounded-lg border border-blue-200 disabled:opacity-30 hover:bg-blue-50 text-blue-900"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="p-1.5 rounded-lg border border-blue-200 disabled:opacity-30 hover:bg-blue-50 text-blue-900"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Modal: Formulaire Ajouter / Modifier in Blue & White */}
      {showFormModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-blue-950/60 backdrop-blur-xs overflow-y-auto">
          <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-blue-100 p-6 sm:p-8 my-8 text-blue-950">
            <div className="flex items-center justify-between pb-4 border-b border-blue-100 mb-5">
              <div className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-blue-600" />
                <h3 className="text-lg font-bold text-blue-950">
                  {editingReport ? 'Modifier la séance Maison de Grace' : 'Enregistrer une séance Maison de Grace'}
                </h3>
              </div>
              <button
                onClick={() => setShowFormModal(false)}
                className="text-blue-400 hover:text-blue-950 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="mb-5 p-3.5 bg-blue-50 border border-blue-300 rounded-xl flex items-center gap-2 text-blue-950 text-xs sm:text-sm">
                <AlertCircle className="w-4 h-4 shrink-0 text-blue-700" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Date */}
              <div>
                <label className="block text-xs font-bold text-blue-950 uppercase tracking-wider mb-1">
                  Date de la réunion *
                </label>
                <input
                  type="date"
                  required
                  value={meetingDate}
                  onChange={(e) => setMeetingDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-blue-50/40 border border-blue-200 rounded-xl text-blue-950 focus:outline-hidden focus:ring-2 focus:ring-blue-600 focus:bg-white"
                />
              </div>

              {/* Counts: Femmes, Hommes, Ados, Enfants */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-bold text-blue-950 uppercase tracking-wider mb-1">
                    Femmes *
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={women}
                    onChange={(e) => setWomen(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-blue-50/40 border border-blue-200 rounded-xl text-blue-950 focus:outline-hidden focus:ring-2 focus:ring-blue-600 focus:bg-white tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-blue-950 uppercase tracking-wider mb-1">
                    Hommes *
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={men}
                    onChange={(e) => setMen(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-blue-50/40 border border-blue-200 rounded-xl text-blue-950 focus:outline-hidden focus:ring-2 focus:ring-blue-600 focus:bg-white tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-blue-950 uppercase tracking-wider mb-1">
                    Adolescents *
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={teenagers}
                    onChange={(e) => setTeenagers(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-blue-50/40 border border-blue-200 rounded-xl text-blue-950 focus:outline-hidden focus:ring-2 focus:ring-blue-600 focus:bg-white tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-blue-950 uppercase tracking-wider mb-1">
                    Enfants *
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={children}
                    onChange={(e) => setChildren(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-blue-50/40 border border-blue-200 rounded-xl text-blue-950 focus:outline-hidden focus:ring-2 focus:ring-blue-600 focus:bg-white tabular-nums"
                  />
                </div>
              </div>

              {/* Total de personnes */}
              <div className="p-3.5 bg-blue-50 border border-blue-200 rounded-2xl flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-blue-950 block">
                    Total de personnes (Calculé automatiquement)
                  </span>
                  <span className="text-[11px] text-blue-700">
                    Formule : Femmes ({Number(women) || 0}) + Hommes ({Number(men) || 0}) + Ados ({Number(teenagers) || 0}) + Enfants ({Number(children) || 0})
                  </span>
                </div>
                <div className="text-2xl font-extrabold text-blue-950 font-mono tabular-nums px-4 py-1 bg-white rounded-xl border border-blue-200 shadow-xs">
                  {computedTotal}
                </div>
              </div>

              {/* Nouvelles personnes, Acceptations, Offrandes */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-blue-950 uppercase tracking-wider mb-1">
                    Nouvelles personnes *
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={newPeople}
                    onChange={(e) => setNewPeople(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-blue-50/40 border border-blue-200 rounded-xl text-blue-950 focus:outline-hidden focus:ring-2 focus:ring-blue-600 focus:bg-white tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-blue-950 uppercase tracking-wider mb-1">
                    Acceptations Jésus *
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={acceptedJesus}
                    onChange={(e) => setAcceptedJesus(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-blue-50/40 border border-blue-200 rounded-xl text-blue-950 focus:outline-hidden focus:ring-2 focus:ring-blue-600 focus:bg-white tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-blue-950 uppercase tracking-wider mb-1">
                    Offrandes (FCFA) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="100"
                    required
                    value={offerings}
                    onChange={(e) => setOfferings(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-blue-50/40 border border-blue-200 rounded-xl text-blue-950 focus:outline-hidden focus:ring-2 focus:ring-blue-600 focus:bg-white tabular-nums"
                  />
                </div>
              </div>

              {/* Remarques & Améliorations */}
              <div className="space-y-3 pt-2">
                <div>
                  <label className="block text-xs font-bold text-blue-950 uppercase tracking-wider mb-1">
                    Remarque positive
                  </label>
                  <textarea
                    rows={2}
                    value={positiveNotes}
                    onChange={(e) => setPositiveNotes(e.target.value)}
                    placeholder="Points forts, ferveur spirituelle, bénédictions constatées..."
                    className="w-full p-2.5 text-xs sm:text-sm bg-blue-50/40 border border-blue-200 rounded-xl text-blue-950 focus:outline-hidden focus:ring-2 focus:ring-blue-600 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-blue-950 uppercase tracking-wider mb-1">
                    Remarque négative
                  </label>
                  <textarea
                    rows={2}
                    value={negativeNotes}
                    onChange={(e) => setNegativeNotes(e.target.value)}
                    placeholder="Difficultés rencontrées, retards, pannes matérielles..."
                    className="w-full p-2.5 text-xs sm:text-sm bg-blue-50/40 border border-blue-200 rounded-xl text-blue-950 focus:outline-hidden focus:ring-2 focus:ring-blue-600 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-blue-950 uppercase tracking-wider mb-1">
                    Ce qu'il faut améliorer
                  </label>
                  <textarea
                    rows={2}
                    value={improvements}
                    onChange={(e) => setImprovements(e.target.value)}
                    placeholder="Actions correctives pour la prochaine séance..."
                    className="w-full p-2.5 text-xs sm:text-sm bg-blue-50/40 border border-blue-200 rounded-xl text-blue-950 focus:outline-hidden focus:ring-2 focus:ring-blue-600 focus:bg-white"
                  />
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-blue-100">
                <button
                  type="button"
                  onClick={() => setShowFormModal(false)}
                  className="px-4 py-2.5 rounded-xl border border-blue-200 text-blue-900 hover:bg-blue-50 text-xs sm:text-sm font-semibold transition-colors"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-bold shadow-md transition-all disabled:opacity-60"
                >
                  {isSaving ? 'Synchronisation...' : 'Enregistrer les données'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Voir détails réunion in Blue & White */}
      {showDetailModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-blue-950/60 backdrop-blur-xs">
          <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-blue-100 p-6 sm:p-8 space-y-5 text-blue-950">
            <div className="flex items-center justify-between pb-3 border-b border-blue-100">
              <div>
                <span className="text-xs text-blue-600 font-bold uppercase tracking-wider">
                  Détail de la réunion
                </span>
                <h3 className="text-xl font-bold text-blue-950">
                  Mercredi {showDetailModal.meetingDate}
                </h3>
              </div>
              <button
                onClick={() => setShowDetailModal(null)}
                className="text-blue-400 hover:text-blue-950 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Attendance breakdown */}
            <div className="grid grid-cols-4 gap-2 text-center">
              <div className="p-3 bg-blue-50 rounded-xl">
                <span className="text-[11px] text-blue-600 block font-medium">Femmes</span>
                <span className="text-lg font-bold text-blue-950">{showDetailModal.women}</span>
              </div>
              <div className="p-3 bg-blue-50 rounded-xl">
                <span className="text-[11px] text-blue-600 block font-medium">Hommes</span>
                <span className="text-lg font-bold text-blue-950">{showDetailModal.men}</span>
              </div>
              <div className="p-3 bg-blue-50 rounded-xl">
                <span className="text-[11px] text-blue-600 block font-medium">Ados</span>
                <span className="text-lg font-bold text-blue-950">{showDetailModal.teenagers}</span>
              </div>
              <div className="p-3 bg-blue-50 rounded-xl">
                <span className="text-[11px] text-blue-600 block font-medium">Enfants</span>
                <span className="text-lg font-bold text-blue-950">{showDetailModal.children}</span>
              </div>
            </div>

            <div className="p-4 bg-blue-950 text-white rounded-2xl flex items-center justify-between border border-blue-900">
              <div>
                <span className="text-xs text-blue-200 font-bold uppercase tracking-wider block">
                  Total Participants
                </span>
                <span className="text-xs text-blue-200">Femmes + Hommes + Ados + Enfants</span>
              </div>
              <span className="text-3xl font-extrabold text-white font-mono">
                {showDetailModal.totalPeople}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center text-xs">
              <div className="p-3 bg-blue-50/50 rounded-xl border border-blue-100">
                <span className="text-blue-600 block mb-1">Nouvelles personnes</span>
                <span className="text-base font-bold text-blue-900">+{showDetailModal.newPeople}</span>
              </div>
              <div className="p-3 bg-blue-50/50 rounded-xl border border-blue-100">
                <span className="text-blue-600 block mb-1">Acceptations Jésus</span>
                <span className="text-base font-bold text-blue-900">{showDetailModal.acceptedJesus}</span>
              </div>
              <div className="p-3 bg-blue-50/50 rounded-xl border border-blue-100">
                <span className="text-blue-600 block mb-1">Offrandes</span>
                <span className="text-base font-bold text-blue-950 font-mono">
                  {formatMoney(showDetailModal.offerings)}
                </span>
              </div>
            </div>

            {/* Notes */}
            <div className="space-y-3 text-xs">
              <div className="p-3 bg-blue-50/50 rounded-xl border border-blue-100">
                <span className="font-bold text-blue-900 block mb-1">✓ Remarque positive :</span>
                <p className="text-blue-950 leading-relaxed">
                  {showDetailModal.positiveNotes || 'Aucune remarque enregistrée.'}
                </p>
              </div>

              <div className="p-3 bg-blue-50/50 rounded-xl border border-blue-100">
                <span className="font-bold text-blue-900 block mb-1">⚠ Remarque négative :</span>
                <p className="text-blue-950 leading-relaxed">
                  {showDetailModal.negativeNotes || 'Aucune remarque enregistrée.'}
                </p>
              </div>

              <div className="p-3 bg-blue-50/50 rounded-xl border border-blue-100">
                <span className="font-bold text-blue-900 block mb-1">⚡ Ce qu'il faut améliorer :</span>
                <p className="text-blue-950 leading-relaxed">
                  {showDetailModal.improvements || 'Aucune recommandation enregistrée.'}
                </p>
              </div>
            </div>

            <div className="pt-2 text-right">
              <button
                onClick={() => setShowDetailModal(null)}
                className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
