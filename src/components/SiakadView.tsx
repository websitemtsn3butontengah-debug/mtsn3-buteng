import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  Award,
  BookOpen,
  CalendarCheck,
  ClipboardList,
  Database,
  FileCheck2,
  GraduationCap,
  LayoutDashboard,
  LogIn,
  LogOut,
  Plus,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  db,
  handleFirestoreError,
  isTransientOfflineError,
  OperationType,
} from '../firebase';
import {
  Announcement,
  AttendanceRecord,
  AttendanceStatus,
  computeFinalScore,
  computePredicate,
  Course,
  DEFAULT_PTSP_CONTACT,
  formatRoleLabel,
  GradeRecord,
  PpdbApplication,
  PtspContactSetting,
  PtspRequest,
  PtspSurvey,
  SemesterOption,
  StudentRecord,
  UserProfile,
} from '../types/academic';
import { DirectoryAdminPanel, PpdbAdminPanel, PtspAdminPanel } from './SiakadAdminPanels';

type SiakadTab =
  | 'overview'
  | 'jadwal'
  | 'nilai'
  | 'presensi'
  | 'ppdb_admin'
  | 'ptsp_admin'
  | 'direktori_admin';

interface SiakadViewProps {
  courses: Course[];
  announcements: Announcement[];
  onRefreshPublic: () => Promise<void>;
}

export function SiakadView({ courses, announcements, onRefreshPublic }: SiakadViewProps) {
  const {
    user,
    authReady,
    profile,
    isAdmin,
    isStaff,
    signInWithGoogle,
    signOutUser,
    signingIn,
    authError,
  } = useAuth();

  const [activeTab, setActiveTab] = useState<SiakadTab>('overview');
  const [loadingData, setLoadingData] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [seedMessage, setSeedMessage] = useState<string | null>(null);

  const [studentRecord, setStudentRecord] = useState<StudentRecord | null>(null);
  const [allStudents, setAllStudents] = useState<StudentRecord[]>([]);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [grades, setGrades] = useState<GradeRecord[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [ppdbApps, setPpdbApps] = useState<PpdbApplication[]>([]);
  const [ptspRequests, setPtspRequests] = useState<PtspRequest[]>([]);
  const [ptspSurveys, setPtspSurveys] = useState<PtspSurvey[]>([]);
  const [ptspContact, setPtspContact] =
    useState<Omit<PtspContactSetting, 'updatedAt'>>(DEFAULT_PTSP_CONTACT);

  // Grade Entry Form (Staff)
  const [gradeStudentUid, setGradeStudentUid] = useState('');
  const [gradeCourseCode, setGradeCourseCode] = useState('');
  const [gradeSemester, setGradeSemester] = useState<SemesterOption>('Ganjil 2026/2027');
  const [tugasScore, setTugasScore] = useState('85');
  const [utsScore, setUtsScore] = useState('82');
  const [uasScore, setUasScore] = useState('88');
  const [gradeRemarks, setGradeRemarks] = useState('');
  const [savingGrade, setSavingGrade] = useState(false);

  // Attendance Entry Form (Staff)
  const [attStudentUid, setAttStudentUid] = useState('');
  const [attCourseCode, setAttCourseCode] = useState('');
  const [attDate, setAttDate] = useState(new Date().toISOString().slice(0, 10));
  const [attStatus, setAttStatus] = useState<AttendanceStatus>('Hadir');
  const [attNote, setAttNote] = useState('');
  const [savingAtt, setSavingAtt] = useState(false);

  const loadSiakadData = useCallback(async () => {
    if (!authReady || !user) return;
    setLoadingData(true);
    try {
      // Load Student Record(s)
      if (isStaff) {
        const srSnap = await getDocs(query(collection(db, 'student_records'), limit(50)));
        const srList = srSnap.docs.map((d) => d.data() as StudentRecord);
        setAllStudents(srList);
        if (srList.length > 0 && !gradeStudentUid) {
          setGradeStudentUid(srList[0].studentUid);
          setAttStudentUid(srList[0].studentUid);
        }
      } else {
        const mySr = await getDoc(doc(db, 'student_records', user.uid));
        setStudentRecord(mySr.exists() ? (mySr.data() as StudentRecord) : null);
      }

      // Load Grades
      const gradesQ = isStaff
        ? query(collection(db, 'grades'), limit(50))
        : query(collection(db, 'grades'), where('studentUid', '==', user.uid), limit(50));
      const gradesSnap = await getDocs(gradesQ);
      setGrades(
        gradesSnap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<GradeRecord, 'id'>),
        }))
      );

      // Load Attendance
      const attQ = isStaff
        ? query(collection(db, 'attendance'), limit(50))
        : query(collection(db, 'attendance'), where('studentUid', '==', user.uid), limit(50));
      const attSnap = await getDocs(attQ);
      setAttendance(
        attSnap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<AttendanceRecord, 'id'>),
        }))
      );

      // Load Admin-only collections
      if (isAdmin) {
        const [ppdbSnap, ptspSnap, surveysSnap, settingSnap, usersSnap] = await Promise.all([
          getDocs(
            query(collection(db, 'ppdb_applications'), orderBy('createdAt', 'desc'), limit(50))
          ),
          getDocs(
            query(collection(db, 'ptsp_requests'), orderBy('createdAt', 'desc'), limit(50))
          ),
          getDocs(
            query(collection(db, 'ptsp_surveys'), orderBy('createdAt', 'desc'), limit(50))
          ),
          getDoc(doc(db, 'site_settings', 'ptsp')),
          getDocs(query(collection(db, 'users'), limit(50))),
        ]);
        setPpdbApps(
          ppdbSnap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<PpdbApplication, 'id'>),
          }))
        );
        setPtspRequests(
          ptspSnap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<PtspRequest, 'id'>),
          }))
        );
        setPtspSurveys(
          surveysSnap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<PtspSurvey, 'id'>),
          }))
        );
        if (settingSnap.exists()) {
          const data = settingSnap.data() as PtspContactSetting;
          setPtspContact({
            officeLocation: data.officeLocation || DEFAULT_PTSP_CONTACT.officeLocation,
            serviceHours: data.serviceHours || DEFAULT_PTSP_CONTACT.serviceHours,
            officePhone: data.officePhone || '',
            whatsappNumber: data.whatsappNumber || '',
            email: data.email || DEFAULT_PTSP_CONTACT.email,
          });
        }
        setAllUsers(usersSnap.docs.map((d) => d.data() as UserProfile));
      }
    } catch (error) {
      if (isTransientOfflineError(error)) {
        setSeedMessage(
          'Koneksi ke server SIAKAD sedang lambat/offline. Silakan segarkan halaman beberapa saat lagi.'
        );
      } else {
        handleFirestoreError(error, OperationType.LIST, 'siakad_collections');
      }
    } finally {
      setLoadingData(false);
    }
  }, [authReady, user, isStaff, isAdmin, gradeStudentUid]);

  useEffect(() => {
    void loadSiakadData();
  }, [loadSiakadData]);

  useEffect(() => {
    if (courses.length > 0 && !gradeCourseCode) {
      setGradeCourseCode(courses[0].code);
      setAttCourseCode(courses[0].code);
    }
  }, [courses, gradeCourseCode]);

  const handleSeedInitialData = async () => {
    if (!user || !isAdmin) return;
    setSeeding(true);
    setSeedMessage(null);
    try {
      const batch = writeBatch(db);
      const today = new Date().toISOString().slice(0, 10);

      // Seed 4 curated MTsN 3 Buton Tengah courses
      const sampleCourses = [
        {
          id: 'crs_MAT_701',
          code: 'MAT-701',
          name: 'Matematika Terintegrasi',
          gradeLevel: 'Kelas VII',
          major: 'Sains & Riset (KSM)',
          teacherName: 'La Ode Muh. Arifin, S.Pd.',
          dayOfWeek: 'Senin',
          timeSlot: '07:30 - 09:00',
          room: 'Ruang VII-A',
          credits: 4,
          semester: 'Ganjil 2026/2027',
        },
        {
          id: 'crs_FIQ_702',
          code: 'FIQ-702',
          name: 'Fikih Ibadah & Muamalah',
          gradeLevel: 'Kelas VII',
          major: 'Pendidikan Agama Islam',
          teacherName: 'Hj. Wa Ode Nurhayati, S.Ag.',
          dayOfWeek: 'Selasa',
          timeSlot: '09:15 - 10:45',
          room: 'Ruang VII-A',
          credits: 2,
          semester: 'Ganjil 2026/2027',
        },
        {
          id: 'crs_IPA_801',
          code: 'IPA-801',
          name: 'Ilmu Pengetahuan Alam Terpadu',
          gradeLevel: 'Kelas VIII',
          major: 'Sains & Riset (KSM)',
          teacherName: 'Nurul Hidayah, S.Pd., M.Pd.',
          dayOfWeek: 'Rabu',
          timeSlot: '07:30 - 09:00',
          room: 'Lab IPA Madrasah',
          credits: 4,
          semester: 'Ganjil 2026/2027',
        },
        {
          id: 'crs_BAR_703',
          code: 'BAR-703',
          name: 'Bahasa Arab & Qiraah',
          gradeLevel: 'Kelas VII',
          major: 'Tahfidz & Bahasa',
          teacherName: 'Ust. Ahmad Fauzan, Lc.',
          dayOfWeek: 'Kamis',
          timeSlot: '10:00 - 11:30',
          room: 'Perpustakaan Madrasah',
          credits: 3,
          semester: 'Ganjil 2026/2027',
        },
      ];

      for (const c of sampleCourses) {
        batch.set(doc(db, 'courses', c.id), {
          code: c.code,
          name: c.name,
          gradeLevel: c.gradeLevel,
          major: c.major,
          teacherName: c.teacherName,
          dayOfWeek: c.dayOfWeek,
          timeSlot: c.timeSlot,
          room: c.room,
          credits: c.credits,
          semester: c.semester,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      // Seed 2 curated announcements
      const sampleAnnouncements = [
        {
          id: 'ann_ppdb_2026',
          title: 'Pembukaan PPDB Daring MTsN 3 Buton Tengah Tahun Ajaran 2026/2027',
          category: 'PPDB',
          summary:
            'Pendaftaran calon peserta didik baru lulusan SD/MI jalur Zonasi, Prestasi, Afirmasi, dan Mandiri resmi dibuka hingga 30 Juni 2026.',
          content:
            'Calon peserta didik baru MTsN 3 Buton Tengah (Kecamatan Mawasangka) dapat mengisi formulir PPDB secara daring melalui menu PPDB Daring. Pastikan menyiapkan NISN (10 digit), NIK (16 digit), serta nilai rata-rata rapor SD/MI. Hasil verifikasi berkas akan diperbarui langsung oleh panitia PPDB madrasah.',
          publishedDate: today,
          isPinned: true,
        },
        {
          id: 'ann_kalender_ganjil',
          title: 'Edaran Kalender Akademik & Pembinaan KSM MTsN 3 Buton Tengah',
          category: 'Akademik',
          summary:
            'Kegiatan belajar mengajar efektif semester ganjil dimulai 13 Juli 2026 disertai jadwal pembinaan Kompetisi Sains Madrasah dan Tahfidz.',
          content:
            'Seluruh peserta didik Kelas VII, VIII, dan IX diminta memeriksa jadwal mata pelajaran dan pembagian ruang kelas melalui menu Jadwal pada SIAKAD. Pembinaan KSM dan Tahfidz dilaksanakan setiap Jumat dan Sabtu pagi di madrasah.',
          publishedDate: today,
          isPinned: false,
        },
      ];

      for (const a of sampleAnnouncements) {
        batch.set(doc(db, 'announcements', a.id), {
          title: a.title,
          category: a.category,
          summary: a.summary,
          content: a.content,
          publishedDate: a.publishedDate,
          isPinned: a.isPinned,
          authorId: user.uid,
          authorName: (profile?.displayName || 'Tata Usaha MTsN 3 Buton Tengah').slice(0, 100),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      // Seed 1 sample student record + 2 grades + 1 attendance (total 10 docs in batch!)
      const sampleStudentUid = 'siswa_contoh_01';
      batch.set(doc(db, 'student_records', sampleStudentUid), {
        studentUid: sampleStudentUid,
        nisn: '0141234567',
        nis: '2026001',
        fullName: 'Aulia Rahman Hakim',
        gradeLevel: 'Kelas VII',
        className: 'VII-A',
        major: 'Sains & Riset (KSM)',
        homeroomTeacher: 'Hj. Wa Ode Nurhayati, S.Ag.',
        academicYear: '2026/2027',
        status: 'Aktif',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      batch.set(doc(db, 'grades', 'grd_contoh_mat'), {
        studentUid: sampleStudentUid,
        studentName: 'Aulia Rahman Hakim',
        nisn: '0141234567',
        courseCode: 'MAT-701',
        courseName: 'Matematika Terintegrasi',
        semester: 'Ganjil 2026/2027',
        tugasScore: 90,
        utsScore: 86,
        uasScore: 88,
        finalScore: computeFinalScore(90, 86, 88),
        predicate: computePredicate(computeFinalScore(90, 86, 88)),
        teacherUid: user.uid,
        teacherName: 'La Ode Muh. Arifin, S.Pd.',
        remarks: 'Capaian pemecahan soal KSM sangat baik.',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      batch.set(doc(db, 'grades', 'grd_contoh_fiq'), {
        studentUid: sampleStudentUid,
        studentName: 'Aulia Rahman Hakim',
        nisn: '0141234567',
        courseCode: 'FIQ-702',
        courseName: 'Fikih Ibadah & Muamalah',
        semester: 'Ganjil 2026/2027',
        tugasScore: 88,
        utsScore: 85,
        uasScore: 90,
        finalScore: computeFinalScore(88, 85, 90),
        predicate: computePredicate(computeFinalScore(88, 85, 90)),
        teacherUid: user.uid,
        teacherName: 'Hj. Wa Ode Nurhayati, S.Ag.',
        remarks: 'Tertib dalam praktik ibadah harian.',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      batch.set(doc(db, 'attendance', 'att_contoh_01'), {
        studentUid: sampleStudentUid,
        studentName: 'Aulia Rahman Hakim',
        className: 'VII-A',
        courseCode: 'MAT-701',
        courseName: 'Matematika Terintegrasi',
        date: today,
        status: 'Hadir',
        note: 'Hadir tepat waktu',
        recordedByUid: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await batch.commit();
      setSeedMessage('Data awal kurikulum, pengumuman, dan buku induk siswa berhasil dimuat.');
      await Promise.all([onRefreshPublic(), loadSiakadData()]);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'batch_seed');
    } finally {
      setSeeding(false);
    }
  };

  const handleSaveGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isStaff) return;
    const student = allStudents.find((s) => s.studentUid === gradeStudentUid);
    const course = courses.find((c) => c.code === gradeCourseCode);
    if (!student || !course) return;

    const t = Math.min(100, Math.max(0, Number(tugasScore) || 0));
    const u1 = Math.min(100, Math.max(0, Number(utsScore) || 0));
    const u2 = Math.min(100, Math.max(0, Number(uasScore) || 0));
    const finalScore = computeFinalScore(t, u1, u2);
    const predicate = computePredicate(finalScore);

    setSavingGrade(true);
    const gradeId = `grd_${student.studentUid.slice(0, 10)}_${course.code}_${Date.now()}`;
    try {
      await setDoc(doc(db, 'grades', gradeId), {
        studentUid: student.studentUid,
        studentName: student.fullName,
        nisn: student.nisn,
        courseCode: course.code,
        courseName: course.name,
        semester: gradeSemester,
        tugasScore: t,
        utsScore: u1,
        uasScore: u2,
        finalScore,
        predicate,
        teacherUid: user.uid,
        teacherName: (profile?.displayName || course.teacherName).slice(0, 100),
        remarks: gradeRemarks.trim().slice(0, 300),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setGradeRemarks('');
      await loadSiakadData();
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `grades/${gradeId}`);
    } finally {
      setSavingGrade(false);
    }
  };

  const handleSaveAttendance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isStaff) return;
    const student = allStudents.find((s) => s.studentUid === attStudentUid);
    const course = courses.find((c) => c.code === attCourseCode);
    if (!student || !course) return;

    setSavingAtt(true);
    const attId = `att_${student.studentUid.slice(0, 10)}_${course.code}_${Date.now()}`;
    try {
      await setDoc(doc(db, 'attendance', attId), {
        studentUid: student.studentUid,
        studentName: student.fullName,
        className: student.className,
        courseCode: course.code,
        courseName: course.name,
        date: attDate,
        status: attStatus,
        note: attNote.trim().slice(0, 240),
        recordedByUid: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setAttNote('');
      await loadSiakadData();
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `attendance/${attId}`);
    } finally {
      setSavingAtt(false);
    }
  };

  const averageScore = useMemo(() => {
    if (grades.length === 0) return null;
    const total = grades.reduce((sum, g) => sum + g.finalScore, 0);
    return (total / grades.length).toFixed(1);
  }, [grades]);

  const attendanceRate = useMemo(() => {
    if (attendance.length === 0) return null;
    const hadir = attendance.filter((a) => a.status === 'Hadir').length;
    return `${Math.round((hadir / attendance.length) * 100)}%`;
  }, [attendance]);

  if (!authReady) {
    return (
      <main className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12">
        <div className="h-64 bg-white border border-stone-200 rounded-xl animate-pulse" />
      </main>
    );
  }

  if (!user) {
    return (
      <main className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12 lg:py-16">
        <div className="max-w-xl bg-white border border-stone-200 rounded-xl p-8 sm:p-10">
          <div className="flex items-center gap-3 text-[#1E3A8A] mb-3">
            <GraduationCap className="w-6 h-6" />
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-stone-900">
              Sistem Informasi Akademik (SIAKAD)
            </h1>
          </div>
          <p className="text-sm text-stone-600 leading-relaxed mb-6">
            Masuk menggunakan akun Google terdaftar untuk mengakses jadwal kuliah/pelajaran,
            transkrip nilai rapor, rekap presensi, serta panel administrasi tata usaha dan PPDB.
          </p>
          {authError && <p className="text-xs text-[#B91C1C] mb-4">{authError}</p>}
          <button
            type="button"
            disabled={signingIn}
            onClick={() => void signInWithGoogle()}
            className="inline-flex items-center gap-2.5 px-6 py-3 bg-[#1E3A8A] text-white text-sm font-semibold rounded-lg hover:bg-[#172D6E] transition-colors cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            {signingIn ? 'Menghubungkan Akun...' : 'Masuk ke SIAKAD dengan Google'}
          </button>
        </div>
      </main>
    );
  }

  const sidebarItems: { id: SiakadTab; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: 'Ringkasan Akademik', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'jadwal', label: 'Jadwal Pelajaran', icon: <BookOpen className="w-4 h-4" /> },
    { id: 'nilai', label: 'Nilai & Rapor', icon: <Award className="w-4 h-4" /> },
    { id: 'presensi', label: 'Presensi Kehadiran', icon: <CalendarCheck className="w-4 h-4" /> },
  ];

  if (isAdmin) {
    sidebarItems.push(
      { id: 'ppdb_admin', label: 'Verifikasi PPDB', icon: <FileCheck2 className="w-4 h-4" /> },
      { id: 'ptsp_admin', label: 'Layanan PTSP', icon: <ClipboardList className="w-4 h-4" /> },
      { id: 'direktori_admin', label: 'Tata Usaha & Peran', icon: <Users className="w-4 h-4" /> }
    );
  }

  return (
    <main className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8">
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* Sidebar (240px–260px desktop) */}
        <aside className="w-full lg:w-[256px] shrink-0 bg-white border border-stone-200 rounded-xl p-4 space-y-4">
          <div className="pb-4 border-b border-stone-200">
            <p className="text-xs text-stone-500">Akun Terautentikasi</p>
            <p className="text-sm font-semibold text-stone-900 truncate mt-0.5">
              {profile?.displayName || user.displayName}
            </p>
            <p className="text-xs font-medium text-[#1E3A8A] mt-0.5">
              {profile ? formatRoleLabel(profile.role) : 'Pengguna Terdaftar'}
            </p>
          </div>

          <nav aria-label="Menu SIAKAD" className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0">
            {sidebarItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#1E3A8A] text-white'
                      : 'text-stone-700 hover:bg-stone-100'
                  }`}
                >
                  {item.icon}
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="pt-3 border-t border-stone-200">
            <button
              type="button"
              onClick={() => void signOutUser()}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-stone-700 border border-stone-200 rounded-lg hover:bg-stone-50 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Keluar Akun
            </button>
          </div>
        </aside>

        {/* Main Workspace */}
        <section className="flex-1 min-w-0 w-full space-y-6">
          {/* Breadcrumb Bar */}
          <div className="bg-white border border-stone-200 rounded-xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-4">
            <div className="text-xs text-stone-500">
              <span>SIAKAD</span>
              <span className="mx-2">/</span>
              <span className="font-semibold text-stone-900">
                {sidebarItems.find((i) => i.id === activeTab)?.label}
              </span>
            </div>
            {isAdmin && (courses.length === 0 || announcements.length === 0) && (
              <button
                type="button"
                disabled={seeding}
                onClick={() => void handleSeedInitialData()}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-[#1E3A8A] text-white rounded-lg hover:bg-[#172D6E] cursor-pointer"
              >
                <Database className="w-3.5 h-3.5" />
                {seeding ? 'Memuat Data Awal...' : 'Muat Data Akademik Awal'}
              </button>
            )}
          </div>

          {seedMessage && (
            <div className="p-4 rounded-xl border border-[#14532D]/30 bg-white text-xs text-[#14532D]">
              {seedMessage}
            </div>
          )}

          {loadingData ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="h-28 bg-white border border-stone-200 rounded-xl animate-pulse" />
              ))}
            </div>
          ) : (
            <>
              {activeTab === 'overview' && (
                <div className="space-y-6">
                  {/* KPI Strip */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-white border border-stone-200 rounded-xl p-5">
                      <p className="text-xs text-stone-500">Mata Pelajaran Aktif</p>
                      <p className="font-mono text-2xl font-semibold text-stone-900 tabular-nums mt-1">
                        {courses.length}
                      </p>
                      <p className="text-xs text-stone-500 mt-1">Semester 2026/2027</p>
                    </div>
                    <div className="bg-white border border-stone-200 rounded-xl p-5">
                      <p className="text-xs text-stone-500">Rata-Rata Nilai Tercatat</p>
                      <p className="font-mono text-2xl font-semibold text-[#1E3A8A] tabular-nums mt-1">
                        {averageScore ?? '—'}
                      </p>
                      <p className="text-xs text-stone-500 mt-1">
                        Dari {grades.length} entri nilai
                      </p>
                    </div>
                    <div className="bg-white border border-stone-200 rounded-xl p-5">
                      <p className="text-xs text-stone-500">Tingkat Kehadiran</p>
                      <p className="font-mono text-2xl font-semibold text-[#14532D] tabular-nums mt-1">
                        {attendanceRate ?? '—'}
                      </p>
                      <p className="text-xs text-stone-500 mt-1">
                        {attendance.length} log presensi
                      </p>
                    </div>
                    <div className="bg-white border border-stone-200 rounded-xl p-5">
                      <p className="text-xs text-stone-500">
                        {isAdmin ? 'Pendaftar PPDB Masuk' : 'Status Akademik'}
                      </p>
                      <p className="font-mono text-2xl font-semibold text-stone-900 tabular-nums mt-1">
                        {isAdmin ? ppdbApps.length : studentRecord?.className || 'Terdaftar'}
                      </p>
                      <p className="text-xs text-stone-500 mt-1">
                        {isAdmin
                          ? `${allStudents.length} siswa aktif di SIAKAD`
                          : studentRecord
                          ? `NIS ${studentRecord.nis} · ${studentRecord.status}`
                          : formatRoleLabel(profile?.role || 'calon_siswa')}
                      </p>
                    </div>
                  </div>

                  {/* Student Record or Staff Summary */}
                  {studentRecord ? (
                    <div className="bg-white border border-stone-200 rounded-xl p-6">
                      <h2 className="font-serif text-xl font-semibold text-stone-900 mb-4">
                        Identitas Akademik Peserta Didik
                      </h2>
                      <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                        <div>
                          <dt className="text-xs text-stone-500">Nama Lengkap</dt>
                          <dd className="font-semibold text-stone-900 mt-0.5">
                            {studentRecord.fullName}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs text-stone-500">NIS / NISN</dt>
                          <dd className="font-mono text-stone-800 tabular-nums mt-0.5">
                            {studentRecord.nis} / {studentRecord.nisn}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs text-stone-500">Kelas &amp; Wali Kelas</dt>
                          <dd className="text-stone-800 mt-0.5">
                            {studentRecord.className} · {studentRecord.homeroomTeacher}
                          </dd>
                        </div>
                      </dl>
                    </div>
                  ) : (
                    <div className="bg-white border border-stone-200 rounded-xl p-6">
                      <h2 className="font-serif text-xl font-semibold text-stone-900 mb-2">
                        {isStaff
                          ? 'Panel Kontrol Akademik & Tata Usaha'
                          : 'Status Akun & Akses Layanan'}
                      </h2>
                      <p className="text-sm text-stone-600 leading-relaxed">
                        {isStaff
                          ? 'Anda masuk dengan hak akses pengelola akademik. Gunakan menu di sebelah kiri untuk mengelola nilai rapor, mencatat presensi harian, memverifikasi pendaftar PPDB, dan mengatur kurikulum.'
                          : 'Anda saat ini masuk sebagai Calon Siswa. Apabila Anda telah mendaftar dan dinyatakan diterima pada seleksi PPDB, administrator sekolah akan mengaktifkan data induk SIAKAD Anda sehingga jadwal kelas, rapor, dan presensi tampil di sini.'}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'jadwal' && (
                <div className="bg-white border border-stone-200 rounded-xl overflow-hidden">
                  <div className="px-5 py-4 border-b border-stone-200">
                    <h2 className="font-serif text-xl font-semibold text-stone-900">
                      Jadwal Pelajaran Semester 2026/2027
                    </h2>
                  </div>
                  {courses.length === 0 ? (
                    <p className="p-8 text-center text-xs text-stone-500">
                      Belum ada jadwal mata pelajaran tersimpan.
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-stone-200 bg-[#FAF9F6] text-xs font-semibold text-stone-600">
                            <th className="py-3 px-4">Hari &amp; Jam</th>
                            <th className="py-3 px-4">Kode</th>
                            <th className="py-3 px-4">Mata Pelajaran</th>
                            <th className="py-3 px-4">Kelas</th>
                            <th className="py-3 px-4">Pengampu</th>
                            <th className="py-3 px-4">Ruang</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-stone-100 text-sm">
                          {courses.map((c) => (
                            <tr key={c.id} className="hover:bg-stone-50/70">
                              <td className="py-3 px-4 font-mono text-xs text-stone-800 tabular-nums whitespace-nowrap">
                                {c.dayOfWeek}, {c.timeSlot}
                              </td>
                              <td className="py-3 px-4 font-mono text-xs font-semibold text-[#1E3A8A] tabular-nums">
                                {c.code}
                              </td>
                              <td className="py-3 px-4 font-medium text-stone-900">{c.name}</td>
                              <td className="py-3 px-4 text-xs text-stone-600">{c.gradeLevel}</td>
                              <td className="py-3 px-4 text-xs text-stone-700">{c.teacherName}</td>
                              <td className="py-3 px-4 text-xs text-stone-600">{c.room}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'nilai' && (
                <div className="space-y-6">
                  {isStaff && (
                    <form
                      onSubmit={handleSaveGrade}
                      className="bg-white border border-stone-200 rounded-xl p-5 space-y-4"
                    >
                      <h2 className="font-serif text-lg font-semibold text-stone-900">
                        Input Nilai Akademik Siswa
                      </h2>
                      {allStudents.length === 0 || courses.length === 0 ? (
                        <p className="text-xs text-stone-500">
                          Pastikan data siswa aktif dan mata pelajaran sudah tersedia sebelum
                          menginput nilai.
                        </p>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
                          <div className="lg:col-span-2">
                            <label className="block text-xs text-stone-600 mb-1">Siswa</label>
                            <select
                              value={gradeStudentUid}
                              onChange={(e) => setGradeStudentUid(e.target.value)}
                              className="w-full px-3 py-2 text-sm bg-white border border-stone-200 rounded-lg"
                            >
                              {allStudents.map((s) => (
                                <option key={s.studentUid} value={s.studentUid}>
                                  {s.fullName} ({s.className})
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="lg:col-span-2">
                            <label className="block text-xs text-stone-600 mb-1">
                              Mata Pelajaran
                            </label>
                            <select
                              value={gradeCourseCode}
                              onChange={(e) => setGradeCourseCode(e.target.value)}
                              className="w-full px-3 py-2 text-sm bg-white border border-stone-200 rounded-lg"
                            >
                              {courses.map((c) => (
                                <option key={c.id} value={c.code}>
                                  {c.code} · {c.name}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="block text-xs text-stone-600 mb-1">Semester</label>
                            <select
                              value={gradeSemester}
                              onChange={(e) => setGradeSemester(e.target.value as SemesterOption)}
                              className="w-full px-3 py-2 text-sm bg-white border border-stone-200 rounded-lg"
                            >
                              <option value="Ganjil 2026/2027">Ganjil 2026/2027</option>
                              <option value="Genap 2026/2027">Genap 2026/2027</option>
                            </select>
                          </div>
                          <div className="grid grid-cols-3 gap-2">
                            <div>
                              <label className="block text-xs text-stone-600 mb-1">Tugas</label>
                              <input
                                type="number"
                                min={0}
                                max={100}
                                value={tugasScore}
                                onChange={(e) => setTugasScore(e.target.value)}
                                className="w-full px-2 py-2 text-sm font-mono tabular-nums border border-stone-200 rounded-lg"
                              />
                            </div>
                            <div>
                              <label className="block text-xs text-stone-600 mb-1">UTS</label>
                              <input
                                type="number"
                                min={0}
                                max={100}
                                value={utsScore}
                                onChange={(e) => setUtsScore(e.target.value)}
                                className="w-full px-2 py-2 text-sm font-mono tabular-nums border border-stone-200 rounded-lg"
                              />
                            </div>
                            <div>
                              <label className="block text-xs text-stone-600 mb-1">UAS</label>
                              <input
                                type="number"
                                min={0}
                                max={100}
                                value={uasScore}
                                onChange={(e) => setUasScore(e.target.value)}
                                className="w-full px-2 py-2 text-sm font-mono tabular-nums border border-stone-200 rounded-lg"
                              />
                            </div>
                          </div>
                          <div className="lg:col-span-5">
                            <input
                              type="text"
                              maxLength={300}
                              value={gradeRemarks}
                              onChange={(e) => setGradeRemarks(e.target.value)}
                              placeholder="Catatan evaluasi guru (opsional)"
                              className="w-full px-3 py-2 text-sm border border-stone-200 rounded-lg"
                            />
                          </div>
                          <button
                            type="submit"
                            disabled={savingGrade}
                            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#1E3A8A] text-white text-xs font-semibold rounded-lg hover:bg-[#172D6E] cursor-pointer"
                          >
                            <Plus className="w-4 h-4" />
                            Simpan Nilai
                          </button>
                        </div>
                      )}
                    </form>
                  )}

                  <div className="bg-white border border-stone-200 rounded-xl overflow-hidden">
                    <div className="px-5 py-4 border-b border-stone-200">
                      <h2 className="font-serif text-xl font-semibold text-stone-900">
                        Transkrip Nilai Akademik
                      </h2>
                    </div>
                    {grades.length === 0 ? (
                      <p className="p-8 text-center text-xs text-stone-500">
                        Belum ada data nilai yang tercatat untuk akun ini.
                      </p>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="border-b border-stone-200 bg-[#FAF9F6] text-xs font-semibold text-stone-600">
                              <th className="py-3 px-4">Siswa</th>
                              <th className="py-3 px-4">Mata Pelajaran</th>
                              <th className="py-3 px-4">Semester</th>
                              <th className="py-3 px-4 text-right">Tugas</th>
                              <th className="py-3 px-4 text-right">UTS</th>
                              <th className="py-3 px-4 text-right">UAS</th>
                              <th className="py-3 px-4 text-right">Akhir</th>
                              <th className="py-3 px-4 text-center">Predikat</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-stone-100 text-sm">
                            {grades.map((g) => (
                              <tr key={g.id} className="hover:bg-stone-50/70">
                                <td className="py-3 px-4 font-medium text-stone-900">
                                  {g.studentName}
                                </td>
                                <td className="py-3 px-4">
                                  <span className="font-mono text-xs text-[#1E3A8A] mr-2">
                                    {g.courseCode}
                                  </span>
                                  <span>{g.courseName}</span>
                                </td>
                                <td className="py-3 px-4 text-xs text-stone-600">{g.semester}</td>
                                <td className="py-3 px-4 text-right font-mono tabular-nums">
                                  {g.tugasScore}
                                </td>
                                <td className="py-3 px-4 text-right font-mono tabular-nums">
                                  {g.utsScore}
                                </td>
                                <td className="py-3 px-4 text-right font-mono tabular-nums">
                                  {g.uasScore}
                                </td>
                                <td className="py-3 px-4 text-right font-mono font-semibold text-stone-900 tabular-nums">
                                  {g.finalScore.toFixed(1)}
                                </td>
                                <td className="py-3 px-4 text-center font-mono font-semibold text-[#1E3A8A]">
                                  {g.predicate}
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

              {activeTab === 'presensi' && (
                <div className="space-y-6">
                  {isStaff && (
                    <form
                      onSubmit={handleSaveAttendance}
                      className="bg-white border border-stone-200 rounded-xl p-5 space-y-4"
                    >
                      <h2 className="font-serif text-lg font-semibold text-stone-900">
                        Catat Presensi Pertemuan
                      </h2>
                      {allStudents.length === 0 || courses.length === 0 ? (
                        <p className="text-xs text-stone-500">
                          Data siswa aktif dan mata pelajaran dibutuhkan untuk mencatat presensi.
                        </p>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
                          <div className="lg:col-span-2">
                            <label className="block text-xs text-stone-600 mb-1">Siswa</label>
                            <select
                              value={attStudentUid}
                              onChange={(e) => setAttStudentUid(e.target.value)}
                              className="w-full px-3 py-2 text-sm bg-white border border-stone-200 rounded-lg"
                            >
                              {allStudents.map((s) => (
                                <option key={s.studentUid} value={s.studentUid}>
                                  {s.fullName} ({s.className})
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="lg:col-span-2">
                            <label className="block text-xs text-stone-600 mb-1">
                              Mata Pelajaran
                            </label>
                            <select
                              value={attCourseCode}
                              onChange={(e) => setAttCourseCode(e.target.value)}
                              className="w-full px-3 py-2 text-sm bg-white border border-stone-200 rounded-lg"
                            >
                              {courses.map((c) => (
                                <option key={c.id} value={c.code}>
                                  {c.code} · {c.name}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="block text-xs text-stone-600 mb-1">Tanggal</label>
                            <input
                              type="date"
                              value={attDate}
                              onChange={(e) => setAttDate(e.target.value)}
                              className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-stone-200 rounded-lg"
                            />
                          </div>
                          <div>
                            <label className="block text-xs text-stone-600 mb-1">Status</label>
                            <select
                              value={attStatus}
                              onChange={(e) => setAttStatus(e.target.value as AttendanceStatus)}
                              className="w-full px-3 py-2 text-sm bg-white border border-stone-200 rounded-lg"
                            >
                              <option value="Hadir">Hadir</option>
                              <option value="Izin">Izin</option>
                              <option value="Sakit">Sakit</option>
                              <option value="Alpha">Alpha</option>
                            </select>
                          </div>
                          <div className="lg:col-span-5">
                            <input
                              type="text"
                              maxLength={240}
                              value={attNote}
                              onChange={(e) => setAttNote(e.target.value)}
                              placeholder="Keterangan tambahan (opsional)"
                              className="w-full px-3 py-2 text-sm border border-stone-200 rounded-lg"
                            />
                          </div>
                          <button
                            type="submit"
                            disabled={savingAtt}
                            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#1E3A8A] text-white text-xs font-semibold rounded-lg hover:bg-[#172D6E] cursor-pointer"
                          >
                            <Plus className="w-4 h-4" />
                            Catat
                          </button>
                        </div>
                      )}
                    </form>
                  )}

                  <div className="bg-white border border-stone-200 rounded-xl overflow-hidden">
                    <div className="px-5 py-4 border-b border-stone-200">
                      <h2 className="font-serif text-xl font-semibold text-stone-900">
                        Rekap Presensi Harian
                      </h2>
                    </div>
                    {attendance.length === 0 ? (
                      <p className="p-8 text-center text-xs text-stone-500">
                        Belum ada catatan presensi yang tersimpan.
                      </p>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="border-b border-stone-200 bg-[#FAF9F6] text-xs font-semibold text-stone-600">
                              <th className="py-3 px-4">Tanggal</th>
                              <th className="py-3 px-4">Siswa</th>
                              <th className="py-3 px-4">Kelas</th>
                              <th className="py-3 px-4">Mata Pelajaran</th>
                              <th className="py-3 px-4">Status</th>
                              <th className="py-3 px-4">Catatan</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-stone-100 text-sm">
                            {attendance.map((a) => (
                              <tr key={a.id} className="hover:bg-stone-50/70">
                                <td className="py-3 px-4 font-mono text-xs text-stone-700 tabular-nums">
                                  {a.date}
                                </td>
                                <td className="py-3 px-4 font-medium text-stone-900">
                                  {a.studentName}
                                </td>
                                <td className="py-3 px-4 text-xs text-stone-600">{a.className}</td>
                                <td className="py-3 px-4 text-xs text-stone-700">
                                  {a.courseCode} · {a.courseName}
                                </td>
                                <td className="py-3 px-4 text-xs font-semibold text-stone-900">
                                  {a.status}
                                </td>
                                <td className="py-3 px-4 text-xs text-stone-500">
                                  {a.note || '—'}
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

              {activeTab === 'ppdb_admin' && isAdmin && (
                <PpdbAdminPanel applications={ppdbApps} onRefresh={loadSiakadData} />
              )}

              {activeTab === 'ptsp_admin' && isAdmin && (
                <PtspAdminPanel
                  requests={ptspRequests}
                  surveys={ptspSurveys}
                  contactSetting={ptspContact}
                  onRefresh={loadSiakadData}
                />
              )}

              {activeTab === 'direktori_admin' && isAdmin && (
                <DirectoryAdminPanel
                  users={allUsers}
                  students={allStudents}
                  announcements={announcements}
                  courses={courses}
                  currentUid={user.uid}
                  currentUserName={profile?.displayName || user.displayName || 'Admin'}
                  onRefresh={async () => {
                    await Promise.all([onRefreshPublic(), loadSiakadData()]);
                  }}
                />
              )}
            </>
          )}
        </section>
      </div>
    </main>
  );
}
