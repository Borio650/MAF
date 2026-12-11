export type UserRole = 'Administrateur' | 'Responsable' | 'Lecteur';

export interface User {
  id: number;
  uid?: string;
  inviteId?: string;
  name: string;
  email: string;
  password?: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CellInvite {
  id: string;
  cellId: string;
  name: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  invitedByUid: string;
  createdAt: string;
  updatedAt: string;
}

export interface WednesdayReport {
  id: number;
  meetingDate: string; // YYYY-MM-DD
  women: number;
  men: number;
  teenagers: number;
  children: number;
  totalPeople: number; // calculated: women + men + teenagers + children
  newPeople: number;
  acceptedJesus: number;
  offerings: number; // in FCFA
  positiveNotes: string;
  negativeNotes: string;
  improvements: string;
  recordedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SundayReport {
  id: number;
  meetingDate: string; // YYYY-MM-DD
  bacintaTotal: number;
  oldPeople: number;
  newPeople: number;
  totalPeople: number; // calculated: oldPeople + newPeople
  notes?: string;
  recordedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface MonthlyReportSummary {
  id?: number;
  month: number; // 1 - 12
  year: number;
  generalSummary: string;
  updatedAt: string;
}

export interface CellSettings {
  cellName: string;
  currency: string;
  subtitle: string;
  verse: string;
  contactPhone: string;
  contactEmail: string;
  location: string;
  footerText: string;
  churchLogo?: string;
  churchLogoSize?: number;
  firstResponsible?: string;
  responsibleInCharge?: string;
}

export type TimeFilter = 'today' | 'this_week' | 'this_month' | 'last_month' | 'this_year' | 'custom';
