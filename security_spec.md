# Security Specification — Lembaga Pendidikan Cendekia Nusantara

## 1. Data Invariants
1. **Role & Privilege Isolation**: No user may self-assign `role: "admin"`, `"guru"`, or `"siswa"` on `/users/{uid}` creation or update. Standard self-registration is strictly restricted to `role == "calon_siswa"`. Only an existing verified Admin (`mtsn3butontengahmawasangka@gmail.com` or doc in `/admins/{uid}`) may promote roles or write `/admins/{uid}`.
2. **PII Isolation**: Contact PII (`email`, `phone`, `address`) in `/users/{uid}/private/{docId}` and applicant PII (`nik`, `nisn`, `parentPhone`, `address`) in `/ppdb_applications/{applicationId}` are never publicly readable. Only the document owner (`uid == request.auth.uid`) or a verified Admin can read them.
3. **Applicant Ownership & Terminal State Locking**: Every PPDB application must carry `applicantUid == request.auth.uid` on creation and initial `status == "menunggu_verifikasi"`. Once `status` reaches `'diterima'` or `'tidak_diterima'`, the applicant cannot alter it; only an Admin can override.
4. **Academic Record Integrity**: Only verified Admins or Teachers (`role == "guru"` in `/users/{uid}`) may create or update `/grades` and `/attendance`. Students (`siswa`) may only read/list records where `resource.data.studentUid == request.auth.uid`.
5. **Temporal Integrity & Strict Schema**: Every write enforces `createdAt == request.time` on creation, `updatedAt == request.time` on creation/update, strict key allowlists (`hasAll`/`hasOnly` on create, `affectedKeys().hasOnly()` on update), bounded string sizes, and valid regex ID checks (`isValidId`).
6. **PTSP Ticket Ownership & Terminal Locking**: Every `/ptsp_requests/{requestId}` document enforces `requesterUid == request.auth.uid`, initial `status == "diajukan"`, no `staffNotes` on creation, and PII protection (`get`/`list` strictly limited to owner or verified Admin). Once status progresses beyond `"diajukan"`, only a verified Admin can update status or notes.
7. **SKM Survey & PTSP Contact Integrity**: Only verified Admins can write `/site_settings/{settingId}` public PTSP contact settings. Public satisfaction surveys (`/ptsp_surveys/{surveyId}`) enforce `respondentUid == request.auth.uid`, immutable ratings (1–5), and owner/admin-only read access to prevent blanket respondent scraping.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Self-Privilege Escalation on User Create**: Unprivileged user writes `/users/attackerUid` with `{ role: "admin" }`. Expected: `PERMISSION_DENIED`.
2. **Role Tampering on User Update**: Existing `calon_siswa` updates `/users/myUid` modifying `role` to `"guru"`. Expected: `PERMISSION_DENIED`.
3. **Unverified Email Spoofing**: Attacker with `email: "mtsn3butontengahmawasangka@gmail.com"` and `email_verified: false` reads `/ppdb_applications`. Expected: `PERMISSION_DENIED`.
4. **Cross-User PII Read**: Authenticated user `uidA` reads `/users/uidB/private/info` or `/ppdb_applications/appOfUidB` or `/ptsp_requests/ptspOfUidB`. Expected: `PERMISSION_DENIED`.
5. **Blanket List Query Scraping**: Authenticated non-admin user runs `getDocs(collection(db, "ppdb_applications"))` or `getDocs(collection(db, "ptsp_requests"))` without filtering by owner UID. Expected: `PERMISSION_DENIED`.
6. **PPDB Status Shortcutting**: Applicant creates `/ppdb_applications/app1` with `status: "diterima"` directly. Expected: `PERMISSION_DENIED`.
7. **Terminal State Mutation**: Applicant updates `/ppdb_applications/app1` after `existing().status == "diterima"` or requester updates `/ptsp_requests/ptsp1` after `existing().status == "diproses"`. Expected: `PERMISSION_DENIED`.
8. **Shadow Field Injection**: Applicant creates `/ppdb_applications/app1` adding undeclared `isVerified: true` ghost key. Expected: `PERMISSION_DENIED`.
9. **Timestamp Forgery**: User creates `/ppdb_applications/app1` with backdated `createdAt` not equal to `request.time`. Expected: `PERMISSION_DENIED`.
10. **Path ID Poisoning**: User writes `/ppdb_applications/invalid..id$$$12345...` exceeding 128 chars or containing invalid symbols. Expected: `PERMISSION_DENIED`.
11. **Student Grade Forgery**: Student (`role: "siswa"`) attempts to create or update `/grades/g1` to set `finalScore: 100`. Expected: `PERMISSION_DENIED`.
12. **Teacher Impersonation**: Non-teacher user attempts to write `/attendance/att1` with `recordedByUid: request.auth.uid`. Expected: `PERMISSION_DENIED`.
13. **PTSP Status Shortcutting**: Non-admin user creates `/ptsp_requests/req1` with `status: "siap_diambil"` or `staffNotes: "Disetujui"`. Expected: `PERMISSION_DENIED`.
14. **Unauthorized Site Settings Tampering**: Non-admin user attempts to overwrite `/site_settings/ptsp` to redirect the official WhatsApp number. Expected: `PERMISSION_DENIED`.
15. **Blanket SKM Survey Scraping**: Non-admin user attempts `getDocs(collection(db, "ptsp_surveys"))` without `where('respondentUid', '==', uid)`. Expected: `PERMISSION_DENIED`.
