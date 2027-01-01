import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import initialInformaticsData from './data/informatics.curriculum.json';
import {
  CurriculumNode,
  CurriculumWorld,
  Grade,
  SubjectId,
  UserAccount,
  UserProgressState,
} from '../packages/domain/types';
import {
  clampGradeForSubject,
  inferSubjectFromNodeId,
  loadLocalizedSubjectCurriculum,
  loadSubjectCurriculum,
  SubjectCurriculum,
} from '../packages/domain/subjects';
import { LocalStorageAdapter } from '../packages/domain/storage';
import { AccountManager } from '../packages/domain/account';
import { SupabaseBackend } from './services/supabaseBackend';
import { getSupabaseClient } from './lib/supabase';
import { useBroadcastPresence } from './lib/presence';
import { LeitnerManager } from '../packages/domain/mastery';
import { computeUpdatedStreak, getTodayIsoDate } from '../packages/domain/streak';
import { PreferencesManager } from '../packages/domain/preferences';
import { TextbookFilterId } from '../packages/domain/curriculumFilter';
import { useI18n } from './i18nContext';
import { RouterProvider, useRouter } from './router/RouterContext';
import { getActiveNavKey } from './router/routes';
import { MainLayout } from './layouts/MainLayout';
import { PageLoader } from './components/ui';
import { HomePage } from './pages/HomePage';
import { CourseDetailPage } from './pages/CourseDetailPage';
import { LessonPage } from './pages/LessonPage';
import { ProgressPage } from './pages/ProgressPage';
import { AuthPage } from './pages/AuthPage';
import { ProfilePage } from './pages/ProfilePage';
import { SettingsPage } from './pages/SettingsPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { getCourseSlug } from './router/courses';

const Geometry3DPage = lazy(() => import('./pages/Geometry3DPage'));
const ClassroomPage = lazy(() => import('./pages/ClassroomPage'));
const AboutPage = lazy(() => import('./pages/AboutPage'));
const AdminPage = lazy(() => import('./pages/AdminPage'));

function withUpdatedStreak(state: UserProgressState): UserProgressState {
  const today = getTodayIsoDate();
  if (state.lastActiveDate === today) return state;
  return {
    ...state,
    streakDays: computeUpdatedStreak(state.streakDays, state.lastActiveDate, today),
    lastActiveDate: today,
  };
}

const DEFAULT_INFORMATICS: SubjectCurriculum = {
  subject: 'informatics',
  worlds: initialInformaticsData.worlds as CurriculumWorld[],
  nodes: (initialInformaticsData.nodes as CurriculumNode[]).map((n) => ({ ...n, subject: 'informatics' })),
};

const ALL_SUBJECTS: SubjectId[] = ['informatics', 'math', 'intl-informatics'];

const AppShell: React.FC = () => {
  const { language } = useI18n();
  const { route, navigate } = useRouter();

  const [pendingInviteCode, setPendingInviteCode] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    const code = new URLSearchParams(window.location.search).get('class');
    return code ? code.trim().toLowerCase() : null;
  });

  const [currentAccount, setCurrentAccount] = useState<UserAccount | null>(() => {
    if (SupabaseBackend.isEnabled()) return null;
    return AccountManager.getActiveAccount();
  });
  const isAdmin = AccountManager.isAdmin(currentAccount);
  useBroadcastPresence(SupabaseBackend.isEnabled() ? currentAccount?.id : null);

  const [progress, setProgress] = useState<UserProgressState>(() => {
    if (SupabaseBackend.isEnabled()) {
      return withUpdatedStreak(LocalStorageAdapter.loadProgress());
    }
    const active = AccountManager.getActiveAccount();
    return withUpdatedStreak(active ? active.progress : LocalStorageAdapter.loadProgress());
  });

  const selectedSubject: SubjectId =
    progress.selectedSubject === 'math'
      ? 'math'
      : progress.selectedSubject === 'intl-informatics'
        ? 'intl-informatics'
        : 'informatics';

  const [curriculaMap, setCurriculaMap] = useState<Partial<Record<SubjectId, SubjectCurriculum>>>({
    informatics: DEFAULT_INFORMATICS,
  });
  const [enCurriculaMap, setEnCurriculaMap] = useState<Partial<Record<SubjectId, SubjectCurriculum>>>({});
  const [loadingSubject, setLoadingSubject] = useState(false);
  const loadSeqRef = useRef(0);

  const [selectedBook, setSelectedBook] = useState<TextbookFilterId>(
    () => PreferencesManager.getPreferences().selectedTextbook
  );

  const handleSelectBook = (book: TextbookFilterId) => {
    const next = PreferencesManager.setSelectedTextbook(book);
    setSelectedBook(next.selectedTextbook);
  };

  const ensureSubjectLoaded = useCallback(
    (subject: SubjectId) => {
      if (curriculaMap[subject]) return;
      const seq = ++loadSeqRef.current;
      setLoadingSubject(true);
      loadSubjectCurriculum(subject)
        .then((loaded) => {
          setCurriculaMap((prev) => ({ ...prev, [subject]: loaded }));
          if (loadSeqRef.current === seq) setLoadingSubject(false);
        })
        .catch(() => {
          if (loadSeqRef.current === seq) setLoadingSubject(false);
        });
    },
    [curriculaMap]
  );

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.subject =
        route.name === 'geometry3d' ? 'math' : selectedSubject;
    }
  }, [selectedSubject, route.name]);

  // Lazy load active subject
  useEffect(() => {
    ensureSubjectLoaded(selectedSubject);
  }, [selectedSubject, ensureSubjectLoaded]);

  // Ensure all subjects load when visiting /khoa-hoc or /tien-do for complete stats & Leitner review
  useEffect(() => {
    if (route.name !== 'courses' && route.name !== 'progress') return;
    ALL_SUBJECTS.forEach((subj) => {
      if (!curriculaMap[subj]) {
        loadSubjectCurriculum(subj)
          .then((loaded) => setCurriculaMap((prev) => ({ ...prev, [subj]: loaded })))
          .catch(() => {});
      }
    });
  }, [route.name, curriculaMap]);

  // Lazy load English curriculum dictionaries when language === 'en'
  useEffect(() => {
    if (language !== 'en') return;
    let cancelled = false;
    for (const subj of ALL_SUBJECTS) {
      if (
        (subj === selectedSubject || curriculaMap[subj] || route.name === 'progress' || route.name === 'courses') &&
        !enCurriculaMap[subj]
      ) {
        loadLocalizedSubjectCurriculum(subj, 'en')
          .then((loc) => {
            if (!cancelled) setEnCurriculaMap((prev) => ({ ...prev, [subj]: loc }));
          })
          .catch(() => {});
      }
    }
    return () => {
      cancelled = true;
    };
  }, [language, selectedSubject, curriculaMap, enCurriculaMap, route.name]);

  // Supabase Auth initialization & listener
  useEffect(() => {
    if (!SupabaseBackend.isEnabled()) return;
    AccountManager.clearAll();
    let active = true;
    SupabaseBackend.fetchCurrentAccount().then((acc) => {
      if (!active || !acc) return;
      setCurrentAccount(acc);
      setProgress(withUpdatedStreak(acc.progress));
    });
    const supabase = getSupabaseClient();
    const { data: sub } = supabase
      ? supabase.auth.onAuthStateChange((event) => {
          if (event === 'SIGNED_OUT') {
            setCurrentAccount(null);
            setProgress(LocalStorageAdapter.loadProgress());
          }
        })
      : { data: { subscription: null } };
    return () => {
      active = false;
      sub.subscription?.unsubscribe();
    };
  }, []);

  // Persist progress changes
  useEffect(() => {
    if (currentAccount) {
      if (SupabaseBackend.isEnabled()) {
        const timer = window.setTimeout(() => {
          SupabaseBackend.syncProgress(currentAccount.id, progress).catch(() => {});
        }, 500);
        return () => window.clearTimeout(timer);
      }
      AccountManager.updateAccountProgress(currentAccount.id, progress);
    } else {
      LocalStorageAdapter.saveProgress(progress);
    }
  }, [progress, currentAccount]);

  const activeCurriculum =
    (language === 'en' ? enCurriculaMap[selectedSubject] : undefined) ||
    curriculaMap[selectedSubject] ||
    DEFAULT_INFORMATICS;
  const worlds = activeCurriculum.worlds;
  const nodes = activeCurriculum.nodes;
  const effectiveGrade = clampGradeForSubject(progress.selectedGrade, selectedSubject);
  const currentWorld = worlds.find((w) => w.grades.includes(effectiveGrade)) || worlds[0];

  const infoNodes =
    (language === 'en' ? enCurriculaMap.informatics?.nodes : undefined) || curriculaMap.informatics?.nodes;
  const mathNodes =
    (language === 'en' ? enCurriculaMap.math?.nodes : undefined) || curriculaMap.math?.nodes;
  const intlNodes =
    (language === 'en' ? enCurriculaMap['intl-informatics']?.nodes : undefined) ||
    curriculaMap['intl-informatics']?.nodes;
  const allLoadedNodes = [...(infoNodes || []), ...(mathNodes || []), ...(intlNodes || [])];

  const nowMs = Date.now();
  const dueCountBySubject: Record<SubjectId, number> = {
    informatics: 0,
    math: 0,
    'intl-informatics': 0,
  };
  for (const [id, rec] of Object.entries(progress.mastery)) {
    if (rec && LeitnerManager.isDueForReview(rec, nowMs)) {
      dueCountBySubject[inferSubjectFromNodeId(id)] += 1;
    }
  }
  const dueCount = dueCountBySubject.informatics + dueCountBySubject.math + dueCountBySubject['intl-informatics'];
  const savedAccountsCount = SupabaseBackend.isEnabled() ? 0 : AccountManager.getAccounts().length;

  const handleSubjectChange = useCallback((nextSubject: SubjectId, targetGrade?: Grade) => {
    setProgress((p) => {
      const clampedGrade = clampGradeForSubject(targetGrade ?? p.selectedGrade, nextSubject);
      if (p.selectedSubject === nextSubject && p.selectedGrade === clampedGrade) return p;
      return {
        ...p,
        selectedSubject: nextSubject,
        selectedGrade: clampedGrade,
      };
    });
  }, []);

  const handleFinishLesson = useCallback((node: CurriculumNode, score: number) => {
    const today = getTodayIsoDate();
    setProgress((prev) => {
      const prevRec = prev.mastery[node.id] || LeitnerManager.createInitialRecord(node.id);
      const updatedRec = LeitnerManager.processAttempt(prevRec, score, Date.now());
      const gainedXp = Math.round(Math.max(0, Math.min(1, score)) * 100);
      return {
        ...prev,
        xp: prev.xp + gainedXp,
        streakDays: computeUpdatedStreak(prev.streakDays, prev.lastActiveDate, today),
        lastActiveDate: today,
        mastery: { ...prev.mastery, [node.id]: updatedRec },
      };
    });
  }, []);

  const handleLogout = async () => {
    if (SupabaseBackend.isEnabled()) {
      await SupabaseBackend.signOut();
    } else {
      AccountManager.logout();
    }
    setCurrentAccount(null);
    setProgress(LocalStorageAdapter.loadProgress());
    navigate('/');
  };

  // Dedicated lesson layout: compact top bar with "Về danh sách bài", no footer.
  if (route.name === 'lesson') {
    return (
      <LessonPage
        lessonId={route.lessonId}
        allLoadedNodes={allLoadedNodes}
        loadingSubject={loadingSubject}
        dueCount={dueCount}
        currentAccount={currentAccount}
        onEnsureSubjectLoaded={ensureSubjectLoaded}
        onFinishLesson={handleFinishLesson}
      />
    );
  }

  const activeNav = getActiveNavKey(route);

  return (
    <MainLayout
      activeNav={activeNav}
      dueCount={dueCount}
      currentAccount={currentAccount}
      showNotebookBg={route.name === 'home'}
    >
      <Suspense fallback={<PageLoader label={language === 'en' ? 'Loading page...' : 'Đang tải trang...'} />}>
        {route.name === 'home' && (
          <HomePage
            selectedSubject={selectedSubject}
            progress={progress}
            currentAccount={currentAccount}
            savedAccountsCount={savedAccountsCount}
            loadedNodesBySubject={{
              informatics: infoNodes,
              math: mathNodes,
              'intl-informatics': intlNodes,
            }}
            dueCountBySubject={dueCountBySubject}
            onSelectSubject={handleSubjectChange}
          />
        )}

        {route.name === 'courses' && (
          <CourseDetailPage
            courseSlug={getCourseSlug(selectedSubject, effectiveGrade)}
            selectedSubject={selectedSubject}
            selectedBook={selectedBook}
            isAdmin={isAdmin}
            currentWorld={currentWorld}
            selectedGrade={effectiveGrade}
            nodes={nodes}
            loadingSubject={loadingSubject}
            mastery={progress.mastery}
            dueCount={dueCount}
            onSyncSubjectAndGrade={handleSubjectChange}
            onSelectBook={handleSelectBook}
          />
        )}

        {route.name === 'course' && (
          <CourseDetailPage
            courseSlug={route.courseSlug}
            selectedSubject={selectedSubject}
            selectedBook={selectedBook}
            isAdmin={isAdmin}
            currentWorld={currentWorld}
            selectedGrade={effectiveGrade}
            nodes={nodes}
            loadingSubject={loadingSubject}
            mastery={progress.mastery}
            dueCount={dueCount}
            onSyncSubjectAndGrade={handleSubjectChange}
            onSelectBook={handleSelectBook}
          />
        )}

        {route.name === 'progress' && (
          <ProgressPage
            progress={progress}
            selectedSubject={selectedSubject}
            allLoadedNodes={allLoadedNodes}
            loadedNodesBySubject={{
              informatics: infoNodes,
              math: mathNodes,
              'intl-informatics': intlNodes,
            }}
          />
        )}

        {route.name === 'geometry3d' && <Geometry3DPage />}

        {route.name === 'classroom' && (
          <ClassroomPage
            currentAccount={currentAccount}
            pendingInviteCode={pendingInviteCode}
            onClearPendingInvite={() => {
              setPendingInviteCode(null);
              if (typeof window !== 'undefined') {
                const url = new URL(window.location.href);
                url.searchParams.delete('class');
                window.history.replaceState({}, '', url.toString());
              }
            }}
          />
        )}

        {route.name === 'about' && <AboutPage />}

        {route.name === 'profile' && (
          <ProfilePage
            currentAccount={currentAccount}
            onLogout={handleLogout}
            onUpdateSuccess={(updated) => {
              setCurrentAccount(updated);
              setProgress((prev) => ({
                ...prev,
                selectedGrade: updated.grade,
                nickname: updated.fullName,
                avatar: { ...prev.avatar, base: updated.avatarId },
              }));
            }}
          />
        )}

        {route.name === 'settings' && (
          <SettingsPage
            progress={progress}
            selectedBook={selectedBook}
            selectedGrade={effectiveGrade}
            nodes={nodes}
            isAdmin={isAdmin}
            currentAccountId={currentAccount?.id}
            onSwitchAccountSuccess={(acc) => {
              setCurrentAccount(acc);
              setProgress(withUpdatedStreak(acc.progress));
            }}
            onSelectBook={handleSelectBook}
            onImportSuccess={setProgress}
          />
        )}

        {route.name === 'auth' && (
          <AuthPage
            mode={route.mode}
            pendingInviteCode={pendingInviteCode}
            onAuthSuccess={(acc) => {
              setCurrentAccount(acc);
              setProgress(withUpdatedStreak(acc.progress));
            }}
          />
        )}

        {route.name === 'admin' && (
          <AdminPage currentAccount={currentAccount} isAdmin={isAdmin} />
        )}

        {route.name === 'not-found' && <NotFoundPage path={route.path} />}
      </Suspense>
    </MainLayout>
  );
};

export const App: React.FC = () => (
  <RouterProvider>
    <AppShell />
  </RouterProvider>
);

export default App;
