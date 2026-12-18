import React, { useState, useEffect, useRef } from 'react';
import initialInformaticsData from './data/informatics.curriculum.json';
import { CurriculumNode, CurriculumWorld, Grade, SubjectId, UserAccount, UserProgressState } from '../packages/domain/types';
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
import { Header } from './components/Header';
import { HomeHub } from './components/HomeHub';
import { WorldMap } from './components/WorldMap';
import { Geometry3DLab } from './components/Geometry3DLab';
import { ClassroomView } from './components/ClassroomView';
import { AboutPage } from './components/AboutPage';
import { AdminDashboard } from './components/AdminDashboard';
import { LessonModal } from './components/LessonModal';
import { LeitnerReviewModal } from './components/LeitnerReviewModal';
import { AuthModal } from './components/AuthModal';
import { UserProfileModal } from './components/UserProfileModal';
import { SettingsModal, SettingsTabId } from './components/SettingsModal';
import { PreferencesManager } from '../packages/domain/preferences';
import { TextbookFilterId } from '../packages/domain/curriculumFilter';
import { useI18n } from './i18nContext';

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

export const App: React.FC = () => {
  const { t, language } = useI18n();
  const [pendingInviteCode, setPendingInviteCode] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    const code = new URLSearchParams(window.location.search).get('class');
    return code ? code.trim().toLowerCase() : null;
  });
  const [currentView, setCurrentView] = useState<'home' | 'curriculum' | 'geometry3d' | 'classroom' | 'about' | 'admin'>(() =>
    typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('class') ? 'classroom' : 'home'
  );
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

  const [activeNode, setActiveNode] = useState<CurriculumNode | null>(null);
  const [showReview, setShowReview] = useState(false);
  const [showAuth, setShowAuth] = useState(false);
  const [authInitialTab, setAuthInitialTab] = useState<'register' | 'login' | 'accounts'>('register');
  const [showProfile, setShowProfile] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [settingsInitialTab, setSettingsInitialTab] = useState<SettingsTabId>('language');
  const [selectedBook, setSelectedBook] = useState<TextbookFilterId>(
    () => PreferencesManager.getPreferences().selectedTextbook
  );

  const openAuthModal = (tab: 'register' | 'login' | 'accounts' = 'register') => {
    setAuthInitialTab(tab);
    setShowAuth(true);
  };

  const openSettingsModal = (tab: SettingsTabId = 'language') => {
    setSettingsInitialTab(tab);
    setShowSettings(true);
  };

  const handleSelectBook = (book: TextbookFilterId) => {
    const next = PreferencesManager.setSelectedTextbook(book);
    setSelectedBook(next.selectedTextbook);
  };

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.subject = currentView === 'geometry3d' ? 'math' : selectedSubject;
    }
  }, [selectedSubject, currentView]);

  // Lazy load active subject with race-condition guard
  useEffect(() => {
    if (curriculaMap[selectedSubject]) {
      setLoadingSubject(false);
      return;
    }
    const seq = ++loadSeqRef.current;
    setLoadingSubject(true);
    loadSubjectCurriculum(selectedSubject)
      .then((loaded) => {
        if (loadSeqRef.current !== seq) return;
        setCurriculaMap((prev) => ({ ...prev, [selectedSubject]: loaded }));
        setLoadingSubject(false);
      })
      .catch(() => {
        if (loadSeqRef.current === seq) setLoadingSubject(false);
      });
  }, [selectedSubject, curriculaMap]);

  // Lazy load English curriculum dictionaries when language === 'en'
  useEffect(() => {
    if (language !== 'en') return;
    let cancelled = false;
    const subjectsToLoad: SubjectId[] = ['informatics', 'math', 'intl-informatics'];
    for (const subj of subjectsToLoad) {
      if ((subj === selectedSubject || curriculaMap[subj] || showReview) && !enCurriculaMap[subj]) {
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
  }, [language, selectedSubject, curriculaMap, enCurriculaMap, showReview]);

  // Ensure math and intl-informatics nodes load lazily if user has mastery when opening review
  useEffect(() => {
    if (showReview && !curriculaMap.math) {
      loadSubjectCurriculum('math').then((loaded) => setCurriculaMap((prev) => ({ ...prev, math: loaded }))).catch(() => {});
    }
    if (showReview && !curriculaMap['intl-informatics']) {
      loadSubjectCurriculum('intl-informatics')
        .then((loaded) => setCurriculaMap((prev) => ({ ...prev, 'intl-informatics': loaded })))
        .catch(() => {});
    }
  }, [showReview, curriculaMap.math, curriculaMap['intl-informatics']]);

  useEffect(() => {
    if (!SupabaseBackend.isEnabled()) return;
    // Wipe any legacy localStorage accounts (including old hardcoded demo admin)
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
  const infoNodes = (language === 'en' ? enCurriculaMap.informatics?.nodes : undefined) || curriculaMap.informatics?.nodes;
  const mathNodes = (language === 'en' ? enCurriculaMap.math?.nodes : undefined) || curriculaMap.math?.nodes;
  const intlNodes =
    (language === 'en' ? enCurriculaMap['intl-informatics']?.nodes : undefined) ||
    curriculaMap['intl-informatics']?.nodes;
  const allLoadedNodes = [...(infoNodes || []), ...(mathNodes || []), ...(intlNodes || [])];
  const localizedActiveNode = activeNode
    ? allLoadedNodes.find((n) => n.id === activeNode.id) || activeNode
    : null;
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
  const dueCount = dueCountBySubject[selectedSubject];
  const savedAccountsCount = SupabaseBackend.isEnabled() ? 0 : AccountManager.getAccounts().length;

  const handleGradeChange = (nextGrade: Grade) =>
    setProgress((p) => ({ ...p, selectedGrade: clampGradeForSubject(nextGrade, p.selectedSubject || 'informatics') }));

  const handleSubjectChange = (nextSubject: SubjectId, targetGrade?: Grade) => {
    setProgress((p) => ({
      ...p,
      selectedSubject: nextSubject,
      selectedGrade: clampGradeForSubject(targetGrade ?? p.selectedGrade, nextSubject),
    }));
  };

  const handleSelectSubjectAndEnter = (nextSubject: SubjectId, targetGrade?: Grade) => {
    handleSubjectChange(nextSubject, targetGrade);
    setCurrentView('curriculum');
  };

  const handleFinishLesson = (score: number) => {
    if (!activeNode) return;
    const prevRec = progress.mastery[activeNode.id] || LeitnerManager.createInitialRecord(activeNode.id);
    const updatedRec = LeitnerManager.processAttempt(prevRec, score, Date.now());
    const gainedXp = Math.round(Math.max(0, Math.min(1, score)) * 100);
    const today = getTodayIsoDate();

    setProgress((prev) => ({
      ...prev,
      xp: prev.xp + gainedXp,
      streakDays: computeUpdatedStreak(prev.streakDays, prev.lastActiveDate, today),
      lastActiveDate: today,
      mastery: { ...prev.mastery, [activeNode.id]: updatedRec },
    }));
    setActiveNode(null);
  };

  return (
    <div className="min-h-screen flex flex-col relative">
      <Header
        progress={progress}
        dueCount={dueCount}
        selectedSubject={selectedSubject}
        onSelectSubject={handleSubjectChange}
        currentAccount={currentAccount}
        currentView={currentView}
        onNavigate={setCurrentView}
        onOpenReview={() => setShowReview(true)}
        onOpenAuth={() => openAuthModal(savedAccountsCount > 0 ? 'login' : 'register')}
        onOpenProfile={() => setShowProfile(true)}
        onOpenSettings={() => openSettingsModal('language')}
      />

      <main className="flex-1 w-full px-4 sm:px-6 lg:px-8 py-5 sm:py-6 relative z-10">
        {currentView === 'home' ? (
          <HomeHub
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
            onSelectSubjectAndEnter={handleSelectSubjectAndEnter}
            onOpenAuth={(tab) => openAuthModal(tab)}
            onOpenProfile={() => setShowProfile(true)}
            onOpenReview={() => setShowReview(true)}
            onOpenAbout={() => setCurrentView('about')}
            onOpenAdmin={() => setCurrentView('admin')}
            onOpenGeometry3D={() => {
              handleSubjectChange('math');
              setCurrentView('geometry3d');
            }}
          />
        ) : currentView === 'geometry3d' ? (
          <Geometry3DLab
            onBackToMath={() => {
              handleSubjectChange('math');
              setCurrentView('curriculum');
            }}
          />
        ) : currentView === 'classroom' ? (
          <ClassroomView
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
            onOpenAuth={() => openAuthModal('login')}
            onStartCurriculumNode={(node) => setActiveNode(node)}
          />
        ) : currentView === 'about' ? (
          <AboutPage onBackToCurriculum={() => setCurrentView('curriculum')} />
        ) : currentView === 'admin' && isAdmin && currentAccount ? (
          <AdminDashboard currentAccount={currentAccount} onBackHome={() => setCurrentView('home')} />
        ) : (
          <WorldMap
            selectedSubject={selectedSubject}
            selectedBook={selectedBook}
            isAdmin={isAdmin}
            onSelectSubject={handleSubjectChange}
            currentWorld={currentWorld}
            selectedGrade={effectiveGrade}
            nodes={nodes}
            loadingSubject={loadingSubject}
            mastery={progress.mastery}
            onSelectNode={setActiveNode}
            onGradeChange={handleGradeChange}
            onOpenTextbookSettings={() => openSettingsModal('textbook')}
            onOpenGeometry3D={() => {
              handleSubjectChange('math');
              setCurrentView('geometry3d');
            }}
          />
        )}
      </main>

      <footer className="relative z-10 bg-[#114B36] text-white/90 py-5 px-4 sm:px-6 lg:px-8 text-xs">
        <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="space-y-1">
            <div>{t('footer_copyright')}</div>
            <div className="text-emerald-100/80">
              Tạo bởi <strong className="text-white">hoaifong</strong> · Liên hệ:{' '}
              <a href="mailto:hoaifongg@gmail.com" className="underline hover:text-white">
                hoaifongg@gmail.com
              </a>
            </div>
          </div>
        </div>
      </footer>

      {localizedActiveNode && (
        <LessonModal node={localizedActiveNode} onClose={() => setActiveNode(null)} onFinishLesson={handleFinishLesson} />
      )}
      {showReview && (
        <LeitnerReviewModal
          nodes={allLoadedNodes}
          selectedSubject={selectedSubject}
          mastery={progress.mastery}
          onClose={() => setShowReview(false)}
          onStartReviewNode={(node) => { setShowReview(false); setActiveNode(node); }}
        />
      )}
      {showAuth && (
        <AuthModal
          initialTab={authInitialTab}
          onClose={() => setShowAuth(false)}
          onAuthSuccess={(acc) => {
            setCurrentAccount(acc);
            setProgress(withUpdatedStreak(acc.progress));
            setShowAuth(false);
            setActiveNode(null);
            setCurrentView(pendingInviteCode ? 'classroom' : 'home');
          }}
        />
      )}
      {showProfile && currentAccount && (
        <UserProfileModal
          account={currentAccount}
          onClose={() => setShowProfile(false)}
          onLogout={async () => {
            if (SupabaseBackend.isEnabled()) {
              await SupabaseBackend.signOut();
            } else {
              AccountManager.logout();
            }
            setCurrentAccount(null);
            setProgress(LocalStorageAdapter.loadProgress());
            setShowProfile(false);
            setActiveNode(null);
            setCurrentView('home');
          }}
          onSwitchAccount={() => {
            setShowProfile(false);
            openAuthModal('accounts');
          }}
          onUpdateSuccess={(updated) => {
            setCurrentAccount(updated);
            // Đồng bộ đầy đủ avatar, nickname & selectedGrade vào state tiến độ để tránh auto-save ghi đè ngược (H-07)
            setProgress((prev) => ({
              ...prev,
              selectedGrade: updated.grade,
              nickname: updated.fullName,
              avatar: { ...prev.avatar, base: updated.avatarId },
            }));
          }}
        />
      )}
      {showSettings && (
        <SettingsModal
          progress={progress}
          selectedBook={selectedBook}
          selectedGrade={effectiveGrade}
          nodes={nodes}
          isAdmin={isAdmin}
          currentAccountId={currentAccount?.id}
          onSwitchAccountSuccess={(acc) => {
            setCurrentAccount(acc);
            setProgress(withUpdatedStreak(acc.progress));
            setActiveNode(null);
          }}
          initialTab={settingsInitialTab}
          onSelectBook={handleSelectBook}
          onImportSuccess={setProgress}
          onClose={() => setShowSettings(false)}
        />
      )}
    </div>
  );
};

export default App;
