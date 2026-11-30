import React, { useState, useEffect, useRef } from 'react';
import initialInformaticsData from './data/informatics.curriculum.json';
import { CurriculumNode, CurriculumWorld, Grade, SubjectId, UserAccount, UserProgressState } from '../packages/domain/types';
import { clampGradeForSubject, loadSubjectCurriculum, SubjectCurriculum } from '../packages/domain/subjects';
import { LocalStorageAdapter } from '../packages/domain/storage';
import { AccountManager } from '../packages/domain/account';
import { LeitnerManager } from '../packages/domain/mastery';
import { computeUpdatedStreak, getTodayIsoDate } from '../packages/domain/streak';
import { Header } from './components/Header';
import { WorldMap } from './components/WorldMap';
import { AboutPage } from './components/AboutPage';
import { AmbientPixelCanvas } from './components/AmbientPixelCanvas';
import { LessonModal } from './components/LessonModal';
import { LeitnerReviewModal } from './components/LeitnerReviewModal';
import { AuthModal } from './components/AuthModal';
import { UserProfileModal } from './components/UserProfileModal';
import { SettingsModal } from './components/SettingsModal';
import { sound } from '../packages/game-core/audio';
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
  const { t } = useI18n();
  const [currentView, setCurrentView] = useState<'curriculum' | 'about'>('curriculum');
  const [currentAccount, setCurrentAccount] = useState<UserAccount | null>(() => AccountManager.getActiveAccount());
  const [progress, setProgress] = useState<UserProgressState>(() => {
    const active = AccountManager.getActiveAccount();
    return withUpdatedStreak(active ? active.progress : LocalStorageAdapter.loadProgress());
  });

  const selectedSubject: SubjectId = progress.selectedSubject === 'math' ? 'math' : 'informatics';
  const [curriculaMap, setCurriculaMap] = useState<Partial<Record<SubjectId, SubjectCurriculum>>>({
    informatics: DEFAULT_INFORMATICS,
  });
  const [loadingSubject, setLoadingSubject] = useState(false);
  const loadSeqRef = useRef(0);

  const [activeNode, setActiveNode] = useState<CurriculumNode | null>(null);
  const [showReview, setShowReview] = useState(false);
  const [showAuth, setShowAuth] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.subject = selectedSubject;
    }
  }, [selectedSubject]);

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

  // Ensure math nodes load lazily if user has math mastery when opening review
  useEffect(() => {
    if (showReview && !curriculaMap.math) {
      loadSubjectCurriculum('math').then((loaded) => setCurriculaMap((prev) => ({ ...prev, math: loaded }))).catch(() => {});
    }
  }, [showReview, curriculaMap.math]);

  useEffect(() => {
    if (currentAccount) {
      AccountManager.updateAccountProgress(currentAccount.id, progress);
    } else {
      LocalStorageAdapter.saveProgress(progress);
    }
  }, [progress, currentAccount]);

  const activeCurriculum = curriculaMap[selectedSubject] || DEFAULT_INFORMATICS;
  const worlds = activeCurriculum.worlds;
  const nodes = activeCurriculum.nodes;
  const effectiveGrade = clampGradeForSubject(progress.selectedGrade, selectedSubject);
  const currentWorld = worlds.find((w) => w.grades.includes(effectiveGrade)) || worlds[0];
  const allLoadedNodes = [...(curriculaMap.informatics?.nodes || []), ...(curriculaMap.math?.nodes || [])];
  const dueCount = nodes.filter((n) => progress.mastery[n.id] && LeitnerManager.isDueForReview(progress.mastery[n.id], Date.now())).length;

  const handleGradeChange = (nextGrade: Grade) =>
    setProgress((p) => ({ ...p, selectedGrade: clampGradeForSubject(nextGrade, p.selectedSubject || 'informatics') }));

  const handleSubjectChange = (nextSubject: SubjectId) => {
    setProgress((p) => ({
      ...p,
      selectedSubject: nextSubject,
      selectedGrade: clampGradeForSubject(p.selectedGrade, nextSubject),
    }));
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
      <AmbientPixelCanvas />

      <Header
        progress={progress}
        dueCount={dueCount}
        selectedSubject={selectedSubject}
        onSelectSubject={handleSubjectChange}
        currentAccount={currentAccount}
        currentView={currentView}
        onNavigate={setCurrentView}
        onOpenReview={() => setShowReview(true)}
        onOpenAuth={() => setShowAuth(true)}
        onOpenProfile={() => setShowProfile(true)}
        onOpenSettings={() => setShowSettings(true)}
      />

      <main className="flex-1 w-full px-4 sm:px-6 lg:px-8 py-5 sm:py-6 relative z-10">
        {currentView === 'about' ? (
          <AboutPage onBackToCurriculum={() => setCurrentView('curriculum')} />
        ) : (
          <WorldMap
            selectedSubject={selectedSubject}
            onSelectSubject={handleSubjectChange}
            currentWorld={currentWorld}
            selectedGrade={effectiveGrade}
            nodes={nodes}
            loadingSubject={loadingSubject}
            mastery={progress.mastery}
            onSelectNode={setActiveNode}
            onGradeChange={handleGradeChange}
          />
        )}
      </main>

      <footer className="relative z-10 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] py-4 px-4 sm:px-6 lg:px-8 text-xs text-[var(--text-muted)]">
        <div className="max-w-[1600px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span>{t('footer_copyright')}</span>
            <span>·</span>
            <button
              onClick={() => {
                sound.playClick();
                setCurrentView((v) => (v === 'about' ? 'curriculum' : 'about'));
              }}
              className="font-medium text-[var(--text-primary)] hover:underline cursor-pointer"
            >
              {currentView === 'about' ? t('nav_curriculum') : t('nav_about')}
            </button>
          </div>
          <div className="text-[11px]">{t('footer_standard')}</div>
        </div>
      </footer>

      {activeNode && (
        <LessonModal node={activeNode} onClose={() => setActiveNode(null)} onFinishLesson={handleFinishLesson} />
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
          onClose={() => setShowAuth(false)}
          onAuthSuccess={(acc) => { setCurrentAccount(acc); setProgress(withUpdatedStreak(acc.progress)); setShowAuth(false); }}
        />
      )}
      {showProfile && currentAccount && (
        <UserProfileModal
          account={currentAccount}
          onClose={() => setShowProfile(false)}
          onLogout={() => { AccountManager.logout(); setCurrentAccount(null); setProgress(LocalStorageAdapter.loadProgress()); setShowProfile(false); }}
          onSwitchAccount={() => { setShowProfile(false); setShowAuth(true); }}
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
          onImportSuccess={setProgress}
          onClose={() => setShowSettings(false)}
        />
      )}
    </div>
  );
};

export default App;
