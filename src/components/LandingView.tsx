import { ArrowRight, BookOpen, Calendar, ClipboardList, FileCheck2, GraduationCap, ShieldCheck } from 'lucide-react';
import { Announcement, Course } from '../types/academic';
import { AppSection } from './Navbar';
import { ResilientImage } from './ResilientImage';

interface LandingViewProps {
  announcements: Announcement[];
  courses: Course[];
  loadingPublic: boolean;
  onNavigate: (section: AppSection) => void;
}

const TESTIMONIALS = [
  {
    name: 'H. La Ode Muhammad Idris, S.Ag.',
    role: 'Orang Tua Siswa Kelas IX · Kecamatan Mawasangka',
    org: 'Komite Madrasah MTsN 3 Buton Tengah',
    statement:
      'Sebelum ada portal SIAKAD, kami harus menunggu akhir semester untuk mengetahui perkembangan nilai anak. Kini kehadiran dan hasil evaluasi belajar putra kami dapat dipantau secara tertib, sehingga ia lebih disiplin mempersiapkan diri menuju madrasah aliyah unggulan.',
  },
  {
    name: 'Siti Nurhaliza Ramadhani',
    role: 'Alumni MTsN 3 Buton Tengah · Peraih Juara KSM Matematika Tingkat Kabupaten',
    org: 'Siswi MAN Insan Cendekia',
    statement:
      'Pembinaan kelas tahfidz dan bimbingan Kompetisi Sains Madrasah (KSM) di MTsN 3 Buton Tengah membekali saya dasar ilmu agama sekaligus nalar matematika yang kuat untuk melanjutkan ke jenjang berikutnya.',
  },
];

const ACADEMIC_PILLARS = [
  {
    number: '01.',
    title: 'Pendidikan Agama Islam & Bahasa Arab',
    description:
      'Pembelajaran terstruktur Al-Qur’an Hadis, Akidah Akhlak, Fikih, Sejarah Kebudayaan Islam, serta penguasaan Bahasa Arab komunikatif dan qira’ah.',
    outcome: 'Pembiasaan ibadah harian & praktik keagamaan terbimbing di madrasah',
  },
  {
    number: '02.',
    title: 'Sains, Matematika & Riset Madrasah (KSM)',
    description:
      'Pendalaman Matematika, IPA Terpadu, IPS, dan pembinaan intensif Kompetisi Sains Madrasah yang mengintegrasikan sains dengan nilai-nilai keislaman.',
    outcome: 'Praktikum laboratorium rutin & klub olimpiade KSM tingkat kabupaten hingga provinsi',
  },
  {
    number: '03.',
    title: 'Tahfidz Al-Qur’an & Literasi Digital',
    description:
      'Program hafalan Al-Qur’an berjenjang mulai Juz 30 dan surat pilihan, dipadukan dengan literasi Bahasa Indonesia, Bahasa Inggris, serta Informatika.',
    outcome: 'Setoran hafalan berkala tercatat rapi oleh pembimbing madrasah',
  },
];

export function LandingView({
  announcements,
  courses,
  loadingPublic,
  onNavigate,
}: LandingViewProps) {
  const featuredAnnouncements = announcements.slice(0, 3);
  const featuredCourses = courses.slice(0, 4);

  return (
    <main>
      {/* Hero Section: Asymmetric 2-Column Split */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-10 pb-12 lg:pt-14 lg:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between py-2">
            <div>
              <p className="text-xs font-medium tracking-widest uppercase text-stone-500 mb-4">
                Kementerian Agama RI · Mawasangka, Buton Tengah · Tahun Ajaran 2026/2027
              </p>
              <h1
                className="font-serif font-semibold text-stone-900 tracking-tight leading-[1.12] mb-5"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.65rem)' }}
              >
                Madrasah Unggul Berakhlak Mulia, Cakap Sains, dan Terbuka secara Digital
              </h1>
              <p className="text-base text-stone-600 leading-relaxed max-w-[65ch] mb-8">
                Portal resmi Madrasah Tsanawiyah Negeri 3 Buton Tengah menghadirkan Sistem
                Informasi Akademik (SIAKAD) terpadu serta layanan Penerimaan Peserta Didik Baru
                (PPDB) secara daring bagi calon siswa SD/MI di Kecamatan Mawasangka dan sekitarnya.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-5 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('ppdb')}
                className="inline-flex items-center gap-2.5 px-6 py-3 bg-[#1E3A8A] text-white text-sm font-semibold rounded-lg hover:bg-[#172D6E] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
              >
                Daftar PPDB Daring
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('siakad')}
                className="inline-flex items-center gap-2 px-4 py-3 text-sm font-semibold text-stone-800 hover:text-[#1E3A8A] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer underline underline-offset-4 decoration-stone-300 hover:decoration-[#1E3A8A]"
              >
                Masuk Portal SIAKAD
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <figure className="h-full flex flex-col">
              <div className="relative flex-1 min-h-[300px] lg:min-h-[420px] rounded-xl overflow-hidden border border-stone-200 bg-stone-100">
                <ResilientImage
                  src={`${import.meta.env.BASE_URL}src/assets/images/hero_campus_architecture_1796433820599.jpg`}
                  alt="Lingkungan belajar dan gedung utama MTsN 3 Buton Tengah di Mawasangka"
                  className="w-full h-full lg:h-full object-cover"
                  caption="Lingkungan Madrasah MTsN 3 Buton Tengah"
                />
              </div>
              <figcaption className="text-xs font-serif italic text-stone-500 mt-2.5">
                Fig. 1 — Kompleks gedung pembelajaran, perpustakaan, dan pelataran MTsN 3 Buton Tengah, Mawasangka.
              </figcaption>
            </figure>
          </div>
        </div>

        {/* Operational Utility Ribbon (4-column strip below hero split) */}
        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-stone-200 rounded-xl bg-white divide-y sm:divide-y-0 sm:divide-x divide-stone-200">
          <div className="p-5">
            <p className="text-xs text-stone-500 mb-1">Status &amp; Naungan Resmi</p>
            <p className="text-base font-semibold text-stone-900 tabular-nums">
              MTs Negeri · Kemenag RI
            </p>
            <p className="text-xs text-stone-500 mt-1">Kabupaten Buton Tengah, Sultra</p>
          </div>
          <div className="p-5">
            <p className="text-xs text-stone-500 mb-1">Pendaftaran PPDB 2026</p>
            <p className="text-base font-semibold text-stone-900 tabular-nums">
              1 Mei – 30 Juni 2026
            </p>
            <p className="text-xs text-stone-500 mt-1">Zonasi · Prestasi · Afirmasi · Mandiri</p>
          </div>
          <div className="p-5">
            <p className="text-xs text-stone-500 mb-1">Jenjang &amp; Daya Tampung</p>
            <p className="text-base font-semibold text-stone-900 tabular-nums">
              Kelas VII · 192 Siswa
            </p>
            <p className="text-xs text-stone-500 mt-1">6 Rombongan Belajar · Reguler &amp; Tahfidz</p>
          </div>
          <div className="p-5">
            <p className="text-xs text-stone-500 mb-1">Program Pembinaan</p>
            <p className="text-base font-semibold text-stone-900 tabular-nums">
              KSM · Tahfidz · Pramuka
            </p>
            <p className="text-xs text-stone-500 mt-1">Kurikulum Merdeka &amp; Keagamaan</p>
          </div>
        </div>
      </section>

      {/* Section 1: Program Pendidikan & Fasilitas (Asymmetric Bento Grid) */}
      <section className="border-t border-stone-200 bg-white py-14 lg:py-20">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div className="max-w-2xl">
              <p className="text-xs font-medium tracking-widest uppercase text-stone-500 mb-2">
                Kurikulum &amp; Lingkungan Belajar
              </p>
              <h2 className="font-serif text-3xl lg:text-4xl font-semibold text-stone-900 tracking-tight">
                Tiga Pilar Pembelajaran Madrasah Tsanawiyah
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('akademik')}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#1E3A8A] hover:text-[#172D6E] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Lihat Kurikulum &amp; Jadwal Lengkap
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Editorial numbered capabilities */}
            <div className="lg:col-span-5 divide-y divide-stone-200 border-y border-stone-200">
              {ACADEMIC_PILLARS.map((pillar) => (
                <div key={pillar.number} className="py-6">
                  <div className="flex items-baseline gap-3 mb-2">
                    <span className="font-mono text-sm font-semibold text-[#1E3A8A] tabular-nums">
                      {pillar.number}
                    </span>
                    <h3 className="text-lg font-semibold text-stone-900">{pillar.title}</h3>
                  </div>
                  <p className="text-sm text-stone-600 leading-relaxed mb-2">
                    {pillar.description}
                  </p>
                  <p className="text-xs text-stone-500">{pillar.outcome}</p>
                </div>
              ))}
            </div>

            {/* Asymmetric facility gallery */}
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-6">
              <figure className="sm:col-span-2">
                <div className="aspect-[16/9] rounded-xl overflow-hidden border border-stone-200 bg-stone-100">
                  <ResilientImage
                    src="/src/assets/images/library_study_hall_1796433821104.jpg"
                    alt="Ruang baca dan perpustakaan MTsN 3 Buton Tengah"
                    className="w-full h-full object-cover"
                    caption="Perpustakaan MTsN 3 Buton Tengah"
                  />
                </div>
                <figcaption className="text-xs font-serif italic text-stone-500 mt-2">
                  Fig. 2 — Ruang Perpustakaan &amp; Literasi Madrasah untuk kajian kitab, buku ajar, dan bacaan ilmiah.
                </figcaption>
              </figure>

              <figure>
                <div className="aspect-[4/3] rounded-xl overflow-hidden border border-stone-200 bg-stone-100">
                  <ResilientImage
                    src="/src/assets/images/academic_science_lab_1796433820910.jpg"
                    alt="Laboratorium IPA dan pembinaan KSM MTsN 3 Buton Tengah"
                    className="w-full h-full object-cover"
                    caption="Laboratorium IPA Madrasah"
                  />
                </div>
                <figcaption className="text-xs font-serif italic text-stone-500 mt-2">
                  Fig. 3 — Laboratorium IPA untuk praktikum sains siswa kelas VII–IX.
                </figcaption>
              </figure>

              <figure>
                <div className="aspect-[4/3] rounded-xl overflow-hidden border border-stone-200 bg-stone-100">
                  <ResilientImage
                    src="/src/assets/images/campus_auditorium_hall_1796433821531.jpg"
                    alt="Aula pertemuan dan kegiatan keagamaan MTsN 3 Buton Tengah"
                    className="w-full h-full object-cover"
                    caption="Aula Madrasah"
                  />
                </div>
                <figcaption className="text-xs font-serif italic text-stone-500 mt-2">
                  Fig. 4 — Aula madrasah untuk seminar keagamaan, wisuda tahfidz, dan forum wali murid.
                </figcaption>
              </figure>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Proof of Impact & Attributed Testimonials */}
      <section className="border-t border-stone-200 bg-[#FAF9F6] py-14 lg:py-20">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5">
              <p className="text-xs font-medium tracking-widest uppercase text-stone-500 mb-2">
                Capaian Terukur
              </p>
              <h2 className="font-serif text-3xl font-semibold text-stone-900 tracking-tight mb-4">
                Pembinaan Akademik &amp; Karakter di Buton Tengah
              </h2>
              <p className="text-sm text-stone-600 leading-relaxed mb-6">
                Evaluasi berkala melalui SIAKAD membantu guru mata pelajaran dan wali kelas
                memantau perkembangan belajar peserta didik sejak Kelas VII hingga lulus Kelas IX.
              </p>

              <div className="grid grid-cols-2 gap-4 pt-2 border-t border-stone-200">
                <div className="pt-4">
                  <p className="font-mono text-2xl font-semibold text-[#1E3A8A] tabular-nums">
                    100%
                  </p>
                  <p className="text-xs text-stone-600 mt-1">
                    Kelulusan peserta didik Kelas IX melanjutkan ke MAN, SMAN, dan SMK
                  </p>
                </div>
                <div className="pt-4">
                  <p className="font-mono text-2xl font-semibold text-[#1E3A8A] tabular-nums">
                    KSM &amp; Tahfidz
                  </p>
                  <p className="text-xs text-stone-600 mt-1">
                    Pembinaan aktif Kompetisi Sains Madrasah dan MTQ tingkat Kabupaten Buton Tengah
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 md:grid-cols-2 gap-6">
              {TESTIMONIALS.map((item) => (
                <article
                  key={item.name}
                  className="bg-white border border-stone-200 rounded-xl p-6 flex flex-col justify-between"
                >
                  <p className="text-sm text-stone-700 leading-relaxed mb-6">
                    &ldquo;{item.statement}&rdquo;
                  </p>
                  <div className="pt-4 border-t border-stone-100">
                    <p className="text-sm font-semibold text-stone-900">{item.name}</p>
                    <p className="text-xs text-stone-500 mt-0.5">
                      {item.role} · {item.org}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: Live Announcements & Digital Services Preview */}
      <section className="border-t border-stone-200 bg-white py-14 lg:py-20">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            {/* Announcements Column */}
            <div className="lg:col-span-7">
              <div className="flex items-center justify-between gap-4 mb-6">
                <div>
                  <p className="text-xs font-medium tracking-widest uppercase text-stone-500 mb-1">
                    Warta &amp; Edaran Resmi
                  </p>
                  <h2 className="font-serif text-2xl font-semibold text-stone-900">
                    Pengumuman Akademik Terkini
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('pengumuman')}
                  className="text-xs font-semibold text-[#1E3A8A] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Semua Pengumuman
                </button>
              </div>

              {loadingPublic ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((n) => (
                    <div
                      key={n}
                      className="h-24 rounded-xl border border-stone-200 bg-stone-50 animate-pulse"
                    />
                  ))}
                </div>
              ) : featuredAnnouncements.length === 0 ? (
                <div className="border border-stone-200 rounded-xl p-8 text-center bg-[#FAF9F6]">
                  <p className="text-sm font-medium text-stone-800 mb-1">
                    Belum ada pengumuman yang diterbitkan
                  </p>
                  <p className="text-xs text-stone-500 mb-4">
                    Pengumuman resmi sekolah dan jadwal PPDB yang dipublikasikan melalui SIAKAD
                    akan tampil otomatis di halaman ini.
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigate('siakad')}
                    className="px-4 py-2 text-xs font-semibold text-[#1E3A8A] border border-[#1E3A8A]/30 rounded-lg hover:bg-[#1E3A8A]/5 cursor-pointer"
                  >
                    Kelola di SIAKAD
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-stone-200 border-y border-stone-200">
                  {featuredAnnouncements.map((item) => (
                    <article key={item.id} className="py-5">
                      <div className="flex items-center gap-2 text-xs text-stone-500 mb-1.5 tabular-nums">
                        <span className="font-medium text-[#1E3A8A]">{item.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.publishedDate}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.authorName}</span>
                      </div>
                      <h3 className="text-base font-semibold text-stone-900 mb-1.5">
                        {item.title}
                      </h3>
                      <p className="text-sm text-stone-600 line-clamp-2">{item.summary}</p>
                    </article>
                  ))}
                </div>
              )}
            </div>

            {/* Direct Gateway to SIAKAD & PPDB */}
            <div className="lg:col-span-5 flex flex-col gap-6">
              <div className="border border-stone-200 rounded-xl p-6 bg-[#FAF9F6]">
                <h2 className="font-serif text-xl font-semibold text-stone-900 mb-2">
                  Layanan Terintegrasi Daring
                </h2>
                <p className="text-sm text-stone-600 leading-relaxed mb-6">
                  Akses layanan pendaftaran siswa baru atau pantau perkembangan akademik siswa
                  secara langsung melalui satu ekosistem data.
                </p>

                <div className="space-y-3">
                  <button
                    type="button"
                    onClick={() => onNavigate('ppdb')}
                    className="w-full flex items-center justify-between p-4 bg-white border border-stone-200 rounded-lg hover:border-[#1E3A8A] transition-colors text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <FileCheck2 className="w-5 h-5 text-[#1E3A8A] shrink-0" />
                      <div>
                        <p className="text-sm font-semibold text-stone-900">
                          Pendaftaran Siswa Baru (PPDB)
                        </p>
                        <p className="text-xs text-stone-500">
                          Formulir daring, unggah data rapor &amp; pantau hasil seleksi
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-stone-400 shrink-0" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigate('ptsp')}
                    className="w-full flex items-center justify-between p-4 bg-white border border-stone-200 rounded-lg hover:border-[#1E3A8A] transition-colors text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <ClipboardList className="w-5 h-5 text-[#1E3A8A] shrink-0" />
                      <div>
                        <p className="text-sm font-semibold text-stone-900">
                          Pelayanan Terpadu Satu Pintu (PTSP)
                        </p>
                        <p className="text-xs text-stone-500">
                          Surat aktif siswa, legalisir ijazah/rapor, mutasi &amp; layanan publik
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-stone-400 shrink-0" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigate('zi')}
                    className="w-full flex items-center justify-between p-4 bg-white border border-stone-200 rounded-lg hover:border-[#1E3A8A] transition-colors text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <ShieldCheck className="w-5 h-5 text-[#1E3A8A] shrink-0" />
                      <div>
                        <p className="text-sm font-semibold text-stone-900">
                          Zona Integritas (WBK / WBBM)
                        </p>
                        <p className="text-xs text-stone-500">
                          Maklumat pelayanan, pakta integritas &amp; kanal pengaduan resmi
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-stone-400 shrink-0" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigate('siakad')}
                    className="w-full flex items-center justify-between p-4 bg-white border border-stone-200 rounded-lg hover:border-[#1E3A8A] transition-colors text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <GraduationCap className="w-5 h-5 text-[#1E3A8A] shrink-0" />
                      <div>
                        <p className="text-sm font-semibold text-stone-900">
                          Sistem Informasi Akademik (SIAKAD)
                        </p>
                        <p className="text-xs text-stone-500">
                          Jadwal pelajaran, transkrip nilai, presensi &amp; tata usaha
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-stone-400 shrink-0" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigate('akademik')}
                    className="w-full flex items-center justify-between p-4 bg-white border border-stone-200 rounded-lg hover:border-[#1E3A8A] transition-colors text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <Calendar className="w-5 h-5 text-[#1E3A8A] shrink-0" />
                      <div>
                        <p className="text-sm font-semibold text-stone-900">
                          Direktori Mata Pelajaran &amp; Jadwal
                        </p>
                        <p className="text-xs text-stone-500 tabular-nums">
                          {featuredCourses.length > 0
                            ? `${courses.length} mata pelajaran aktif terdaftar`
                            : 'Kurikulum Kelas VII, VIII, dan IX'}
                        </p>
                      </div>
                    </div>
                    <BookOpen className="w-4 h-4 text-stone-400 shrink-0" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
