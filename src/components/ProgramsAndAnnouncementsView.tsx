import { useMemo, useState } from 'react';
import { BookOpen, Calendar, Search, X } from 'lucide-react';
import {
  Announcement,
  AnnouncementCategory,
  Course,
  formatIndonesianDate,
  GradeLevel,
} from '../types/academic';
import { AppSection } from './Navbar';

interface ProgramsAndAnnouncementsViewProps {
  mode: 'akademik' | 'pengumuman';
  courses: Course[];
  announcements: Announcement[];
  loading: boolean;
  onNavigate: (section: AppSection) => void;
}

const GRADE_FILTERS: ('Semua' | GradeLevel)[] = ['Semua', 'Kelas VII', 'Kelas VIII', 'Kelas IX'];
const CATEGORY_FILTERS: ('Semua' | AnnouncementCategory)[] = [
  'Semua',
  'Akademik',
  'PPDB',
  'Prestasi',
  'Kegiatan',
];

export function ProgramsAndAnnouncementsView({
  mode,
  courses,
  announcements,
  loading,
  onNavigate,
}: ProgramsAndAnnouncementsViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [gradeFilter, setGradeFilter] = useState<'Semua' | GradeLevel>('Semua');
  const [categoryFilter, setCategoryFilter] = useState<'Semua' | AnnouncementCategory>('Semua');
  const [selectedArticle, setSelectedArticle] = useState<Announcement | null>(null);

  const filteredCourses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return courses.filter((course) => {
      const matchGrade = gradeFilter === 'Semua' || course.gradeLevel === gradeFilter;
      const matchSearch =
        !q ||
        course.name.toLowerCase().includes(q) ||
        course.code.toLowerCase().includes(q) ||
        course.teacherName.toLowerCase().includes(q) ||
        course.major.toLowerCase().includes(q);
      return matchGrade && matchSearch;
    });
  }, [courses, gradeFilter, searchQuery]);

  const filteredAnnouncements = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return announcements.filter((item) => {
      const matchCat = categoryFilter === 'Semua' || item.category === categoryFilter;
      const matchSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.authorName.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [announcements, categoryFilter, searchQuery]);

  if (mode === 'akademik') {
    return (
      <main className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 lg:py-14">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-stone-200">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-widest uppercase text-stone-500 mb-2">
              Kurikulum Nasional &amp; Peminatan
            </p>
            <h1 className="font-serif text-3xl lg:text-4xl font-semibold text-stone-900 tracking-tight mb-3">
              Struktur Mata Pelajaran &amp; Jadwal Akademik
            </h1>
            <p className="text-sm text-stone-600 leading-relaxed">
              Daftar mata pelajaran resmi untuk Semester Ganjil dan Genap Tahun Ajaran 2026/2027,
              lengkap dengan pengampu, ruang belajar, dan beban jam pelajaran mingguan.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('siakad')}
            className="px-4 py-2.5 text-xs font-semibold text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172D6E] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Buka Portal SIAKAD
          </button>
        </div>

        {/* Filter & Search Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 my-6">
          <div className="flex items-center gap-1 p-1 bg-stone-100 rounded-lg overflow-x-auto">
            {GRADE_FILTERS.map((grade) => (
              <button
                key={grade}
                type="button"
                onClick={() => setGradeFilter(grade)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  gradeFilter === grade
                    ? 'bg-white text-stone-900 shadow-xs'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                {grade}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari mapel, kode, atau guru..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
            />
          </div>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-12 bg-stone-100 rounded-lg animate-pulse" />
            ))}
          </div>
        ) : filteredCourses.length === 0 ? (
          <div className="border border-stone-200 rounded-xl bg-white p-10 text-center">
            <BookOpen className="w-8 h-8 text-stone-400 mx-auto mb-3" />
            <p className="text-sm font-semibold text-stone-900 mb-1">
              Belum ada mata pelajaran yang sesuai
            </p>
            <p className="text-xs text-stone-500 mb-4">
              Administrator akademik dapat menambahkan mata pelajaran atau menginisialisasi data
              kurikulum awal melalui panel SIAKAD.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('siakad')}
              className="px-4 py-2 text-xs font-semibold text-[#1E3A8A] border border-[#1E3A8A]/30 rounded-lg hover:bg-[#1E3A8A]/5 cursor-pointer"
            >
              Kelola Kurikulum di SIAKAD
            </button>
          </div>
        ) : (
          <div className="bg-white border border-stone-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-stone-200 bg-[#FAF9F6] text-xs font-semibold text-stone-600">
                    <th className="py-3 px-4">Kode</th>
                    <th className="py-3 px-4">Mata Pelajaran</th>
                    <th className="py-3 px-4">Tingkat &amp; Rumpun</th>
                    <th className="py-3 px-4">Guru Pengampu</th>
                    <th className="py-3 px-4">Jadwal</th>
                    <th className="py-3 px-4">Ruang</th>
                    <th className="py-3 px-4 text-right">JP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 text-sm">
                  {filteredCourses.map((course) => (
                    <tr key={course.id} className="hover:bg-stone-50/70 transition-colors">
                      <td className="py-3 px-4 font-mono text-xs font-semibold text-[#1E3A8A] tabular-nums whitespace-nowrap">
                        {course.code}
                      </td>
                      <td className="py-3 px-4 font-medium text-stone-900">{course.name}</td>
                      <td className="py-3 px-4 text-xs text-stone-600 whitespace-nowrap">
                        {course.gradeLevel} · {course.major}
                      </td>
                      <td className="py-3 px-4 text-stone-700">{course.teacherName}</td>
                      <td className="py-3 px-4 text-xs text-stone-600 tabular-nums whitespace-nowrap">
                        {course.dayOfWeek}, {course.timeSlot}
                      </td>
                      <td className="py-3 px-4 text-xs text-stone-600 whitespace-nowrap">
                        {course.room}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs text-stone-800 tabular-nums">
                        {course.credits}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    );
  }

  return (
    <main className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 lg:py-14">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-stone-200">
        <div className="max-w-2xl">
          <p className="text-xs font-medium tracking-widest uppercase text-stone-500 mb-2">
            Informasi Resmi Institusi
          </p>
          <h1 className="font-serif text-3xl lg:text-4xl font-semibold text-stone-900 tracking-tight mb-3">
            Pengumuman Akademik &amp; Informasi PPDB
          </h1>
          <p className="text-sm text-stone-600 leading-relaxed">
            Surat edaran kalender akademik, jadwal ujian semester, pengumuman seleksi peserta
            didik baru, serta catatan prestasi siswa.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('ppdb')}
          className="px-4 py-2.5 text-xs font-semibold text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172D6E] whitespace-nowrap shrink-0 cursor-pointer"
        >
          Daftar PPDB Daring
        </button>
      </div>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 my-6">
        <div className="flex items-center gap-1 p-1 bg-stone-100 rounded-lg overflow-x-auto">
          {CATEGORY_FILTERS.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                categoryFilter === cat
                  ? 'bg-white text-stone-900 shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari judul pengumuman..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
          />
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-44 bg-stone-100 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : filteredAnnouncements.length === 0 ? (
        <div className="border border-stone-200 rounded-xl bg-white p-10 text-center">
          <Calendar className="w-8 h-8 text-stone-400 mx-auto mb-3" />
          <p className="text-sm font-semibold text-stone-900 mb-1">
            Belum ada pengumuman pada kategori ini
          </p>
          <p className="text-xs text-stone-500">
            Coba pilih kategori lain atau periksa kembali pembaruan dari tata usaha sekolah.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredAnnouncements.map((item) => (
            <article
              key={item.id}
              className="bg-white border border-stone-200 rounded-xl p-6 flex flex-col justify-between hover:border-stone-300 transition-colors"
            >
              <div>
                <div className="flex items-center gap-2 text-xs text-stone-500 mb-2.5 tabular-nums">
                  <span className="font-semibold text-[#1E3A8A]">{item.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{formatIndonesianDate(item.publishedDate)}</span>
                  {item.isPinned && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-stone-700 font-medium">Disematkan</span>
                    </>
                  )}
                </div>
                <h2 className="font-serif text-xl font-semibold text-stone-900 mb-2">
                  {item.title}
                </h2>
                <p className="text-sm text-stone-600 leading-relaxed mb-4">{item.summary}</p>
              </div>
              <div className="pt-4 border-t border-stone-100 flex items-center justify-between">
                <span className="text-xs text-stone-500">Oleh {item.authorName}</span>
                <button
                  type="button"
                  onClick={() => setSelectedArticle(item)}
                  className="text-xs font-semibold text-[#1E3A8A] hover:underline cursor-pointer"
                >
                  Baca Selengkapnya
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Article Reader Modal */}
      {selectedArticle && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="article-modal-title"
          className="fixed inset-0 z-50 bg-stone-900/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white border border-stone-200 rounded-xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 sm:p-8">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-stone-200">
              <div>
                <div className="flex items-center gap-2 text-xs text-stone-500 mb-2 tabular-nums">
                  <span className="font-semibold text-[#1E3A8A]">{selectedArticle.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{formatIndonesianDate(selectedArticle.publishedDate)}</span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedArticle.authorName}</span>
                </div>
                <h2
                  id="article-modal-title"
                  className="font-serif text-2xl font-semibold text-stone-900"
                >
                  {selectedArticle.title}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Tutup pengumuman"
                onClick={() => setSelectedArticle(null)}
                className="w-10 h-10 inline-flex items-center justify-center rounded-lg border border-stone-200 text-stone-600 hover:bg-stone-50 shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="py-6 max-w-prose">
              <p className="text-sm font-medium text-stone-800 leading-relaxed mb-4">
                {selectedArticle.summary}
              </p>
              <div className="text-sm text-stone-700 leading-loose whitespace-pre-line">
                {selectedArticle.content}
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
