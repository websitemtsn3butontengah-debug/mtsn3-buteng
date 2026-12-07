import React, { useCallback, useEffect, useRef, useState } from 'react';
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
  ArrowDown,
  CheckCircle2,
  ClipboardList,
  Clock,
  Edit3,
  LogIn,
  Printer,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  formatPtspStatusLabel,
  PtspDeliveryMethod,
  PtspRequest,
  PtspRequesterRole,
  PtspServiceType,
  PtspStatus,
  validatePtspForm,
} from '../types/academic';

const PTSP_SERVICES: {
  number: string;
  type: PtspServiceType;
  sla: string;
  requirements: string;
}[] = [
  {
    number: '01.',
    type: 'Surat Keterangan Aktif Siswa',
    sla: '1 Hari Kerja',
    requirements: 'NISN siswa, nama kelas aktif, dan keperluan (beasiswa PIP/KIP, tunjangan, atau lomba).',
  },
  {
    number: '02.',
    type: 'Legalisir Ijazah / Rapor',
    sla: '1–2 Hari Kerja',
    requirements: 'Sebutkan jenis dokumen, tahun lulus/semester, dan jumlah lembar yang dilegalisir (bawa asli saat pengambilan).',
  },
  {
    number: '03.',
    type: 'Mutasi / Pindah Sekolah',
    sla: '2–3 Hari Kerja',
    requirements: 'Nama madrasah/sekolah tujuan, alasan mutasi, dan surat keterangan bersedia menerima jika pindah keluar.',
  },
  {
    number: '04.',
    type: 'Surat Keterangan Berkelakuan Baik',
    sla: '1 Hari Kerja',
    requirements: 'Data siswa aktif/alumni serta tujuan penerbitan surat keterangan dari madrasah.',
  },
  {
    number: '05.',
    type: 'Pengambilan Ijazah / SKL',
    sla: '1 Hari Kerja',
    requirements: 'Tahun kelulusan alumni dan nomor kontak aktif untuk konfirmasi jadwal pengambilan di loket TU.',
  },
  {
    number: '06.',
    type: 'Layanan Informasi & Pengaduan',
    sla: '1–2 Hari Kerja',
    requirements: 'Pertanyaan resmi terkait layanan madrasah, informasi PPDB, izin penelitian, atau masukan masyarakat.',
  },
];

function PtspStatusLabel({ status }: { status: PtspStatus }) {
  const label = formatPtspStatusLabel(status);
  if (status === 'selesai' || status === 'siap_diambil') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#14532D]">
        <CheckCircle2 className="w-4 h-4 shrink-0" />
        {label}
      </span>
    );
  }
  if (status === 'ditolak') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B91C1C]">
        <AlertCircle className="w-4 h-4 shrink-0" />
        {label}
      </span>
    );
  }
  if (status === 'diproses') {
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

export function PtspPortalView() {
  const { user, authReady, signInWithGoogle, signingIn, authError } = useAuth();
  const formRef = useRef<HTMLElement | null>(null);

  const [requests, setRequests] = useState<PtspRequest[]>([]);
  const [loadingRequests, setLoadingRequests] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [printableTicket, setPrintableTicket] = useState<PtspRequest | null>(null);

  const [serviceType, setServiceType] = useState<PtspServiceType>('Surat Keterangan Aktif Siswa');
  const [requesterName, setRequesterName] = useState('');
  const [requesterRole, setRequesterRole] = useState<PtspRequesterRole>('Siswa');
  const [phone, setPhone] = useState('');
  const [studentName, setStudentName] = useState('');
  const [nisnOrNip, setNisnOrNip] = useState('');
  const [deliveryMethod, setDeliveryMethod] = useState<PtspDeliveryMethod>(
    'Ambil di Loket PTSP Madrasah'
  );
  const [purpose, setPurpose] = useState('');

  const loadMyRequests = useCallback(async () => {
    if (!authReady || !user) {
      setRequests([]);
      return;
    }
    setLoadingRequests(true);
    const path = 'ptsp_requests';
    try {
      const q = query(
        collection(db, path),
        where('requesterUid', '==', user.uid),
        orderBy('createdAt', 'desc'),
        limit(15)
      );
      const snap = await getDocs(q);
      setRequests(
        snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<PtspRequest, 'id'>),
        }))
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    } finally {
      setLoadingRequests(false);
    }
  }, [authReady, user]);

  useEffect(() => {
    void loadMyRequests();
  }, [loadMyRequests]);

  useEffect(() => {
    if (user?.displayName && !requesterName && !editingId) {
      setRequesterName(user.displayName);
    }
  }, [user, requesterName, editingId]);

  const handleChooseService = (type: PtspServiceType) => {
    setServiceType(type);
    setFormError(null);
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const resetForm = () => {
    setEditingId(null);
    setRequesterName(user?.displayName || '');
    setRequesterRole('Siswa');
    setPhone('');
    setStudentName('');
    setNisnOrNip('');
    setDeliveryMethod('Ambil di Loket PTSP Madrasah');
    setPurpose('');
    setFormError(null);
  };

  const handleStartEdit = (req: PtspRequest) => {
    setEditingId(req.id);
    setServiceType(req.serviceType);
    setRequesterName(req.requesterName);
    setRequesterRole(req.requesterRole);
    setPhone(req.phone);
    setStudentName(req.studentName || '');
    setNisnOrNip(req.nisnOrNip || '');
    setDeliveryMethod(req.deliveryMethod);
    setPurpose(req.purpose);
    setFormError(null);
    setFormSuccess(null);
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setFormError(null);
    setFormSuccess(null);

    const validationMsg = validatePtspForm({
      requesterName,
      phone,
      studentName,
      nisnOrNip,
      purpose,
    });
    if (validationMsg) {
      setFormError(validationMsg);
      return;
    }

    setSubmitting(true);
    try {
      if (editingId) {
        await updateDoc(doc(db, 'ptsp_requests', editingId), {
          requesterName: requesterName.trim(),
          requesterRole,
          phone: phone.trim(),
          studentName: studentName.trim(),
          nisnOrNip: nisnOrNip.trim(),
          serviceType,
          purpose: purpose.trim(),
          deliveryMethod,
          updatedAt: serverTimestamp(),
        });
        setFormSuccess('Perubahan permohonan layanan PTSP berhasil disimpan.');
        resetForm();
        await loadMyRequests();
      } else {
        const docId = `ptsp_${user.uid.slice(0, 12)}_${Date.now()}`;
        const suffix = Math.random().toString(36).substring(2, 6).toUpperCase();
        const ticketNumber = `PTSP-2026-${suffix}${String(Date.now()).slice(-3)}`;

        await setDoc(doc(db, 'ptsp_requests', docId), {
          requesterUid: user.uid,
          ticketNumber,
          requesterName: requesterName.trim(),
          requesterRole,
          phone: phone.trim(),
          studentName: studentName.trim(),
          nisnOrNip: nisnOrNip.trim(),
          serviceType,
          purpose: purpose.trim(),
          deliveryMethod,
          status: 'diajukan',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setFormSuccess(
          `Permohonan layanan PTSP berhasil dikirim dengan nomor tiket ${ticketNumber}.`
        );
        resetForm();
        await loadMyRequests();
      }
    } catch (error) {
      handleFirestoreError(
        error,
        editingId ? OperationType.UPDATE : OperationType.CREATE,
        editingId ? `ptsp_requests/${editingId}` : 'ptsp_requests'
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
          Kementerian Agama RI · MTsN 3 Buton Tengah · Mawasangka
        </p>
        <h1 className="font-serif text-3xl lg:text-4xl font-semibold text-stone-900 tracking-tight mb-3">
          Pelayanan Terpadu Satu Pintu (PTSP)
        </h1>
        <p className="text-sm text-stone-600 leading-relaxed max-w-3xl mb-4">
          Pusat pengajuan layanan surat-menyurat, legalisir dokumen, mutasi peserta didik, serta
          layanan informasi madrasah secara daring maupun loket tatap muka. Seluruh layanan PTSP
          MTsN 3 Buton Tengah bebas biaya dan terpantau nomor tiketnya.
        </p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-stone-500 tabular-nums">
          <span>Loket Tatap Muka: Senin – Sabtu, 07:30 – 14:00 WITA</span>
          <span aria-hidden="true">·</span>
          <span>Biaya Layanan: Gratis</span>
          <span aria-hidden="true">·</span>
          <span>Standar Penyelesaian: 1–3 Hari Kerja</span>
        </div>
      </div>

      {/* Catalog of 6 Core Madrasah PTSP Services */}
      <section className="mb-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-5">
          <div>
            <h2 className="font-serif text-xl font-semibold text-stone-900">
              Jenis Layanan Administrasi PTSP
            </h2>
            <p className="text-xs text-stone-500 mt-1">
              Pilih jenis layanan di bawah ini untuk langsung mengisi formulir permohonan.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {PTSP_SERVICES.map((svc) => (
            <article
              key={svc.type}
              className="bg-white border border-stone-200 rounded-xl p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-baseline justify-between gap-3 mb-2">
                  <span className="font-mono text-xs font-semibold text-[#1E3A8A] tabular-nums">
                    {svc.number}
                  </span>
                  <span className="text-xs text-stone-500 tabular-nums">
                    Estimasi {svc.sla}
                  </span>
                </div>
                <h3 className="text-base font-semibold text-stone-900 mb-2">{svc.type}</h3>
                <p className="text-xs text-stone-600 leading-relaxed">{svc.requirements}</p>
              </div>
              <div className="pt-3 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => handleChooseService(svc.type)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E3A8A] hover:underline cursor-pointer"
                >
                  Ajukan Layanan Ini
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Sign-In Gate or Authenticated PTSP Workspace */}
      {!authReady ? (
        <div className="h-48 bg-white border border-stone-200 rounded-xl animate-pulse" />
      ) : !user ? (
        <section
          ref={formRef}
          id="formulir-ptsp"
          className="bg-white border border-stone-200 rounded-xl p-8 sm:p-10 max-w-2xl"
        >
          <div className="flex items-center gap-3 text-[#1E3A8A] mb-3">
            <ClipboardList className="w-5 h-5" />
            <h2 className="font-serif text-2xl font-semibold text-stone-900">
              Masuk untuk Mengajukan Layanan &amp; Melacak Tiket
            </h2>
          </div>
          <p className="text-sm text-stone-600 leading-relaxed mb-6">
            Untuk menjaga kerahasiaan data pemohon (nomor WhatsApp, NISN/NIP, dan berkas surat),
            pengajuan permohonan PTSP dan pemantauan status penyelesaian memerlukan akun Google
            yang terverifikasi.
          </p>
          {authError && <p className="text-xs text-[#B91C1C] mb-4">{authError}</p>}
          <button
            type="button"
            disabled={signingIn}
            onClick={() => void signInWithGoogle()}
            className="inline-flex items-center gap-2.5 px-6 py-3 bg-[#1E3A8A] text-white text-sm font-semibold rounded-lg hover:bg-[#172D6E] transition-colors disabled:opacity-60 cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            {signingIn ? 'Menghubungkan Akun...' : 'Masuk dengan Google untuk Ajukan PTSP'}
          </button>
        </section>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Submission Form */}
          <section
            ref={formRef}
            id="formulir-ptsp"
            className="lg:col-span-7 bg-white border border-stone-200 rounded-xl p-6 sm:p-8"
          >
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-stone-200 mb-6">
              <div>
                <h2 className="font-serif text-2xl font-semibold text-stone-900">
                  {editingId ? 'Perbarui Permohonan PTSP' : 'Formulir Permohonan Layanan PTSP'}
                </h2>
                <p className="text-xs text-stone-500 mt-1">Akun pemohon: {user.email}</p>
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
                  01. Identitas Pemohon
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-stone-700 mb-1">
                      Nama Lengkap Pemohon
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={120}
                      value={requesterName}
                      onChange={(e) => setRequesterName(e.target.value)}
                      placeholder="Contoh: Wa Ode Siti Rahmawati"
                      className="w-full px-3 py-2 text-sm border border-stone-200 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-stone-700 mb-1">
                      Status Pemohon
                    </label>
                    <select
                      value={requesterRole}
                      onChange={(e) => setRequesterRole(e.target.value as PtspRequesterRole)}
                      className="w-full px-3 py-2 text-sm bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
                    >
                      <option value="Siswa">Siswa</option>
                      <option value="Orang Tua / Wali">Orang Tua / Wali</option>
                      <option value="Alumni">Alumni</option>
                      <option value="Guru / Pegawai">Guru / Pegawai</option>
                      <option value="Masyarakat Umum">Masyarakat Umum</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-stone-700 mb-1">
                      No. Telepon / WhatsApp Aktif
                    </label>
                    <input
                      type="tel"
                      required
                      maxLength={20}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="081234567890"
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-stone-200 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-stone-700 mb-1">
                      Nama Siswa Terkait (Opsional)
                    </label>
                    <input
                      type="text"
                      maxLength={120}
                      value={studentName}
                      onChange={(e) => setStudentName(e.target.value)}
                      placeholder="Jika diwakilkan orang tua/wali"
                      className="w-full px-3 py-2 text-sm border border-stone-200 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-stone-700 mb-1">
                      NISN / NIP (Opsional, Angka)
                    </label>
                    <input
                      type="text"
                      maxLength={20}
                      value={nisnOrNip}
                      onChange={(e) => setNisnOrNip(e.target.value.replace(/\D/g, ''))}
                      placeholder="0141234567"
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-stone-200 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-stone-100">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-500 mb-3">
                  02. Rincian Layanan &amp; Pengambilan
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-stone-700 mb-1">
                      Jenis Layanan PTSP
                    </label>
                    <select
                      value={serviceType}
                      onChange={(e) => setServiceType(e.target.value as PtspServiceType)}
                      className="w-full px-3 py-2 text-sm bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
                    >
                      {PTSP_SERVICES.map((svc) => (
                        <option key={svc.type} value={svc.type}>
                          {svc.type}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-stone-700 mb-1">
                      Metode Pengambilan Hasil
                    </label>
                    <select
                      value={deliveryMethod}
                      onChange={(e) => setDeliveryMethod(e.target.value as PtspDeliveryMethod)}
                      className="w-full px-3 py-2 text-sm bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
                    >
                      <option value="Ambil di Loket PTSP Madrasah">
                        Ambil di Loket PTSP Madrasah
                      </option>
                      <option value="Kirim Digital via WhatsApp Resmi">
                        Kirim Digital via WhatsApp Resmi
                      </option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-stone-700 mb-1">
                      Keperluan &amp; Keterangan Tambahan (10–600 Karakter)
                    </label>
                    <textarea
                      required
                      rows={4}
                      maxLength={600}
                      value={purpose}
                      onChange={(e) => setPurpose(e.target.value)}
                      placeholder="Tuliskan kelas/tahun lulus serta tujuan pengajuan surat atau dokumen yang dibutuhkan..."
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
                    ? 'Mengirim Permohonan...'
                    : editingId
                    ? 'Simpan Perubahan Tiket'
                    : 'Kirim Permohonan PTSP'}
                </button>
              </div>
            </form>
          </section>

          {/* Ticket History & Tracker */}
          <aside className="lg:col-span-5 space-y-6">
            <div className="bg-white border border-stone-200 rounded-xl p-6">
              <h2 className="font-serif text-xl font-semibold text-stone-900 mb-1">
                Riwayat &amp; Pelacakan Tiket PTSP
              </h2>
              <p className="text-xs text-stone-500 mb-5">
                Status pemrosesan oleh petugas Tata Usaha MTsN 3 Buton Tengah tampil langsung di
                panel ini.
              </p>

              {loadingRequests ? (
                <div className="space-y-3">
                  <div className="h-24 bg-stone-100 rounded-lg animate-pulse" />
                </div>
              ) : requests.length === 0 ? (
                <div className="border border-stone-200 rounded-lg p-6 text-center bg-[#FAF9F6]">
                  <p className="text-sm font-medium text-stone-800 mb-1">
                    Belum ada permohonan layanan terkirim
                  </p>
                  <p className="text-xs text-stone-500">
                    Isi formulir di samping untuk memperoleh nomor tiket antrean PTSP.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {requests.map((req) => (
                    <div
                      key={req.id}
                      className="border border-stone-200 rounded-xl p-5 bg-[#FAF9F6]"
                    >
                      <div className="flex items-start justify-between gap-2 mb-3">
                        <div>
                          <p className="font-mono text-xs font-semibold text-[#1E3A8A] tabular-nums">
                            {req.ticketNumber}
                          </p>
                          <h3 className="text-base font-semibold text-stone-900 mt-0.5">
                            {req.serviceType}
                          </h3>
                        </div>
                        <PtspStatusLabel status={req.status} />
                      </div>

                      <dl className="grid grid-cols-2 gap-y-2 gap-x-4 text-xs border-t border-stone-200 pt-3 mb-3">
                        <div>
                          <dt className="text-stone-500">Pemohon</dt>
                          <dd className="text-stone-800 font-medium">{req.requesterName}</dd>
                        </div>
                        <div>
                          <dt className="text-stone-500">Peran</dt>
                          <dd className="text-stone-800">{req.requesterRole}</dd>
                        </div>
                        <div className="col-span-2">
                          <dt className="text-stone-500">Pengambilan</dt>
                          <dd className="text-stone-800">{req.deliveryMethod}</dd>
                        </div>
                      </dl>

                      <p className="text-xs text-stone-600 line-clamp-2 mb-3">{req.purpose}</p>

                      {req.staffNotes && (
                        <div className="mb-4 p-3 rounded-lg bg-white border border-stone-200 text-xs text-stone-700">
                          <span className="font-semibold text-stone-900">Catatan Petugas: </span>
                          {req.staffNotes}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setPrintableTicket(req)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white border border-stone-200 rounded-lg text-stone-800 hover:border-[#1E3A8A] cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          Bukti Tiket
                        </button>
                        {req.status === 'diajukan' && (
                          <button
                            type="button"
                            onClick={() => handleStartEdit(req)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#1E3A8A] hover:underline cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            Ubah Permohonan
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {printableTicket && (
              <div
                role="dialog"
                aria-modal="true"
                className="fixed inset-0 z-50 bg-stone-900/50 backdrop-blur-xs flex items-center justify-center p-4"
              >
                <div className="bg-white border border-stone-200 rounded-xl max-w-lg w-full p-6 sm:p-8">
                  <div className="border-b border-stone-200 pb-4 mb-4 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-xs uppercase tracking-wider text-stone-500">
                        PTSP MTsN 3 Buton Tengah · Mawasangka
                      </p>
                      <h3 className="font-serif text-xl font-semibold text-stone-900">
                        Tanda Terima Layanan PTSP
                      </h3>
                    </div>
                    <span className="font-mono text-xs font-semibold text-[#1E3A8A] tabular-nums">
                      {printableTicket.ticketNumber}
                    </span>
                  </div>

                  <dl className="space-y-2.5 text-sm mb-6">
                    <div className="flex justify-between gap-4 py-1 border-b border-stone-100">
                      <dt className="text-stone-500">Jenis Layanan</dt>
                      <dd className="font-medium text-stone-900 text-right">
                        {printableTicket.serviceType}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4 py-1 border-b border-stone-100">
                      <dt className="text-stone-500">Nama Pemohon</dt>
                      <dd className="text-stone-800 text-right">
                        {printableTicket.requesterName} ({printableTicket.requesterRole})
                      </dd>
                    </div>
                    {printableTicket.studentName && (
                      <div className="flex justify-between gap-4 py-1 border-b border-stone-100">
                        <dt className="text-stone-500">Siswa Terkait</dt>
                        <dd className="text-stone-800 text-right">
                          {printableTicket.studentName}
                          {printableTicket.nisnOrNip ? ` (${printableTicket.nisnOrNip})` : ''}
                        </dd>
                      </div>
                    )}
                    <div className="flex justify-between gap-4 py-1 border-b border-stone-100">
                      <dt className="text-stone-500">Metode Pengambilan</dt>
                      <dd className="text-stone-800 text-right">{printableTicket.deliveryMethod}</dd>
                    </div>
                    <div className="flex justify-between gap-4 py-1 border-b border-stone-100">
                      <dt className="text-stone-500">Status Layanan</dt>
                      <dd className="text-right">
                        <PtspStatusLabel status={printableTicket.status} />
                      </dd>
                    </div>
                  </dl>

                  <div className="flex items-center justify-end gap-3 print:hidden">
                    <button
                      type="button"
                      onClick={() => setPrintableTicket(null)}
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
                      Cetak Bukti Tiket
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
