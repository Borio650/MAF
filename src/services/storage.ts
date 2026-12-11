import {
  User,
  WednesdayReport,
  SundayReport,
  MonthlyReportSummary,
  CellSettings,
} from '../types';

const STORAGE_KEYS = {
  USERS: 'mdg_kp_users',
  CURRENT_USER: 'mdg_kp_current_user',
  WEDNESDAY_REPORTS: 'mdg_kp_wednesday_reports',
  SUNDAY_REPORTS: 'mdg_kp_sunday_reports',
  MONTHLY_SUMMARIES: 'mdg_kp_monthly_summaries',
  SETTINGS: 'mdg_kp_settings',
  DEMO_PURGED: 'mdg_kp_demo_purged_v2',
};

const DEFAULT_SETTINGS: CellSettings = {
  cellName: 'MAISON DE GRACE AZITO FERME',
  currency: 'FCFA',
  subtitle: 'Cellule de prière, communion fraternelle et affranchissement',
  verse: '« Car là où deux ou trois sont assemblés en mon nom, je suis au milieu d’eux. » — Matthieu 18:20',
  contactPhone: '+225 07 00 00 00 00',
  contactEmail: 'contact@maisondegrace-azito.org',
  location: 'Azito Ferme, Abidjan - Côte d’Ivoire',
  footerText: 'MAISON DE GRACE AZITO FERME © 2026 — Tous droits réservés. Système de gestion de cellule.',
  churchLogo: '',
  churchLogoSize: 96,
  firstResponsible: '',
  responsibleInCharge: '',
};

// Clean administrator accounts
const INITIAL_USERS: User[] = [
  {
    id: 1,
    name: 'Administrateur',
    email: 'admin@maisondegrace.org',
    password: 'admin',
    role: 'Administrateur',
    isActive: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 2,
    name: 'Boris Dalougou (Admin)',
    email: 'dalougouboris650@gmail.com',
    password: 'admin',
    role: 'Administrateur',
    isActive: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

// No demo data - pristine empty state
const INITIAL_WEDNESDAY_REPORTS: WednesdayReport[] = [];
const INITIAL_SUNDAY_REPORTS: SundayReport[] = [];
const INITIAL_MONTHLY_SUMMARIES: MonthlyReportSummary[] = [];

// Helper functions for localStorage
export const storageService = {
  // Init
  init() {
    // Purge any previously stored demo data once
    if (localStorage.getItem(STORAGE_KEYS.DEMO_PURGED) !== 'true') {
      localStorage.setItem(STORAGE_KEYS.WEDNESDAY_REPORTS, JSON.stringify([]));
      localStorage.setItem(STORAGE_KEYS.SUNDAY_REPORTS, JSON.stringify([]));
      localStorage.setItem(STORAGE_KEYS.MONTHLY_SUMMARIES, JSON.stringify([]));
      localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(INITIAL_USERS));
      localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
      localStorage.setItem(STORAGE_KEYS.DEMO_PURGED, 'true');
    }

    if (!localStorage.getItem(STORAGE_KEYS.USERS)) {
      localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(INITIAL_USERS));
    }
    if (!localStorage.getItem(STORAGE_KEYS.WEDNESDAY_REPORTS)) {
      localStorage.setItem(STORAGE_KEYS.WEDNESDAY_REPORTS, JSON.stringify(INITIAL_WEDNESDAY_REPORTS));
    }
    if (!localStorage.getItem(STORAGE_KEYS.SUNDAY_REPORTS)) {
      localStorage.setItem(STORAGE_KEYS.SUNDAY_REPORTS, JSON.stringify(INITIAL_SUNDAY_REPORTS));
    }
    if (!localStorage.getItem(STORAGE_KEYS.MONTHLY_SUMMARIES)) {
      localStorage.setItem(STORAGE_KEYS.MONTHLY_SUMMARIES, JSON.stringify(INITIAL_MONTHLY_SUMMARIES));
    }
    if (!localStorage.getItem(STORAGE_KEYS.SETTINGS)) {
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(DEFAULT_SETTINGS));
    }
  },

  // Auth
  getCurrentUser(): User | null {
    const raw = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
    return raw ? JSON.parse(raw) : null;
  },

  login(email: string, password?: string): { success: boolean; user?: User; error?: string } {
    const users = this.getUsers();
    const user = users.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (!user) {
      return { success: false, error: 'Adresse e-mail ou mot de passe incorrect.' };
    }
    if (!user.isActive) {
      return { success: false, error: 'Ce compte utilisateur a été désactivé par l’administrateur.' };
    }
    if (password && user.password && user.password !== password) {
      return { success: false, error: 'Adresse e-mail ou mot de passe incorrect.' };
    }
    localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(user));
    return { success: true, user };
  },

  logout() {
    localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
  },

  // Users
  getUsers(): User[] {
    const raw = localStorage.getItem(STORAGE_KEYS.USERS);
    return raw ? JSON.parse(raw) : INITIAL_USERS;
  },

  saveUser(user: Partial<User> & { name: string; email: string; role: any }): User {
    const users = this.getUsers();
    const now = new Date().toISOString();
    let saved: User;
    if (user.id) {
      const idx = users.findIndex(u => u.id === user.id);
      if (idx !== -1) {
        saved = {
          ...users[idx],
          ...user,
          updatedAt: now,
        };
        users[idx] = saved;
      } else {
        saved = { ...user, id: Date.now(), isActive: true, createdAt: now, updatedAt: now } as User;
        users.push(saved);
      }
    } else {
      saved = {
        id: Date.now(),
        name: user.name,
        email: user.email,
        password: user.password || 'password123',
        role: user.role,
        isActive: user.isActive !== undefined ? user.isActive : true,
        createdAt: now,
        updatedAt: now,
      };
      users.push(saved);
    }
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
    return saved;
  },

  deleteUser(id: number): boolean {
    const users = this.getUsers().filter(u => u.id !== id);
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
    return true;
  },

  // Wednesday Reports
  getWednesdayReports(): WednesdayReport[] {
    const raw = localStorage.getItem(STORAGE_KEYS.WEDNESDAY_REPORTS);
    const list: WednesdayReport[] = raw ? JSON.parse(raw) : [];
    return list.sort((a, b) => b.meetingDate.localeCompare(a.meetingDate));
  },

  getWednesdayReportById(id: number): WednesdayReport | undefined {
    return this.getWednesdayReports().find(r => r.id === id);
  },

  saveWednesdayReport(report: Omit<WednesdayReport, 'id' | 'createdAt' | 'updatedAt' | 'totalPeople'> & { id?: number }): { success: boolean; data?: WednesdayReport; error?: string } {
    const list = this.getWednesdayReports();
    const totalPeople = Number(report.women) + Number(report.men) + Number(report.teenagers) + Number(report.children);
    const now = new Date().toISOString();

    // Check duplicate date
    const duplicate = list.find(r => r.meetingDate === report.meetingDate && r.id !== report.id);
    if (duplicate) {
      return { success: false, error: `Une réunion est déjà enregistrée pour la date du ${report.meetingDate}.` };
    }

    let saved: WednesdayReport;
    if (report.id) {
      const idx = list.findIndex(r => r.id === report.id);
      if (idx !== -1) {
        saved = {
          ...list[idx],
          ...report,
          totalPeople,
          updatedAt: now,
        };
        list[idx] = saved;
      } else {
        return { success: false, error: 'Réunion introuvable.' };
      }
    } else {
      saved = {
        ...report,
        id: Date.now(),
        totalPeople,
        createdAt: now,
        updatedAt: now,
      };
      list.push(saved);
    }

    localStorage.setItem(STORAGE_KEYS.WEDNESDAY_REPORTS, JSON.stringify(list));
    return { success: true, data: saved };
  },

  setWednesdayReportsCache(list: WednesdayReport[]) {
    const sorted = [...list].sort((a, b) => b.meetingDate.localeCompare(a.meetingDate));
    localStorage.setItem(STORAGE_KEYS.WEDNESDAY_REPORTS, JSON.stringify(sorted));
  },

  deleteWednesdayReport(id: number): boolean {
    const list = this.getWednesdayReports().filter(r => r.id !== id);
    localStorage.setItem(STORAGE_KEYS.WEDNESDAY_REPORTS, JSON.stringify(list));
    return true;
  },

  // Sunday Reports
  getSundayReports(): SundayReport[] {
    const raw = localStorage.getItem(STORAGE_KEYS.SUNDAY_REPORTS);
    const list: SundayReport[] = raw ? JSON.parse(raw) : [];
    return list.sort((a, b) => b.meetingDate.localeCompare(a.meetingDate));
  },

  getSundayReportById(id: number): SundayReport | undefined {
    return this.getSundayReports().find(r => r.id === id);
  },

  saveSundayReport(report: Omit<SundayReport, 'id' | 'createdAt' | 'updatedAt' | 'totalPeople'> & { id?: number }): { success: boolean; data?: SundayReport; error?: string } {
    const list = this.getSundayReports();
    const totalPeople = Number(report.oldPeople) + Number(report.newPeople);
    const now = new Date().toISOString();

    // Check duplicate date
    const duplicate = list.find(r => r.meetingDate === report.meetingDate && r.id !== report.id);
    if (duplicate) {
      return { success: false, error: `Un Culte du Dimanche est déjà enregistré pour la date du ${report.meetingDate}.` };
    }

    let saved: SundayReport;
    if (report.id) {
      const idx = list.findIndex(r => r.id === report.id);
      if (idx !== -1) {
        saved = {
          ...list[idx],
          ...report,
          totalPeople,
          updatedAt: now,
        };
        list[idx] = saved;
      } else {
        return { success: false, error: 'Réunion introuvable.' };
      }
    } else {
      saved = {
        ...report,
        id: Date.now(),
        totalPeople,
        createdAt: now,
        updatedAt: now,
      };
      list.push(saved);
    }

    localStorage.setItem(STORAGE_KEYS.SUNDAY_REPORTS, JSON.stringify(list));
    return { success: true, data: saved };
  },

  setSundayReportsCache(list: SundayReport[]) {
    const sorted = [...list].sort((a, b) => b.meetingDate.localeCompare(a.meetingDate));
    localStorage.setItem(STORAGE_KEYS.SUNDAY_REPORTS, JSON.stringify(sorted));
  },

  deleteSundayReport(id: number): boolean {
    const list = this.getSundayReports().filter(r => r.id !== id);
    localStorage.setItem(STORAGE_KEYS.SUNDAY_REPORTS, JSON.stringify(list));
    return true;
  },

  // Monthly Summary & Synthesis
  getMonthlySummary(month: number, year: number): string {
    const raw = localStorage.getItem(STORAGE_KEYS.MONTHLY_SUMMARIES);
    const list: MonthlyReportSummary[] = raw ? JSON.parse(raw) : [];
    const item = list.find(s => Number(s.month) === Number(month) && Number(s.year) === Number(year));
    return item ? item.generalSummary : '';
  },

  saveMonthlySummary(month: number, year: number, summaryText: string): void {
    const raw = localStorage.getItem(STORAGE_KEYS.MONTHLY_SUMMARIES);
    const list: MonthlyReportSummary[] = raw ? JSON.parse(raw) : [];
    const idx = list.findIndex(s => Number(s.month) === Number(month) && Number(s.year) === Number(year));
    const now = new Date().toISOString();

    if (idx !== -1) {
      list[idx].generalSummary = summaryText;
      list[idx].updatedAt = now;
    } else {
      list.push({
        id: Date.now(),
        month,
        year,
        generalSummary: summaryText,
        updatedAt: now,
      });
    }
    localStorage.setItem(STORAGE_KEYS.MONTHLY_SUMMARIES, JSON.stringify(list));
  },

  // Settings
  getSettings(): CellSettings {
    const raw = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (!raw) return DEFAULT_SETTINGS;
    try {
      const parsed = { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
      let changed = false;
      if (/kpingbli/i.test(parsed.cellName || '') || /^maison de gr[aâ]ce(\s+kp)?$/i.test((parsed.cellName || '').trim())) {
        parsed.cellName = 'MAISON DE GRACE AZITO FERME';
        changed = true;
      }
      if (/kpingbli|koumassi prodomo/i.test(parsed.location || '')) {
        parsed.location = 'Azito Ferme, Abidjan - Côte d’Ivoire';
        changed = true;
      }
      if (/kpingbli|maison de grace kp/i.test(parsed.footerText || '')) {
        parsed.footerText = DEFAULT_SETTINGS.footerText;
        changed = true;
      }
      if (changed) {
        localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(parsed));
      }
      return parsed;
    } catch {
      return DEFAULT_SETTINGS;
    }
  },

  saveSettings(settings: CellSettings): void {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  },

  // Filtered queries matching MySQL logic
  getFilteredWednesdayReports(startDate?: string, endDate?: string, month?: number, year?: number): WednesdayReport[] {
    return this.getWednesdayReports().filter(r => {
      const d = new Date(r.meetingDate);
      if (startDate && r.meetingDate < startDate) return false;
      if (endDate && r.meetingDate > endDate) return false;
      if (month !== undefined && d.getMonth() + 1 !== month) return false;
      if (year !== undefined && d.getFullYear() !== year) return false;
      return true;
    });
  },

  getFilteredSundayReports(startDate?: string, endDate?: string, month?: number, year?: number): SundayReport[] {
    return this.getSundayReports().filter(r => {
      const d = new Date(r.meetingDate);
      if (startDate && r.meetingDate < startDate) return false;
      if (endDate && r.meetingDate > endDate) return false;
      if (month !== undefined && d.getMonth() + 1 !== month) return false;
      if (year !== undefined && d.getFullYear() !== year) return false;
      return true;
    });
  },

  // Monthly stats calculations (Requirement 16, 17, 18, 33)
  getMonthlyWednesdayStats(month: number, year: number) {
    const reports = this.getFilteredWednesdayReports(undefined, undefined, month, year);
    const count = reports.length;
    const totalWomen = reports.reduce((acc, r) => acc + r.women, 0);
    const totalMen = reports.reduce((acc, r) => acc + r.men, 0);
    const totalTeenagers = reports.reduce((acc, r) => acc + r.teenagers, 0);
    const totalChildren = reports.reduce((acc, r) => acc + r.children, 0);
    const totalParticipants = reports.reduce((acc, r) => acc + r.totalPeople, 0);
    const avgPerMeeting = count > 0 ? Math.round((totalParticipants / count) * 10) / 10 : 0;
    const totalNewPeople = reports.reduce((acc, r) => acc + r.newPeople, 0);
    const totalAcceptedJesus = reports.reduce((acc, r) => acc + r.acceptedJesus, 0);
    const totalOfferings = reports.reduce((acc, r) => acc + r.offerings, 0);

    return {
      count,
      totalWomen,
      totalMen,
      totalTeenagers,
      totalChildren,
      totalParticipants,
      avgPerMeeting,
      totalNewPeople,
      totalAcceptedJesus,
      totalOfferings,
      reports,
    };
  },

  getMonthlySundayStats(month: number, year: number) {
    const reports = this.getFilteredSundayReports(undefined, undefined, month, year);
    const count = reports.length;
    const totalBacinta = reports.reduce((acc, r) => acc + r.bacintaTotal, 0);
    const totalOldPeople = reports.reduce((acc, r) => acc + r.oldPeople, 0);
    const totalNewPeople = reports.reduce((acc, r) => acc + r.newPeople, 0);
    const totalParticipants = reports.reduce((acc, r) => acc + r.totalPeople, 0);

    return {
      count,
      totalBacinta,
      totalOldPeople,
      totalNewPeople,
      totalParticipants,
      reports,
    };
  },

  getMonthlyPositiveNotes(month: number, year: number): string[] {
    const reports = this.getFilteredWednesdayReports(undefined, undefined, month, year);
    return reports
      .map(r => r.positiveNotes ? r.positiveNotes.trim() : '')
      .filter(note => note.length > 0);
  },

  getMonthlyNegativeNotes(month: number, year: number): string[] {
    const reports = this.getFilteredWednesdayReports(undefined, undefined, month, year);
    return reports
      .map(r => r.negativeNotes ? r.negativeNotes.trim() : '')
      .filter(note => note.length > 0);
  },

  getMonthlyImprovements(month: number, year: number): string[] {
    const reports = this.getFilteredWednesdayReports(undefined, undefined, month, year);
    return reports
      .map(r => r.improvements ? r.improvements.trim() : '')
      .filter(note => note.length > 0);
  },

  // Export current database to SQL format
  exportToSql(): string {
    const users = this.getUsers();
    const wednesday = this.getWednesdayReports();
    const sunday = this.getSundayReports();
    const summaries = JSON.parse(localStorage.getItem(STORAGE_KEYS.MONTHLY_SUMMARIES) || '[]');

    let sql = `-- ========================================================\n`;
    sql += `-- Export de la base de données : MAISON DE GRACE AZITO FERME\n`;
    sql += `-- Généré le : ${new Date().toISOString()}\n`;
    sql += `-- ========================================================\n\n`;

    // Users
    sql += `-- Données de la table 'users'\n`;
    users.forEach(u => {
      sql += `INSERT INTO users (id, name, email, password, role, is_active, created_at, updated_at) VALUES (${u.id}, '${u.name.replace(/'/g, "''")}', '${u.email}', '${u.password || '$2y$10$...'}', '${u.role}', ${u.isActive ? 1 : 0}, '${u.createdAt}', '${u.updatedAt}');\n`;
    });
    sql += `\n`;

    if (wednesday.length > 0) {
      sql += `-- Données de la table 'wednesday_reports'\n`;
      wednesday.forEach(w => {
        sql += `INSERT INTO wednesday_reports (id, meeting_date, women, men, teenagers, children, new_people, total_people, accepted_jesus, offerings, positive_notes, negative_notes, improvements, created_at, updated_at) VALUES (${w.id}, '${w.meetingDate}', ${w.women}, ${w.men}, ${w.teenagers}, ${w.children}, ${w.newPeople}, ${w.totalPeople}, ${w.acceptedJesus}, ${w.offerings}, '${w.positiveNotes.replace(/'/g, "''")}', '${w.negativeNotes.replace(/'/g, "''")}', '${w.improvements.replace(/'/g, "''")}', '${w.createdAt}', '${w.updatedAt}');\n`;
      });
      sql += `\n`;
    }

    if (sunday.length > 0) {
      sql += `-- Données de la table 'sunday_reports'\n`;
      sunday.forEach(s => {
        sql += `INSERT INTO sunday_reports (id, meeting_date, bacinta_total, old_people, new_people, total_people, created_at, updated_at) VALUES (${s.id}, '${s.meetingDate}', ${s.bacintaTotal}, ${s.oldPeople}, ${s.newPeople}, ${s.totalPeople}, '${s.createdAt}', '${s.updatedAt}');\n`;
      });
      sql += `\n`;
    }

    if (summaries.length > 0) {
      sql += `-- Données de la table 'monthly_reports'\n`;
      summaries.forEach((m: any) => {
        sql += `INSERT INTO monthly_reports (id, month, year, general_summary, created_at, updated_at) VALUES (${m.id || Date.now()}, ${m.month}, ${m.year}, '${(m.generalSummary || '').replace(/'/g, "''")}', '${m.updatedAt || new Date().toISOString()}', '${m.updatedAt || new Date().toISOString()}');\n`;
      });
    }

    return sql;
  },

  // Export complete JSON backup for easy mobile/desktop sync
  exportBackupJson(): string {
    const backup = {
      version: '1.0',
      exportedAt: new Date().toISOString(),
      cellName: this.getSettings().cellName,
      users: this.getUsers(),
      wednesdayReports: this.getWednesdayReports(),
      sundayReports: this.getSundayReports(),
      monthlySummaries: JSON.parse(localStorage.getItem(STORAGE_KEYS.MONTHLY_SUMMARIES) || '[]'),
      settings: this.getSettings(),
    };
    return JSON.stringify(backup, null, 2);
  },

  // Import complete JSON backup
  importBackupJson(rawJson: string): { success: boolean; message: string } {
    try {
      const data = JSON.parse(rawJson);
      if (!data || typeof data !== 'object') {
        return { success: false, message: 'Format de fichier JSON invalide.' };
      }
      if (Array.isArray(data.users)) {
        localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(data.users));
      }
      if (Array.isArray(data.wednesdayReports)) {
        localStorage.setItem(STORAGE_KEYS.WEDNESDAY_REPORTS, JSON.stringify(data.wednesdayReports));
      }
      if (Array.isArray(data.sundayReports)) {
        localStorage.setItem(STORAGE_KEYS.SUNDAY_REPORTS, JSON.stringify(data.sundayReports));
      }
      if (Array.isArray(data.monthlySummaries)) {
        localStorage.setItem(STORAGE_KEYS.MONTHLY_SUMMARIES, JSON.stringify(data.monthlySummaries));
      }
      if (data.settings && typeof data.settings === 'object') {
        localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(data.settings));
      }
      return { success: true, message: 'Sauvegarde restaurée avec succès !' };
    } catch (e: any) {
      return { success: false, message: 'Erreur lors de la lecture du fichier : ' + (e?.message || 'fichier corrompu') };
    }
  },

  // Clear all data (Clean slate)
  clearAllMeetings() {
    localStorage.setItem(STORAGE_KEYS.WEDNESDAY_REPORTS, JSON.stringify([]));
    localStorage.setItem(STORAGE_KEYS.SUNDAY_REPORTS, JSON.stringify([]));
    localStorage.setItem(STORAGE_KEYS.MONTHLY_SUMMARIES, JSON.stringify([]));
  },

  // Generate a shareable link that embeds all cell data in a compressed format
  async generateShareableDataUrl(): Promise<{ url: string; countWednesday: number; countSunday: number; sizeKb: number }> {
    const data = {
      v: 2,
      t: Date.now(),
      cellName: this.getSettings().cellName,
      wednesday: this.getWednesdayReports(),
      sunday: this.getSundayReports(),
      summaries: JSON.parse(localStorage.getItem(STORAGE_KEYS.MONTHLY_SUMMARIES) || '[]'),
      settings: this.getSettings(),
    };

    const countWednesday = data.wednesday.length;
    const countSunday = data.sunday.length;

    const json = JSON.stringify(data);
    let encoded = '';

    if (typeof CompressionStream !== 'undefined') {
      try {
        const stream = new Blob([new TextEncoder().encode(json)]).stream();
        const compressedStream = stream.pipeThrough(new CompressionStream('gzip'));
        const buffer = await new Response(compressedStream).arrayBuffer();
        const bytes = new Uint8Array(buffer);
        let binary = '';
        for (let i = 0; i < bytes.byteLength; i++) {
          binary += String.fromCharCode(bytes[i]);
        }
        encoded = 'gz.' + btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
      } catch (e) {
        console.warn('Compression fallback', e);
      }
    }

    if (!encoded) {
      encoded = 'b64.' + btoa(unescape(encodeURIComponent(json))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    }

    const baseUrl = window.location.origin + window.location.pathname;
    const url = `${baseUrl}#data=${encoded}`;
    const sizeKb = Math.round((url.length / 1024) * 10) / 10;
    return { url, countWednesday, countSunday, sizeKb };
  },

  // Decompress and parse incoming share payload
  async parseSharePayload(hashOrParam: string): Promise<{ success: boolean; data?: any; error?: string }> {
    try {
      let raw = hashOrParam;
      if (raw.startsWith('#data=')) raw = raw.slice(6);
      else if (raw.startsWith('data=')) raw = raw.slice(5);

      if (!raw) return { success: false, error: 'Données absentes' };

      let json = '';
      if (raw.startsWith('gz.')) {
        const base64 = raw.slice(3).replace(/-/g, '+').replace(/_/g, '/');
        const binary = atob(base64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) {
          bytes[i] = binary.charCodeAt(i);
        }
        const stream = new Blob([bytes]).stream();
        const decompressedStream = stream.pipeThrough(new DecompressionStream('gzip'));
        json = await new Response(decompressedStream).text();
      } else if (raw.startsWith('b64.')) {
        const base64 = raw.slice(4).replace(/-/g, '+').replace(/_/g, '/');
        json = decodeURIComponent(escape(atob(base64)));
      } else {
        const base64 = raw.replace(/-/g, '+').replace(/_/g, '/');
        json = decodeURIComponent(escape(atob(base64)));
      }

      const parsed = JSON.parse(json);
      return { success: true, data: parsed };
    } catch (err: any) {
      return { success: false, error: 'Impossible de lire les données du lien : ' + (err?.message || 'format invalide') };
    }
  },

  // Apply parsed shared payload to localStorage
  applySharePayload(payload: any): { success: boolean; countWednesday: number; countSunday: number; cellName: string } {
    if (!payload || typeof payload !== 'object') {
      return { success: false, countWednesday: 0, countSunday: 0, cellName: '' };
    }

    const wednesdays = Array.isArray(payload.wednesday)
      ? payload.wednesday
      : Array.isArray(payload.wednesdayReports)
      ? payload.wednesdayReports
      : [];
    const sundays = Array.isArray(payload.sunday)
      ? payload.sunday
      : Array.isArray(payload.sundayReports)
      ? payload.sundayReports
      : [];
    const summaries = Array.isArray(payload.summaries)
      ? payload.summaries
      : Array.isArray(payload.monthlySummaries)
      ? payload.monthlySummaries
      : [];
    const settings = payload.settings;

    if (wednesdays.length > 0) {
      localStorage.setItem(STORAGE_KEYS.WEDNESDAY_REPORTS, JSON.stringify(wednesdays));
    }
    if (sundays.length > 0) {
      localStorage.setItem(STORAGE_KEYS.SUNDAY_REPORTS, JSON.stringify(sundays));
    }
    if (summaries.length > 0) {
      localStorage.setItem(STORAGE_KEYS.MONTHLY_SUMMARIES, JSON.stringify(summaries));
    }
    if (settings && typeof settings === 'object') {
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
    }

    return {
      success: true,
      countWednesday: wednesdays.length,
      countSunday: sundays.length,
      cellName: payload.cellName || settings?.cellName || 'MAISON DE GRACE AZITO FERME',
    };
  },
};
