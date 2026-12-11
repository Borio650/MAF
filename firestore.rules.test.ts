/**
 * Dirty Dozen Security Rule Verification Matrix for Maison de Grace KP.
 * Documents the exact payloads verified against firestore.rules.
 */
export interface AdversarialPayloadCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; email: string; email_verified: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: AdversarialPayloadCase[] = [
  {
    id: 1,
    name: 'Unauthenticated Write',
    operation: 'create',
    path: '/cells/maison_de_grace_kp/wednesdayReports/2026-12-09',
    auth: null,
    payload: { meetingDate: '2026-12-09', women: 5 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unverified Email Admin Spoof',
    operation: 'create',
    path: '/cells/maison_de_grace_kp/wednesdayReports/2026-12-09',
    auth: { uid: 'spoofUid', email: 'dalougouboris650@gmail.com', email_verified: false },
    payload: { meetingDate: '2026-12-09' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Shadow Ghost Field Injection',
    operation: 'create',
    path: '/cells/maison_de_grace_kp/wednesdayReports/2026-12-09',
    auth: { uid: 'adminUid', email: 'dalougouboris650@gmail.com', email_verified: true },
    payload: { id: 1, cellId: 'maison_de_grace_kp', ghostField: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Self-Assigned Admin Role Escalation',
    operation: 'create',
    path: '/cells/maison_de_grace_kp/members/attackerUid',
    auth: { uid: 'attackerUid', email: 'attacker@example.com', email_verified: true },
    payload: { uid: 'attackerUid', cellId: 'maison_de_grace_kp', role: 'Administrateur', isActive: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'UID Spoofing on WednesdayReport',
    operation: 'create',
    path: '/cells/maison_de_grace_kp/wednesdayReports/2026-12-09',
    auth: { uid: 'respUid', email: 'resp@example.com', email_verified: true },
    payload: { createdByUid: 'otherUid' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Path ID Poisoning (Invalid Characters/Length)',
    operation: 'create',
    path: `/cells/maison_de_grace_kp/wednesdayReports/${'a'.repeat(200)}`,
    auth: { uid: 'adminUid', email: 'dalougouboris650@gmail.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Immutable createdAt / createdByUid Tampering',
    operation: 'update',
    path: '/cells/maison_de_grace_kp/wednesdayReports/2026-12-09',
    auth: { uid: 'respUid', email: 'resp@example.com', email_verified: true },
    payload: { createdByUid: 'tamperedUid' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Client Timestamp Forgery',
    operation: 'create',
    path: '/cells/maison_de_grace_kp/sundayReports/2026-12-06',
    auth: { uid: 'adminUid', email: 'dalougouboris650@gmail.com', email_verified: true },
    payload: { createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Lecteur Write Escalation',
    operation: 'delete',
    path: '/cells/maison_de_grace_kp/wednesdayReports/2026-12-09',
    auth: { uid: 'readerUid', email: 'reader@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'PII Cross-User Read on Members',
    operation: 'get',
    path: '/cells/maison_de_grace_kp/members/victimUid',
    auth: { uid: 'readerUid', email: 'reader@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Oversized Notes String DoS',
    operation: 'update',
    path: '/cells/maison_de_grace_kp/wednesdayReports/2026-12-09',
    auth: { uid: 'adminUid', email: 'dalougouboris650@gmail.com', email_verified: true },
    payload: { positiveNotes: 'x'.repeat(2005) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Orphaned Subcollection Write',
    operation: 'create',
    path: '/cells/fake_cell/wednesdayReports/2026-12-09',
    auth: { uid: 'adminUid', email: 'dalougouboris650@gmail.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
];
