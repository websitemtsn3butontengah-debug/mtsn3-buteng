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
import {
  db,
  handleFirestoreError,
  isTransientOfflineError,
  OperationType,
} from './firebase';
import firebaseConfig from '../firebase-applet-config.json';
import { Announcement, Course } from './types/academic';

type RestFieldValue = {
  stringValue?: string;
  booleanValue?: boolean;
  integerValue?: string;
  doubleValue?: number;
};

function readRestStr(fields: Record<string, RestFieldValue>, key: string): string {
  return fields[key]?.stringValue ?? '';
}

function readRestNum(fields: Record<string, RestFieldValue>, key: string): number {
  const val = fields[key];
  if (!val) return 0;
  if (typeof val.doubleValue === 'number') return val.doubleValue;
  if (typeof val.integerValue === 'string') return Number(val.integerValue) || 0;
  return 0;
}

async function fetchPublicCollectionRest(
  collectionId: string,
  orderField: string,
  direction: 'ASCENDING' | 'DESCENDING',
  rowLimit: number
): Promise<{ id: string; fields: Record<string, RestFieldValue> }[]> {
  const url = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/${firebaseConfig.firestoreDatabaseId}/documents:runQuery?key=${firebaseConfig.apiKey}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId }],
        orderBy: [{ field: { fieldPath: orderField }, direction }],
        limit: rowLimit,
      },
    }),
  });
  if (!res.ok) {
    throw new Error(`REST query failed (${res.status})`);
  }
  const rows = (await res.json()) as Array<{
    document?: { name: string; fields?: Record<string, RestFieldValue> };
  }>;
  return rows
    .filter((r) => Boolean(r.document))
    .map((r) => {
      const docObj = r.document!;
      const parts = docObj.name.split('/');
      return {
        id: parts[parts.length - 1],
        fields: docObj.fields ?? {},
      };
    });
}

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
      if (isTransientOfflineError(error)) {
        try {
          const [restAnns, restCourses] = await Promise.all([
            fetchPublicCollectionRest('announcements', 'publishedDate', 'DESCENDING', 20),
            fetchPublicCollectionRest('courses', 'code', 'ASCENDING', 40),
          ]);
          const mappedAnns: Announcement[] = restAnns.map(({ id, fields }) => ({
            id,
            title: readRestStr(fields, 'title'),
            category: (readRestStr(fields, 'category') || 'Akademik') as Announcement['category'],
            summary: readRestStr(fields, 'summary'),
            content: readRestStr(fields, 'content'),
            publishedDate: readRestStr(fields, 'publishedDate'),
            isPinned: Boolean(fields.isPinned?.booleanValue),
            authorId: readRestStr(fields, 'authorId'),
            authorName: readRestStr(fields, 'authorName'),
          }));
          mappedAnns.sort((a, b) => Number(b.isPinned) - Number(a.isPinned));
          setAnnouncements(mappedAnns);

          const mappedCourses: Course[] = restCourses.map(({ id, fields }) => ({
            id,
            code: readRestStr(fields, 'code'),
            name: readRestStr(fields, 'name'),
            gradeLevel: (readRestStr(fields, 'gradeLevel') || 'Kelas VII') as Course['gradeLevel'],
            major: (readRestStr(fields, 'major') || 'Umum') as Course['major'],
            teacherName: readRestStr(fields, 'teacherName'),
            teacherUid: readRestStr(fields, 'teacherUid') || undefined,
            dayOfWeek: (readRestStr(fields, 'dayOfWeek') || 'Senin') as Course['dayOfWeek'],
            timeSlot: readRestStr(fields, 'timeSlot'),
            room: readRestStr(fields, 'room'),
            credits: readRestNum(fields, 'credits'),
            semester: (readRestStr(fields, 'semester') || 'Ganjil 2026/2027') as Course['semester'],
          }));
          setCourses(mappedCourses);
          setOfflineWarning(false);
        } catch {
          setOfflineWarning(true);
        }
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
