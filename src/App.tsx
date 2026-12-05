import { useCallback, useEffect, useState } from 'react';
import { collection, getDocs, limit, orderBy, query } from 'firebase/firestore';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { LandingView } from './components/LandingView';
import { AppSection, Navbar } from './components/Navbar';
import { PpdbPortalView } from './components/PpdbPortalView';
import { ProgramsAndAnnouncementsView } from './components/ProgramsAndAnnouncementsView';
import { SiakadView } from './components/SiakadView';
import { AuthProvider } from './context/AuthContext';
import { db, handleFirestoreError, OperationType } from './firebase';
import { Announcement, Course } from './types/academic';

function PortalShell() {
  const [activeSection, setActiveSection] = useState<AppSection>('beranda');
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loadingPublic, setLoadingPublic] = useState(true);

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
    } catch (error) {
      const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
      if (msg.includes('offline') || msg.includes('unavailable') || msg.includes('network')) {
        console.warn('Firestore sedang tidak terjangkau, menampilkan mode luring sementara.');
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

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-[#1C1917]">
      <Navbar activeSection={activeSection} onNavigate={setActiveSection} />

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
