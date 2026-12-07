import { useEffect, useRef, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  FileCheck2,
  FileText,
  FolderCheck,
  Mail,
  Megaphone,
  MessageCircle,
  Scale,
  ShieldCheck,
} from 'lucide-react';
import { db } from '../firebase';
import {
  DEFAULT_PTSP_CONTACT,
  normalizeWhatsAppDigits,
  PtspContactSetting,
} from '../types/academic';
import { AppSection } from './Navbar';

interface ZiPortalViewProps {
  onNavigate: (section: AppSection) => void;
}

type ZiMenuTab = 'evidence' | 'laporan' | 'pengaduan' | 'standar';

interface ZiArea {
  id: string;
  number: string;
  shortTitle: string;
  title: string;
  leadUnit: string;
  objective: string;
  evidences: string[];
}

const ZI_MENU_BUTTONS: {
  id: ZiMenuTab;
  label: string;
}[] = [
  { id: 'evidence', label: 'Evidence Zona Integritas' },
  { id: 'laporan', label: 'Laporan - Laporan' },
  { id: 'pengaduan', label: 'Pengaduan Masyarakat' },
  { id: 'standar', label: 'Standar Pelayanan Masyarakat' },
];

const ZI_AREAS: ZiArea[] = [
  {
    id: 'manajemen_perubahan',
    number: '01.',
    shortTitle: 'Manajemen Perubahan',
    title: 'Manajemen Perubahan & Budaya Kerja Madrasah',
    leadUnit: 'Tim Kerja ZI & Kepala Madrasah',
    objective:
      'Membangun komitmen kolektif seluruh pendidik dan tenaga kependidikan MTsN 3 Buton Tengah dalam mewujudkan tata kelola madrasah yang bersih, disiplin, dan berorientasi pelayanan.',
    evidences: [
      'SK Tim Pembangunan Zona Integritas MTsN 3 Buton Tengah',
      'Penandatanganan Pakta Integritas tahunan oleh pimpinan, guru, dan staf TU',
      'Rencana aksi pembangunan ZI dan sosialisasi berkala kepada komite madrasah',
    ],
  },
  {
    id: 'tata_laksana',
    number: '02.',
    shortTitle: 'Penataan Tata Laksana',
    title: 'Penataan Tata Laksana & Digitalisasi Layanan',
    leadUnit: 'Bagian Tata Usaha & Operator SIAKAD',
    objective:
      'Meningkatkan efisiensi serta keterbukaan proses bisnis administrasi madrasah melalui SOP baku, layanan PTSP daring, SIAKAD, dan PPDB berbasis sistem informasi.',
    evidences: [
      'Standar Operasional Prosedur (SOP) layanan akademik, kesiswaan, dan persuratan',
      'Integrasi layanan PTSP daring dengan pelacakan nomor tiket transparan',
      'Keterbukaan jadwal pelajaran, kalender akademik, dan pengumuman resmi publik',
    ],
  },
  {
    id: 'sdm',
    number: '03.',
    shortTitle: 'Manajemen SDM',
    title: 'Penataan Sistem Manajemen Sumber Daya Manusia',
    leadUnit: 'Kepegawaian & Wakil Kepala Madrasah',
    objective:
      'Menjamin pembagian tugas mengajar, pengembangan kompetensi guru, serta penegakan disiplin aparatur berlangsung objektif, profesional, dan akuntabel.',
    evidences: [
      'Pemetaan beban kerja guru dan tenaga kependidikan tiap semester',
      'Pembinaan peningkatan mutu pembelajaran serta kepelatihan KSM dan Tahfidz',
      'Monitoring kehadiran dan evaluasi kinerja pegawai secara periodik',
    ],
  },
  {
    id: 'akuntabilitas',
    number: '04.',
    shortTitle: 'Akuntabilitas Kinerja',
    title: 'Penguatan Akuntabilitas Kinerja & Anggaran',
    leadUnit: 'Pimpinan Madrasah & Bendahara',
    objective:
      'Memastikan perencanaan program madrasah serta pengelolaan dana operasional berjalan tepat sasaran, terukur dampaknya bagi siswa, dan dapat dipertanggungjawabkan.',
    evidences: [
      'Penetapan perjanjian kinerja dan rencana kerja tahunan madrasah (RKAM)',
      'Evaluasi capaian akademik siswa Kelas VII–IX melalui transkrip SIAKAD',
      'Pelaporan realisasi program madrasah sesuai ketentuan Kementerian Agama RI',
    ],
  },
  {
    id: 'pengawasan',
    number: '05.',
    shortTitle: 'Penguatan Pengawasan',
    title: 'Penguatan Pengawasan & Pengendalian Gratifikasi',
    leadUnit: 'Tim Pengawasan Internal & WBS',
    objective:
      'Mencegah praktik pungutan liar, gratifikasi, dan benturan kepentingan melalui pengawasan internal berjenjang serta kanal pengaduan masyarakat yang terlindungi.',
    evidences: [
      'Kampanye madrasah bebas pungli pada seluruh layanan PPDB dan surat-menyurat PTSP',
      'Kanal Pengaduan Masyarakat & Whistleblowing System terhubung ke loket PTSP',
      'Penanganan dan pencatatan tindak lanjut laporan warga madrasah secara tertutup',
    ],
  },
  {
    id: 'pelayanan_publik',
    number: '06.',
    shortTitle: 'Pelayanan Publik',
    title: 'Peningkatan Kualitas Pelayanan Publik (PTSP & PPDB)',
    leadUnit: 'Petugas PTSP & Panitia PPDB',
    objective:
      'Menghadirkan pelayanan prima yang ramah, pasti waktunya, jelas persyaratannya, dan bebas biaya bagi siswa, orang tua/wali, alumni, serta masyarakat Buton Tengah.',
    evidences: [
      'Publikasi Maklumat Pelayanan dan standar waktu penyelesaian 1–3 hari kerja',
      'Layanan terpadu satu pintu (PTSP) untuk surat aktif, legalisir, dan mutasi',
      'Penerimaan peserta didik baru (PPDB) daring yang dapat dipantau langsung statusnya',
    ],
  },
];

const ZI_REPORTS = [
  {
    number: '01.',
    title: 'Laporan Survei Kepuasan Masyarakat (SKM) Layanan PTSP',
    period: 'Evaluasi Berjalan 2026/2027',
    unit: 'Tim Pelayanan Publik & PTSP',
    summary:
      'Rekapitulasi penilaian masyarakat terhadap kecepatan, kejelasan prosedur, dan sikap petugas loket PTSP MTsN 3 Buton Tengah.',
  },
  {
    number: '02.',
    title: 'Laporan Penanganan Pengaduan Masyarakat & Pengendalian Gratifikasi',
    period: 'Semester Ganjil 2026/2027',
    unit: 'Tim Pengawasan Internal / UPG',
    summary:
      'Monitoring tindak lanjut aspirasi, pengaduan masyarakat, serta deklarasi nol gratifikasi pada seluruh layanan akademik dan TU.',
  },
  {
    number: '03.',
    title: 'Laporan Keterbukaan Seleksi PPDB Daring Madrasah',
    period: 'Tahun Pelajaran 2026/2027',
    unit: 'Panitia PPDB MTsN 3 Buton Tengah',
    summary:
      'Pertanggungjawaban kuota, verifikasi berkas jalur Zonasi, Prestasi, Afirmasi, dan Mandiri secara transparan dan bebas pungutan.',
  },
  {
    number: '04.',
    title: 'Laporan Realisasi Program Kerja & Anggaran Madrasah (RKAM)',
    period: 'Tahun Anggaran 2026',
    unit: 'Kepala Madrasah & Bendahara',
    summary:
      'Ringkasan capaian mutu pembelajaran, pembinaan KSM/Tahfidz, serta penggunaan anggaran operasional madrasah.',
  },
];

const PUBLIC_SERVICE_STANDARDS = [
  {
    no: '01',
    service: 'Surat Keterangan Aktif Siswa',
    requirement: 'NISN siswa, kelas aktif, uraian keperluan',
    duration: '1 Hari Kerja',
    cost: 'Gratis (Rp 0)',
    output: 'Surat Keterangan Resmi (Cetak / Digital)',
  },
  {
    no: '02',
    service: 'Legalisir Ijazah / SKL / Rapor',
    requirement: 'Dokumen asli & fotokopi yang akan disahkan',
    duration: '1–2 Hari Kerja',
    cost: 'Gratis (Rp 0)',
    output: 'Dokumen Terlegalisir Berstempel Resmi',
  },
  {
    no: '03',
    service: 'Mutasi / Pindah Sekolah',
    requirement: 'Surat permohonan wali & surat penerimaan sekolah tujuan',
    duration: '2–3 Hari Kerja',
    cost: 'Gratis (Rp 0)',
    output: 'Surat Pindah & Kelengkapan Rapor/EMIS',
  },
  {
    no: '04',
    service: 'Surat Keterangan Berkelakuan Baik',
    requirement: 'Identitas siswa/alumni & tujuan penerbitan',
    duration: '1 Hari Kerja',
    cost: 'Gratis (Rp 0)',
    output: 'Surat Keterangan Kelakuan Baik',
  },
  {
    no: '05',
    service: 'Pengambilan Ijazah / SKL Alumni',
    requirement: 'Identitas alumni & jadwal konfirmasi loket',
    duration: '1 Hari Kerja',
    cost: 'Gratis (Rp 0)',
    output: 'Penyerahan Ijazah / SKL Asli',
  },
  {
    no: '06',
    service: 'PPDB Daring & Layanan Informasi',
    requirement: 'NISN, NIK, nilai rapor / uraian pertanyaan',
    duration: '1–2 Hari Kerja',
    cost: 'Gratis (Rp 0)',
    output: 'Status Seleksi PPDB / Jawaban Tiket Resmi',
  },
];

const INTEGRITY_GUARANTEES = [
  {
    number: '01.',
    title: 'Bebas Gratifikasi & Pungli',
    detail: 'Seluruh layanan administrasi PTSP dan seleksi PPDB Daring tidak dipungut biaya apa pun.',
  },
  {
    number: '02.',
    title: 'Kepastian Waktu Penyelesaian',
    detail: 'Standar penyelesaian surat & legalisir 1–3 hari kerja dengan pelacakan tiket PTSP.',
  },
  {
    number: '03.',
    title: 'Transparansi Seleksi PPDB',
    detail: 'Jalur Zonasi, Prestasi, Afirmasi, dan Mandiri tercatat terbuka dalam satu portal resmi.',
  },
  {
    number: '04.',
    title: 'Tindak Lanjut Pengaduan',
    detail: 'Setiap aspirasi, keluhan, atau laporan ketidaksesuaian ditangani oleh tim pengawasan.',
  },
];

export function ZiPortalView({ onNavigate }: ZiPortalViewProps) {
  const [activeMenu, setActiveMenu] = useState<ZiMenuTab>('evidence');
  const [charterTab, setCharterTab] = useState<'maklumat' | 'pakta'>('maklumat');
  const [selectedAreaId, setSelectedAreaId] = useState<string>('semua');
  const [posterError, setPosterError] = useState(false);
  const [contact, setContact] =
    useState<Omit<PtspContactSetting, 'updatedAt'>>(DEFAULT_PTSP_CONTACT);

  const detailSectionRef = useRef<HTMLElement | null>(null);
  const posterSrc = `${import.meta.env.BASE_URL}assets/aistudio/Poster_Zona_Integritas_MTsN_3_Buton_Tengah_5e384c41.png`;

  useEffect(() => {
    let active = true;
    const loadContact = async () => {
      try {
        const snap = await getDoc(doc(db, 'site_settings', 'ptsp'));
        if (active && snap.exists()) {
          const data = snap.data() as PtspContactSetting;
          setContact({
            officeLocation: data.officeLocation || DEFAULT_PTSP_CONTACT.officeLocation,
            serviceHours: data.serviceHours || DEFAULT_PTSP_CONTACT.serviceHours,
            officePhone: data.officePhone || '',
            whatsappNumber: data.whatsappNumber || '',
            email: data.email || DEFAULT_PTSP_CONTACT.email,
          });
        }
      } catch {
        // Fallback smoothly to default MTsN 3 Buton Tengah institutional contact
      }
    };
    void loadContact();
    return () => {
      active = false;
    };
  }, []);

  const handleSelectMenu = (tab: ZiMenuTab) => {
    setActiveMenu(tab);
    detailSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const visibleAreas =
    selectedAreaId === 'semua'
      ? ZI_AREAS
      : ZI_AREAS.filter((area) => area.id === selectedAreaId);

  const waDigits = normalizeWhatsAppDigits(contact.whatsappNumber || '');
  const waHref = waDigits
    ? `https://wa.me/${waDigits}?text=${encodeURIComponent(
        'Assalamu’alaikum Tim Zona Integritas / PTSP MTsN 3 Buton Tengah, saya ingin menyampaikan laporan atau pertanyaan layanan.'
      )}`
    : null;

  return (
    <main className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 lg:py-12">
      {/* Top Zona Integritas Backdrop & 4-Menu Zona Integritas */}
      <section className="relative overflow-hidden bg-white border border-stone-200 rounded-2xl p-6 sm:p-8 lg:p-10 mb-12">
        {!posterError && (
          <div aria-hidden="true" className="absolute inset-0 pointer-events-none select-none">
            <img
              src={posterSrc}
              alt=""
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover opacity-20 blur-[3px] scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-white/85 via-white/75 to-white/90" />
          </div>
        )}

        <div className="relative z-10">
          <div className="text-center max-w-2xl mx-auto mb-6">
            <p className="text-xs font-medium tracking-widest uppercase text-stone-600 mb-2">
              Kementerian Agama RI · MTsN 3 Buton Tengah · Menuju WBK / WBBM
            </p>
            <h1 className="font-serif text-3xl lg:text-4xl font-semibold text-stone-900 tracking-tight">
              Zona Integritas (ZI)
            </h1>
          </div>

          {/* Centered Zona Integritas Poster */}
          <div className="max-w-[460px] mx-auto mb-8">
            <div className="rounded-2xl border border-stone-200 bg-white overflow-hidden shadow-sm">
              {!posterError ? (
                <img
                  src={posterSrc}
                  alt="Poster Zona Integritas MTsN 3 Buton Tengah — Menuju WBK dan WBBM, No Korupsi No Gratifikasi No Pungli"
                  referrerPolicy="no-referrer"
                  onError={() => setPosterError(true)}
                  className="w-full h-auto block object-contain"
                />
              ) : (
                <div className="aspect-square flex flex-col items-center justify-center p-8 text-center">
                  <ShieldCheck className="w-12 h-12 text-[#14532D] mb-3" />
                  <p className="font-serif text-2xl font-semibold text-stone-900">
                    Zona Integritas WBK / WBBM
                  </p>
                  <p className="text-sm text-stone-600 mt-1">
                    MTsN 3 Buton Tengah · No Korupsi, No Gratifikasi, No Pungli
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* 4 Core Zona Integritas Navigation Buttons */}
          <div
            role="tablist"
            aria-label="Menu Zona Integritas MTsN 3 Buton Tengah"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 max-w-5xl mx-auto"
          >
            {ZI_MENU_BUTTONS.map((btn) => {
              const isActive = activeMenu === btn.id;
              return (
                <button
                  key={btn.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleSelectMenu(btn.id)}
                  className={`px-4 py-3.5 rounded-full text-xs sm:text-[13px] font-semibold transition-all whitespace-nowrap cursor-pointer text-center border ${
                    isActive
                      ? 'bg-[#1E3A8A] text-white border-[#1E3A8A] ring-2 ring-offset-2 ring-[#1E3A8A]/40'
                      : 'bg-[#2B3EA8] hover:bg-[#1E3A8A] text-white border-[#2B3EA8] opacity-90 hover:opacity-100'
                  }`}
                >
                  {btn.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Active Menu Panel Content */}
      <section ref={detailSectionRef} className="mb-14 scroll-mt-24">
        {activeMenu === 'evidence' && (
          <div className="space-y-8">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div className="max-w-2xl">
                <p className="text-xs font-medium tracking-widest uppercase text-stone-500 mb-1.5">
                  Kerangka Kerja WBK / WBBM
                </p>
                <h2 className="font-serif text-2xl lg:text-3xl font-semibold text-stone-900 tracking-tight">
                  Evidence Zona Integritas (6 Area Perubahan)
                </h2>
              </div>

              <div className="flex items-center gap-1 p-1 bg-stone-100 rounded-lg overflow-x-auto max-w-full">
                <button
                  type="button"
                  onClick={() => setSelectedAreaId('semua')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    selectedAreaId === 'semua'
                      ? 'bg-white text-stone-900 shadow-xs'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  Semua Area
                </button>
                {ZI_AREAS.map((area) => (
                  <button
                    key={area.id}
                    type="button"
                    onClick={() => setSelectedAreaId(area.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      selectedAreaId === area.id
                        ? 'bg-white text-stone-900 shadow-xs'
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    {area.number} {area.shortTitle}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {visibleAreas.map((area) => (
                <article
                  key={area.id}
                  className="bg-white border border-stone-200 rounded-xl p-6 flex flex-col justify-between gap-5"
                >
                  <div>
                    <div className="flex items-baseline justify-between gap-3 mb-2">
                      <span className="font-mono text-sm font-semibold text-[#1E3A8A] tabular-nums">
                        {area.number}
                      </span>
                      <span className="text-xs text-stone-500">{area.leadUnit}</span>
                    </div>
                    <h3 className="font-serif text-xl font-semibold text-stone-900 mb-2">
                      {area.title}
                    </h3>
                    <p className="text-sm text-stone-600 leading-relaxed mb-4">{area.objective}</p>
                  </div>

                  <div className="pt-4 border-t border-stone-100">
                    <p className="text-xs font-semibold text-stone-800 mb-2">
                      Evidence &amp; Bukti Dukung Utama:
                    </p>
                    <ul className="space-y-1.5 text-xs text-stone-600">
                      {area.evidences.map((ev) => (
                        <li key={ev} className="flex items-start gap-2">
                          <FolderCheck className="w-3.5 h-3.5 text-[#1E3A8A] shrink-0 mt-0.5" />
                          <span>{ev}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}

        {activeMenu === 'laporan' && (
          <div className="space-y-8">
            <div className="max-w-2xl">
              <p className="text-xs font-medium tracking-widest uppercase text-stone-500 mb-1.5">
                Akuntabilitas &amp; Keterbukaan Publik
              </p>
              <h2 className="font-serif text-2xl lg:text-3xl font-semibold text-stone-900 tracking-tight">
                Laporan - Laporan Zona Integritas
              </h2>
              <p className="text-sm text-stone-600 mt-2 leading-relaxed">
                Ringkasan pelaporan kinerja, evaluasi survei kepuasan masyarakat, pengendalian
                gratifikasi, dan keterbukaan penyelenggaraan PPDB MTsN 3 Buton Tengah.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {ZI_REPORTS.map((rep) => (
                <article
                  key={rep.number}
                  className="bg-white border border-stone-200 rounded-xl p-6 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3 mb-2">
                      <span className="font-mono text-xs font-semibold text-[#1E3A8A] tabular-nums">
                        {rep.number}
                      </span>
                      <span className="text-xs text-stone-500">{rep.period}</span>
                    </div>
                    <h3 className="font-serif text-lg font-semibold text-stone-900 mb-2">
                      {rep.title}
                    </h3>
                    <p className="text-sm text-stone-600 leading-relaxed">{rep.summary}</p>
                  </div>
                  <div className="pt-3 border-t border-stone-100 flex items-center justify-between gap-3 text-xs">
                    <span className="text-stone-500 flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-[#1E3A8A]" />
                      {rep.unit}
                    </span>
                    <button
                      type="button"
                      onClick={() => onNavigate('ptsp')}
                      className="font-semibold text-[#1E3A8A] hover:underline cursor-pointer"
                    >
                      Akses Data via PTSP &rarr;
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}

        {activeMenu === 'pengaduan' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7 bg-white border border-stone-200 rounded-xl p-6 sm:p-8 space-y-5">
              <div>
                <p className="text-xs font-medium tracking-widest uppercase text-stone-500 mb-1.5">
                  Whistleblowing System &amp; Layanan Informasi
                </p>
                <h2 className="font-serif text-2xl lg:text-3xl font-semibold text-stone-900">
                  Pengaduan Masyarakat MTsN 3 Buton Tengah
                </h2>
              </div>

              <p className="text-sm text-stone-600 leading-relaxed">
                Warga madrasah, orang tua/wali, peserta didik, maupun masyarakat luas berhak
                menyampaikan laporan apabila menemukan kendala pelayanan publik, ketidaksesuaian
                prosedur PPDB/SIAKAD, atau indikasi gratifikasi/pungutan liar di lingkungan
                madrasah. Identitas pelapor dijaga kerahasiaannya.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                <div className="p-4 rounded-xl border border-stone-200 bg-[#FAF9F6]">
                  <p className="font-mono text-xs font-semibold text-[#1E3A8A] mb-1">01.</p>
                  <p className="text-xs font-semibold text-stone-900 mb-1">Sampaikan Laporan</p>
                  <p className="text-xs text-stone-600">
                    Kirim melalui tiket Layanan Informasi &amp; Pengaduan di menu PTSP atau email
                    resmi.
                  </p>
                </div>
                <div className="p-4 rounded-xl border border-stone-200 bg-[#FAF9F6]">
                  <p className="font-mono text-xs font-semibold text-[#1E3A8A] mb-1">02.</p>
                  <p className="text-xs font-semibold text-stone-900 mb-1">Verifikasi Tim UPG</p>
                  <p className="text-xs text-stone-600">
                    Tim Pengawasan Internal menelaah laporan dan melakukan klarifikasi tertutup.
                  </p>
                </div>
                <div className="p-4 rounded-xl border border-stone-200 bg-[#FAF9F6]">
                  <p className="font-mono text-xs font-semibold text-[#1E3A8A] mb-1">03.</p>
                  <p className="text-xs font-semibold text-stone-900 mb-1">Pantau Tindak Lanjut</p>
                  <p className="text-xs text-stone-600">
                    Pemohon menerima catatan penyelesaian langsung pada nomor tiket PTSP.
                  </p>
                </div>
              </div>

              <div className="pt-4 border-t border-stone-200 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('ptsp')}
                  className="inline-flex items-center gap-2 px-5 py-3 bg-[#1E3A8A] text-white text-xs sm:text-sm font-semibold rounded-lg hover:bg-[#172D6E] transition-colors cursor-pointer"
                >
                  <ClipboardList className="w-4 h-4" />
                  Buat Tiket Pengaduan di PTSP
                </button>
                <a
                  href={`mailto:${contact.email}?subject=${encodeURIComponent(
                    'Pengaduan Masyarakat / Zona Integritas MTsN 3 Buton Tengah'
                  )}`}
                  className="inline-flex items-center gap-2 px-5 py-3 border border-stone-200 text-stone-800 text-xs sm:text-sm font-semibold rounded-lg hover:border-[#1E3A8A] transition-colors"
                >
                  <Mail className="w-4 h-4 text-[#1E3A8A]" />
                  Kirim Email Pengaduan
                </a>
                {waHref && (
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-3 bg-[#16A34A] text-white text-xs sm:text-sm font-semibold rounded-lg hover:bg-[#15803D] transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    WhatsApp Pengaduan
                  </a>
                )}
              </div>
            </div>

            <aside className="lg:col-span-5 bg-white border border-stone-200 rounded-xl p-6 space-y-4">
              <div className="flex items-center gap-2 text-[#1E3A8A]">
                <ShieldCheck className="w-5 h-5 shrink-0" />
                <h3 className="font-serif text-xl font-semibold text-stone-900">
                  Akses Terkait Pengawasan
                </h3>
              </div>

              <button
                type="button"
                onClick={() => onNavigate('pengumuman')}
                className="w-full flex items-center justify-between p-4 bg-[#FAF9F6] border border-stone-200 rounded-lg hover:border-[#1E3A8A] transition-colors text-left cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <Megaphone className="w-5 h-5 text-[#1E3A8A] shrink-0" />
                  <div>
                    <p className="text-sm font-semibold text-stone-900">
                      Edaran &amp; Keterbukaan Informasi
                    </p>
                    <p className="text-xs text-stone-500">
                      Lihat informasi resmi dan pengumuman publik madrasah
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-stone-400 shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('ppdb')}
                className="w-full flex items-center justify-between p-4 bg-[#FAF9F6] border border-stone-200 rounded-lg hover:border-[#1E3A8A] transition-colors text-left cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <FileCheck2 className="w-5 h-5 text-[#1E3A8A] shrink-0" />
                  <div>
                    <p className="text-sm font-semibold text-stone-900">
                      PPDB Daring Terbuka &amp; Gratis
                    </p>
                    <p className="text-xs text-stone-500">
                      Pantau proses seleksi penerimaan siswa baru tanpa pungutan
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-stone-400 shrink-0" />
              </button>

              <div className="pt-3 border-t border-stone-200 text-xs text-stone-500 space-y-1">
                <p className="font-semibold text-stone-800">
                  Unit Pengelola Pengaduan MTsN 3 Buton Tengah
                </p>
                <p>{contact.officeLocation}</p>
                <p className="font-mono text-[11px] text-stone-700">{contact.email}</p>
              </div>
            </aside>
          </div>
        )}

        {activeMenu === 'standar' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="max-w-2xl">
                <p className="text-xs font-medium tracking-widest uppercase text-stone-500 mb-1.5">
                  Transparansi Biaya, Waktu &amp; Syarat
                </p>
                <h2 className="font-serif text-2xl lg:text-3xl font-semibold text-stone-900">
                  Standar Pelayanan Masyarakat MTsN 3 Buton Tengah
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('ptsp')}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#1E3A8A] text-white text-xs font-semibold rounded-lg hover:bg-[#172D6E] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Scale className="w-4 h-4" />
                Ajukan Layanan di PTSP
              </button>
            </div>

            <div className="bg-white border border-stone-200 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-stone-200 bg-[#FAF9F6] text-xs font-semibold text-stone-600">
                      <th className="py-3 px-4">No</th>
                      <th className="py-3 px-4">Jenis Layanan</th>
                      <th className="py-3 px-4">Persyaratan Dasar</th>
                      <th className="py-3 px-4">Jangka Waktu</th>
                      <th className="py-3 px-4">Tarif / Biaya</th>
                      <th className="py-3 px-4">Produk Layanan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 text-sm">
                    {PUBLIC_SERVICE_STANDARDS.map((item) => (
                      <tr key={item.no} className="hover:bg-stone-50/70">
                        <td className="py-3.5 px-4 font-mono text-xs font-semibold text-[#1E3A8A] tabular-nums">
                          {item.no}
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-stone-900">
                          {item.service}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-stone-600">{item.requirement}</td>
                        <td className="py-3.5 px-4 text-xs text-stone-800 whitespace-nowrap tabular-nums">
                          {item.duration}
                        </td>
                        <td className="py-3.5 px-4 text-xs font-semibold text-[#14532D] whitespace-nowrap">
                          {item.cost}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-stone-700">{item.output}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Integrity Guarantees Strip */}
      <section className="mb-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-stone-200 rounded-xl bg-white divide-y sm:divide-y-0 sm:divide-x divide-stone-200">
          {INTEGRITY_GUARANTEES.map((item) => (
            <div key={item.number} className="p-5">
              <p className="font-mono text-xs font-semibold text-[#1E3A8A] tabular-nums mb-1">
                {item.number}
              </p>
              <p className="text-sm font-semibold text-stone-900 mb-1">{item.title}</p>
              <p className="text-xs text-stone-600 leading-relaxed">{item.detail}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Maklumat Pelayanan & Pakta Integritas */}
      <section className="bg-white border border-stone-200 rounded-xl p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-stone-200 mb-6">
          <div>
            <p className="text-xs font-medium tracking-widest uppercase text-stone-500 mb-1">
              Piagam Komitmen Layanan
            </p>
            <h2 className="font-serif text-2xl font-semibold text-stone-900">
              {charterTab === 'maklumat'
                ? 'Maklumat Pelayanan Madrasah'
                : 'Pakta Integritas Aparatur'}
            </h2>
          </div>

          <div className="flex items-center gap-1 p-1 bg-stone-100 rounded-lg">
            <button
              type="button"
              onClick={() => setCharterTab('maklumat')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                charterTab === 'maklumat'
                  ? 'bg-white text-stone-900 shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              Maklumat Pelayanan
            </button>
            <button
              type="button"
              onClick={() => setCharterTab('pakta')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                charterTab === 'pakta'
                  ? 'bg-white text-stone-900 shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              Pakta Integritas
            </button>
          </div>
        </div>

        {charterTab === 'maklumat' ? (
          <div className="space-y-4 text-sm text-stone-700 leading-relaxed max-w-3xl">
            <p className="font-serif text-lg italic text-stone-900">
              &ldquo;Dengan ini, seluruh pimpinan, pendidik, dan tenaga kependidikan MTsN 3 Buton
              Tengah menyatakan sanggup menyelenggarakan pelayanan pendidikan dan administrasi
              secara transparan, tepat waktu, ramah, dan bebas biaya sesuai standar yang telah
              ditetapkan.&rdquo;
            </p>
            <p>
              Apabila dalam penyelenggaraan layanan PPDB Daring, SIAKAD, maupun Pelayanan Terpadu
              Satu Pintu (PTSP) terdapat ketidaksesuaian standar atau indikasi pungutan tidak
              resmi, kami siap menerima evaluasi dan sanksi sesuai peraturan perundang-undangan yang
              berlaku di lingkungan Kementerian Agama Republik Indonesia.
            </p>
            <div className="pt-4 border-t border-stone-100 flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500">
              <span>Ditetapkan di Mawasangka, Kabupaten Buton Tengah</span>
              <span className="font-semibold text-stone-800">
                Kepala &amp; Tim Zona Integritas MTsN 3 Buton Tengah
              </span>
            </div>
          </div>
        ) : (
          <div className="space-y-4 text-sm text-stone-700 leading-relaxed max-w-3xl">
            <p className="font-semibold text-stone-900">
              Empat Butir Ikrar Pakta Integritas Warga MTsN 3 Buton Tengah:
            </p>
            <ol className="space-y-2.5 text-sm text-stone-700">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#14532D] shrink-0 mt-1" />
                <span>
                  Berperan aktif dalam pencegahan dan pemberantasan korupsi, kolusi, dan nepotisme
                  serta menolak segala bentuk suap dan gratifikasi.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#14532D] shrink-0 mt-1" />
                <span>
                  Menjaga objektivitas, kejujuran, dan transparansi dalam penilaian akademik,
                  penerimaan peserta didik baru (PPDB), serta tata kelola anggaran madrasah.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#14532D] shrink-0 mt-1" />
                <span>
                  Memberikan pelayanan yang setara tanpa diskriminasi kepada peserta didik, orang
                  tua/wali, alumni, dan masyarakat umum.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#14532D] shrink-0 mt-1" />
                <span>
                  Melindungi kerahasiaan data pribadi warga madrasah dan menindaklanjuti setiap
                  pengaduan melalui mekanisme pengawasan resmi.
                </span>
              </li>
            </ol>
          </div>
        )}
      </section>
    </main>
  );
}
