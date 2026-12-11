import {
  User as FirebaseUser,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getDocsFromServer,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  limit,
  serverTimestamp,
  Timestamp,
  Unsubscribe,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  DEFAULT_CELL_ID,
  BOOTSTRAP_ADMIN_EMAIL,
  OperationType,
  handleFirestoreError,
} from '../firebase';
import {
  User,
  UserRole,
  CellInvite,
  CellSettings,
  WednesdayReport,
  SundayReport,
} from '../types';
import { storageService } from './storage';

const MIGRATION_KEY_PREFIX = 'mdg_kp_cloud_migrated_v1_';

function toIsoString(val: unknown): string {
  if (!val) return new Date().toISOString();
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'object' && val !== null && 'toDate' in val && typeof (val as { toDate: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

function stableNumericId(str: string, fallback = 1): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash) + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash) || fallback;
}

function mapMemberDocToUser(docId: string, data: Record<string, any>): User {
  return {
    id: stableNumericId(docId),
    uid: String(data.uid || docId),
    inviteId: typeof data.inviteId === 'string' ? data.inviteId : undefined,
    name: String(data.name || 'Membre'),
    email: String(data.email || ''),
    role: (data.role as UserRole) || 'Lecteur',
    isActive: data.isActive !== false,
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
  };
}

export const firebaseSyncService = {
  async signInWithGoogle(): Promise<FirebaseUser> {
    const cred = await signInWithPopup(auth, googleProvider);
    return cred.user;
  },

  async signOutCloud(): Promise<void> {
    storageService.logout();
    await signOut(auth);
  },

  async ensureCellAndMemberProfile(
    firebaseUser: FirebaseUser
  ): Promise<{ authorized: boolean; user?: User; error?: string }> {
    const email = (firebaseUser.email || '').trim();
    const emailLower = email.toLowerCase();

    if (!email || !firebaseUser.emailVerified) {
      return {
        authorized: false,
        error: 'Veuillez vous connecter avec un compte Google dont l’adresse e-mail est vérifiée.',
      };
    }

    const memberPath = `cells/${DEFAULT_CELL_ID}/members/${firebaseUser.uid}`;
    const memberRef = doc(db, 'cells', DEFAULT_CELL_ID, 'members', firebaseUser.uid);

    let memberSnap;
    try {
      memberSnap = await getDoc(memberRef);
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, memberPath);
    }

    if (memberSnap.exists()) {
      const data = memberSnap.data();
      if (data.isActive === false) {
        return {
          authorized: false,
          error: 'Votre accès à la plateforme a été désactivé par l’administrateur.',
        };
      }
      return {
        authorized: true,
        user: mapMemberDocToUser(memberSnap.id, data),
      };
    }

    const isBootstrap = emailLower === BOOTSTRAP_ADMIN_EMAIL.toLowerCase();

    if (isBootstrap) {
      const cellPath = `cells/${DEFAULT_CELL_ID}`;
      const cellRef = doc(db, 'cells', DEFAULT_CELL_ID);
      let cellSnap;
      try {
        cellSnap = await getDoc(cellRef);
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, cellPath);
      }

      if (!cellSnap.exists()) {
        const localSettings = storageService.getSettings();
        try {
          await setDoc(cellRef, {
            cellId: DEFAULT_CELL_ID,
            cellName: (localSettings.cellName || 'MAISON DE GRACE AZITO FERME').slice(0, 120),
            currency: (localSettings.currency || 'FCFA').slice(0, 16),
            subtitle: (localSettings.subtitle || '').slice(0, 250),
            verse: (localSettings.verse || '').slice(0, 350),
            contactPhone: (localSettings.contactPhone || '').slice(0, 40),
            contactEmail: (localSettings.contactEmail || '').slice(0, 120),
            location: (localSettings.location || '').slice(0, 200),
            footerText: (localSettings.footerText || '').slice(0, 250),
            churchLogo: (localSettings.churchLogo || '').slice(0, 90000),
            churchLogoSize: Math.min(220, Math.max(48, Number(localSettings.churchLogoSize) || 96)),
            firstResponsible: (localSettings.firstResponsible || '').slice(0, 120),
            responsibleInCharge: (localSettings.responsibleInCharge || '').slice(0, 120),
            ownerUid: firebaseUser.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, cellPath);
        }
      }

      const memberName = (firebaseUser.displayName || 'Boris Dalougou (Admin)').slice(0, 120);
      try {
        await setDoc(memberRef, {
          uid: firebaseUser.uid,
          cellId: DEFAULT_CELL_ID,
          name: memberName,
          email,
          role: 'Administrateur',
          isActive: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, memberPath);
      }

      return {
        authorized: true,
        user: {
          id: stableNumericId(firebaseUser.uid),
          uid: firebaseUser.uid,
          name: memberName,
          email,
          role: 'Administrateur',
          isActive: true,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      };
    }

    // Non-bootstrap user: look for a verified invite matching Google email
    const invitesPath = `cells/${DEFAULT_CELL_ID}/invites`;
    const invitesQuery = query(
      collection(db, 'cells', DEFAULT_CELL_ID, 'invites'),
      where('email', '==', email),
      limit(10)
    );

    let inviteSnap;
    try {
      inviteSnap = await getDocs(invitesQuery);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, invitesPath);
    }

    const activeInvite = inviteSnap.docs.find((d) => d.data().isActive === true);
    if (!activeInvite) {
      return {
        authorized: false,
        error: `Le compte ${email} n'est pas encore autorisé. Demandez à l'administrateur de l'ajouter dans « Utilisateurs » avec cette adresse Google.`,
      };
    }

    const inviteData = activeInvite.data();
    const memberName = (firebaseUser.displayName || inviteData.name || email.split('@')[0]).slice(0, 120);
    const role = (inviteData.role as UserRole) || 'Lecteur';

    try {
      await setDoc(memberRef, {
        uid: firebaseUser.uid,
        cellId: DEFAULT_CELL_ID,
        name: memberName,
        email,
        role,
        isActive: true,
        inviteId: activeInvite.id,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, memberPath);
    }

    return {
      authorized: true,
      user: {
        id: stableNumericId(firebaseUser.uid),
        uid: firebaseUser.uid,
        inviteId: activeInvite.id,
        name: memberName,
        email,
        role,
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    };
  },

  async migrateLocalReportsIfNeeded(
    uid: string,
    role: UserRole,
    force = false
  ): Promise<{ uploadedWednesday: number; uploadedSunday: number }> {
    if (role !== 'Administrateur' && role !== 'Responsable') {
      return { uploadedWednesday: 0, uploadedSunday: 0 };
    }

    const migrationKey = `${MIGRATION_KEY_PREFIX}${uid}`;
    if (!force && localStorage.getItem(migrationKey) === 'true') {
      return { uploadedWednesday: 0, uploadedSunday: 0 };
    }

    const localWednesdays = storageService.getWednesdayReports();
    const localSundays = storageService.getSundayReports();

    let uploadedWednesday = 0;
    let uploadedSunday = 0;

    if (localWednesdays.length > 0) {
      const wednesdayPath = `cells/${DEFAULT_CELL_ID}/wednesdayReports`;
      const wedSnap = await getDocs(
        query(
          collection(db, 'cells', DEFAULT_CELL_ID, 'wednesdayReports'),
          where('cellId', '==', DEFAULT_CELL_ID),
          limit(500)
        )
      ).catch((err) => handleFirestoreError(err, OperationType.LIST, wednesdayPath));

      const existingDates = new Set(wedSnap.docs.map((d) => String(d.data().meetingDate || d.id)));

      for (const r of localWednesdays) {
        if (!r.meetingDate || !/^\d{4}-\d{2}-\d{2}$/.test(r.meetingDate) || existingDates.has(r.meetingDate)) {
          continue;
        }
        const docRef = doc(db, 'cells', DEFAULT_CELL_ID, 'wednesdayReports', r.meetingDate);
        const women = Math.max(0, Number(r.women) || 0);
        const men = Math.max(0, Number(r.men) || 0);
        const teenagers = Math.max(0, Number(r.teenagers) || 0);
        const children = Math.max(0, Number(r.children) || 0);

        await setDoc(docRef, {
          id: Number(r.id) || Date.now(),
          cellId: DEFAULT_CELL_ID,
          meetingDate: r.meetingDate,
          women,
          men,
          teenagers,
          children,
          totalPeople: women + men + teenagers + children,
          newPeople: Math.max(0, Number(r.newPeople) || 0),
          acceptedJesus: Math.max(0, Number(r.acceptedJesus) || 0),
          offerings: Math.max(0, Number(r.offerings) || 0),
          positiveNotes: (r.positiveNotes || '').slice(0, 2000),
          negativeNotes: (r.negativeNotes || '').slice(0, 2000),
          improvements: (r.improvements || '').slice(0, 2000),
          createdByUid: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }).catch((err) => handleFirestoreError(err, OperationType.CREATE, `${wednesdayPath}/${r.meetingDate}`));

        uploadedWednesday++;
      }
    }

    if (localSundays.length > 0) {
      const sundayPath = `cells/${DEFAULT_CELL_ID}/sundayReports`;
      const sunSnap = await getDocs(
        query(
          collection(db, 'cells', DEFAULT_CELL_ID, 'sundayReports'),
          where('cellId', '==', DEFAULT_CELL_ID),
          limit(500)
        )
      ).catch((err) => handleFirestoreError(err, OperationType.LIST, sundayPath));

      const existingDates = new Set(sunSnap.docs.map((d) => String(d.data().meetingDate || d.id)));

      for (const r of localSundays) {
        if (!r.meetingDate || !/^\d{4}-\d{2}-\d{2}$/.test(r.meetingDate) || existingDates.has(r.meetingDate)) {
          continue;
        }
        const docRef = doc(db, 'cells', DEFAULT_CELL_ID, 'sundayReports', r.meetingDate);
        const oldPeople = Math.max(0, Number(r.oldPeople) || 0);
        const newPeople = Math.max(0, Number(r.newPeople) || 0);

        await setDoc(docRef, {
          id: Number(r.id) || Date.now(),
          cellId: DEFAULT_CELL_ID,
          meetingDate: r.meetingDate,
          bacintaTotal: Math.max(0, Number(r.bacintaTotal) || 0),
          oldPeople,
          newPeople,
          totalPeople: oldPeople + newPeople,
          notes: (r.notes || '').slice(0, 2000),
          createdByUid: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }).catch((err) => handleFirestoreError(err, OperationType.CREATE, `${sundayPath}/${r.meetingDate}`));

        uploadedSunday++;
      }
    }

    localStorage.setItem(migrationKey, 'true');
    return { uploadedWednesday, uploadedSunday };
  },

  async syncBidirectional(
    uid: string,
    role: UserRole
  ): Promise<{
    uploadedWednesday: number;
    uploadedSunday: number;
    totalWednesday: number;
    totalSunday: number;
  }> {
    let uploadedWednesday = 0;
    let uploadedSunday = 0;

    if (role === 'Administrateur' || role === 'Responsable') {
      const pushed = await this.migrateLocalReportsIfNeeded(uid, role, true);
      uploadedWednesday = pushed.uploadedWednesday;
      uploadedSunday = pushed.uploadedSunday;
    }

    const cellRef = doc(db, 'cells', DEFAULT_CELL_ID);
    const cellSnap = await getDocFromServer(cellRef).catch(() => getDoc(cellRef));
    if (cellSnap.exists()) {
      const d = cellSnap.data();
      const rawCellName = String(d.cellName || 'MAISON DE GRACE AZITO FERME');
      const rawLocation = String(d.location || '');
      const rawFooter = String(d.footerText || '');
      const syncedSettings: CellSettings = {
        cellName: /kpingbli/i.test(rawCellName) ? 'MAISON DE GRACE AZITO FERME' : rawCellName,
        currency: String(d.currency || 'FCFA'),
        subtitle: String(d.subtitle || ''),
        verse: String(d.verse || ''),
        contactPhone: String(d.contactPhone || ''),
        contactEmail: String(d.contactEmail || ''),
        location: /kpingbli|koumassi prodomo/i.test(rawLocation)
          ? 'Azito Ferme, Abidjan - Côte d’Ivoire'
          : rawLocation,
        footerText: /kpingbli|maison de grace kp/i.test(rawFooter)
          ? 'MAISON DE GRACE AZITO FERME © 2026 — Tous droits réservés. Système de gestion de cellule.'
          : rawFooter,
        churchLogo: String(d.churchLogo || ''),
        churchLogoSize: Math.min(220, Math.max(48, Number(d.churchLogoSize) || 96)),
        firstResponsible: String(d.firstResponsible || ''),
        responsibleInCharge: String(d.responsibleInCharge || ''),
      };
      storageService.saveSettings(syncedSettings);
    }

    const wedQuery = query(
      collection(db, 'cells', DEFAULT_CELL_ID, 'wednesdayReports'),
      where('cellId', '==', DEFAULT_CELL_ID),
      limit(500)
    );
    const wedSnap = await getDocsFromServer(wedQuery).catch(() => getDocs(wedQuery));
    const wedList: WednesdayReport[] = wedSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: Number(data.id) || stableNumericId(d.id),
        meetingDate: String(data.meetingDate || d.id),
        women: Number(data.women) || 0,
        men: Number(data.men) || 0,
        teenagers: Number(data.teenagers) || 0,
        children: Number(data.children) || 0,
        totalPeople: Number(data.totalPeople) || 0,
        newPeople: Number(data.newPeople) || 0,
        acceptedJesus: Number(data.acceptedJesus) || 0,
        offerings: Number(data.offerings) || 0,
        positiveNotes: String(data.positiveNotes || ''),
        negativeNotes: String(data.negativeNotes || ''),
        improvements: String(data.improvements || ''),
        createdAt: toIsoString(data.createdAt),
        updatedAt: toIsoString(data.updatedAt),
      };
    });
    storageService.setWednesdayReportsCache(wedList);

    const sunQuery = query(
      collection(db, 'cells', DEFAULT_CELL_ID, 'sundayReports'),
      where('cellId', '==', DEFAULT_CELL_ID),
      limit(500)
    );
    const sunSnap = await getDocsFromServer(sunQuery).catch(() => getDocs(sunQuery));
    const sunList: SundayReport[] = sunSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: Number(data.id) || stableNumericId(d.id),
        meetingDate: String(data.meetingDate || d.id),
        bacintaTotal: Number(data.bacintaTotal) || 0,
        oldPeople: Number(data.oldPeople) || 0,
        newPeople: Number(data.newPeople) || 0,
        totalPeople: Number(data.totalPeople) || 0,
        notes: String(data.notes || ''),
        createdAt: toIsoString(data.createdAt),
        updatedAt: toIsoString(data.updatedAt),
      };
    });
    storageService.setSundayReportsCache(sunList);

    return {
      uploadedWednesday,
      uploadedSunday,
      totalWednesday: wedList.length,
      totalSunday: sunList.length,
    };
  },

  subscribeToCellData(
    uid: string,
    onDataUpdated: (kind: 'settings' | 'wednesday' | 'sunday' | 'profile', payload?: any) => void,
    onFatalError?: (err: Error) => void
  ): Unsubscribe {
    const safeError = (err: unknown, op: OperationType, path: string) => {
      try {
        handleFirestoreError(err, op, path);
      } catch (wrapped) {
        if (onFatalError && wrapped instanceof Error) {
          onFatalError(wrapped);
        }
      }
    };

    let migratedCellNameToAzito = false;
    const cellPath = `cells/${DEFAULT_CELL_ID}`;
    const unsubCell = onSnapshot(
      doc(db, 'cells', DEFAULT_CELL_ID),
      (snap) => {
        if (!snap.exists()) return;
        const d = snap.data();
        const rawCellName = String(d.cellName || 'MAISON DE GRACE AZITO FERME');
        const rawLocation = String(d.location || '');
        const rawFooter = String(d.footerText || '');
        const needsNameMigration =
          /kpingbli/i.test(rawCellName) || /^maison de gr[aâ]ce(\s+kp)?$/i.test(rawCellName.trim());
        const needsLocMigration = /kpingbli|koumassi prodomo/i.test(rawLocation);
        const needsFooterMigration = /kpingbli|maison de grace kp/i.test(rawFooter);

        const normalizedCellName = needsNameMigration ? 'MAISON DE GRACE AZITO FERME' : rawCellName;
        const normalizedLocation = needsLocMigration ? 'Azito Ferme, Abidjan - Côte d’Ivoire' : rawLocation;
        const normalizedFooter = needsFooterMigration
          ? 'MAISON DE GRACE AZITO FERME © 2026 — Tous droits réservés. Système de gestion de cellule.'
          : rawFooter;

        const syncedSettings: CellSettings = {
          cellName: normalizedCellName,
          currency: String(d.currency || 'FCFA'),
          subtitle: String(d.subtitle || ''),
          verse: String(d.verse || ''),
          contactPhone: String(d.contactPhone || ''),
          contactEmail: String(d.contactEmail || ''),
          location: normalizedLocation,
          footerText: normalizedFooter,
          churchLogo: String(d.churchLogo || ''),
          churchLogoSize: Math.min(220, Math.max(48, Number(d.churchLogoSize) || 96)),
          firstResponsible: String(d.firstResponsible || ''),
          responsibleInCharge: String(d.responsibleInCharge || ''),
        };

        if (
          (needsNameMigration || needsLocMigration || needsFooterMigration) &&
          !migratedCellNameToAzito &&
          auth.currentUser?.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase()
        ) {
          migratedCellNameToAzito = true;
          updateDoc(doc(db, 'cells', DEFAULT_CELL_ID), {
            cellName: normalizedCellName,
            location: normalizedLocation,
            footerText: normalizedFooter,
            updatedAt: serverTimestamp(),
          }).catch(() => {});
        }

        storageService.saveSettings(syncedSettings);
        onDataUpdated('settings', syncedSettings);
      },
      (err) => safeError(err, OperationType.GET, cellPath)
    );

    const memberPath = `cells/${DEFAULT_CELL_ID}/members/${uid}`;
    const unsubMember = onSnapshot(
      doc(db, 'cells', DEFAULT_CELL_ID, 'members', uid),
      (snap) => {
        if (!snap.exists()) return;
        const user = mapMemberDocToUser(snap.id, snap.data());
        onDataUpdated('profile', user);
      },
      (err) => safeError(err, OperationType.GET, memberPath)
    );

    const wednesdayPath = `cells/${DEFAULT_CELL_ID}/wednesdayReports`;
    const wednesdayQuery = query(
      collection(db, 'cells', DEFAULT_CELL_ID, 'wednesdayReports'),
      where('cellId', '==', DEFAULT_CELL_ID),
      limit(500)
    );
    const unsubWednesday = onSnapshot(
      wednesdayQuery,
      (snap) => {
        const list: WednesdayReport[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: Number(data.id) || stableNumericId(d.id),
            meetingDate: String(data.meetingDate || d.id),
            women: Number(data.women) || 0,
            men: Number(data.men) || 0,
            teenagers: Number(data.teenagers) || 0,
            children: Number(data.children) || 0,
            totalPeople: Number(data.totalPeople) || 0,
            newPeople: Number(data.newPeople) || 0,
            acceptedJesus: Number(data.acceptedJesus) || 0,
            offerings: Number(data.offerings) || 0,
            positiveNotes: String(data.positiveNotes || ''),
            negativeNotes: String(data.negativeNotes || ''),
            improvements: String(data.improvements || ''),
            createdAt: toIsoString(data.createdAt),
            updatedAt: toIsoString(data.updatedAt),
          };
        });
        storageService.setWednesdayReportsCache(list);
        onDataUpdated('wednesday');
      },
      (err) => safeError(err, OperationType.LIST, wednesdayPath)
    );

    const sundayPath = `cells/${DEFAULT_CELL_ID}/sundayReports`;
    const sundayQuery = query(
      collection(db, 'cells', DEFAULT_CELL_ID, 'sundayReports'),
      where('cellId', '==', DEFAULT_CELL_ID),
      limit(500)
    );
    const unsubSunday = onSnapshot(
      sundayQuery,
      (snap) => {
        const list: SundayReport[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: Number(data.id) || stableNumericId(d.id),
            meetingDate: String(data.meetingDate || d.id),
            bacintaTotal: Number(data.bacintaTotal) || 0,
            oldPeople: Number(data.oldPeople) || 0,
            newPeople: Number(data.newPeople) || 0,
            totalPeople: Number(data.totalPeople) || 0,
            notes: String(data.notes || ''),
            createdAt: toIsoString(data.createdAt),
            updatedAt: toIsoString(data.updatedAt),
          };
        });
        storageService.setSundayReportsCache(list);
        onDataUpdated('sunday');
      },
      (err) => safeError(err, OperationType.LIST, sundayPath)
    );

    return () => {
      unsubCell();
      unsubMember();
      unsubWednesday();
      unsubSunday();
    };
  },

  async saveWednesdayReportToCloud(
    report: {
      id?: number;
      meetingDate: string;
      women: number;
      men: number;
      teenagers: number;
      children: number;
      newPeople: number;
      acceptedJesus: number;
      offerings: number;
      positiveNotes: string;
      negativeNotes: string;
      improvements: string;
    },
    oldMeetingDate?: string
  ): Promise<{ success: boolean; error?: string }> {
    const uid = auth.currentUser?.uid;
    if (!uid) {
      return { success: false, error: 'Session expirée. Veuillez vous reconnecter avec Google.' };
    }

    const docId = report.meetingDate;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(docId)) {
      return { success: false, error: 'Format de date invalide.' };
    }

    const targetPath = `cells/${DEFAULT_CELL_ID}/wednesdayReports/${docId}`;
    const targetRef = doc(db, 'cells', DEFAULT_CELL_ID, 'wednesdayReports', docId);

    const women = Math.max(0, Number(report.women) || 0);
    const men = Math.max(0, Number(report.men) || 0);
    const teenagers = Math.max(0, Number(report.teenagers) || 0);
    const children = Math.max(0, Number(report.children) || 0);
    const totalPeople = women + men + teenagers + children;
    const newPeople = Math.max(0, Number(report.newPeople) || 0);
    const acceptedJesus = Math.max(0, Number(report.acceptedJesus) || 0);
    const offerings = Math.max(0, Number(report.offerings) || 0);

    try {
      const existingSnap = await getDoc(targetRef);
      const isDateChanged = Boolean(oldMeetingDate && oldMeetingDate !== docId);

      if ((!oldMeetingDate || isDateChanged) && existingSnap.exists()) {
        return {
          success: false,
          error: `Une réunion est déjà enregistrée pour la date du ${docId}.`,
        };
      }

      if (oldMeetingDate && !isDateChanged && existingSnap.exists()) {
        await updateDoc(targetRef, {
          id: Number(report.id) || Number(existingSnap.data().id) || Date.now(),
          meetingDate: docId,
          women,
          men,
          teenagers,
          children,
          totalPeople,
          newPeople,
          acceptedJesus,
          offerings,
          positiveNotes: (report.positiveNotes || '').slice(0, 2000),
          negativeNotes: (report.negativeNotes || '').slice(0, 2000),
          improvements: (report.improvements || '').slice(0, 2000),
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(targetRef, {
          id: Number(report.id) || Date.now(),
          cellId: DEFAULT_CELL_ID,
          meetingDate: docId,
          women,
          men,
          teenagers,
          children,
          totalPeople,
          newPeople,
          acceptedJesus,
          offerings,
          positiveNotes: (report.positiveNotes || '').slice(0, 2000),
          negativeNotes: (report.negativeNotes || '').slice(0, 2000),
          improvements: (report.improvements || '').slice(0, 2000),
          createdByUid: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        if (isDateChanged && oldMeetingDate) {
          await deleteDoc(doc(db, 'cells', DEFAULT_CELL_ID, 'wednesdayReports', oldMeetingDate));
        }
      }

      return { success: true };
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, targetPath);
    }
  },

  async deleteWednesdayReportFromCloud(meetingDate: string): Promise<void> {
    const path = `cells/${DEFAULT_CELL_ID}/wednesdayReports/${meetingDate}`;
    try {
      await deleteDoc(doc(db, 'cells', DEFAULT_CELL_ID, 'wednesdayReports', meetingDate));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  },

  async saveSundayReportToCloud(
    report: {
      id?: number;
      meetingDate: string;
      bacintaTotal: number;
      oldPeople: number;
      newPeople: number;
      notes?: string;
    },
    oldMeetingDate?: string
  ): Promise<{ success: boolean; error?: string }> {
    const uid = auth.currentUser?.uid;
    if (!uid) {
      return { success: false, error: 'Session expirée. Veuillez vous reconnecter avec Google.' };
    }

    const docId = report.meetingDate;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(docId)) {
      return { success: false, error: 'Format de date invalide.' };
    }

    const targetPath = `cells/${DEFAULT_CELL_ID}/sundayReports/${docId}`;
    const targetRef = doc(db, 'cells', DEFAULT_CELL_ID, 'sundayReports', docId);

    const bacintaTotal = Math.max(0, Number(report.bacintaTotal) || 0);
    const oldPeople = Math.max(0, Number(report.oldPeople) || 0);
    const newPeople = Math.max(0, Number(report.newPeople) || 0);
    const totalPeople = oldPeople + newPeople;

    try {
      const existingSnap = await getDoc(targetRef);
      const isDateChanged = Boolean(oldMeetingDate && oldMeetingDate !== docId);

      if ((!oldMeetingDate || isDateChanged) && existingSnap.exists()) {
        return {
          success: false,
          error: `Un Culte du Dimanche est déjà enregistré pour la date du ${docId}.`,
        };
      }

      if (oldMeetingDate && !isDateChanged && existingSnap.exists()) {
        await updateDoc(targetRef, {
          id: Number(report.id) || Number(existingSnap.data().id) || Date.now(),
          meetingDate: docId,
          bacintaTotal,
          oldPeople,
          newPeople,
          totalPeople,
          notes: (report.notes || '').slice(0, 2000),
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(targetRef, {
          id: Number(report.id) || Date.now(),
          cellId: DEFAULT_CELL_ID,
          meetingDate: docId,
          bacintaTotal,
          oldPeople,
          newPeople,
          totalPeople,
          notes: (report.notes || '').slice(0, 2000),
          createdByUid: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        if (isDateChanged && oldMeetingDate) {
          await deleteDoc(doc(db, 'cells', DEFAULT_CELL_ID, 'sundayReports', oldMeetingDate));
        }
      }

      return { success: true };
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, targetPath);
    }
  },

  async deleteSundayReportFromCloud(meetingDate: string): Promise<void> {
    const path = `cells/${DEFAULT_CELL_ID}/sundayReports/${meetingDate}`;
    try {
      await deleteDoc(doc(db, 'cells', DEFAULT_CELL_ID, 'sundayReports', meetingDate));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  },

  async saveSettingsToCloud(settings: CellSettings): Promise<void> {
    const path = `cells/${DEFAULT_CELL_ID}`;
    try {
      await updateDoc(doc(db, 'cells', DEFAULT_CELL_ID), {
        cellName: (settings.cellName || 'MAISON DE GRACE AZITO FERME').slice(0, 120),
        currency: (settings.currency || 'FCFA').slice(0, 16),
        subtitle: (settings.subtitle || '').slice(0, 250),
        verse: (settings.verse || '').slice(0, 350),
        contactPhone: (settings.contactPhone || '').slice(0, 40),
        contactEmail: (settings.contactEmail || '').slice(0, 120),
        location: (settings.location || '').slice(0, 200),
        footerText: (settings.footerText || '').slice(0, 250),
        churchLogo: (settings.churchLogo || '').slice(0, 90000),
        churchLogoSize: Math.min(220, Math.max(48, Number(settings.churchLogoSize) || 96)),
        firstResponsible: (settings.firstResponsible || '').slice(0, 120),
        responsibleInCharge: (settings.responsibleInCharge || '').slice(0, 120),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  },

  async listMembersAndInvites(): Promise<{ members: User[]; invites: CellInvite[] }> {
    const membersPath = `cells/${DEFAULT_CELL_ID}/members`;
    const invitesPath = `cells/${DEFAULT_CELL_ID}/invites`;

    const [membersSnap, invitesSnap] = await Promise.all([
      getDocs(
        query(
          collection(db, 'cells', DEFAULT_CELL_ID, 'members'),
          where('cellId', '==', DEFAULT_CELL_ID),
          limit(200)
        )
      ).catch((err) => handleFirestoreError(err, OperationType.LIST, membersPath)),
      getDocs(
        query(
          collection(db, 'cells', DEFAULT_CELL_ID, 'invites'),
          where('cellId', '==', DEFAULT_CELL_ID),
          limit(200)
        )
      ).catch((err) => handleFirestoreError(err, OperationType.LIST, invitesPath)),
    ]);

    const members = membersSnap.docs.map((d) => mapMemberDocToUser(d.id, d.data()));
    const invites: CellInvite[] = invitesSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        cellId: String(data.cellId || DEFAULT_CELL_ID),
        name: String(data.name || ''),
        email: String(data.email || ''),
        role: (data.role as UserRole) || 'Lecteur',
        isActive: data.isActive !== false,
        invitedByUid: String(data.invitedByUid || ''),
        createdAt: toIsoString(data.createdAt),
        updatedAt: toIsoString(data.updatedAt),
      };
    });

    return { members, invites };
  },

  async saveInvite(invite: {
    id?: string;
    name: string;
    email: string;
    role: UserRole;
    isActive: boolean;
  }): Promise<void> {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('Non authentifié.');

    const cleanEmail = invite.email.trim().toLowerCase();
    const docId = invite.id || `inv_${Date.now()}`;
    const path = `cells/${DEFAULT_CELL_ID}/invites/${docId}`;
    const ref = doc(db, 'cells', DEFAULT_CELL_ID, 'invites', docId);

    try {
      if (invite.id) {
        await updateDoc(ref, {
          name: invite.name.trim().slice(0, 120),
          email: cleanEmail.slice(0, 150),
          role: invite.role,
          isActive: invite.isActive,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          cellId: DEFAULT_CELL_ID,
          name: invite.name.trim().slice(0, 120),
          email: cleanEmail.slice(0, 150),
          role: invite.role,
          isActive: invite.isActive,
          invitedByUid: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, invite.id ? OperationType.UPDATE : OperationType.CREATE, path);
    }
  },

  async deleteInvite(inviteId: string): Promise<void> {
    const path = `cells/${DEFAULT_CELL_ID}/invites/${inviteId}`;
    try {
      await deleteDoc(doc(db, 'cells', DEFAULT_CELL_ID, 'invites', inviteId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  },

  async updateMember(
    memberUid: string,
    updates: { name: string; role: UserRole; isActive: boolean }
  ): Promise<void> {
    const path = `cells/${DEFAULT_CELL_ID}/members/${memberUid}`;
    try {
      await updateDoc(doc(db, 'cells', DEFAULT_CELL_ID, 'members', memberUid), {
        name: updates.name.trim().slice(0, 120),
        role: updates.role,
        isActive: updates.isActive,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  },

  async deleteMember(memberUid: string): Promise<void> {
    const path = `cells/${DEFAULT_CELL_ID}/members/${memberUid}`;
    try {
      await deleteDoc(doc(db, 'cells', DEFAULT_CELL_ID, 'members', memberUid));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  },

  async clearAllMeetingsFromCloud(): Promise<{ deletedWednesday: number; deletedSunday: number }> {
    let deletedWednesday = 0;
    let deletedSunday = 0;

    const wednesdayPath = `cells/${DEFAULT_CELL_ID}/wednesdayReports`;
    const wedSnap = await getDocs(
      query(
        collection(db, 'cells', DEFAULT_CELL_ID, 'wednesdayReports'),
        where('cellId', '==', DEFAULT_CELL_ID),
        limit(500)
      )
    ).catch((err) => handleFirestoreError(err, OperationType.LIST, wednesdayPath));

    for (const d of wedSnap.docs) {
      await deleteDoc(d.ref).catch((err) =>
        handleFirestoreError(err, OperationType.DELETE, `${wednesdayPath}/${d.id}`)
      );
      deletedWednesday++;
    }

    const sundayPath = `cells/${DEFAULT_CELL_ID}/sundayReports`;
    const sunSnap = await getDocs(
      query(
        collection(db, 'cells', DEFAULT_CELL_ID, 'sundayReports'),
        where('cellId', '==', DEFAULT_CELL_ID),
        limit(500)
      )
    ).catch((err) => handleFirestoreError(err, OperationType.LIST, sundayPath));

    for (const d of sunSnap.docs) {
      await deleteDoc(d.ref).catch((err) =>
        handleFirestoreError(err, OperationType.DELETE, `${sundayPath}/${d.id}`)
      );
      deletedSunday++;
    }

    storageService.clearAllMeetings();
    return { deletedWednesday, deletedSunday };
  },
};
