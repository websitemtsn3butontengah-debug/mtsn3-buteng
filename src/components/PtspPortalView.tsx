import React, { useCallback, useEffect, useRef, useState } from 'react';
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
  Headset,
  LogIn,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  PieChart,
  Printer,
  ShieldCheck,
  Star,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  db,
  handleFirestoreError,
  isTransientOfflineError,
  OperationType,
} from '../firebase';
import {
  DEFAULT_PTSP_CONTACT,
  formatPtspStatusLabel,
  normalizeWhatsAppDigits,
  PtspContactSetting,
  PtspDeliveryMethod,
  PtspRequest,
  PtspRequesterRole,
  PtspServiceType,
  PtspStatus,
  PtspSurveyServiceType,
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
    requirements:
      'NISN siswa, nama kelas aktif, dan keperluan (beasiswa PIP/KIP, tunjangan, atau lomba).',
  },
  {
    number: '02.',
    type: 'Legalisir Ijazah / Rapor',
    sla: '1–2 Hari Kerja',
    requirements:
      'Sebutkan jenis dokumen, tahun lulus/semester, dan jumlah lembar yang dilegalisir (bawa asli saat pengambilan).',
  },
  {
    number: '03.',
    type: 'Mutasi / Pindah Sekolah',
    sla: '2–3 Hari Kerja',
    requirements:
      'Nama madrasah/sekolah tujuan, alasan mutasi, dan surat keterangan bersedia menerima jika pindah keluar.',
  },
  {
    number: '04.',
    type: 'Surat Keterangan Berkelakuan Baik',
    sla: '1 Hari Kerja',
    requirements:
      'Data siswa aktif/alumni serta tujuan penerbitan surat keterangan dari madrasah.',
  },
  {
    number: '05.',
    type: 'Pengambilan Ijazah / SKL',
    sla: '1 Hari Kerja',
    requirements:
      'Tahun kelulusan alumni dan nomor kontak aktif untuk konfirmasi jadwal pengambilan di loket TU.',
  },
  {
    number: '06.',
    type: 'Layanan Informasi & Pengaduan',
    sla: '1–2 Hari Kerja',
    requirements:
      'Pertanyaan resmi terkait layanan madrasah, informasi PPDB, izin penelitian, atau masukan masyarakat.',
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

function PtspMobileDeskIllustration() {
  return (
    <div
      className="w-full h-full min-h-[280px] sm:min-h-[340px] rounded-2xl bg-[#E9F6FA] border border-[#D4EAF2] p-6 sm:p-8 flex items-center justify-center relative overflow-hidden"
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 420 340"
        className="w-full max-w-[360px] h-auto"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Subtle decorative background accents */}
        <circle cx="72" cy="70" r="6" fill="#B6E1EE" />
        <circle cx="352" cy="96" r="5" fill="#9FD4E4" />
        <circle cx="340" cy="285" r="7" fill="#BCE3EE" />
        <path d="M58 242h12M64 236v12" stroke="#8AC9DC" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M358 46h10M363 41v10" stroke="#8AC9DC" strokeWidth="2.5" strokeLinecap="round" />

        {/* Smartphone body */}
        <rect
          x="126"
          y="24"
          width="168"
          height="292"
          rx="20"
          fill="#FFFFFF"
          stroke="#CBD5E1"
          strokeWidth="2"
        />
        {/* Inner screen */}
        <rect x="137" y="42" width="146" height="252" rx="12" fill="#E6E1FB" />
        {/* Top speaker bar */}
        <rect x="190" y="31" width="40" height="4" rx="2" fill="#CBD5E1" />
        {/* Home indicator */}
        <rect x="194" y="302" width="32" height="5" rx="2.5" fill="#CBD5E1" />

        {/* Avatar 1 (Top right inside phone) */}
        <circle cx="236" cy="108" r="34" fill="#FFFFFF" />
        <circle cx="236" cy="108" r="30" fill="#F1F5F9" />
        <path
          d="M214 134c4-11 13-16 22-16s18 5 22 16"
          fill="#EA580C"
        />
        <circle cx="236" cy="98" r="12" fill="#8D5524" />
        <path
          d="M223 98c0-9 6-15 13-15s13 6 13 15c-3-4-8-6-13-6s-10 2-13 6z"
          fill="#1E293B"
        />

        {/* Avatar 2 (Bottom left inside phone) */}
        <circle cx="182" cy="212" r="34" fill="#FFFFFF" />
        <circle cx="182" cy="212" r="30" fill="#F1F5F9" />
        <path
          d="M160 238c4-11 13-16 22-16s18 5 22 16"
          fill="#1E3A8A"
        />
        <circle cx="182" cy="202" r="12" fill="#F1C27D" />
        <path
          d="M168 202c0-9 6-16 14-16s14 7 14 16c-3-3-8-5-14-5s-11 2-14 5z"
          fill="#0F172A"
        />

        {/* Left overlapping chat card */}
        <g>
          <rect
            x="44"
            y="84"
            width="148"
            height="68"
            rx="10"
            fill="#FFFFFF"
            stroke="#E2E8F0"
            strokeWidth="1.5"
          />
          <path d="M168 152l14 10-4-12z" fill="#FFFFFF" />
          <rect x="60" y="99" width="88" height="8" rx="3" fill="#4F46E5" />
          <rect x="60" y="114" width="114" height="8" rx="3" fill="#6366F1" />
          <rect x="60" y="129" width="76" height="8" rx="3" fill="#818CF8" />
        </g>

        {/* Right overlapping chat card */}
        <g>
          <rect
            x="228"
            y="182"
            width="148"
            height="68"
            rx="10"
            fill="#FFFFFF"
            stroke="#E2E8F0"
            strokeWidth="1.5"
          />
          <path d="M250 250l-14 10 4-12z" fill="#FFFFFF" />
          <rect x="244" y="197" width="82" height="8" rx="3" fill="#4F46E5" />
          <rect x="244" y="212" width="114" height="8" rx="3" fill="#6366F1" />
          <rect x="244" y="227" width="96" height="8" rx="3" fill="#818CF8" />
        </g>
      </svg>
    </div>
  );
}

function StarRatingRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (val: number) => void;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-2.5 border-b border-stone-100 last:border-b-0">
      <span className="text-xs font-medium text-stone-800">{label}</span>
      <div className="flex items-center gap-1.5">
        {[1, 2, 3, 4, 5].map((star) => {
          const active = star <= value;
          return (
            <button
              key={star}
              type="button"
              onClick={() => onChange(star)}
              aria-label={`${label}: ${star} bintang`}
              className="p-1 rounded hover:bg-stone-100 transition-colors cursor-pointer"
            >
              <Star
                className={`w-5 h-5 ${
                  active ? 'fill-amber-400 text-amber-500' : 'text-stone-300'
                }`}
              />
            </button>
          );
        })}
        <span className="ml-1.5 font-mono text-xs font-semibold text-stone-700 tabular-nums w-8 text-right">
          {value}/5
        </span>
      </div>
    </div>
  );
}

export function PtspPortalView() {
  const { user, authReady, signInWithGoogle, signingIn, authError } = useAuth();
  const formRef = useRef<HTMLElement | null>(null);

  const [contact, setContact] = useState<Omit<PtspContactSetting, 'updatedAt'>>(
    DEFAULT_PTSP_CONTACT
  );
  const [requests, setRequests] = useState<PtspRequest[]>([]);
  const [loadingRequests, setLoadingRequests] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [printableTicket, setPrintableTicket] = useState<PtspRequest | null>(null);

  // Action Modals (WhatsApp Info & SKM Survey)
  const [waModalOpen, setWaModalOpen] = useState(false);
  const [skmModalOpen, setSkmModalOpen] = useState(false);
  const [skmSubmitting, setSkmSubmitting] = useState(false);
  const [skmSuccess, setSkmSuccess] = useState<string | null>(null);
  const [skmError, setSkmError] = useState<string | null>(null);
  const [mySurveyCount, setMySurveyCount] = useState(0);

  // PTSP Form State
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

  // SKM Survey Form State
  const [surveyName, setSurveyName] = useState('');
  const [surveyRole, setSurveyRole] = useState<PtspRequesterRole>('Masyarakat Umum');
  const [surveyService, setSurveyService] = useState<PtspSurveyServiceType>('Layanan Umum PTSP');
  const [speedRating, setSpeedRating] = useState(5);
  const [clarityRating, setClarityRating] = useState(5);
  const [attitudeRating, setAttitudeRating] = useState(5);
  const [overallRating, setOverallRating] = useState(5);
  const [surveyComment, setSurveyComment] = useState('');

  const loadContactSettings = useCallback(async () => {
    try {
      const snap = await getDoc(doc(db, 'site_settings', 'ptsp'));
      if (snap.exists()) {
        const data = snap.data() as PtspContactSetting;
        setContact({
          officeLocation: data.officeLocation || DEFAULT_PTSP_CONTACT.officeLocation,
          serviceHours: data.serviceHours || DEFAULT_PTSP_CONTACT.serviceHours,
          officePhone: data.officePhone || '',
          whatsappNumber: data.whatsappNumber || '',
          email: data.email || DEFAULT_PTSP_CONTACT.email,
        });
      }
    } catch (error) {
      if (!isTransientOfflineError(error)) {
        handleFirestoreError(error, OperationType.GET, 'site_settings/ptsp');
      }
    }
  }, []);

  const loadMyRequests = useCallback(async () => {
    if (!authReady || !user) {
      setRequests([]);
      setMySurveyCount(0);
      return;
    }
    setLoadingRequests(true);
    try {
      const [reqSnap, surveySnap] = await Promise.all([
        getDocs(
          query(
            collection(db, 'ptsp_requests'),
            where('requesterUid', '==', user.uid),
            orderBy('createdAt', 'desc'),
            limit(15)
          )
        ),
        getDocs(
          query(
            collection(db, 'ptsp_surveys'),
            where('respondentUid', '==', user.uid),
            limit(20)
          )
        ),
      ]);
      setRequests(
        reqSnap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<PtspRequest, 'id'>),
        }))
      );
      setMySurveyCount(surveySnap.size);
    } catch (error) {
      if (isTransientOfflineError(error)) {
        setFormError(
          'Gagal memuat riwayat pengajuan dari server karena koneksi sedang lambat/offline. Silakan segarkan halaman atau coba kembali beberapa saat lagi.'
        );
      } else {
        handleFirestoreError(error, OperationType.LIST, 'ptsp_requests');
      }
    } finally {
      setLoadingRequests(false);
    }
  }, [authReady, user]);

  useEffect(() => {
    void loadContactSettings();
  }, [loadContactSettings]);

  useEffect(() => {
    void loadMyRequests();
  }, [loadMyRequests]);

  useEffect(() => {
    if (user?.displayName && !requesterName && !editingId) {
      setRequesterName(user.displayName);
    }
    if (user?.displayName && !surveyName) {
      setSurveyName(user.displayName);
    }
  }, [user, requesterName, editingId, surveyName]);

  const scrollToForm = (preferredDelivery?: PtspDeliveryMethod) => {
    if (preferredDelivery) {
      setDeliveryMethod(preferredDelivery);
    }
    setWaModalOpen(false);
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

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

  const handleSubmitSurvey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSkmError(null);
    setSkmSuccess(null);

    const trimmedName = surveyName.trim();
    if (trimmedName.length < 2 || trimmedName.length > 120) {
      setSkmError('Nama responden wajib diisi antara 2 hingga 120 karakter.');
      return;
    }

    setSkmSubmitting(true);
    const surveyId = `skm_${user.uid.slice(0, 12)}_${Date.now()}`;
    try {
      await setDoc(doc(db, 'ptsp_surveys', surveyId), {
        respondentUid: user.uid,
        respondentName: trimmedName,
        respondentRole: surveyRole,
        serviceType: surveyService,
        speedRating,
        clarityRating,
        attitudeRating,
        overallRating,
        comment: surveyComment.trim().slice(0, 600),
        createdAt: serverTimestamp(),
      });
      setSkmSuccess(
        'Terima kasih! Penilaian Survei Kepuasan Masyarakat Anda telah tercatat untuk evaluasi mutu layanan MTsN 3 Buton Tengah.'
      );
      setSurveyComment('');
      await loadMyRequests();
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `ptsp_surveys/${surveyId}`);
    } finally {
      setSkmSubmitting(false);
    }
  };

  const waDigits = normalizeWhatsAppDigits(contact.whatsappNumber || '');
  const waHref = waDigits
    ? `https://wa.me/${waDigits}?text=${encodeURIComponent(
        'Assalamu’alaikum Admin PTSP MTsN 3 Buton Tengah, saya ingin mengajukan/menanyakan layanan administrasi madrasah.'
      )}`
    : null;

  return (
    <main className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 lg:py-12">
      {/* Hero Split Matching Institutional PTSP Front Desk Layout */}
      <section className="bg-white border border-stone-200 rounded-2xl p-6 sm:p-8 lg:p-10 mb-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Left Column: Title, Numbered Contact Channels, and 3 Action Buttons */}
          <div className="lg:col-span-6 space-y-6">
            <div>
              <p className="text-xs font-medium tracking-widest uppercase text-stone-500 mb-2">
                Kementerian Agama RI · MTsN 3 Buton Tengah
              </p>
              <h1 className="font-serif text-3xl sm:text-4xl lg:text-[42px] font-semibold text-stone-900 leading-[1.12] tracking-tight">
                Pelayanan Terpadu Satu Pintu
              </h1>
            </div>

            <ol className="space-y-4 text-sm sm:text-base text-stone-700 leading-relaxed">
              <li className="flex items-start gap-2.5">
                <span className="font-semibold text-stone-900 tabular-nums shrink-0">1.</span>
                <div>
                  <p className="font-medium text-stone-900">
                    Kantor Pelayanan Terpadu Satu Pintu MTsN 3 Buton Tengah
                  </p>
                  <p className="text-xs sm:text-sm text-stone-600 mt-0.5 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                    <span>{contact.officeLocation}</span>
                  </p>
                  <p className="text-xs sm:text-sm text-stone-600 mt-0.5 tabular-nums">
                    Jam Layanan: {contact.serviceHours}
                    {contact.officePhone ? (
                      <>
                        {' · Telp: '}
                        <span className="font-mono font-semibold text-stone-900">
                          {contact.officePhone}
                        </span>
                      </>
                    ) : null}
                  </p>
                </div>
              </li>

              <li className="flex items-start gap-2.5">
                <span className="font-semibold text-stone-900 tabular-nums shrink-0">2.</span>
                <div>
                  <p className="font-medium text-stone-900">Email MTsN 3 Buton Tengah</p>
                  <a
                    href={`mailto:${contact.email}`}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-stone-900 hover:text-[#1E3A8A] break-all mt-0.5"
                  >
                    <Mail className="w-3.5 h-3.5 text-[#1E3A8A] shrink-0" />
                    {contact.email}
                  </a>
                </div>
              </li>
            </ol>

            {/* Stacked 3 Core PTSP Action Buttons */}
            <div className="flex flex-col gap-3 w-full sm:max-w-[320px] pt-1">
              {waHref ? (
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2.5 px-5 py-3.5 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-semibold transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4 shrink-0" />
                  WhatsApp Kantor PTSP Online
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => setWaModalOpen(true)}
                  className="inline-flex items-center justify-center gap-2.5 px-5 py-3.5 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4 shrink-0" />
                  WhatsApp Kantor PTSP Online
                </button>
              )}

              <button
                type="button"
                onClick={() => scrollToForm()}
                className="inline-flex items-center justify-center gap-2.5 px-5 py-3.5 rounded-lg bg-[#1E3A8A] hover:bg-[#172D6E] text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
              >
                <Headset className="w-4 h-4 shrink-0" />
                Layanan PTSP Online
              </button>

              <button
                type="button"
                onClick={() => {
                  setSkmError(null);
                  setSkmSuccess(null);
                  setSkmModalOpen(true);
                }}
                className="inline-flex items-center justify-center gap-2.5 px-5 py-3.5 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
              >
                <PieChart className="w-4 h-4 shrink-0" />
                Survei Kepuasan Masyarakat
              </button>
            </div>
          </div>

          {/* Right Column: Clean Digital Desk Mobile Illustration */}
          <div className="lg:col-span-6">
            <PtspMobileDeskIllustration />
          </div>
        </div>
      </section>

      {/* Catalog of 6 Core Madrasah PTSP Services */}
      <section className="mb-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-5">
          <div>
            <h2 className="font-serif text-xl font-semibold text-stone-900">
              Jenis Layanan Administrasi PTSP
            </h2>
            <p className="text-xs text-stone-500 mt-1">
              Seluruh layanan bebas biaya (gratis) · Pilih jenis layanan di bawah untuk langsung
              mengisi formulir permohonan.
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
            pengajuan permohonan PTSP Online dan pemantauan status penyelesaian memerlukan akun
            Google yang terverifikasi.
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
                  {editingId ? 'Perbarui Permohonan PTSP' : 'Formulir Layanan PTSP Online'}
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

              {mySurveyCount > 0 && (
                <p className="mt-4 pt-3 border-t border-stone-100 text-xs text-stone-500 tabular-nums">
                  Anda telah mengirimkan {mySurveyCount} tanggapan Survei Kepuasan Masyarakat.
                </p>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* WhatsApp Fallback Modal (when official WA number hasn't been configured by admin yet) */}
      {waModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-stone-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setWaModalOpen(false)}
        >
          <div
            className="bg-white border border-stone-200 rounded-2xl max-w-md w-full p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-stone-200 pb-3">
              <div className="flex items-center gap-2.5 text-[#16A34A]">
                <MessageCircle className="w-5 h-5" />
                <h3 className="font-serif text-xl font-semibold text-stone-900">
                  WhatsApp Kantor PTSP Online
                </h3>
              </div>
              <button
                type="button"
                aria-label="Tutup dialog"
                onClick={() => setWaModalOpen(false)}
                className="p-1 text-stone-400 hover:text-stone-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-sm text-stone-600 leading-relaxed">
              Nomor WhatsApp resmi loket PTSP belum diisikan oleh operator madrasah di pengaturan
              SIAKAD. Anda dapat langsung mengirim permohonan melalui{' '}
              <strong>Layanan PTSP Online</strong> dan memilih pengiriman hasil via WhatsApp, atau
              menghubungi email resmi madrasah.
            </p>

            <div className="bg-[#FAF9F6] border border-stone-200 rounded-lg p-3.5 text-xs space-y-1.5 text-stone-700">
              <p className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-[#1E3A8A] shrink-0" />
                <span>{contact.email}</span>
              </p>
              {contact.officePhone && (
                <p className="flex items-center gap-2 font-mono tabular-nums">
                  <Phone className="w-3.5 h-3.5 text-[#1E3A8A] shrink-0" />
                  <span>{contact.officePhone}</span>
                </p>
              )}
            </div>

            <div className="flex flex-col sm:flex-row justify-end gap-2 pt-2">
              <a
                href={`mailto:${contact.email}`}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold border border-stone-200 rounded-lg text-stone-700 hover:bg-stone-50"
              >
                <Mail className="w-3.5 h-3.5" />
                Kirim Email
              </a>
              <button
                type="button"
                onClick={() => scrollToForm('Kirim Digital via WhatsApp Resmi')}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#16A34A] text-white rounded-lg hover:bg-[#15803D] cursor-pointer"
              >
                Ajukan via Formulir PTSP
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Survei Kepuasan Masyarakat (SKM) Modal */}
      {skmModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-stone-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSkmModalOpen(false)}
        >
          <div
            className="bg-white border border-stone-200 rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 sm:p-7 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-stone-200 pb-3">
              <div>
                <p className="text-xs uppercase tracking-wider text-[#DC2626] font-semibold">
                  Zona Integritas · MTsN 3 Buton Tengah
                </p>
                <h3 className="font-serif text-xl font-semibold text-stone-900 mt-0.5">
                  Survei Kepuasan Masyarakat (SKM)
                </h3>
              </div>
              <button
                type="button"
                aria-label="Tutup survei"
                onClick={() => setSkmModalOpen(false)}
                className="p-1 text-stone-400 hover:text-stone-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {!user ? (
              <div className="space-y-4">
                <p className="text-sm text-stone-600 leading-relaxed">
                  Masuk dengan akun Google Anda untuk mengisi Survei Kepuasan Masyarakat terhadap
                  pelayanan PTSP MTsN 3 Buton Tengah. Penilaian Anda langsung terekam untuk
                  peningkatan mutu layanan publik.
                </p>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setSkmModalOpen(false)}
                    className="px-4 py-2 text-xs font-semibold border border-stone-200 rounded-lg text-stone-700 cursor-pointer"
                  >
                    Tutup
                  </button>
                  <button
                    type="button"
                    disabled={signingIn}
                    onClick={() => void signInWithGoogle()}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#1E3A8A] text-white rounded-lg hover:bg-[#172D6E] cursor-pointer"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    {signingIn ? 'Menghubungkan...' : 'Masuk dengan Google'}
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmitSurvey} className="space-y-4">
                {skmError && (
                  <div className="p-3 rounded-lg border border-[#B91C1C]/30 bg-[#B91C1C]/5 text-xs text-[#B91C1C]">
                    {skmError}
                  </div>
                )}
                {skmSuccess && (
                  <div className="p-3.5 rounded-lg border border-[#14532D]/30 bg-[#14532D]/5 text-xs text-[#14532D] flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{skmSuccess}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-stone-700 mb-1">
                      Nama Responden
                    </label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      maxLength={120}
                      value={surveyName}
                      onChange={(e) => setSurveyName(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-stone-200 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-stone-700 mb-1">
                      Status Responden
                    </label>
                    <select
                      value={surveyRole}
                      onChange={(e) => setSurveyRole(e.target.value as PtspRequesterRole)}
                      className="w-full px-3 py-2 text-sm bg-white border border-stone-200 rounded-lg"
                    >
                      <option value="Siswa">Siswa</option>
                      <option value="Orang Tua / Wali">Orang Tua / Wali</option>
                      <option value="Alumni">Alumni</option>
                      <option value="Guru / Pegawai">Guru / Pegawai</option>
                      <option value="Masyarakat Umum">Masyarakat Umum</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1">
                    Layanan yang Dinilai
                  </label>
                  <select
                    value={surveyService}
                    onChange={(e) => setSurveyService(e.target.value as PtspSurveyServiceType)}
                    className="w-full px-3 py-2 text-sm bg-white border border-stone-200 rounded-lg"
                  >
                    <option value="Layanan Umum PTSP">Layanan Umum PTSP</option>
                    {PTSP_SERVICES.map((svc) => (
                      <option key={svc.type} value={svc.type}>
                        {svc.type}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="bg-[#FAF9F6] border border-stone-200 rounded-xl px-4 py-2">
                  <StarRatingRow
                    label="Kecepatan Penyelesaian"
                    value={speedRating}
                    onChange={setSpeedRating}
                  />
                  <StarRatingRow
                    label="Kejelasan Informasi & Prosedur"
                    value={clarityRating}
                    onChange={setClarityRating}
                  />
                  <StarRatingRow
                    label="Keramahan & Sikap Petugas"
                    value={attitudeRating}
                    onChange={setAttitudeRating}
                  />
                  <StarRatingRow
                    label="Kepuasan Keseluruhan"
                    value={overallRating}
                    onChange={setOverallRating}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1">
                    Saran &amp; Masukan Perbaikan (Opsional)
                  </label>
                  <textarea
                    rows={3}
                    maxLength={600}
                    value={surveyComment}
                    onChange={(e) => setSurveyComment(e.target.value)}
                    placeholder="Sampaikan apresiasi atau saran agar layanan PTSP semakin cepat dan transparan..."
                    className="w-full px-3 py-2 text-sm border border-stone-200 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setSkmModalOpen(false)}
                    className="px-4 py-2 text-xs font-semibold border border-stone-200 rounded-lg text-stone-700 cursor-pointer"
                  >
                    Tutup
                  </button>
                  <button
                    type="submit"
                    disabled={skmSubmitting}
                    className="px-5 py-2 text-xs font-semibold bg-[#DC2626] text-white rounded-lg hover:bg-[#B91C1C] cursor-pointer disabled:opacity-60"
                  >
                    {skmSubmitting ? 'Mengirim Survei...' : 'Kirim Penilaian SKM'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Printable Ticket Modal */}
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
    </main>
  );
}
