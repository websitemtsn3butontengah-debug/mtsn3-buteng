import { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  FileCheck2,
  Megaphone,
  ShieldCheck,
} from 'lucide-react';
import { AppSection } from './Navbar';

interface ZiPortalViewProps {
  onNavigate: (section: AppSection) => void;
}

interface ZiArea {
  id: string;
  number: string;
  shortTitle: string;
  title: string;
  leadUnit: string;
  objective: string;
  evidences: string[];
}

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
  const [charterTab, setCharterTab] = useState<'maklumat' | 'pakta'>('maklumat');
  const [selectedAreaId, setSelectedAreaId] = useState<string>('semua');

  const visibleAreas =
    selectedAreaId === 'semua'
      ? ZI_AREAS
      : ZI_AREAS.filter((area) => area.id === selectedAreaId);

  return (
    <main className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 lg:py-14">
      {/* Header */}
      <div className="pb-8 border-b border-stone-200 mb-10">
        <p className="text-xs font-medium tracking-widest uppercase text-stone-500 mb-2">
          Kementerian Agama RI · MTsN 3 Buton Tengah · Menuju WBK / WBBM
        </p>
        <h1 className="font-serif text-3xl lg:text-4xl font-semibold text-stone-900 tracking-tight mb-3">
          Zona Integritas (ZI)
        </h1>
        <p className="text-sm text-stone-600 leading-relaxed max-w-3xl mb-4">
          Komitmen resmi Madrasah Tsanawiyah Negeri 3 Buton Tengah dalam membangun Wilayah Bebas
          dari Korupsi (WBK) dan Wilayah Birokrasi Bersih dan Melayani (WBBM) melalui tata kelola
          yang akuntabel, transparan, dan berfokus pada mutu pelayanan publik madrasah.
        </p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-stone-500">
          <span>Komitmen Anti-Gratifikasi</span>
          <span aria-hidden="true">·</span>
          <span>6 Area Perubahan Kemenag RI</span>
          <span aria-hidden="true">·</span>
          <span>Layanan Publik Terpadu PTSP &amp; PPDB</span>
        </div>
      </div>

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

      {/* Maklumat Pelayanan & Pakta Integritas + WBS / Pengaduan Gateway */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start mb-14">
        <div className="lg:col-span-7 bg-white border border-stone-200 rounded-xl p-6 sm:p-8">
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
            <div className="space-y-4 text-sm text-stone-700 leading-relaxed max-w-prose">
              <p className="font-serif text-lg italic text-stone-900">
                &ldquo;Dengan ini, seluruh pimpinan, pendidik, dan tenaga kependidikan MTsN 3 Buton
                Tengah menyatakan sanggup menyelenggarakan pelayanan pendidikan dan administrasi
                secara transparan, tepat waktu, ramah, dan bebas biaya sesuai standar yang telah
                ditetapkan.&rdquo;
              </p>
              <p>
                Apabila dalam penyelenggaraan layanan PPDB Daring, SIAKAD, maupun Pelayanan Terpadu
                Satu Pintu (PTSP) terdapat ketidaksesuaian standar atau indikasi pungutan tidak
                resmi, kami siap menerima evaluasi dan sanksi sesuai peraturan perundang-undangan
                yang berlaku di lingkungan Kementerian Agama Republik Indonesia.
              </p>
              <div className="pt-4 border-t border-stone-100 flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500">
                <span>Ditetapkan di Mawasangka, Kabupaten Buton Tengah</span>
                <span className="font-semibold text-stone-800">
                  Kepala &amp; Tim Zona Integritas MTsN 3 Buton Tengah
                </span>
              </div>
            </div>
          ) : (
            <div className="space-y-4 text-sm text-stone-700 leading-relaxed max-w-prose">
              <p className="font-semibold text-stone-900">
                Empat Butir Ikrar Pakta Integritas Warga MTsN 3 Buton Tengah:
              </p>
              <ol className="space-y-2.5 text-sm text-stone-700">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#14532D] shrink-0 mt-1" />
                  <span>
                    Berperan aktif dalam pencegahan dan pemberantasan korupsi, kolusi, dan
                    nepotisme serta menolak segala bentuk suap dan gratifikasi.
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
        </div>

        {/* Pengaduan & Transparansi Gateway */}
        <aside className="lg:col-span-5 bg-white border border-stone-200 rounded-xl p-6 space-y-5">
          <div>
            <div className="flex items-center gap-2 text-[#1E3A8A] mb-1.5">
              <ShieldCheck className="w-5 h-5 shrink-0" />
              <h2 className="font-serif text-xl font-semibold text-stone-900">
                Kanal Pengaduan &amp; Pengawasan
              </h2>
            </div>
            <p className="text-xs text-stone-600 leading-relaxed">
              Laporkan kendala pelayanan, saran perbaikan, atau indikasi pelanggaran integritas
              secara resmi melalui loket digital PTSP atau datang langsung ke sekretariat madrasah.
            </p>
          </div>

          <div className="space-y-3">
            <button
              type="button"
              onClick={() => onNavigate('ptsp')}
              className="w-full flex items-center justify-between p-4 bg-[#FAF9F6] border border-stone-200 rounded-lg hover:border-[#1E3A8A] transition-colors text-left cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <ClipboardList className="w-5 h-5 text-[#1E3A8A] shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-stone-900">
                    Sampaikan Pengaduan / Aspirasi
                  </p>
                  <p className="text-xs text-stone-500">
                    Pilih layanan Informasi &amp; Pengaduan di PTSP untuk mendapatkan nomor tiket
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-stone-400 shrink-0" />
            </button>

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
                    Baca pengumuman resmi dan agenda kegiatan madrasah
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
                    Pantau langsung proses seleksi penerimaan peserta didik baru
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-stone-400 shrink-0" />
            </button>
          </div>

          <div className="pt-4 border-t border-stone-200 text-xs text-stone-500 space-y-1">
            <p className="font-semibold text-stone-800">Unit Pengelola Pengaduan MTsN 3 Buton Tengah</p>
            <p>Kecamatan Mawasangka, Kabupaten Buton Tengah, Sulawesi Tenggara</p>
            <p className="font-mono text-[11px] text-stone-700">
              mtsn3butontengahmawasangka@gmail.com
            </p>
          </div>
        </aside>
      </section>

      {/* 6 Area Perubahan Zona Integritas */}
      <section className="pt-10 border-t border-stone-200">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-widest uppercase text-stone-500 mb-2">
              Kerangka Kerja WBK / WBBM
            </p>
            <h2 className="font-serif text-2xl lg:text-3xl font-semibold text-stone-900 tracking-tight">
              Enam Area Perubahan Zona Integritas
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
                  Fokus Implementasi &amp; Bukti Dukung:
                </p>
                <ul className="space-y-1.5 text-xs text-stone-600">
                  {area.evidences.map((ev) => (
                    <li key={ev} className="flex items-start gap-2">
                      <span className="text-[#1E3A8A] font-semibold" aria-hidden="true">
                        &mdash;
                      </span>
                      <span>{ev}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
