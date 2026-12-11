import React, { useEffect, useState } from 'react';
import {
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  CheckCircle2,
  Plus,
  Star,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  Announcement,
  AnnouncementCategory,
  BLUEPRINT_LIMITS,
  Course,
  DayOfWeek,
  DEFAULT_PTSP_CONTACT,
  formatIndonesianDate,
  formatPpdbStatusLabel,
  formatPtspStatusLabel,
  formatRoleLabel,
  getTodayLocalIsoDate,
  GradeLevel,
  MajorType,
  PpdbApplication,
  PpdbStatus,
  PtspContactSetting,
  PtspRequest,
  PtspStatus,
  PtspSurvey,
  SemesterOption,
  StudentRecord,
  UserProfile,
  UserRole,
} from '../types/academic';

interface PpdbAdminPanelProps {
  applications: PpdbApplication[];
  onRefresh: () => Promise<void>;
}

export function PpdbAdminPanel({ applications, onRefresh }: PpdbAdminPanelProps) {
  const [statusFilter, setStatusFilter] = useState<'Semua' | PpdbStatus>('Semua');
  const [selectedApp, setSelectedApp] = useState<PpdbApplication | null>(null);
  const [nextStatus, setNextStatus] = useState<PpdbStatus>('terverifikasi');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const filtered = applications.filter(
    (app) => statusFilter === 'Semua' || app.status === statusFilter
  );

  const openReview = (app: PpdbApplication) => {
    setSelectedApp(app);
    setNextStatus(app.status);
    setNotes(app.reviewerNotes || '');
    setFeedback(null);
  };

  const handleSaveReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedApp) return;
    setSaving(true);
    setFeedback(null);
    const path = `ppdb_applications/${selectedApp.id}`;
    try {
      await updateDoc(doc(db, 'ppdb_applications', selectedApp.id), {
        status: nextStatus,
        reviewerNotes: notes.trim().slice(0, BLUEPRINT_LIMITS.reviewerNotes.max),
        majorChoice: selectedApp.majorChoice,
        track: selectedApp.track,
        updatedAt: serverTimestamp(),
      });
      setFeedback(`Status ${selectedApp.registrationNumber} diperbarui ke "${formatPpdbStatusLabel(nextStatus)}".`);
      await onRefresh();
      setSelectedApp(null);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    } finally {
      setSaving(false);
    }
  };

  const handleEnrollAsStudent = async (app: PpdbApplication) => {
    setSaving(true);
    setFeedback(null);
    try {
      const nis = `2026${app.nisn.slice(-4)}`;
      const assignedClass =
        app.majorChoice === 'Program Tahfidz'
          ? 'VII-Tahfidz'
          : app.majorChoice === 'Program Sains & Riset (KSM)'
          ? 'VII-KSM'
          : 'VII-A';
      const assignedMajor: MajorType =
        app.majorChoice === 'Program Tahfidz'
          ? 'Tahfidz & Bahasa'
          : app.majorChoice === 'Program Sains & Riset (KSM)'
          ? 'Sains & Riset (KSM)'
          : 'Umum';

      await setDoc(doc(db, 'student_records', app.applicantUid), {
        studentUid: app.applicantUid,
        nisn: app.nisn,
        nis,
        fullName: app.fullName,
        gradeLevel: 'Kelas VII',
        className: assignedClass,
        major: assignedMajor,
        homeroomTeacher: 'Dra. Siti Aminah, M.Pd.',
        academicYear: '2026/2027',
        status: 'Aktif',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'users', app.applicantUid), {
        role: 'siswa',
        nisn: app.nisn,
        kelas: assignedClass,
        updatedAt: serverTimestamp(),
      });
      if (app.status !== 'diterima') {
        await updateDoc(doc(db, 'ppdb_applications', app.id), {
          status: 'diterima',
          reviewerNotes: 'Diterima dan diaktifkan ke data induk SIAKAD.',
          majorChoice: app.majorChoice,
          track: app.track,
          updatedAt: serverTimestamp(),
        });
      }
      setFeedback(`${app.fullName} resmi diaktifkan sebagai Siswa SIAKAD (NIS ${nis}).`);
      await onRefresh();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `student_records/${app.applicantUid}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-stone-900">
            Verifikasi &amp; Seleksi PPDB Daring
          </h2>
          <p className="text-xs text-stone-500 mt-1">
            Periksa berkas calon peserta didik, tetapkan kelulusan, dan aktivasi akun ke SIAKAD.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-stone-100 rounded-lg overflow-x-auto">
          {(
            ['Semua', 'menunggu_verifikasi', 'terverifikasi', 'diterima', 'tidak_diterima'] as const
          ).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                statusFilter === st ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600'
              }`}
            >
              {st === 'Semua' ? 'Semua' : formatPpdbStatusLabel(st)}
            </button>
          ))}
        </div>
      </div>

      {feedback && (
        <div className="p-4 rounded-lg border border-[#14532D]/30 bg-[#14532D]/5 text-xs text-[#14532D] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="bg-white border border-stone-200 rounded-xl p-10 text-center">
          <p className="text-sm font-medium text-stone-800">
            Belum ada data pendaftar pada filter ini
          </p>
        </div>
      ) : (
        <div className="bg-white border border-stone-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-stone-200 bg-[#FAF9F6] text-xs font-semibold text-stone-600">
                  <th className="py-3 px-4">No. Registrasi</th>
                  <th className="py-3 px-4">Calon Siswa</th>
                  <th className="py-3 px-4">Sekolah Asal</th>
                  <th className="py-3 px-4">Jalur &amp; Peminatan</th>
                  <th className="py-3 px-4 text-right">Rapor</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-sm">
                {filtered.map((app) => (
                  <tr key={app.id} className="hover:bg-stone-50/70">
                    <td className="py-3 px-4 font-mono text-xs text-[#1E3A8A] tabular-nums whitespace-nowrap">
                      {app.registrationNumber}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-stone-900">{app.fullName}</p>
                      <p className="text-xs font-mono text-stone-500 tabular-nums">
                        NISN {app.nisn}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-xs text-stone-700">{app.previousSchool}</td>
                    <td className="py-3 px-4 text-xs text-stone-700 whitespace-nowrap">
                      {app.track} · {app.majorChoice}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs font-semibold text-stone-900 tabular-nums">
                      {app.averageReportScore.toFixed(1)}
                    </td>
                    <td className="py-3 px-4 text-xs font-medium text-stone-800 whitespace-nowrap">
                      {formatPpdbStatusLabel(app.status)}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                      <button
                        type="button"
                        onClick={() => openReview(app)}
                        className="px-3 py-1.5 text-xs font-semibold border border-stone-200 rounded-md hover:border-[#1E3A8A] text-stone-800 cursor-pointer"
                      >
                        Verifikasi
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => void handleEnrollAsStudent(app)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-[#1E3A8A] text-white rounded-md hover:bg-[#172D6E] cursor-pointer"
                      >
                        <UserCheck className="w-3.5 h-3.5" />
                        Aktifkan Siswa
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {selectedApp && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-stone-900/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleSaveReview}
            className="bg-white border border-stone-200 rounded-xl max-w-lg w-full p-6 space-y-4"
          >
            <div className="pb-3 border-b border-stone-200">
              <p className="font-mono text-xs text-[#1E3A8A] tabular-nums">
                {selectedApp.registrationNumber}
              </p>
              <h3 className="font-serif text-xl font-semibold text-stone-900">
                Verifikasi Berkas: {selectedApp.fullName}
              </h3>
            </div>

            <div className="text-xs text-stone-600 space-y-1 bg-[#FAF9F6] p-3.5 rounded-lg border border-stone-200">
              <p>NIK: <span className="font-mono tabular-nums">{selectedApp.nik}</span> · TTL: {selectedApp.birthPlace}, {selectedApp.birthDate}</p>
              <p>Wali: {selectedApp.parentName} ({selectedApp.parentPhone})</p>
              <p>Alamat: {selectedApp.address}</p>
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Keputusan Status Seleksi
              </label>
              <select
                value={nextStatus}
                onChange={(e) => setNextStatus(e.target.value as PpdbStatus)}
                className="w-full px-3 py-2 text-sm bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
              >
                <option value="menunggu_verifikasi">Menunggu Verifikasi</option>
                <option value="terverifikasi">Berkas Terverifikasi</option>
                <option value="diterima">Diterima</option>
                <option value="cadangan">Cadangan</option>
                <option value="tidak_diterima">Tidak Diterima</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Catatan Panitia (Opsional)
              </label>
              <textarea
                rows={3}
                maxLength={500}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Contoh: Berkas SKL dan rapor lengkap, silakan lanjutkan daftar ulang."
                className="w-full px-3 py-2 text-sm border border-stone-200 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSelectedApp(null)}
                className="px-4 py-2 text-xs font-semibold border border-stone-200 rounded-lg text-stone-700 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 text-xs font-semibold bg-[#1E3A8A] text-white rounded-lg hover:bg-[#172D6E] cursor-pointer"
              >
                {saving ? 'Menyimpan...' : 'Simpan Keputusan'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

interface DirectoryAdminPanelProps {
  users: UserProfile[];
  students: StudentRecord[];
  announcements: Announcement[];
  courses: Course[];
  currentUid: string;
  currentUserName: string;
  onRefresh: () => Promise<void>;
}

export function DirectoryAdminPanel({
  users,
  students,
  announcements,
  courses,
  currentUid,
  currentUserName,
  onRefresh,
}: DirectoryAdminPanelProps) {
  const [subTab, setSubTab] = useState<'pengumuman' | 'kurikulum' | 'peran'>('pengumuman');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Announcement form state
  const [annTitle, setAnnTitle] = useState('');
  const [annCat, setAnnCat] = useState<AnnouncementCategory>('Akademik');
  const [annDate, setAnnDate] = useState(getTodayLocalIsoDate());
  const [annSummary, setAnnSummary] = useState('');
  const [annContent, setAnnContent] = useState('');
  const [annPinned, setAnnPinned] = useState(false);

  // Course form state
  const [courseCode, setCourseCode] = useState('');
  const [courseName, setCourseName] = useState('');
  const [courseGrade, setCourseGrade] = useState<GradeLevel>('Kelas VII');
  const [courseMajor, setCourseMajor] = useState<MajorType>('Umum');
  const [courseTeacher, setCourseTeacher] = useState('');
  const [courseDay, setCourseDay] = useState<DayOfWeek>('Senin');
  const [courseTime, setCourseTime] = useState('07:30 - 09:00');
  const [courseRoom, setCourseRoom] = useState('R. 101');
  const [courseCredits, setCourseCredits] = useState('3');
  const [courseSemester, setCourseSemester] = useState<SemesterOption>('Ganjil 2026/2027');

  const handlePublishAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (annTitle.trim().length < 5 || annSummary.trim().length < 10 || annContent.trim().length < 10) {
      setFeedback('Judul minimal 5 karakter, ringkasan & isi minimal 10 karakter.');
      return;
    }
    const cleanDate = annDate.trim() || getTodayLocalIsoDate();
    if (!BLUEPRINT_LIMITS.datePattern.test(cleanDate)) {
      setFeedback('Format tanggal informasi harus YYYY-MM-DD.');
      return;
    }
    setSaving(true);
    setFeedback(null);
    const id = `ann_${Date.now()}`;
    try {
      await setDoc(doc(db, 'announcements', id), {
        title: annTitle.trim().slice(0, BLUEPRINT_LIMITS.announcementTitle.max),
        category: annCat,
        summary: annSummary.trim().slice(0, BLUEPRINT_LIMITS.announcementSummary.max),
        content: annContent.trim().slice(0, BLUEPRINT_LIMITS.announcementContent.max),
        publishedDate: cleanDate,
        isPinned: annPinned,
        authorId: currentUid,
        authorName: currentUserName.slice(0, 100),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setAnnTitle('');
      setAnnDate(getTodayLocalIsoDate());
      setAnnSummary('');
      setAnnContent('');
      setAnnPinned(false);
      setFeedback(
        `Pengumuman resmi tertanggal ${formatIndonesianDate(cleanDate)} berhasil dipublikasikan ke Beranda.`
      );
      await onRefresh();
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `announcements/${id}`);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAnnouncement = async (id: string) => {
    setSaving(true);
    try {
      await deleteDoc(doc(db, 'announcements', id));
      await onRefresh();
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `announcements/${id}`);
    } finally {
      setSaving(false);
    }
  };

  const handleAddCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = courseCode.trim().toUpperCase();
    if (!BLUEPRINT_LIMITS.courseCodePattern.test(cleanCode)) {
      setFeedback('Kode mata pelajaran hanya boleh huruf kapital, angka, dan tanda hubung (mis. MAT-X01).');
      return;
    }
    setSaving(true);
    setFeedback(null);
    const id = `crs_${cleanCode}_${Date.now()}`;
    try {
      await setDoc(doc(db, 'courses', id), {
        code: cleanCode,
        name: courseName.trim().slice(0, BLUEPRINT_LIMITS.courseName.max),
        gradeLevel: courseGrade,
        major: courseMajor,
        teacherName: courseTeacher.trim().slice(0, 100),
        dayOfWeek: courseDay,
        timeSlot: courseTime.trim().slice(0, BLUEPRINT_LIMITS.timeSlot.max),
        room: courseRoom.trim().slice(0, BLUEPRINT_LIMITS.room.max),
        credits: Math.min(10, Math.max(1, Number(courseCredits) || 2)),
        semester: courseSemester,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setCourseCode('');
      setCourseName('');
      setCourseTeacher('');
      setFeedback(`Mata pelajaran ${cleanCode} berhasil ditambahkan ke kurikulum.`);
      await onRefresh();
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `courses/${id}`);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCourse = async (id: string) => {
    setSaving(true);
    try {
      await deleteDoc(doc(db, 'courses', id));
      await onRefresh();
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `courses/${id}`);
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateUserRole = async (targetUser: UserProfile, role: UserRole) => {
    setSaving(true);
    setFeedback(null);
    try {
      await updateDoc(doc(db, 'users', targetUser.uid), {
        displayName: targetUser.displayName,
        role,
        nisn: targetUser.nisn || '',
        kelas: targetUser.kelas || '',
        updatedAt: serverTimestamp(),
      });
      setFeedback(`Peran ${targetUser.displayName} diperbarui menjadi ${formatRoleLabel(role)}.`);
      await onRefresh();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${targetUser.uid}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-stone-900">
            Tata Usaha: Pengumuman, Kurikulum &amp; Hak Akses
          </h2>
          <p className="text-xs text-stone-500 mt-1">
            Kelola informasi publik sekolah, jadwal mata pelajaran, serta peran pengguna SIAKAD.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-stone-100 rounded-lg">
          {(
            [
              { id: 'pengumuman', label: 'Pengumuman' },
              { id: 'kurikulum', label: 'Mata Pelajaran' },
              { id: 'peran', label: 'Akun & Siswa' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                subTab === t.id ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {feedback && (
        <div className="p-3.5 rounded-lg border border-[#1E3A8A]/25 bg-[#1E3A8A]/5 text-xs text-[#1E3A8A]">
          {feedback}
        </div>
      )}

      {subTab === 'pengumuman' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handlePublishAnnouncement}
            className="lg:col-span-5 bg-white border border-stone-200 rounded-xl p-5 space-y-3.5"
          >
            <h3 className="text-sm font-semibold text-stone-900">Terbitkan Pengumuman Baru</h3>
            <input
              type="text"
              required
              minLength={5}
              maxLength={160}
              value={annTitle}
              onChange={(e) => setAnnTitle(e.target.value)}
              placeholder="Judul pengumuman resmi"
              className="w-full px-3 py-2 text-sm border border-stone-200 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-stone-600 mb-1">Kategori</label>
                <select
                  value={annCat}
                  onChange={(e) => setAnnCat(e.target.value as AnnouncementCategory)}
                  className="w-full px-3 py-2 text-sm bg-white border border-stone-200 rounded-lg"
                >
                  <option value="Akademik">Akademik</option>
                  <option value="PPDB">PPDB</option>
                  <option value="Prestasi">Prestasi</option>
                  <option value="Kegiatan">Kegiatan</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-stone-600 mb-1">Tanggal Informasi</label>
                <input
                  type="date"
                  required
                  value={annDate}
                  onChange={(e) => setAnnDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
                />
              </div>
            </div>
            <textarea
              required
              rows={2}
              minLength={10}
              maxLength={320}
              value={annSummary}
              onChange={(e) => setAnnSummary(e.target.value)}
              placeholder="Ringkasan singkat (1–2 kalimat)"
              className="w-full px-3 py-2 text-sm border border-stone-200 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
            />
            <textarea
              required
              rows={4}
              minLength={10}
              maxLength={4000}
              value={annContent}
              onChange={(e) => setAnnContent(e.target.value)}
              placeholder="Isi pengumuman lengkap..."
              className="w-full px-3 py-2 text-sm border border-stone-200 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
            />
            <label className="flex items-center gap-2 text-xs text-stone-700 cursor-pointer">
              <input
                type="checkbox"
                checked={annPinned}
                onChange={(e) => setAnnPinned(e.target.checked)}
                className="rounded border-stone-300"
              />
              Sematkan di urutan teratas
            </label>
            <button
              type="submit"
              disabled={saving}
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold bg-[#1E3A8A] text-white rounded-lg hover:bg-[#172D6E] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Publikasikan
            </button>
          </form>

          <div className="lg:col-span-7 bg-white border border-stone-200 rounded-xl divide-y divide-stone-100">
            {announcements.length === 0 ? (
              <p className="p-8 text-center text-xs text-stone-500">
                Belum ada pengumuman tersimpan.
              </p>
            ) : (
              announcements.map((item) => (
                <div key={item.id} className="p-4 flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs text-stone-500 tabular-nums">
                      {item.category} · {formatIndonesianDate(item.publishedDate)}
                    </p>
                    <p className="text-sm font-semibold text-stone-900 mt-0.5">{item.title}</p>
                    <p className="text-xs text-stone-600 mt-1 line-clamp-2">{item.summary}</p>
                  </div>
                  <button
                    type="button"
                    aria-label="Hapus pengumuman"
                    disabled={saving}
                    onClick={() => void handleDeleteAnnouncement(item.id)}
                    className="p-2 text-stone-400 hover:text-[#B91C1C] cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {subTab === 'kurikulum' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleAddCourse}
            className="lg:col-span-5 bg-white border border-stone-200 rounded-xl p-5 space-y-3"
          >
            <h3 className="text-sm font-semibold text-stone-900">Tambah Mata Pelajaran</h3>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={courseCode}
                onChange={(e) => setCourseCode(e.target.value.toUpperCase())}
                placeholder="Kode (FIQ-701)"
                className="px-3 py-2 text-sm font-mono border border-stone-200 rounded-lg"
              />
              <input
                type="number"
                min={1}
                max={10}
                required
                value={courseCredits}
                onChange={(e) => setCourseCredits(e.target.value)}
                placeholder="JP"
                className="px-3 py-2 text-sm font-mono border border-stone-200 rounded-lg"
              />
            </div>
            <input
              type="text"
              required
              value={courseName}
              onChange={(e) => setCourseName(e.target.value)}
              placeholder="Nama Mata Pelajaran"
              className="w-full px-3 py-2 text-sm border border-stone-200 rounded-lg"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={courseGrade}
                onChange={(e) => setCourseGrade(e.target.value as GradeLevel)}
                className="px-3 py-2 text-sm bg-white border border-stone-200 rounded-lg"
              >
                <option value="Kelas VII">Kelas VII</option>
                <option value="Kelas VIII">Kelas VIII</option>
                <option value="Kelas IX">Kelas IX</option>
              </select>
              <select
                value={courseMajor}
                onChange={(e) => setCourseMajor(e.target.value as MajorType)}
                className="px-3 py-2 text-sm bg-white border border-stone-200 rounded-lg"
              >
                <option value="Umum">Umum</option>
                <option value="Pendidikan Agama Islam">Pendidikan Agama Islam</option>
                <option value="Sains & Riset (KSM)">Sains &amp; Riset (KSM)</option>
                <option value="Tahfidz & Bahasa">Tahfidz &amp; Bahasa</option>
              </select>
            </div>
            <input
              type="text"
              required
              value={courseTeacher}
              onChange={(e) => setCourseTeacher(e.target.value)}
              placeholder="Nama Guru Pengampu"
              className="w-full px-3 py-2 text-sm border border-stone-200 rounded-lg"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={courseDay}
                onChange={(e) => setCourseDay(e.target.value as DayOfWeek)}
                className="px-3 py-2 text-sm bg-white border border-stone-200 rounded-lg"
              >
                <option value="Senin">Senin</option>
                <option value="Selasa">Selasa</option>
                <option value="Rabu">Rabu</option>
                <option value="Kamis">Kamis</option>
                <option value="Jumat">Jumat</option>
                <option value="Sabtu">Sabtu</option>
              </select>
              <input
                type="text"
                required
                value={courseTime}
                onChange={(e) => setCourseTime(e.target.value)}
                placeholder="07:30 - 09:00"
                className="px-3 py-2 text-sm font-mono border border-stone-200 rounded-lg"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={courseRoom}
                onChange={(e) => setCourseRoom(e.target.value)}
                placeholder="Ruang (Lab Fisika)"
                className="px-3 py-2 text-sm border border-stone-200 rounded-lg"
              />
              <select
                value={courseSemester}
                onChange={(e) => setCourseSemester(e.target.value as SemesterOption)}
                className="px-3 py-2 text-sm bg-white border border-stone-200 rounded-lg"
              >
                <option value="Ganjil 2026/2027">Ganjil 2026/2027</option>
                <option value="Genap 2026/2027">Genap 2026/2027</option>
              </select>
            </div>
            <button
              type="submit"
              disabled={saving}
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold bg-[#1E3A8A] text-white rounded-lg hover:bg-[#172D6E] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Simpan Mata Pelajaran
            </button>
          </form>

          <div className="lg:col-span-7 bg-white border border-stone-200 rounded-xl divide-y divide-stone-100">
            {courses.length === 0 ? (
              <p className="p-8 text-center text-xs text-stone-500">
                Belum ada mata pelajaran terdaftar.
              </p>
            ) : (
              courses.map((c) => (
                <div key={c.id} className="p-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-mono font-semibold text-[#1E3A8A] tabular-nums">
                      {c.code} · {c.gradeLevel} · {c.dayOfWeek} {c.timeSlot}
                    </p>
                    <p className="text-sm font-semibold text-stone-900">{c.name}</p>
                    <p className="text-xs text-stone-500">
                      {c.teacherName} · {c.room}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label="Hapus mata pelajaran"
                    disabled={saving}
                    onClick={() => void handleDeleteCourse(c.id)}
                    className="p-2 text-stone-400 hover:text-[#B91C1C] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {subTab === 'peran' && (
        <div className="space-y-6">
          <div className="bg-white border border-stone-200 rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-stone-200 bg-[#FAF9F6]">
              <h3 className="text-sm font-semibold text-stone-900">
                Daftar Akun Pengguna Terdaftar ({users.length})
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-stone-200 text-xs font-semibold text-stone-600">
                    <th className="py-2.5 px-4">Nama Pengguna</th>
                    <th className="py-2.5 px-4">NISN / Kelas</th>
                    <th className="py-2.5 px-4">Peran Saat Ini</th>
                    <th className="py-2.5 px-4 text-right">Ubah Peran</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 text-sm">
                  {users.map((u) => (
                    <tr key={u.uid}>
                      <td className="py-3 px-4 font-medium text-stone-900">{u.displayName}</td>
                      <td className="py-3 px-4 text-xs font-mono text-stone-600 tabular-nums">
                        {u.nisn || '—'} · {u.kelas || '—'}
                      </td>
                      <td className="py-3 px-4 text-xs text-stone-700">
                        {formatRoleLabel(u.role)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <select
                          aria-label={`Ubah peran ${u.displayName}`}
                          value={u.role}
                          disabled={saving}
                          onChange={(e) => void handleUpdateUserRole(u, e.target.value as UserRole)}
                          className="px-2.5 py-1.5 text-xs bg-white border border-stone-200 rounded-md"
                        >
                          <option value="calon_siswa">Calon Siswa</option>
                          <option value="siswa">Siswa</option>
                          <option value="guru">Guru</option>
                          <option value="admin">Admin</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white border border-stone-200 rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-stone-200 bg-[#FAF9F6]">
              <h3 className="text-sm font-semibold text-stone-900">
                Buku Induk Siswa Aktif SIAKAD ({students.length})
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-stone-200 text-xs font-semibold text-stone-600">
                    <th className="py-2.5 px-4">NIS / NISN</th>
                    <th className="py-2.5 px-4">Nama Lengkap</th>
                    <th className="py-2.5 px-4">Kelas &amp; Peminatan</th>
                    <th className="py-2.5 px-4">Wali Kelas</th>
                    <th className="py-2.5 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 text-sm">
                  {students.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-6 px-4 text-center text-xs text-stone-500">
                        Belum ada siswa aktif di buku induk SIAKAD.
                      </td>
                    </tr>
                  ) : (
                    students.map((s) => (
                      <tr key={s.studentUid}>
                        <td className="py-3 px-4 font-mono text-xs text-[#1E3A8A] tabular-nums">
                          {s.nis} / {s.nisn}
                        </td>
                        <td className="py-3 px-4 font-medium text-stone-900">{s.fullName}</td>
                        <td className="py-3 px-4 text-xs text-stone-700">
                          {s.className} · {s.major}
                        </td>
                        <td className="py-3 px-4 text-xs text-stone-600">{s.homeroomTeacher}</td>
                        <td className="py-3 px-4 text-xs font-semibold text-[#14532D]">
                          {s.status}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface PtspAdminPanelProps {
  requests: PtspRequest[];
  surveys: PtspSurvey[];
  contactSetting: Omit<PtspContactSetting, 'updatedAt'>;
  onRefresh: () => Promise<void>;
}

export function PtspAdminPanel({
  requests,
  surveys,
  contactSetting,
  onRefresh,
}: PtspAdminPanelProps) {
  const [subView, setSubView] = useState<'tiket' | 'kontak' | 'skm'>('tiket');
  const [statusFilter, setStatusFilter] = useState<'Semua' | PtspStatus>('Semua');
  const [selectedReq, setSelectedReq] = useState<PtspRequest | null>(null);
  const [nextStatus, setNextStatus] = useState<PtspStatus>('diproses');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Contact setting form state
  const [officeLocation, setOfficeLocation] = useState(contactSetting.officeLocation);
  const [serviceHours, setServiceHours] = useState(contactSetting.serviceHours);
  const [officePhone, setOfficePhone] = useState(contactSetting.officePhone || '');
  const [whatsappNumber, setWhatsappNumber] = useState(contactSetting.whatsappNumber || '');
  const [email, setEmail] = useState(contactSetting.email);
  const [contactError, setContactError] = useState<string | null>(null);

  useEffect(() => {
    setOfficeLocation(contactSetting.officeLocation);
    setServiceHours(contactSetting.serviceHours);
    setOfficePhone(contactSetting.officePhone || '');
    setWhatsappNumber(contactSetting.whatsappNumber || '');
    setEmail(contactSetting.email);
  }, [contactSetting]);

  const filtered = requests.filter(
    (req) => statusFilter === 'Semua' || req.status === statusFilter
  );

  const avgSkmScore =
    surveys.length > 0
      ? (surveys.reduce((sum, s) => sum + s.overallRating, 0) / surveys.length).toFixed(2)
      : '—';

  const openProcess = (req: PtspRequest) => {
    setSelectedReq(req);
    setNextStatus(req.status);
    setNotes(req.staffNotes || '');
    setFeedback(null);
  };

  const handleSaveUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReq) return;
    setSaving(true);
    setFeedback(null);
    const path = `ptsp_requests/${selectedReq.id}`;
    try {
      await updateDoc(doc(db, 'ptsp_requests', selectedReq.id), {
        status: nextStatus,
        staffNotes: notes.trim().slice(0, BLUEPRINT_LIMITS.staffNotes.max),
        updatedAt: serverTimestamp(),
      });
      setFeedback(
        `Tiket ${selectedReq.ticketNumber} diperbarui ke "${formatPtspStatusLabel(nextStatus)}".`
      );
      await onRefresh();
      setSelectedReq(null);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveContact = async (e: React.FormEvent) => {
    e.preventDefault();
    setContactError(null);
    setFeedback(null);

    const loc = officeLocation.trim() || DEFAULT_PTSP_CONTACT.officeLocation;
    const hrs = serviceHours.trim() || DEFAULT_PTSP_CONTACT.serviceHours;
    const mail = email.trim() || DEFAULT_PTSP_CONTACT.email;
    const phoneVal = officePhone.trim();
    const waVal = whatsappNumber.trim();

    if (loc.length < 5 || loc.length > 200) {
      setContactError('Alamat kantor wajib diisi 5–200 karakter.');
      return;
    }
    if (hrs.length < 5 || hrs.length > 120) {
      setContactError('Jam layanan wajib diisi 5–120 karakter.');
      return;
    }
    if (phoneVal && !/^[0-9+\-\s()]{1,24}$/.test(phoneVal)) {
      setContactError('Nomor telepon kantor hanya boleh angka, spasi, +, -, atau tanda kurung.');
      return;
    }
    if (waVal && !/^[0-9+\-\s]{1,20}$/.test(waVal)) {
      setContactError('Nomor WhatsApp hanya boleh angka, spasi, +, atau - (maks. 20 karakter).');
      return;
    }
    if (mail.length < 5 || mail.length > 120 || !mail.includes('@')) {
      setContactError('Alamat email resmi tidak valid.');
      return;
    }

    setSaving(true);
    try {
      await setDoc(doc(db, 'site_settings', 'ptsp'), {
        officeLocation: loc,
        serviceHours: hrs,
        officePhone: phoneVal,
        whatsappNumber: waVal,
        email: mail,
        updatedAt: serverTimestamp(),
      });
      setFeedback('Pengaturan kontak Kantor PTSP & WhatsApp resmi berhasil diperbarui.');
      await onRefresh();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'site_settings/ptsp');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-stone-900">
            Loket Admin PTSP (Pelayanan Terpadu Satu Pintu)
          </h2>
          <p className="text-xs text-stone-500 mt-1">
            Kelola permohonan layanan publik, nomor WhatsApp resmi kantor PTSP, dan hasil Survei
            Kepuasan Masyarakat.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-stone-100 rounded-lg overflow-x-auto">
          {(
            [
              { id: 'tiket', label: `Tiket Layanan (${requests.length})` },
              { id: 'kontak', label: 'Kontak & WhatsApp' },
              { id: 'skm', label: `Hasil SKM (${surveys.length})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubView(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                subView === tab.id ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {feedback && (
        <div className="p-4 rounded-lg border border-[#14532D]/30 bg-[#14532D]/5 text-xs text-[#14532D] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {subView === 'tiket' && (
        <>
          <div className="flex items-center gap-1 p-1 bg-stone-100 rounded-lg overflow-x-auto w-fit">
            {(
              ['Semua', 'diajukan', 'diproses', 'siap_diambil', 'selesai', 'ditolak'] as const
            ).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                  statusFilter === st ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-600'
                }`}
              >
                {st === 'Semua' ? 'Semua' : formatPtspStatusLabel(st)}
              </button>
            ))}
          </div>

          {filtered.length === 0 ? (
            <div className="bg-white border border-stone-200 rounded-xl p-10 text-center">
              <p className="text-sm font-medium text-stone-800">
                Belum ada permohonan layanan PTSP pada filter ini
              </p>
            </div>
          ) : (
            <div className="bg-white border border-stone-200 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-stone-200 bg-[#FAF9F6] text-xs font-semibold text-stone-600">
                      <th className="py-3 px-4">No. Tiket</th>
                      <th className="py-3 px-4">Pemohon</th>
                      <th className="py-3 px-4">Jenis Layanan</th>
                      <th className="py-3 px-4">Pengambilan</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 text-sm">
                    {filtered.map((req) => (
                      <tr key={req.id} className="hover:bg-stone-50/70">
                        <td className="py-3 px-4 font-mono text-xs text-[#1E3A8A] tabular-nums whitespace-nowrap">
                          {req.ticketNumber}
                        </td>
                        <td className="py-3 px-4">
                          <p className="font-medium text-stone-900">{req.requesterName}</p>
                          <p className="text-xs text-stone-500 tabular-nums">
                            {req.requesterRole} · {req.phone}
                          </p>
                        </td>
                        <td className="py-3 px-4">
                          <p className="text-xs font-medium text-stone-900">{req.serviceType}</p>
                          <p className="text-xs text-stone-500 line-clamp-1">{req.purpose}</p>
                        </td>
                        <td className="py-3 px-4 text-xs text-stone-700">{req.deliveryMethod}</td>
                        <td className="py-3 px-4 text-xs font-medium text-stone-800 whitespace-nowrap">
                          {formatPtspStatusLabel(req.status)}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openProcess(req)}
                            className="px-3 py-1.5 text-xs font-semibold bg-[#1E3A8A] text-white rounded-md hover:bg-[#172D6E] cursor-pointer"
                          >
                            Proses Tiket
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {subView === 'kontak' && (
        <form
          onSubmit={handleSaveContact}
          className="bg-white border border-stone-200 rounded-xl p-6 max-w-2xl space-y-4"
        >
          <div>
            <h3 className="font-serif text-xl font-semibold text-stone-900">
              Pengaturan Kontak Kantor PTSP &amp; WhatsApp Resmi
            </h3>
            <p className="text-xs text-stone-500 mt-1">
              Data yang disimpan di sini tampil langsung pada menu PTSP publik dan menghubungkan
              tombol WhatsApp Kantor PTSP Online.
            </p>
          </div>

          {contactError && (
            <div className="p-3 rounded-lg border border-[#B91C1C]/30 bg-[#B91C1C]/5 text-xs text-[#B91C1C]">
              {contactError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Alamat Kantor PTSP
              </label>
              <input
                type="text"
                required
                maxLength={200}
                value={officeLocation}
                onChange={(e) => setOfficeLocation(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-stone-200 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Jam Pelayanan
              </label>
              <input
                type="text"
                required
                maxLength={120}
                value={serviceHours}
                onChange={(e) => setServiceHours(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-stone-200 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Email Resmi Madrasah
              </label>
              <input
                type="email"
                required
                maxLength={120}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-stone-200 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Nomor Telepon Kantor (Opsional)
              </label>
              <input
                type="text"
                maxLength={24}
                value={officePhone}
                onChange={(e) => setOfficePhone(e.target.value)}
                placeholder="Contoh: 0812-3456-7890"
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-stone-200 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Nomor WhatsApp PTSP Online
              </label>
              <input
                type="text"
                maxLength={20}
                value={whatsappNumber}
                onChange={(e) => setWhatsappNumber(e.target.value)}
                placeholder="Contoh: 6281234567890 atau 0812..."
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-stone-200 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 text-xs font-semibold bg-[#1E3A8A] text-white rounded-lg hover:bg-[#172D6E] cursor-pointer disabled:opacity-60"
            >
              {saving ? 'Menyimpan...' : 'Simpan Kontak PTSP'}
            </button>
          </div>
        </form>
      )}

      {subView === 'skm' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-white border border-stone-200 rounded-xl p-5">
              <p className="text-xs text-stone-500">Total Responden SKM</p>
              <p className="font-mono text-2xl font-semibold text-stone-900 tabular-nums mt-1">
                {surveys.length}
              </p>
            </div>
            <div className="bg-white border border-stone-200 rounded-xl p-5">
              <p className="text-xs text-stone-500">Rata-Rata Kepuasan Keseluruhan</p>
              <p className="font-mono text-2xl font-semibold text-[#14532D] tabular-nums mt-1">
                {avgSkmScore} / 5.00
              </p>
            </div>
          </div>

          <div className="bg-white border border-stone-200 rounded-xl overflow-hidden">
            {surveys.length === 0 ? (
              <p className="p-8 text-center text-xs text-stone-500">
                Belum ada tanggapan Survei Kepuasan Masyarakat yang masuk.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-stone-200 bg-[#FAF9F6] text-xs font-semibold text-stone-600">
                      <th className="py-3 px-4">Responden</th>
                      <th className="py-3 px-4">Layanan Dinilai</th>
                      <th className="py-3 px-4 text-center">Skor (Cepat / Jelas / Sikap)</th>
                      <th className="py-3 px-4 text-center">Umum</th>
                      <th className="py-3 px-4">Saran &amp; Masukan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 text-sm">
                    {surveys.map((s) => (
                      <tr key={s.id} className="hover:bg-stone-50/70">
                        <td className="py-3 px-4">
                          <p className="font-medium text-stone-900">{s.respondentName}</p>
                          <p className="text-xs text-stone-500">{s.respondentRole}</p>
                        </td>
                        <td className="py-3 px-4 text-xs text-stone-700">{s.serviceType}</td>
                        <td className="py-3 px-4 text-center font-mono text-xs tabular-nums text-stone-700">
                          {s.speedRating} / {s.clarityRating} / {s.attitudeRating}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-stone-900 tabular-nums">
                            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                            {s.overallRating}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-xs text-stone-600">
                          {s.comment || '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {selectedReq && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-stone-900/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleSaveUpdate}
            className="bg-white border border-stone-200 rounded-xl max-w-lg w-full p-6 space-y-4"
          >
            <div className="pb-3 border-b border-stone-200">
              <p className="font-mono text-xs text-[#1E3A8A] tabular-nums">
                {selectedReq.ticketNumber}
              </p>
              <h3 className="font-serif text-xl font-semibold text-stone-900">
                {selectedReq.serviceType}
              </h3>
            </div>

            <div className="text-xs text-stone-600 space-y-1.5 bg-[#FAF9F6] p-3.5 rounded-lg border border-stone-200">
              <p>
                Pemohon:{' '}
                <span className="font-medium text-stone-900">{selectedReq.requesterName}</span> (
                {selectedReq.requesterRole}) ·{' '}
                <span className="font-mono tabular-nums">{selectedReq.phone}</span>
              </p>
              {selectedReq.studentName && (
                <p>
                  Siswa Terkait: {selectedReq.studentName}
                  {selectedReq.nisnOrNip ? ` · NISN/NIP ${selectedReq.nisnOrNip}` : ''}
                </p>
              )}
              <p>Metode: {selectedReq.deliveryMethod}</p>
              <p className="pt-1 border-t border-stone-200 text-stone-800">{selectedReq.purpose}</p>
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Status Penanganan PTSP
              </label>
              <select
                value={nextStatus}
                onChange={(e) => setNextStatus(e.target.value as PtspStatus)}
                className="w-full px-3 py-2 text-sm bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
              >
                <option value="diajukan">Menunggu Verifikasi Petugas</option>
                <option value="diproses">Sedang Diproses</option>
                <option value="siap_diambil">Siap Diambil / Dikirim</option>
                <option value="selesai">Selesai</option>
                <option value="ditolak">Perlu Perbaikan / Ditolak</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                Catatan Petugas PTSP (Opsional)
              </label>
              <textarea
                rows={3}
                maxLength={500}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Contoh: Surat aktif siswa sudah ditandatangani Kepala Madrasah, silakan diambil di loket TU."
                className="w-full px-3 py-2 text-sm border border-stone-200 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSelectedReq(null)}
                className="px-4 py-2 text-xs font-semibold border border-stone-200 rounded-lg text-stone-700 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 text-xs font-semibold bg-[#1E3A8A] text-white rounded-lg hover:bg-[#172D6E] cursor-pointer"
              >
                {saving ? 'Menyimpan...' : 'Simpan Status PTSP'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
