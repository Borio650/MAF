import React, { useState, useEffect } from 'react';
import {
  Users,
  UserPlus,
  Shield,
  UserCheck,
  Eye,
  Edit2,
  Trash2,
  X,
  AlertCircle,
  Power,
  Mail,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';
import { firebaseSyncService } from '../services/firebaseSync';
import { User, UserRole, CellInvite } from '../types';
import { useSweetAlert } from './SweetAlert';

interface UserManagementProps {
  currentUser: User | null;
}

export const UserManagement: React.FC<UserManagementProps> = ({ currentUser }) => {
  const { fire, toast } = useSweetAlert();
  const [members, setMembers] = useState<User[]>([]);
  const [invites, setInvites] = useState<CellInvite[]>([]);
  const [loadingList, setLoadingList] = useState(true);

  const [showInviteModal, setShowInviteModal] = useState(false);
  const [editingInvite, setEditingInvite] = useState<CellInvite | null>(null);
  const [editingMember, setEditingMember] = useState<User | null>(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole>('Responsable');
  const [isActive, setIsActive] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const loadDirectory = async () => {
    setLoadingList(true);
    try {
      const res = await firebaseSyncService.listMembersAndInvites();
      setMembers(res.members);
      setInvites(res.invites);
    } catch {
      toast({
        title: 'Impossible de charger la liste des membres.',
        type: 'error',
      });
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    loadDirectory();
  }, []);

  const handleOpenAddInvite = () => {
    setEditingInvite(null);
    setEditingMember(null);
    setName('');
    setEmail('');
    setRole('Responsable');
    setIsActive(true);
    setError(null);
    setShowInviteModal(true);
  };

  const handleOpenEditInvite = (invite: CellInvite) => {
    setEditingInvite(invite);
    setEditingMember(null);
    setName(invite.name);
    setEmail(invite.email);
    setRole(invite.role);
    setIsActive(invite.isActive);
    setError(null);
    setShowInviteModal(true);
  };

  const handleOpenEditMember = (member: User) => {
    setEditingMember(member);
    setEditingInvite(null);
    setName(member.name);
    setEmail(member.email);
    setRole(member.role);
    setIsActive(member.isActive);
    setError(null);
    setShowInviteModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('Veuillez renseigner le nom complet.');
      return;
    }

    if (!editingMember && (!email.trim() || !email.includes('@'))) {
      setError('Veuillez renseigner une adresse Google valide.');
      return;
    }

    setIsSaving(true);
    try {
      if (editingMember && editingMember.uid) {
        await firebaseSyncService.updateMember(editingMember.uid, {
          name: name.trim(),
          role,
          isActive,
        });
        toast({ title: 'Membre mis à jour avec succès.', type: 'success' });
      } else {
        await firebaseSyncService.saveInvite({
          id: editingInvite?.id,
          name: name.trim(),
          email: email.trim().toLowerCase(),
          role,
          isActive,
        });
        toast({
          title: editingInvite
            ? 'Autorisation mise à jour.'
            : 'Utilisateur autorisé ! Il peut maintenant se connecter avec Google.',
          type: 'success',
        });
      }
      setShowInviteModal(false);
      await loadDirectory();
    } catch {
      setError('Erreur lors de l’enregistrement dans le Cloud.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleMemberStatus = async (member: User) => {
    if (!member.uid || member.uid === currentUser?.uid) {
      toast({
        title: 'Vous ne pouvez pas désactiver votre propre compte.',
        type: 'warning',
      });
      return;
    }

    try {
      await firebaseSyncService.updateMember(member.uid, {
        name: member.name,
        role: member.role,
        isActive: !member.isActive,
      });
      await loadDirectory();
      toast({
        title: `Compte ${!member.isActive ? 'activé' : 'désactivé'}.`,
        type: 'info',
      });
    } catch {
      toast({ title: 'Impossible de modifier le statut.', type: 'error' });
    }
  };

  const handleDeleteMember = async (member: User) => {
    if (!member.uid || member.uid === currentUser?.uid) {
      toast({
        title: 'Vous ne pouvez pas supprimer votre propre compte.',
        type: 'error',
      });
      return;
    }

    const conf = await fire({
      title: 'Retirer cet utilisateur ?',
      text: `Utilisateur : ${member.name} (${member.email}). Il n’aura plus accès à la cellule.`,
      showCancelButton: true,
      confirmButtonText: 'Oui, retirer',
      cancelButtonText: 'Annuler',
    });

    if (conf.isConfirmed) {
      try {
        await firebaseSyncService.deleteMember(member.uid);
        await loadDirectory();
        toast({ title: 'Accès membre retiré.', type: 'success' });
      } catch {
        toast({ title: 'Erreur lors de la suppression.', type: 'error' });
      }
    }
  };

  const handleDeleteInvite = async (invite: CellInvite) => {
    const conf = await fire({
      title: 'Supprimer cette invitation ?',
      text: `${invite.name} (${invite.email}) ne pourra plus utiliser cette invitation pour rejoindre la cellule.`,
      showCancelButton: true,
      confirmButtonText: 'Oui, supprimer',
      cancelButtonText: 'Annuler',
    });

    if (conf.isConfirmed) {
      try {
        await firebaseSyncService.deleteInvite(invite.id);
        await loadDirectory();
        toast({ title: 'Invitation supprimée.', type: 'success' });
      } catch {
        toast({ title: 'Erreur lors de la suppression.', type: 'error' });
      }
    }
  };

  const registeredEmails = new Set(members.map((m) => m.email.toLowerCase()));
  const pendingInvites = invites.filter((inv) => !registeredEmails.has(inv.email.toLowerCase()));

  return (
    <div className="space-y-6 text-blue-950">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-blue-950 tracking-tight flex items-center gap-2">
            <Users className="w-6 h-6 text-blue-600" />
            <span>Gestion des Utilisateurs</span>
          </h2>
          <p className="text-xs sm:text-sm text-blue-700">
            Autorisez les responsables et lecteurs à se connecter avec leur compte Google sur téléphone et ordinateur
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadDirectory}
            className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-white hover:bg-blue-50 text-blue-900 border border-blue-200 font-bold text-xs shadow-xs transition-all cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 text-blue-600 ${loadingList ? 'animate-spin' : ''}`} />
            <span>Actualiser</span>
          </button>

          <button
            onClick={handleOpenAddInvite}
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs sm:text-sm shadow-md transition-all shrink-0 cursor-pointer"
          >
            <UserPlus className="w-4 h-4 text-white" />
            <span>Autoriser un compte Google</span>
          </button>
        </div>
      </div>

      {/* Role explanation cards in Blue & White */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
        <div className="p-4 bg-blue-950 text-white border border-blue-900 rounded-2xl space-y-1">
          <div className="flex items-center gap-1.5 font-bold text-white">
            <Shield className="w-4 h-4 text-white" />
            <span>Administrateur</span>
          </div>
          <p className="text-blue-200 leading-relaxed">
            Accès complet : saisie des réunions, suppression, rapports, gestion des accès Google et paramètres.
          </p>
        </div>

        <div className="p-4 bg-blue-900 text-white border border-blue-800 rounded-2xl space-y-1">
          <div className="flex items-center gap-1.5 font-bold text-white">
            <UserCheck className="w-4 h-4 text-blue-200" />
            <span>Responsable</span>
          </div>
          <p className="text-blue-200 leading-relaxed">
            Enregistrement des réunions, modifications des données, consultation des statistiques et génération des rapports PDF.
          </p>
        </div>

        <div className="p-4 bg-blue-50 text-blue-950 border border-blue-200 rounded-2xl space-y-1">
          <div className="flex items-center gap-1.5 font-bold text-blue-900">
            <Eye className="w-4 h-4 text-blue-600" />
            <span>Lecteur</span>
          </div>
          <p className="text-blue-800/80 leading-relaxed">
            Accès en lecture seule aux tableaux de bord, statistiques et rapports d’activité.
          </p>
        </div>
      </div>

      {/* Active Members Table */}
      <div className="bg-white rounded-2xl border border-blue-100 shadow-xs overflow-hidden">
        <div className="px-4 py-3 bg-blue-50/50 border-b border-blue-100 flex items-center justify-between">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-blue-950 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-blue-600" />
            <span>Membres connectés ({members.length})</span>
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-blue-50/70 text-[11px] font-bold text-blue-900 uppercase tracking-wider border-b border-blue-100">
              <tr>
                <th className="py-3.5 px-4">Utilisateur</th>
                <th className="py-3.5 px-4">Compte Google</th>
                <th className="py-3.5 px-4">Rôle</th>
                <th className="py-3.5 px-4">Statut</th>
                <th className="py-3.5 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-blue-50">
              {loadingList ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-xs text-blue-700">
                    Chargement de l’annuaire Cloud...
                  </td>
                </tr>
              ) : members.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-xs text-blue-700">
                    Aucun membre actif trouvé.
                  </td>
                </tr>
              ) : (
                members.map((u) => (
                  <tr key={u.uid || u.id} className="hover:bg-blue-50/40">
                    <td className="py-3.5 px-4 font-semibold text-blue-950">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-blue-600 text-white font-bold text-xs flex items-center justify-center">
                          {u.name.charAt(0).toUpperCase()}
                        </div>
                        <span>{u.name}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-blue-800">{u.email}</td>
                    <td className="py-3.5 px-4">
                      <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-900">
                        {u.role}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <button
                        onClick={() => handleToggleMemberStatus(u)}
                        className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-lg border transition-colors cursor-pointer ${
                          u.isActive
                            ? 'bg-blue-50 text-blue-900 border-blue-200 hover:bg-blue-100'
                            : 'bg-blue-100/60 text-blue-600 border-blue-200 hover:bg-blue-100'
                        }`}
                      >
                        <Power className="w-3 h-3 text-blue-600" />
                        <span>{u.isActive ? 'Actif' : 'Désactivé'}</span>
                      </button>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => handleOpenEditMember(u)}
                          title="Modifier"
                          className="p-1.5 text-blue-600 hover:text-blue-950 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteMember(u)}
                          title="Retirer l’accès"
                          className="p-1.5 text-blue-500 hover:text-blue-900 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pending / Authorized Google Invites */}
      <div className="bg-white rounded-2xl border border-blue-100 shadow-xs overflow-hidden">
        <div className="px-4 py-3 bg-blue-50/50 border-b border-blue-100 flex items-center justify-between">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-blue-950 flex items-center gap-2">
            <Mail className="w-4 h-4 text-blue-600" />
            <span>Invitations Google en attente de première connexion ({pendingInvites.length})</span>
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-blue-50/70 text-[11px] font-bold text-blue-900 uppercase tracking-wider border-b border-blue-100">
              <tr>
                <th className="py-3 px-4">Nom prévu</th>
                <th className="py-3 px-4">Adresse Google autorisée</th>
                <th className="py-3 px-4">Rôle attribué</th>
                <th className="py-3 px-4">État</th>
                <th className="py-3 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-blue-50">
              {pendingInvites.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-xs text-blue-700">
                    Aucune invitation en attente. Cliquez sur « Autoriser un compte Google » pour ajouter un collaborateur.
                  </td>
                </tr>
              ) : (
                pendingInvites.map((inv) => (
                  <tr key={inv.id} className="hover:bg-blue-50/40">
                    <td className="py-3 px-4 font-semibold text-blue-950">{inv.name}</td>
                    <td className="py-3 px-4 text-blue-800">{inv.email}</td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-900">
                        {inv.role}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs font-semibold text-blue-700">
                      {inv.isActive ? 'Prêt pour connexion Google' : 'Suspendue'}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => handleOpenEditInvite(inv)}
                          title="Modifier l’invitation"
                          className="p-1.5 text-blue-600 hover:text-blue-950 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteInvite(inv)}
                          title="Supprimer l’invitation"
                          className="p-1.5 text-blue-500 hover:text-blue-900 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Add / Edit Invite or Member */}
      {showInviteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-blue-950/60 backdrop-blur-xs">
          <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-blue-100 p-6 sm:p-8 space-y-5 text-blue-950">
            <div className="flex items-center justify-between pb-3 border-b border-blue-100">
              <h3 className="text-lg font-bold text-blue-950">
                {editingMember
                  ? 'Modifier le membre'
                  : editingInvite
                  ? 'Modifier l’autorisation Google'
                  : 'Autoriser un compte Google'}
              </h3>
              <button
                onClick={() => setShowInviteModal(false)}
                className="text-blue-400 hover:text-blue-950 p-1 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="p-3 bg-blue-50 border border-blue-300 rounded-xl flex items-center gap-2 text-blue-950 text-xs">
                <AlertCircle className="w-4 h-4 shrink-0 text-blue-700" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-blue-950 uppercase tracking-wider mb-1">
                  Nom complet *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex : Frère Jean Kouamé"
                  className="w-full px-3.5 py-2 text-sm bg-blue-50/40 border border-blue-200 rounded-xl text-blue-950 focus:ring-2 focus:ring-blue-600 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-blue-950 uppercase tracking-wider mb-1">
                  Adresse Gmail / Google *
                </label>
                <input
                  type="email"
                  required
                  disabled={!!editingMember}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="jean.kouame@gmail.com"
                  className="w-full px-3.5 py-2 text-sm bg-blue-50/40 border border-blue-200 rounded-xl text-blue-950 focus:ring-2 focus:ring-blue-600 focus:bg-white disabled:opacity-60"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-blue-950 uppercase tracking-wider mb-1">
                  Rôle de l'utilisateur *
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserRole)}
                  className="w-full px-3.5 py-2 text-sm bg-blue-50/40 border border-blue-200 rounded-xl text-blue-950 focus:ring-2 focus:ring-blue-600 focus:bg-white"
                >
                  <option value="Administrateur">Administrateur (accès complet)</option>
                  <option value="Responsable">Responsable (saisie, modification, rapports)</option>
                  <option value="Lecteur">Lecteur (consultation seule)</option>
                </select>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="isActiveToggle"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="w-4 h-4 text-blue-600 rounded border-blue-300 focus:ring-blue-600"
                />
                <label htmlFor="isActiveToggle" className="text-xs font-semibold text-blue-950">
                  Compte actif et autorisé à se connecter
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-blue-100">
                <button
                  type="button"
                  onClick={() => setShowInviteModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-blue-800 hover:bg-blue-50 rounded-xl cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-xs disabled:opacity-60 cursor-pointer"
                >
                  {isSaving
                    ? 'Enregistrement...'
                    : editingMember || editingInvite
                    ? 'Enregistrer'
                    : 'Autoriser ce compte'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
