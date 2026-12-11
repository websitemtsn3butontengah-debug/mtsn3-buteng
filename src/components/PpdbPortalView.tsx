import React, { useCallback, useEffect, useState } from 'react';
import {
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Edit3,
  FileCheck2,
  LogIn,
  Printer,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  db,
  handleFirestoreError,
  isTransientOfflineError,
  OperationType,
} from '../firebase';
import {
  formatPpdbStatusLabel,
  PpdbApplication,
  PpdbMajorChoice,
  PpdbStatus,
  PpdbTrack,
  validatePpdbForm,
} from '../types/academic';

const PPDB_TRACKS: { name: PpdbTrack; quota: string; requirement: string }[] = [
  {
    name: 'Zonasi',
    quota: '50% Kuota',
    requirement: 'Calon siswa berdomisili dalam radius zonasi wilayah sekolah sesuai Kartu Keluarga.',
  },
  {
    name: 'Prestasi Akademik',
    quota: '25% Kuota',
    requirement: 'Rata-rata nilai rapor semester 1–5 minimal 82,0 atau piagam kejuaraan resmi.',
  },
  {
    name: 'Afirmasi',
    quota: '15% Kuota',
    requirement: 'Diperuntukkan bagi keluarga pemegang KIP/PKH serta penyandang disabilitas.',
  },
  {
    name: 'Mandiri',
    quota: '10% Kuota',
    requirement: 'Jalur seleksi terbuka lintas wilayah berdasarkan nilai rapor dan tes peminatan.',
  },
];

function StatusBadge({ status }: { status: PpdbStatus }) {
  const label = formatPpdbStatusLabel(status);
  if (status === 'diterima') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#14532D]">
        <CheckCircle2 className="w-4 h-4 shrink-0" />
        {label}
      </span>
    );
  }
  if (status === 'tidak_diterima') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B91C1C]">
        <AlertCircle className="w-4 h-4 shrink-0" />
        {label}
      </span>
    );
  }
  if (status === 'terverifikasi') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E3A8A]">
        <ShieldCheck className="w-4 h-4 shrink-0" />
        {label}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B45309]">
      <Clock className="w-4 h-4 shrink-0" />
      {label}
    </span>
  );
}

export function PpdbPortalView() {
  const { user, authReady, signInWithGoogle, signingIn, authError } = useAuth();
  const [applications, setApplications] = useState<PpdbApplication[]>([]);
  const [loadingApps, setLoadingApps] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [printableApp, setPrintableApp] = useState<PpdbApplication | null>(null);

  const [fullName, setFullName] = useState('');
  const [nisn, setNisn] = useState('');
  const [nik, setNik] = useState('');
  const [birthPlace, setBirthPlace] = useState('');
  const [birthDate, setBirthDate] = useState('2014-05-14');
  const [gender, setGender] = useState<'Laki-laki' | 'Perempuan'>('Laki-laki');
  const [religion, setReligion] = useState<
    'Islam' | 'Kristen' | 'Katolik' | 'Hindu' | 'Buddha' | 'Konghucu'
  >('Islam');
  const [previousSchool, setPreviousSchool] = useState('');
  const [track, setTrack] = useState<PpdbTrack>('Zonasi');
  const [majorChoice, setMajorChoice] = useState<PpdbMajorChoice>('Program Reguler');
  const [parentName, setParentName] = useState('');
  const [parentPhone, setParentPhone] = useState('');
  const [address, setAddress] = useState('');
  const [averageReportScore, setAverageReportScore] = useState('86.5');

  const loadMyApplications = useCallback(async () => {
    if (!authReady || !user) {
      setApplications([]);
      return;
    }
    setLoadingApps(true);
    const path = 'ppdb_applications';
    try {
      const q = query(
        collection(db, path),
        where('applicantUid', '==', user.uid),
        orderBy('createdAt', 'desc'),
        limit(10)
      );
      const snap = await getDocs(q);
      const rows = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<PpdbApplication, 'id'>),
      }));
      setApplications(rows);
    } catch (error) {
      if (isTransientOfflineError(error)) {
        setFormError(
          'Gagal memuat riwayat pendaftaran dari server karena koneksi sedang lambat/offline. Silakan segarkan halaman atau coba kembali beberapa saat lagi.'
        );
      } else {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    } finally {
      setLoadingApps(false);
    }
  }, [authReady, user]);

  useEffect(() => {
    void loadMyApplications();
  }, [loadMyApplications]);

  useEffect(() => {
    if (user?.displayName && !fullName && !editingId) {
      setFullName(user.displayName);
    }
  }, [user, fullName, editingId]);

  const resetForm = () => {
    setEditingId(null);
    setFullName(user?.displayName || '');
    setNisn('');
    setNik('');
    setBirthPlace('');
    setBirthDate('2014-05-14');
    setGender('Laki-laki');
    setReligion('Islam');
    setPreviousSchool('');
    setTrack('Zonasi');
    setMajorChoice('Program Reguler');
    setParentName('');
    setParentPhone('');
    setAddress('');
    setAverageReportScore('86.5');
    setFormError(null);
  };

  const handleStartEdit = (app: PpdbApplication) => {
    setEditingId(app.id);
    setFullName(app.fullName);
    setNisn(app.nisn);
    setNik(app.nik);
    setBirthPlace(app.birthPlace);
    setBirthDate(app.birthDate);
    setGender(app.gender);
    setReligion(app.religion);
    setPreviousSchool(app.previousSchool);
    setTrack(app.track);
    setMajorChoice(app.majorChoice);
    setParentName(app.parentName);
    setParentPhone(app.parentPhone);
    setAddress(app.address);
    setAverageReportScore(String(app.averageReportScore));
    setFormError(null);
    setFormSuccess(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setFormError(null);
    setFormSuccess(null);

    const parsedScore = Number(averageReportScore);
    const validationMsg = validatePpdbForm({
      fullName,
      nisn,
      nik,
      birthPlace,
      birthDate,
      previousSchool,
      parentName,
      parentPhone,
      address,
      averageReportScore: parsedScore,
    });

    if (validationMsg) {
      setFormError(validationMsg);
      return;
    }

    setSubmitting(true);
    try {
      if (editingId) {
        const docPath = `ppdb_applications/${editingId}`;
        await updateDoc(doc(db, 'ppdb_applications', editingId), {
          fullName: fullName.trim(),
          nisn: nisn.trim(),
          nik: nik.trim(),
          birthPlace: birthPlace.trim(),
          birthDate: birthDate.trim(),
          gender,
          religion,
          previousSchool: previousSchool.trim(),
          track,
          majorChoice,
          parentName: parentName.trim(),
          parentPhone: parentPhone.trim(),
          address: address.trim(),
          averageReportScore: parsedScore,
          updatedAt: serverTimestamp(),
        });
        setFormSuccess('Perubahan formulir pendaftaran PPDB berhasil disimpan.');
        resetForm();
        await loadMyApplications();
        void docPath;
      } else {
        const docId = `ppdb_${user.uid.slice(0, 12)}_${Date.now()}`;
        const regSuffix = Math.random().toString(36).substring(2, 6).toUpperCase();
        const registrationNumber = `PPDB-2026-${regSuffix}${String(Date.now()).slice(-3)}`;

        await setDoc(doc(db, 'ppdb_applications', docId), {
          applicantUid: user.uid,
          registrationNumber,
          fullName: fullName.trim(),
          nisn: nisn.trim(),
          nik: nik.trim(),
          birthPlace: birthPlace.trim(),
          birthDate: birthDate.trim(),
          gender,
          religion,
          previousSchool: previousSchool.trim(),
          track,
          majorChoice,
          parentName: parentName.trim(),
          parentPhone: parentPhone.trim(),
          address: address.trim(),
          averageReportScore: parsedScore,
          status: 'menunggu_verifikasi',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setFormSuccess(
          `Pendaftaran berhasil dikirim dengan nomor registrasi ${registrationNumber}.`
        );
        resetForm();
        await loadMyApplications();
      }
    } catch (error) {
      handleFirestoreError(
        error,
        editingId ? OperationType.UPDATE : OperationType.CREATE,
        editingId ? `ppdb_applications/${editingId}` : 'ppdb_applications'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 lg:py-14">
      {/* Header */}
      <div className="pb-8 border-b border-stone-200 mb-10">
        <p className="text-xs font-medium tracking-widest uppercase text-stone-500 mb-2">
          PPDB MTsN 3 Buton Tengah · Tahun Ajaran 2026/2027
        </p>
        <h1 className="font-serif text-3xl lg:text-4xl font-semibold text-stone-900 tracking-tight mb-3">
          Pendaftaran Siswa Baru Secara Daring (PPDB)
        </h1>
        <p className="text-sm text-stone-600 leading-relaxed max-w-3xl">
          Layanan pendaftaran resmi peserta didik baru Kelas VII MTsN 3 Buton Tengah bagi lulusan
          SD/MI. Data identitas peserta didik tersimpan aman dan hanya dapat diakses oleh
          pendaftar bersangkutan serta panitia PPDB MTsN 3 Buton Tengah.
        </p>
      </div>

      {/* Pathways Reference */}
      <section className="mb-12">
        <h2 className="font-serif text-xl font-semibold text-stone-900 mb-4">
          Jalur Pendaftaran &amp; Kuota Penerimaan
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {PPDB_TRACKS.map((item) => (
            <div
              key={item.name}
              className="bg-white border border-stone-200 rounded-xl p-5 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-baseline justify-between gap-2 mb-2">
                  <h3 className="text-sm font-semibold text-stone-900">{item.name}</h3>
                  <span className="font-mono text-xs font-semibold text-[#1E3A8A] tabular-nums">
                    {item.quota}
                  </span>
                </div>
                <p className="text-xs text-stone-600 leading-relaxed">{item.requirement}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Sign-In Gate or Authenticated PPDB Workspace */}
      {!authReady ? (
        <div className="h-48 bg-white border border-stone-200 rounded-xl animate-pulse" />
      ) : !user ? (
        <section className="bg-white border border-stone-200 rounded-xl p-8 sm:p-10 max-w-2xl">
          <div className="flex items-center gap-3 text-[#1E3A8A] mb-3">
            <FileCheck2 className="w-5 h-5" />
            <h2 className="font-serif text-2xl font-semibold text-stone-900">
              Masuk untuk Mengisi Formulir &amp; Memantau Status
            </h2>
          </div>
          <p className="text-sm text-stone-600 leading-relaxed mb-6">
            Untuk menjaga kerahasiaan data pribadi calon siswa (NISN, NIK, dan kontak wali),
            pengisian formulir PPDB serta pemantauan hasil verifikasi memerlukan autentikasi akun
            Google yang terverifikasi.
          </p>
          {authError && (
            <p className="text-xs text-[#B91C1C] mb-4">{authError}</p>
          )}
          <button
            type="button"
            disabled={signingIn}
            onClick={() => void signInWithGoogle()}
            className="inline-flex items-center gap-2.5 px-6 py-3 bg-[#1E3A8A] text-white text-sm font-semibold rounded-lg hover:bg-[#172D6E] transition-colors disabled:opacity-60 cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            {signingIn ? 'Menghubungkan Akun...' : 'Masuk dengan Google untuk Daftar PPDB'}
          </button>
        </section>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Registration Form */}
          <section className="lg:col-span-7 bg-white border border-stone-200 rounded-xl p-6 sm:p-8">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-stone-200 mb-6">
              <div>
                <h2 className="font-serif text-2xl font-semibold text-stone-900">
                  {editingId ? 'Perbarui Data Pendaftaran' : 'Formulir Pendaftaran Siswa Baru'}
                </h2>
                <p className="text-xs text-stone-500 mt-1">
                  Akun pendaftar: {user.email}
                </p>
              </div>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-xs font-semibold text-stone-600 hover:text-stone-900 underline cursor-pointer"
                >
                  Batal Ubah
                </button>
              )}
            </div>

            {formError && (
              <div className="mb-5 p-4 rounded-lg border border-[#B91C1C]/30 bg-[#B91C1C]/5 text-xs text-[#B91C1C] flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{formError}</span>
              </div>
            )}

            {formSuccess && (
              <div className="mb-5 p-4 rounded-lg border border-[#14532D]/30 bg-[#14532D]/5 text-xs text-[#14532D] flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{formSuccess}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-500 mb-3">
                  01. Identitas Calon Peserta Didik
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-stone-700 mb-1">
                      Nama Lengkap (Sesuai Ijazah/Akta)
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={120}
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Contoh: Muhammad Rizky Pratama"
                      className="w-full px-3 py-2 text-sm border border-stone-200 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-stone-700 mb-1">
                      NISN (10 Digit)
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={10}
                      value={nisn}
                      onChange={(e) => setNisn(e.target.value.replace(/\D/g, ''))}
                      placeholder="0098765432"
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-stone-200 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-stone-700 mb-1">
                      NIK (16 Digit)
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={16}
                      value={nik}
                      onChange={(e) => setNik(e.target.value.replace(/\D/g, ''))}
                      placeholder="7404011405110002"
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-stone-200 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-stone-700 mb-1">
                      Tempat Lahir
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={80}
                      value={birthPlace}
                      onChange={(e) => setBirthPlace(e.target.value)}
                      placeholder="Contoh: Makassar"
                      className="w-full px-3 py-2 text-sm border border-stone-200 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-stone-700 mb-1">
                      Tanggal Lahir
                    </label>
                    <input
                      type="date"
                      required
                      value={birthDate}
                      onChange={(e) => setBirthDate(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-stone-200 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-stone-700 mb-1">
                      Jenis Kelamin
                    </label>
                    <select
                      value={gender}
                      onChange={(e) => setGender(e.target.value as 'Laki-laki' | 'Perempuan')}
                      className="w-full px-3 py-2 text-sm bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
                    >
                      <option value="Laki-laki">Laki-laki</option>
                      <option value="Perempuan">Perempuan</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-stone-700 mb-1">
                      Agama
                    </label>
                    <select
                      value={religion}
                      onChange={(e) =>
                        setReligion(
                          e.target.value as
                            | 'Islam'
                            | 'Kristen'
                            | 'Katolik'
                            | 'Hindu'
                            | 'Buddha'
                            | 'Konghucu'
                        )
                      }
                      className="w-full px-3 py-2 text-sm bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
                    >
                      <option value="Islam">Islam</option>
                      <option value="Kristen">Kristen</option>
                      <option value="Katolik">Katolik</option>
                      <option value="Hindu">Hindu</option>
                      <option value="Buddha">Buddha</option>
                      <option value="Konghucu">Konghucu</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-stone-100">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-500 mb-3">
                  02. Sekolah Asal &amp; Pilihan Jalur
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-stone-700 mb-1">
                      Sekolah Asal (SD / MI)
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={140}
                      value={previousSchool}
                      onChange={(e) => setPreviousSchool(e.target.value)}
                      placeholder="Contoh: SD Negeri 1 Mawasangka / MI Al-Ikhlas"
                      className="w-full px-3 py-2 text-sm border border-stone-200 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-stone-700 mb-1">
                      Jalur Pendaftaran
                    </label>
                    <select
                      value={track}
                      onChange={(e) => setTrack(e.target.value as PpdbTrack)}
                      className="w-full px-3 py-2 text-sm bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
                    >
                      <option value="Zonasi">Zonasi</option>
                      <option value="Prestasi Akademik">Prestasi Akademik</option>
                      <option value="Afirmasi">Afirmasi</option>
                      <option value="Mandiri">Mandiri</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-stone-700 mb-1">
                      Pilihan Program Madrasah
                    </label>
                    <select
                      value={majorChoice}
                      onChange={(e) => setMajorChoice(e.target.value as PpdbMajorChoice)}
                      className="w-full px-3 py-2 text-sm bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
                    >
                      <option value="Program Reguler">Program Reguler</option>
                      <option value="Program Tahfidz">Program Tahfidz</option>
                      <option value="Program Sains & Riset (KSM)">Program Sains &amp; Riset (KSM)</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-stone-700 mb-1">
                      Rata-Rata Nilai Rapor Semester 1–5 (0–100)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      max="100"
                      required
                      value={averageReportScore}
                      onChange={(e) => setAverageReportScore(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-stone-200 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-stone-100">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-500 mb-3">
                  03. Data Orang Tua / Wali &amp; Alamat
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-stone-700 mb-1">
                      Nama Orang Tua / Wali
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={120}
                      value={parentName}
                      onChange={(e) => setParentName(e.target.value)}
                      placeholder="Contoh: Ahmad Hidayat"
                      className="w-full px-3 py-2 text-sm border border-stone-200 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-stone-700 mb-1">
                      No. Telepon / WhatsApp Aktif
                    </label>
                    <input
                      type="tel"
                      required
                      maxLength={20}
                      value={parentPhone}
                      onChange={(e) => setParentPhone(e.target.value)}
                      placeholder="081234567890"
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-stone-200 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-stone-700 mb-1">
                      Alamat Domisili Lengkap
                    </label>
                    <textarea
                      required
                      rows={3}
                      maxLength={300}
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Nama jalan, RT/RW, kelurahan/desa, kecamatan, kabupaten/kota"
                      className="w-full px-3 py-2 text-sm border border-stone-200 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-stone-200 flex items-center justify-end gap-3">
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-3 bg-[#1E3A8A] text-white text-sm font-semibold rounded-lg hover:bg-[#172D6E] transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {submitting
                    ? 'Menyimpan Berkas...'
                    : editingId
                    ? 'Simpan Perubahan Berkas'
                    : 'Kirim Pendaftaran PPDB'}
                </button>
              </div>
            </form>
          </section>

          {/* Status Tracker & Printable Registration Proof */}
          <aside className="lg:col-span-5 space-y-6">
            <div className="bg-white border border-stone-200 rounded-xl p-6">
              <h2 className="font-serif text-xl font-semibold text-stone-900 mb-1">
                Riwayat &amp; Status Pendaftaran Anda
              </h2>
              <p className="text-xs text-stone-500 mb-5">
                Pembaruan hasil verifikasi berkas oleh panitia sekolah muncul secara langsung di
                panel ini.
              </p>

              {loadingApps ? (
                <div className="space-y-3">
                  <div className="h-24 bg-stone-100 rounded-lg animate-pulse" />
                </div>
              ) : applications.length === 0 ? (
                <div className="border border-stone-200 rounded-lg p-6 text-center bg-[#FAF9F6]">
                  <p className="text-sm font-medium text-stone-800 mb-1">
                    Belum ada pendaftaran terkirim
                  </p>
                  <p className="text-xs text-stone-500">
                    Lengkapi formulir di sebelah kiri untuk mendapatkan Nomor Registrasi PPDB.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {applications.map((app) => (
                    <div
                      key={app.id}
                      className="border border-stone-200 rounded-xl p-5 bg-[#FAF9F6]"
                    >
                      <div className="flex items-start justify-between gap-2 mb-3">
                        <div>
                          <p className="font-mono text-xs font-semibold text-[#1E3A8A] tabular-nums">
                            {app.registrationNumber}
                          </p>
                          <h3 className="text-base font-semibold text-stone-900 mt-0.5">
                            {app.fullName}
                          </h3>
                        </div>
                        <StatusBadge status={app.status} />
                      </div>

                      <dl className="grid grid-cols-2 gap-y-2 gap-x-4 text-xs border-t border-stone-200 pt-3 mb-4">
                        <div>
                          <dt className="text-stone-500">NISN</dt>
                          <dd className="font-mono text-stone-800 tabular-nums">{app.nisn}</dd>
                        </div>
                        <div>
                          <dt className="text-stone-500">Jalur</dt>
                          <dd className="text-stone-800 font-medium">{app.track}</dd>
                        </div>
                        <div>
                          <dt className="text-stone-500">Peminatan</dt>
                          <dd className="text-stone-800">{app.majorChoice}</dd>
                        </div>
                        <div>
                          <dt className="text-stone-500">Nilai Rapor</dt>
                          <dd className="font-mono text-stone-800 tabular-nums">
                            {app.averageReportScore.toFixed(1)}
                          </dd>
                        </div>
                      </dl>

                      {app.reviewerNotes && (
                        <div className="mb-4 p-3 rounded-lg bg-white border border-stone-200 text-xs text-stone-700">
                          <span className="font-semibold text-stone-900">Catatan Panitia: </span>
                          {app.reviewerNotes}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setPrintableApp(app)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white border border-stone-200 rounded-lg text-stone-800 hover:border-[#1E3A8A] cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          Bukti Pendaftaran
                        </button>
                        {app.status === 'menunggu_verifikasi' && (
                          <button
                            type="button"
                            onClick={() => handleStartEdit(app)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#1E3A8A] hover:underline cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            Ubah Data
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Printable Registration Card Modal */}
            {printableApp && (
              <div
                role="dialog"
                aria-modal="true"
                className="fixed inset-0 z-50 bg-stone-900/50 backdrop-blur-xs flex items-center justify-center p-4"
              >
                <div className="bg-white border border-stone-200 rounded-xl max-w-lg w-full p-6 sm:p-8">
                  <div className="border-b border-stone-200 pb-4 mb-4 flex items-center justify-between">
                    <div>
                      <p className="text-xs uppercase tracking-wider text-stone-500">
                        MTsN 3 Buton Tengah · Mawasangka
                      </p>
                      <h3 className="font-serif text-xl font-semibold text-stone-900">
                        Kartu Bukti Pendaftaran PPDB
                      </h3>
                    </div>
                    <span className="font-mono text-xs font-semibold text-[#1E3A8A] tabular-nums">
                      {printableApp.registrationNumber}
                    </span>
                  </div>

                  <dl className="space-y-2.5 text-sm mb-6">
                    <div className="flex justify-between gap-4 py-1 border-b border-stone-100">
                      <dt className="text-stone-500">Nama Lengkap</dt>
                      <dd className="font-medium text-stone-900 text-right">
                        {printableApp.fullName}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4 py-1 border-b border-stone-100">
                      <dt className="text-stone-500">NISN / NIK</dt>
                      <dd className="font-mono text-xs text-stone-800 tabular-nums text-right">
                        {printableApp.nisn} / {printableApp.nik}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4 py-1 border-b border-stone-100">
                      <dt className="text-stone-500">Asal Sekolah</dt>
                      <dd className="text-stone-800 text-right">{printableApp.previousSchool}</dd>
                    </div>
                    <div className="flex justify-between gap-4 py-1 border-b border-stone-100">
                      <dt className="text-stone-500">Jalur &amp; Peminatan</dt>
                      <dd className="text-stone-800 text-right">
                        {printableApp.track} · {printableApp.majorChoice}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4 py-1 border-b border-stone-100">
                      <dt className="text-stone-500">Status Saat Ini</dt>
                      <dd className="text-right">
                        <StatusBadge status={printableApp.status} />
                      </dd>
                    </div>
                  </dl>

                  <div className="flex items-center justify-end gap-3 print:hidden">
                    <button
                      type="button"
                      onClick={() => setPrintableApp(null)}
                      className="px-4 py-2 text-xs font-semibold text-stone-700 border border-stone-200 rounded-lg hover:bg-stone-50 cursor-pointer"
                    >
                      Tutup
                    </button>
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172D6E] cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      Cetak Kartu
                    </button>
                  </div>
                </div>
              </div>
            )}
          </aside>
        </div>
      )}
    </main>
  );
}
