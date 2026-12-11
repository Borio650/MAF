import React, { useState, useMemo, useEffect } from 'react';
import {
  SunMedium,
  Plus,
  Search,
  Filter,
  Eye,
  Edit2,
  Trash2,
  AlertCircle,
  X,
  Users,
  ChevronLeft,
  ChevronRight,
  Bus,
} from 'lucide-react';
import { storageService } from '../services/storage';
import { firebaseSyncService } from '../services/firebaseSync';
import { auth } from '../firebase';
import { SundayReport, User } from '../types';
import { useSweetAlert } from './SweetAlert';
import { RiseTitle, Magnetic } from './ui/fernly-project-dashboard';

interface SundayMeetingsProps {
  currentUser: User | null;
  syncTick?: number;
  externalSearch?: string;
}

export const SundayMeetings: React.FC<SundayMeetingsProps> = ({ currentUser, syncTick, externalSearch = '' }) => {
  const { fire, toast } = useSweetAlert();
  const [reports, setReports] = useState<SundayReport[]>([]);
  const [showFormModal, setShowFormModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState<SundayReport | null>(null);
  const [editingReport, setEditingReport] = useState<SundayReport | null>(null);

  // Search & Filter
  const [searchTerm, setSearchTerm] = useState('');
  const [filterMonth, setFilterMonth] = useState<string>('all');
  const [filterYear, setFilterYear] = useState<string>('2026');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Form Fields
  const [meetingDate, setMeetingDate] = useState('');
  const [bacintaTotal, setBacintaTotal] = useState<number | string>(0);
  const [oldPeople, setOldPeople] = useState<number | string>(0);
  const [newPeople, setNewPeople] = useState<number | string>(0);
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const reloadReports = () => {
    setReports(storageService.getSundayReports());
  };

  useEffect(() => {
    reloadReports();
  }, [syncTick]);

  // Automatic calculation: TOTAL DIMANCHE = ANCIENNES PERSONNES + NOUVELLES PERSONNES
  const computedTotal = useMemo(() => {
    const oldP = Math.max(0, Number(oldPeople) || 0);
    const newP = Math.max(0, Number(newPeople) || 0);
    return oldP + newP;
  }, [oldPeople, newPeople]);

  const handleOpenAdd = () => {
    const d = new Date();
    setEditingReport(null);
    setMeetingDate(d.toISOString().split('T')[0]);
    setBacintaTotal(0);
    setOldPeople(0);
    setNewPeople(0);
    setNotes('');
    setFormError(null);
    setShowFormModal(true);
  };

  const handleOpenEdit = (report: SundayReport) => {
    setEditingReport(report);
    setMeetingDate(report.meetingDate);
    setBacintaTotal(report.bacintaTotal);
    setOldPeople(report.oldPeople);
    setNewPeople(report.newPeople);
    setNotes(report.notes || '');
    setFormError(null);
    setShowFormModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!meetingDate) {
      setFormError('Veuillez renseigner la date de la réunion.');
      return;
    }

    const numBacinta = Number(bacintaTotal);
    const numOld = Number(oldPeople);
    const numNew = Number(newPeople);

    if (numBacinta < 0 || isNaN(numBacinta)) {
      setFormError('Veuillez renseigner un nombre valide pour le total BACINTA.');
      return;
    }
    if (numOld < 0 || isNaN(numOld)) {
      setFormError('Veuillez renseigner un nombre valide pour les anciennes personnes.');
      return;
    }
    if (numNew < 0 || isNaN(numNew)) {
      setFormError('Veuillez renseigner un nombre valide pour les nouvelles personnes.');
      return;
    }

    const payload = {
      meetingDate,
      bacintaTotal: numBacinta,
      oldPeople: numOld,
      newPeople: numNew,
      notes: notes.trim(),
      recordedBy: currentUser ? currentUser.name : 'Responsable',
    };

    const result = storageService.saveSundayReport({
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
        const cloudRes = await firebaseSyncService.saveSundayReportToCloud(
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
      title: editingReport ? 'Rapport du dimanche mis à jour avec succès.' : 'Rapport du dimanche enregistré avec succès.',
      type: 'success',
    });

    reloadReports();
    setShowFormModal(false);
  };

  const handleDelete = async (report: SundayReport) => {
    const confirmation = await fire({
      title: 'Supprimer ce rapport du dimanche ?',
      text: `Date : ${report.meetingDate}. Cette action est irréversible.`,
      showCancelButton: true,
      confirmButtonText: 'Oui, supprimer',
      cancelButtonText: 'Annuler',
    });

    if (confirmation.isConfirmed) {
      if (auth.currentUser) {
        try {
          await firebaseSyncService.deleteSundayReportFromCloud(report.meetingDate);
        } catch {
          toast({
            title: 'Impossible de supprimer ce rapport dans le Cloud.',
            type: 'error',
          });
          return;
        }
      }
      storageService.deleteSundayReport(report.id);
      reloadReports();
      toast({
        title: 'Le rapport du dimanche a été supprimé.',
        type: 'success',
      });
    }
  };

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
        const notesMatch = (r.notes || '').toLowerCase().includes(term);
        if (!dateMatch && !notesMatch) return false;
      }

      return true;
    });
  }, [reports, filterMonth, filterYear, searchTerm, externalSearch]);

  const totalPages = Math.ceil(filteredList.length / itemsPerPage) || 1;
  const paginatedList = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredList.slice(start, start + itemsPerPage);
  }, [filteredList, currentPage]);

  const canEdit = currentUser?.role !== 'Lecteur';

  return (
    <div className="space-y-6 text-blue-950">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <RiseTitle
            text="Culte du Dimanche & BACINTA"
            as="h2"
            className="text-xl sm:text-2xl font-extrabold text-blue-950 dark:text-white tracking-tight"
          />
          <p className="text-xs sm:text-sm text-blue-700 dark:text-blue-300 mt-0.5">
            Participation aux cultes dominicaux et suivi du transport des membres
          </p>
        </div>

        {canEdit && (
          <Magnetic
            onClick={handleOpenAdd}
            className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-full fy-primary font-bold text-xs sm:text-sm shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4 text-white" />
            <span>+ Culte du Dimanche</span>
          </Magnetic>
        )}
      </div>

      {/* Filter and Search Bar in Blue & White */}
      <div className="bg-white p-4 rounded-2xl border border-blue-100 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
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
            placeholder="Rechercher par date ou note..."
            className="w-full pl-10 pr-4 py-2 text-xs sm:text-sm bg-blue-50/40 border border-blue-200 rounded-xl text-blue-950 placeholder-blue-300 focus:outline-hidden focus:ring-2 focus:ring-blue-600 focus:bg-white"
          />
        </div>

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

      {/* Historique du dimanche: Table desktop in Blue & White */}
      <div className="hidden md:block bg-white rounded-2xl border border-blue-100 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-blue-50/70 text-[11px] font-bold text-blue-900 uppercase tracking-wider border-b border-blue-100">
              <tr>
                <th className="py-3.5 px-4">Date</th>
                <th className="py-3.5 px-4 text-right">BACINTA</th>
                <th className="py-3.5 px-4 text-right">Anciennes</th>
                <th className="py-3.5 px-4 text-right text-blue-700">Nouvelles</th>
                <th className="py-3.5 px-4 text-right font-bold text-blue-950">Total Culte du Dimanche</th>
                <th className="py-3.5 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-blue-50">
              {paginatedList.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-xs text-blue-700 bg-blue-50/20">
                    <div className="max-w-xs mx-auto flex flex-col items-center gap-2">
                      <div className="w-12 h-12 rounded-2xl bg-blue-100/60 text-blue-700 flex items-center justify-center font-bold">
                        <SunMedium className="w-6 h-6 text-blue-600" />
                      </div>
                      <p className="font-bold text-blue-950 text-sm">Aucun culte dominical trouvé</p>
                      <p className="text-blue-600/80 text-xs">
                        Aucun culte BACINTA n'a été enregistré pour cette période.
                      </p>
                      {canEdit && (
                        <button
                          type="button"
                          onClick={handleOpenAdd}
                          className="mt-2 flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer active:scale-95"
                        >
                          <Plus className="w-4 h-4" />
                          <span>Ajouter un culte</span>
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
                    <td className="py-3.5 px-4 text-right tabular-nums text-blue-900 font-medium">
                      {r.bacintaTotal}
                    </td>
                    <td className="py-3.5 px-4 text-right tabular-nums text-blue-900">
                      {r.oldPeople}
                    </td>
                    <td className="py-3.5 px-4 text-right tabular-nums font-semibold text-blue-700">
                      +{r.newPeople}
                    </td>
                    <td className="py-3.5 px-4 text-right font-extrabold text-blue-950 tabular-nums">
                      {r.totalPeople}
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

      {/* Mobile Cards in Blue & White */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:hidden">
        {paginatedList.length === 0 ? (
          <div className="col-span-full py-12 text-center text-xs text-blue-700 bg-white rounded-3xl border border-blue-100 p-6 shadow-xs">
            <div className="max-w-xs mx-auto flex flex-col items-center gap-2">
              <div className="w-12 h-12 rounded-2xl bg-blue-100/60 text-blue-700 flex items-center justify-center font-bold">
                <SunMedium className="w-6 h-6 text-blue-600" />
              </div>
              <p className="font-bold text-blue-950 text-sm">Aucun culte dominical</p>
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
                  <span>Ajouter un culte</span>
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
                  {r.totalPeople} participants
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="p-2 bg-blue-50/50 rounded-lg">
                  <span className="text-[10px] text-blue-600 block">BACINTA</span>
                  <span className="font-bold text-blue-950">{r.bacintaTotal}</span>
                </div>
                <div className="p-2 bg-blue-50/50 rounded-lg">
                  <span className="text-[10px] text-blue-600 block">Anciennes</span>
                  <span className="font-bold text-blue-950">{r.oldPeople}</span>
                </div>
                <div className="p-2 bg-blue-50 rounded-lg border border-blue-100">
                  <span className="text-[10px] text-blue-700 block font-semibold">Nouvelles</span>
                  <span className="font-bold text-blue-800">+{r.newPeople}</span>
                </div>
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

      {/* Pagination */}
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

      {/* Modal: Formulaire Dimanche in Blue & White */}
      {showFormModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-blue-950/60 backdrop-blur-xs overflow-y-auto">
          <div className="relative w-full max-w-xl bg-white rounded-3xl shadow-2xl border border-blue-100 p-6 sm:p-8 my-8 text-blue-950">
            <div className="flex items-center justify-between pb-4 border-b border-blue-100 mb-5">
              <div className="flex items-center gap-2">
                <SunMedium className="w-5 h-5 text-blue-600" />
                <h3 className="text-lg font-bold text-blue-950">
                  {editingReport ? 'Modifier le culte du dimanche' : 'Enregistrer un culte du dimanche'}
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

              <div>
                <label className="block text-xs font-bold text-blue-950 uppercase tracking-wider mb-1">
                  Nombre de personnes au BACINTA *
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-blue-400">
                    <Bus className="w-4 h-4" />
                  </div>
                  <input
                    type="number"
                    min="0"
                    required
                    value={bacintaTotal}
                    onChange={(e) => setBacintaTotal(e.target.value)}
                    placeholder="Membres ayant utilisé le transport"
                    className="w-full pl-10 pr-3 py-2 text-sm bg-blue-50/40 border border-blue-200 rounded-xl text-blue-950 focus:outline-hidden focus:ring-2 focus:ring-blue-600 focus:bg-white tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-blue-950 uppercase tracking-wider mb-1">
                    Anciennes personnes *
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={oldPeople}
                    onChange={(e) => setOldPeople(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-blue-50/40 border border-blue-200 rounded-xl text-blue-950 focus:outline-hidden focus:ring-2 focus:ring-blue-600 focus:bg-white tabular-nums"
                  />
                </div>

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
              </div>

              {/* Total automatique */}
              <div className="p-3.5 bg-blue-50 border border-blue-200 rounded-2xl flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-blue-950 block">
                    Total Culte du Dimanche (Calcul automatique)
                  </span>
                  <span className="text-[11px] text-blue-700">
                    Formule : Anciennes personnes ({Number(oldPeople) || 0}) + Nouvelles ({Number(newPeople) || 0})
                  </span>
                </div>
                <div className="text-2xl font-extrabold text-blue-950 font-mono tabular-nums px-4 py-1 bg-white rounded-xl border border-blue-200 shadow-xs">
                  {computedTotal}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-blue-950 uppercase tracking-wider mb-1">
                  Remarques / Observations sur le culte
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Organisation du transport, nouvelles familles conduites, ferveur..."
                  className="w-full p-2.5 text-xs sm:text-sm bg-blue-50/40 border border-blue-200 rounded-xl text-blue-950 focus:outline-hidden focus:ring-2 focus:ring-blue-600 focus:bg-white"
                />
              </div>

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

      {/* Modal: Voir détails in Blue & White */}
      {showDetailModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-blue-950/60 backdrop-blur-xs">
          <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-blue-100 p-6 sm:p-8 space-y-5 text-blue-950">
            <div className="flex items-center justify-between pb-3 border-b border-blue-100">
              <div>
                <span className="text-xs text-blue-600 font-bold uppercase tracking-wider">
                  Détail Culte Dimanche
                </span>
                <h3 className="text-xl font-bold text-blue-950">
                  Dimanche {showDetailModal.meetingDate}
                </h3>
              </div>
              <button
                onClick={() => setShowDetailModal(null)}
                className="text-blue-400 hover:text-blue-950 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 bg-blue-950 text-white rounded-2xl flex items-center justify-between shadow-xs border border-blue-900">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider block text-blue-200">
                  Total Participants Dimanche
                </span>
                <span className="text-xs text-blue-200">Anciennes + Nouvelles personnes</span>
              </div>
              <span className="text-3xl font-extrabold font-mono">
                {showDetailModal.totalPeople}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="p-3 bg-blue-50/50 rounded-xl border border-blue-100">
                <span className="text-blue-600 block mb-1">BACINTA</span>
                <span className="text-lg font-bold text-blue-950">{showDetailModal.bacintaTotal}</span>
              </div>
              <div className="p-3 bg-blue-50/50 rounded-xl border border-blue-100">
                <span className="text-blue-600 block mb-1">Anciennes</span>
                <span className="text-lg font-bold text-blue-950">{showDetailModal.oldPeople}</span>
              </div>
              <div className="p-3 bg-blue-50 rounded-xl border border-blue-200">
                <span className="text-blue-700 block mb-1 font-semibold">Nouvelles</span>
                <span className="text-lg font-bold text-blue-900">+{showDetailModal.newPeople}</span>
              </div>
            </div>

            <div className="p-3 bg-blue-50/50 rounded-xl border border-blue-100 text-xs">
              <span className="font-bold text-blue-900 block mb-1">Notes et observations :</span>
              <p className="text-blue-950 leading-relaxed">
                {showDetailModal.notes || 'Aucune remarque enregistrée pour ce culte.'}
              </p>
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
