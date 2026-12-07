/**
 * Security Rules Specification Verification Matrix
 * Verifies the "Dirty Dozen" adversarial payloads against firestore.rules invariants.
 * Run with @firebase/rules-unit-testing against the Firestore Emulator when testing locally.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  collection: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  payload?: Record<string, unknown>;
  expectedResult: 'PERMISSION_DENIED';
  enforcedByRule: string;
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Self-Privilege Escalation on User Create',
    collection: '/users/attackerUid',
    operation: 'create',
    payload: { uid: 'attackerUid', displayName: 'Attacker', role: 'admin' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: "incoming().role == 'calon_siswa' || isAdmin()",
  },
  {
    id: 2,
    name: 'Role Tampering on User Update',
    collection: '/users/myUid',
    operation: 'update',
    payload: { role: 'guru' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: "affectedKeys().hasOnly(['displayName', 'nisn', 'updatedAt'])",
  },
  {
    id: 3,
    name: 'Unverified Email Spoofing',
    collection: '/ppdb_applications/app1',
    operation: 'get',
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'request.auth.token.email_verified == true',
  },
  {
    id: 4,
    name: 'Cross-User PII Read',
    collection: '/users/uidB/private/info',
    operation: 'get',
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'isOwner(userId) || isAdmin()',
  },
  {
    id: 5,
    name: 'Blanket List Query Scraping',
    collection: '/ppdb_applications',
    operation: 'list',
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'isAdmin() || (isVerifiedUser() && resource.data.applicantUid == request.auth.uid)',
  },
  {
    id: 6,
    name: 'PPDB Status Shortcutting',
    collection: '/ppdb_applications/app1',
    operation: 'create',
    payload: { status: 'diterima' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: "incoming().status == 'menunggu_verifikasi'",
  },
  {
    id: 7,
    name: 'Terminal State Mutation',
    collection: '/ppdb_applications/app1',
    operation: 'update',
    payload: { fullName: 'Changed Name' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: "!(existing().status in ['diterima', 'tidak_diterima'])",
  },
  {
    id: 8,
    name: 'Shadow Field Injection',
    collection: '/ppdb_applications/app1',
    operation: 'create',
    payload: { isVerified: true },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'data.keys().hasOnly([...])',
  },
  {
    id: 9,
    name: 'Timestamp Forgery',
    collection: '/ppdb_applications/app1',
    operation: 'create',
    payload: { createdAt: '2020-01-01T00:00:00Z' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'incoming().createdAt == request.time',
  },
  {
    id: 10,
    name: 'Path ID Poisoning',
    collection: '/ppdb_applications/invalid..id$$$',
    operation: 'create',
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'isValidId(applicationId)',
  },
  {
    id: 11,
    name: 'Student Grade Forgery',
    collection: '/grades/g1',
    operation: 'update',
    payload: { finalScore: 100 },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'isAdmin() || isTeacher()',
  },
  {
    id: 12,
    name: 'Teacher Impersonation on Attendance',
    collection: '/attendance/att1',
    operation: 'create',
    payload: { status: 'Hadir' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'isAdmin() || isTeacher()',
  },
  {
    id: 13,
    name: 'PTSP Status Shortcutting',
    collection: '/ptsp_requests/ptsp1',
    operation: 'create',
    payload: { status: 'siap_diambil', staffNotes: 'Bypassed' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: "incoming().status == 'diajukan' && !('staffNotes' in incoming())",
  },
  {
    id: 14,
    name: 'Unauthorized Site Settings Tampering',
    collection: '/site_settings/ptsp',
    operation: 'update',
    payload: { whatsappNumber: '628000000000' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'isAdmin()',
  },
  {
    id: 15,
    name: 'Blanket SKM Survey Scraping',
    collection: '/ptsp_surveys',
    operation: 'list',
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'isAdmin() || (isVerifiedUser() && resource.data.respondentUid == request.auth.uid)',
  },
];
