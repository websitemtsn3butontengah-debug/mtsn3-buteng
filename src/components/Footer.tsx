import { AppSection } from './Navbar';

interface FooterProps {
  onNavigate: (section: AppSection) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="border-t border-stone-200 bg-white mt-16">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-stone-200">
          <div className="md:col-span-5">
            <p className="font-serif text-xl font-semibold text-stone-900 mb-2">
              MTsN 3 Buton Tengah
            </p>
            <p className="text-xs text-stone-600 leading-relaxed max-w-sm">
              Madrasah Tsanawiyah Negeri 3 Buton Tengah di bawah naungan Kementerian Agama RI.
              Menyelenggarakan pendidikan Islam terpadu, pengelolaan akademik SIAKAD, dan PPDB
              secara daring.
            </p>
          </div>

          <div className="md:col-span-3 space-y-2 text-xs">
            <p className="font-semibold text-stone-900 mb-2">Navigasi Portal</p>
            <ul className="space-y-1.5 text-stone-600">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('beranda')}
                  className="hover:text-[#1E3A8A] cursor-pointer"
                >
                  Beranda Madrasah
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('akademik')}
                  className="hover:text-[#1E3A8A] cursor-pointer"
                >
                  Kurikulum &amp; Jadwal
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('pengumuman')}
                  className="hover:text-[#1E3A8A] cursor-pointer"
                >
                  Pengumuman Madrasah
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('ptsp')}
                  className="hover:text-[#1E3A8A] cursor-pointer"
                >
                  Layanan PTSP
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('zi')}
                  className="hover:text-[#1E3A8A] cursor-pointer"
                >
                  Zona Integritas (ZI)
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('ppdb')}
                  className="hover:text-[#1E3A8A] cursor-pointer"
                >
                  PPDB Daring
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('siakad')}
                  className="hover:text-[#1E3A8A] cursor-pointer"
                >
                  Portal SIAKAD
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-1.5 text-xs text-stone-600">
            <p className="font-semibold text-stone-900 mb-2">Sekretariat Tata Usaha</p>
            <p>Kecamatan Mawasangka, Kabupaten Buton Tengah</p>
            <p>Provinsi Sulawesi Tenggara</p>
            <p>Layanan Akademik: Senin – Sabtu, 07:30 – 14:00 WITA</p>
            <p className="font-mono text-[11px] text-stone-700">
              mtsn3butontengahmawasangka@gmail.com
            </p>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-stone-500">
          <p>&copy; 2026 MTsN 3 Buton Tengah. Hak cipta dilindungi.</p>
          <p>Sistem Informasi Akademik &amp; PPDB Daring Madrasah</p>
        </div>
      </div>
    </footer>
  );
}
