# Security Specification — Maison de Grace KP Firestore Rules

## 1. Data Invariants
1. **Cell Master Gate**: Every report, member, and invite lives under `/cells/{cellId}` (`maison_de_grace_kp`). No subcollection document can be created without the parent `/cells/{cellId}` document existing.
2. **Identity & Email Verification**: All write operations require `request.auth != null` AND `request.auth.token.email_verified == true`.
3. **Bootstrapped Admin & Zero Self-Elevation**: Only the verified runtime admin (`dalougouboris650@gmail.com`) or an active `'Administrateur'` member document can manage invites, settings, or member roles. Users cannot self-assign `'Administrateur'` or `'Responsable'` unless an explicit active invite document matches their verified Google email.
4. **PII Isolation**: Member documents and invite documents contain `email`. Read (`get` / `list`) access is strictly restricted to the document owner (`memberId == request.auth.uid` or matching verified email on invite) or an Admin.
5. **Immutable Audit Fields & Server Timestamps**: `ownerUid`, `createdByUid`, and `createdAt` cannot be altered after creation. `createdAt` on create and `updatedAt` on create/update must equal `request.time`.
6. **Strict Schema & Boundary Enforcement**: All writes reject unknown shadow fields via `keys().hasAll(...) && keys().hasOnly(...)` on create and `affectedKeys().hasOnly(...)` on update, and enforce `.size()` bounds on every string and `isValidId()` on every path ID.
7. **Secure List Queries**: Every `allow list` rule evaluates `resource.data.cellId == cellId` alongside role/membership verification.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Write**: Create WednesdayReport with `request.auth == null` -> `PERMISSION_DENIED`.
2. **Unverified Email Spoofing**: Sign in with `email: 'dalougouboris650@gmail.com'` and `email_verified: false` -> `PERMISSION_DENIED`.
3. **Shadow Field Injection**: Create WednesdayReport with extra field `isAdmin: true` -> `PERMISSION_DENIED`.
4. **Self-Assigned Admin Role**: Non-admin creates `/cells/maison_de_grace_kp/members/{uid}` with `role: 'Administrateur'` and no matching invite -> `PERMISSION_DENIED`.
5. **UID Spoofing on Report**: Create WednesdayReport with `createdByUid: 'someone_else'` != `request.auth.uid` -> `PERMISSION_DENIED`.
6. **Path ID Poisoning**: Create WednesdayReport at `/cells/maison_de_grace_kp/wednesdayReports/<1500-char-string>` -> `PERMISSION_DENIED`.
7. **Immutable Field Tampering**: Update WednesdayReport attempting to change `createdAt` or `createdByUid` -> `PERMISSION_DENIED`.
8. **Client Timestamp Forgery**: Create SundayReport with `createdAt: '2020-01-01'` instead of `request.time` -> `PERMISSION_DENIED`.
9. **Lecteur Write Escalation**: User with `role: 'Lecteur'` attempts to create or delete a WednesdayReport -> `PERMISSION_DENIED`.
10. **PII Cross-User Read**: Non-admin user attempts `get` on another user's `/cells/maison_de_grace_kp/members/{otherUid}` -> `PERMISSION_DENIED`.
11. **Oversized String DoS**: Update WednesdayReport with `positiveNotes` of length `2001` (> `2000` maxLength) -> `PERMISSION_DENIED`.
12. **Orphaned Subcollection Write**: Create WednesdayReport under a nonexistent `/cells/nonexistent_cell` -> `PERMISSION_DENIED`.
