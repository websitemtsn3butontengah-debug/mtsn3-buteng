import { useCallback, useEffect, useState } from 'react';
import { collection, getDocs, limit, orderBy, query } from 'firebase/firestore';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { IntegrityNoticeModal } from './components/IntegrityNoticeModal';
import { LandingView } from './components/LandingView';
import { AppSection, Navbar } from './components/Navbar';
import { PpdbPortalView } from './components/PpdbPortalView';
import { ProgramsAndAnnouncementsView } from './components/ProgramsAndAnnouncementsView';
import { PtspPortalView } from './components/PtspPortalView';
import { SiakadView } from './components/SiakadView';
import { ZiPortalView } from './components/ZiPortalView';
import { AuthProvider } from './context/AuthContext';
import { db, handleFirestoreError, OperationType } from './firebase';
import { Announcement, Course } from './types/academic';

function PortalShell() {
  const [activeSection, setActiveSection] = useState<AppSection>('beranda');
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loadingPublic, setLoadingPublic] = useState(true);
  const [offlineWarning, setOfflineWarning] = useState(false);

  const loadPublicData = useCallback(async () => {
    setLoadingPublic(true);
    try {
      const [annSnap, crsSnap] = await Promise.all([
        getDocs(
          query(collection(db, 'announcements'), orderBy('publishedDate', 'desc'), limit(20))
        ),
        getDocs(query(collection(db, 'courses'), orderBy('code', 'asc'), limit(40))),
      ]);

      const annList = annSnap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Announcement, 'id'>),
      }));
      annList.sort((a, b) => Number(b.isPinned) - Number(a.isPinned));
      setAnnouncements(annList);

      setCourses(
        crsSnap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Course, 'id'>),
        }))
      );
      setOfflineWarning(false);
    } catch (error) {
      const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
      if (msg.includes('offline') || msg.includes('unavailable') || msg.includes('network')) {
        setOfflineWarning(true);
      } else {
        handleFirestoreError(error, OperationType.LIST, 'public_catalog');
      }
    } finally {
      setLoadingPublic(false);
    }
  }, []);

  useEffect(() => {
    void loadPublicData();
  }, [loadPublicData]);

  useEffect(() => {
    const handleOnline = () => {
      if (offlineWarning) {
        void loadPublicData();
      }
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [loadPublicData, offlineWarning]);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-[#1C1917]">
      <Navbar activeSection={activeSection} onNavigate={setActiveSection} />

      {offlineWarning && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-sm">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
            <span>
              Koneksi ke server data madrasah sedang lambat atau terputus. Pastikan internet stabil lalu coba muat ulang.
            </span>
            <button
              type="button"
              onClick={() => void loadPublicData()}
              className="px-3 py-1 rounded bg-amber-900 text-white text-xs font-medium hover:bg-amber-800 transition-colors cursor-pointer"
            >
              Muat Ulang Data
            </button>
          </div>
        </div>
      )}

      <div className="flex-1">
        {activeSection === 'beranda' && (
          <LandingView
            announcements={announcements}
            courses={courses}
            loadingPublic={loadingPublic}
            onNavigate={setActiveSection}
          />
        )}

        {(activeSection === 'akademik' || activeSection === 'pengumuman') && (
          <ProgramsAndAnnouncementsView
            mode={activeSection}
            courses={courses}
            announcements={announcements}
            loading={loadingPublic}
            onNavigate={setActiveSection}
          />
        )}

        {activeSection === 'ptsp' && <PtspPortalView />}

        {activeSection === 'zi' && <ZiPortalView onNavigate={setActiveSection} />}

        {activeSection === 'ppdb' && <PpdbPortalView />}

        {activeSection === 'siakad' && (
          <SiakadView
            courses={courses}
            announcements={announcements}
            onRefreshPublic={loadPublicData}
          />
        )}
      </div>

      <Footer onNavigate={setActiveSection} />
      <IntegrityNoticeModal onNavigate={setActiveSection} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <PortalShell />
      </AuthProvider>
    </ErrorBoundary>
  );
}
