import { Timestamp } from 'firebase/firestore';

export type UserRole = 'calon_siswa' | 'siswa' | 'guru' | 'admin';

export type AnnouncementCategory = 'Akademik' | 'PPDB' | 'Prestasi' | 'Kegiatan';

export type GradeLevel = 'Kelas VII' | 'Kelas VIII' | 'Kelas IX';

export type MajorType =
  | 'Umum'
  | 'Pendidikan Agama Islam'
  | 'Sains & Riset (KSM)'
  | 'Tahfidz & Bahasa';

export type PpdbTrack = 'Zonasi' | 'Prestasi Akademik' | 'Afirmasi' | 'Mandiri';

export type PpdbMajorChoice =
  | 'Program Reguler'
  | 'Program Tahfidz'
  | 'Program Sains & Riset (KSM)';

export type PpdbStatus =
  | 'menunggu_verifikasi'
  | 'terverifikasi'
  | 'diterima'
  | 'cadangan'
  | 'tidak_diterima';

export type DayOfWeek = 'Senin' | 'Selasa' | 'Rabu' | 'Kamis' | 'Jumat' | 'Sabtu';

export type SemesterOption = 'Ganjil 2026/2027' | 'Genap 2026/2027';

export type AttendanceStatus = 'Hadir' | 'Izin' | 'Sakit' | 'Alpha';

export type PredicateGrade = 'A' | 'B' | 'C' | 'D';

export type PtspRequesterRole =
  | 'Siswa'
  | 'Orang Tua / Wali'
  | 'Alumni'
  | 'Guru / Pegawai'
  | 'Masyarakat Umum';

export type PtspServiceType =
  | 'Surat Keterangan Aktif Siswa'
  | 'Legalisir Ijazah / Rapor'
  | 'Mutasi / Pindah Sekolah'
  | 'Surat Keterangan Berkelakuan Baik'
  | 'Pengambilan Ijazah / SKL'
  | 'Layanan Informasi & Pengaduan';

export type PtspDeliveryMethod =
  | 'Ambil di Loket PTSP Madrasah'
  | 'Kirim Digital via WhatsApp Resmi';

export type PtspStatus = 'diajukan' | 'diproses' | 'siap_diambil' | 'selesai' | 'ditolak';

export interface UserProfile {
  uid: string;
  displayName: string;
  role: UserRole;
  nisn?: string;
  kelas?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface UserPrivateInfo {
  uid: string;
  email: string;
  phone?: string;
  address?: string;
  updatedAt?: Timestamp;
}

export interface Announcement {
  id: string;
  title: string;
  category: AnnouncementCategory;
  summary: string;
  content: string;
  publishedDate: string;
  isPinned: boolean;
  authorId: string;
  authorName: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Course {
  id: string;
  code: string;
  name: string;
  gradeLevel: GradeLevel;
  major: MajorType;
  teacherName: string;
  teacherUid?: string;
  dayOfWeek: DayOfWeek;
  timeSlot: string;
  room: string;
  credits: number;
  semester: SemesterOption;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface PpdbApplication {
  id: string;
  applicantUid: string;
  registrationNumber: string;
  fullName: string;
  nisn: string;
  nik: string;
  birthPlace: string;
  birthDate: string;
  gender: 'Laki-laki' | 'Perempuan';
  religion: 'Islam' | 'Kristen' | 'Katolik' | 'Hindu' | 'Buddha' | 'Konghucu';
  previousSchool: string;
  track: PpdbTrack;
  majorChoice: PpdbMajorChoice;
  parentName: string;
  parentPhone: string;
  address: string;
  averageReportScore: number;
  status: PpdbStatus;
  reviewerNotes?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface StudentRecord {
  studentUid: string;
  nisn: string;
  nis: string;
  fullName: string;
  gradeLevel: GradeLevel;
  className: string;
  major: MajorType;
  homeroomTeacher: string;
  academicYear: string;
  status: 'Aktif' | 'Cuti' | 'Lulus';
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface GradeRecord {
  id: string;
  studentUid: string;
  studentName: string;
  nisn: string;
  courseCode: string;
  courseName: string;
  semester: SemesterOption;
  tugasScore: number;
  utsScore: number;
  uasScore: number;
  finalScore: number;
  predicate: PredicateGrade;
  teacherUid: string;
  teacherName: string;
  remarks?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface AttendanceRecord {
  id: string;
  studentUid: string;
  studentName: string;
  className: string;
  courseCode: string;
  courseName: string;
  date: string;
  status: AttendanceStatus;
  note?: string;
  recordedByUid: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface PtspRequest {
  id: string;
  requesterUid: string;
  ticketNumber: string;
  requesterName: string;
  requesterRole: PtspRequesterRole;
  phone: string;
  studentName?: string;
  nisnOrNip?: string;
  serviceType: PtspServiceType;
  purpose: string;
  deliveryMethod: PtspDeliveryMethod;
  status: PtspStatus;
  staffNotes?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface PtspContactSetting {
  officeLocation: string;
  serviceHours: string;
  officePhone?: string;
  whatsappNumber?: string;
  email: string;
  updatedAt?: Timestamp;
}

export type PtspSurveyServiceType = PtspServiceType | 'Layanan Umum PTSP';

export interface PtspSurvey {
  id: string;
  respondentUid: string;
  respondentName: string;
  respondentRole: PtspRequesterRole;
  serviceType: PtspSurveyServiceType;
  speedRating: number;
  clarityRating: number;
  attitudeRating: number;
  overallRating: number;
  comment?: string;
  createdAt?: Timestamp;
}

export const DEFAULT_PTSP_CONTACT: Omit<PtspContactSetting, 'updatedAt'> = {
  officeLocation: 'Kec. Mawasangka, Kab. Buton Tengah, Sulawesi Tenggara',
  serviceHours: 'Senin – Sabtu, 07:30 – 14:00 WITA',
  officePhone: '',
  whatsappNumber: '',
  email: 'mtsn3butontengahmawasangka@gmail.com',
};

export function normalizeWhatsAppDigits(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) {
    return `62${digits.slice(1)}`;
  }
  return digits;
}

const INDONESIAN_MONTHS = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export function getTodayLocalIsoDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatIndonesianDate(isoDate?: string | null): string {
  if (!isoDate) return '';
  const match = /^([0-9]{4})-([0-9]{2})-([0-9]{2})$/.exec(isoDate.trim());
  if (!match) return isoDate;
  const year = match[1];
  const monthIndex = Number(match[2]) - 1;
  const day = Number(match[3]);
  const monthName = INDONESIAN_MONTHS[monthIndex];
  if (!monthName || Number.isNaN(day)) return isoDate;
  return `${day} ${monthName} ${year}`;
}

export const BOOTSTRAPPED_ADMIN_EMAIL = 'mtsn3butontengahmawasangka@gmail.com';

// Verbatim constraints synchronized with firebase-blueprint.json
export const BLUEPRINT_LIMITS = {
  idPattern: /^[a-zA-Z0-9_-]+$/,
  nisnPattern: /^[0-9]{10}$/,
  nikPattern: /^[0-9]{16}$/,
  datePattern: /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/,
  phonePattern: /^[0-9+\-\s]{8,20}$/,
  courseCodePattern: /^[A-Z0-9-]+$/,
  nisPattern: /^[0-9A-Z-]+$/,
  academicYearPattern: /^[0-9]{4}\/[0-9]{4}$/,
  registrationNumberPattern: /^PPDB-[0-9]{4}-[A-Z0-9]+$/,
  ptspTicketPattern: /^PTSP-[0-9]{4}-[A-Z0-9]+$/,
  nisnOrNipPattern: /^[0-9]{0,20}$/,
  fullName: { min: 3, max: 120 },
  displayName: { min: 2, max: 100 },
  address: { min: 10, max: 300 },
  previousSchool: { min: 3, max: 140 },
  birthPlace: { min: 2, max: 80 },
  reviewerNotes: { max: 500 },
  announcementTitle: { min: 5, max: 160 },
  announcementSummary: { min: 10, max: 320 },
  announcementContent: { min: 10, max: 4000 },
  courseName: { min: 2, max: 120 },
  room: { min: 2, max: 40 },
  timeSlot: { min: 5, max: 30 },
  remarks: { max: 300 },
  attendanceNote: { max: 240 },
  ptspPurpose: { min: 10, max: 600 },
  staffNotes: { max: 500 },
} as const;

export function computePredicate(finalScore: number): PredicateGrade {
  if (finalScore >= 85) return 'A';
  if (finalScore >= 75) return 'B';
  if (finalScore >= 65) return 'C';
  return 'D';
}

export function computeFinalScore(tugas: number, uts: number, uas: number): number {
  return Math.round((tugas * 0.3 + uts * 0.3 + uas * 0.4) * 10) / 10;
}

export function formatPpdbStatusLabel(status: PpdbStatus): string {
  switch (status) {
    case 'menunggu_verifikasi':
      return 'Menunggu Verifikasi';
    case 'terverifikasi':
      return 'Berkas Terverifikasi';
    case 'diterima':
      return 'Diterima';
    case 'cadangan':
      return 'Cadangan';
    case 'tidak_diterima':
      return 'Tidak Diterima';
  }
}

export function formatRoleLabel(role: UserRole): string {
  switch (role) {
    case 'admin':
      return 'Administrator Akademik';
    case 'guru':
      return 'Pendidik / Guru';
    case 'siswa':
      return 'Peserta Didik Aktif';
    case 'calon_siswa':
      return 'Calon Siswa (PPDB)';
  }
}

export function validatePpdbForm(input: {
  fullName: string;
  nisn: string;
  nik: string;
  birthPlace: string;
  birthDate: string;
  previousSchool: string;
  parentName: string;
  parentPhone: string;
  address: string;
  averageReportScore: number;
}): string | null {
  const name = input.fullName.trim();
  if (name.length < BLUEPRINT_LIMITS.fullName.min || name.length > BLUEPRINT_LIMITS.fullName.max) {
    return 'Nama lengkap wajib diisi antara 3 hingga 120 karakter.';
  }
  if (!BLUEPRINT_LIMITS.nisnPattern.test(input.nisn.trim())) {
    return 'NISN wajib terdiri dari tepat 10 digit angka.';
  }
  if (!BLUEPRINT_LIMITS.nikPattern.test(input.nik.trim())) {
    return 'NIK wajib terdiri dari tepat 16 digit angka.';
  }
  if (input.birthPlace.trim().length < BLUEPRINT_LIMITS.birthPlace.min || input.birthPlace.trim().length > BLUEPRINT_LIMITS.birthPlace.max) {
    return 'Tempat lahir wajib diisi (2–80 karakter).';
  }
  if (!BLUEPRINT_LIMITS.datePattern.test(input.birthDate.trim())) {
    return 'Tanggal lahir harus berformat YYYY-MM-DD.';
  }
  if (input.previousSchool.trim().length < BLUEPRINT_LIMITS.previousSchool.min || input.previousSchool.trim().length > BLUEPRINT_LIMITS.previousSchool.max) {
    return 'Nama sekolah asal wajib diisi (3–140 karakter).';
  }
  if (input.parentName.trim().length < BLUEPRINT_LIMITS.fullName.min || input.parentName.trim().length > BLUEPRINT_LIMITS.fullName.max) {
    return 'Nama orang tua atau wali wajib diisi (3–120 karakter).';
  }
  if (!BLUEPRINT_LIMITS.phonePattern.test(input.parentPhone.trim())) {
    return 'Nomor telepon orang tua/wali minimal 8 digit dan hanya boleh berisi angka, +, -, atau spasi.';
  }
  if (input.address.trim().length < BLUEPRINT_LIMITS.address.min || input.address.trim().length > BLUEPRINT_LIMITS.address.max) {
    return 'Alamat domisili wajib diisi lengkap (10–300 karakter).';
  }
  if (Number.isNaN(input.averageReportScore) || input.averageReportScore < 0 || input.averageReportScore > 100) {
    return 'Rata-rata nilai rapor harus berada pada rentang 0 sampai 100.';
  }
  return null;
}

export function formatPtspStatusLabel(status: PtspStatus): string {
  switch (status) {
    case 'diajukan':
      return 'Menunggu Verifikasi Petugas';
    case 'diproses':
      return 'Sedang Diproses';
    case 'siap_diambil':
      return 'Siap Diambil / Dikirim';
    case 'selesai':
      return 'Selesai';
    case 'ditolak':
      return 'Perlu Perbaikan / Ditolak';
  }
}

export function validatePtspForm(input: {
  requesterName: string;
  phone: string;
  studentName: string;
  nisnOrNip: string;
  purpose: string;
}): string | null {
  const name = input.requesterName.trim();
  if (name.length < BLUEPRINT_LIMITS.fullName.min || name.length > BLUEPRINT_LIMITS.fullName.max) {
    return 'Nama lengkap pemohon wajib diisi antara 3 hingga 120 karakter.';
  }
  if (!BLUEPRINT_LIMITS.phonePattern.test(input.phone.trim())) {
    return 'Nomor telepon / WhatsApp wajib terdiri dari 8–20 karakter angka (+, -, spasi diperbolehkan).';
  }
  if (input.studentName.trim().length > BLUEPRINT_LIMITS.fullName.max) {
    return 'Nama siswa terkait maksimal 120 karakter.';
  }
  if (input.nisnOrNip.trim().length > 0 && !BLUEPRINT_LIMITS.nisnOrNipPattern.test(input.nisnOrNip.trim())) {
    return 'NISN / NIP hanya boleh berisi angka maksimal 20 digit.';
  }
  const purpose = input.purpose.trim();
  if (purpose.length < BLUEPRINT_LIMITS.ptspPurpose.min || purpose.length > BLUEPRINT_LIMITS.ptspPurpose.max) {
    return 'Uraian keperluan layanan wajib diisi antara 10 hingga 600 karakter.';
  }
  return null;
}
