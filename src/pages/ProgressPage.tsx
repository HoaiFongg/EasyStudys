import React, { useMemo, useState } from 'react';
import {
  CurriculumNode,
  SubjectId,
  UserProgressState,
} from '../../packages/domain/types';
import {
  SUBJECT_CATALOG,
  formatGradeOrLevelLabel,
  getSubjectMasteryStats,
  inferSubjectFromNodeId,
} from '../../packages/domain/subjects';
import { LeitnerManager } from '../../packages/domain/mastery';
import { getLessonPath } from '../router/courses';
import { Link } from '../router/RouterContext';
import { useI18n } from '../i18nContext';
import { MathText } from '../components/MathText';
import { ArrowRight, Award, BookOpen, CheckCircle2, Flame, Star, Zap } from 'lucide-react';

interface ProgressPageProps {
  progress: UserProgressState;
  selectedSubject: SubjectId;
  allLoadedNodes: CurriculumNode[];
  loadedNodesBySubject: Partial<Record<SubjectId, CurriculumNode[]>>;
}

export const ProgressPage: React.FC<ProgressPageProps> = ({
  progress,
  selectedSubject,
  allLoadedNodes,
  loadedNodesBySubject,
}) => {
  const { t, language } = useI18n();
  const isEn = language === 'en';
  const [scope, setScope] = useState<'all' | SubjectId>('all');

  const now = Date.now();

  const totalCompleted = useMemo(
    () => Object.values(progress.mastery).filter((m) => m?.isCompleted).length,
    [progress.mastery]
  );
  const totalStars = useMemo(
    () => Object.values(progress.mastery).reduce((sum, m) => sum + (m?.stars || 0), 0),
    [progress.mastery]
  );

  const scopedNodes = useMemo(() => {
    if (scope === 'all') return allLoadedNodes;
    return allLoadedNodes.filter((n) => (n.subject || inferSubjectFromNodeId(n.id)) === scope);
  }, [allLoadedNodes, scope]);

  const boxCounts: Record<1 | 2 | 3 | 4, number> = { 1: 0, 2: 0, 3: 0, 4: 0 };
  scopedNodes.forEach((n) => {
    const rec = progress.mastery[n.id];
    if (rec?.isCompleted) boxCounts[rec.box]++;
  });

  const dueNodes = scopedNodes.filter(
    (n) => progress.mastery[n.id] && LeitnerManager.isDueForReview(progress.mastery[n.id], now)
  );

  const boxes = [
    { box: 1 as const, interval: `1 ${t('leitner_day')}`, tone: 'text-rose-500', bar: 'bg-rose-500' },
    { box: 2 as const, interval: `3 ${t('leitner_day')}`, tone: 'text-amber-500', bar: 'bg-amber-500' },
    { box: 3 as const, interval: `7 ${t('leitner_day')}`, tone: 'text-sky-500', bar: 'bg-sky-500' },
    { box: 4 as const, interval: t('leitner_mastered'), tone: 'text-emerald-500', bar: 'bg-emerald-500' },
  ];

  const orderedSubjects = useMemo(() => {
    const order: SubjectId[] = ['intl-informatics', 'informatics', 'math'];
    return order.map((id) => SUBJECT_CATALOG.find((s) => s.id === id)!).filter(Boolean);
  }, []);

  return (
    <div className="max-w-7xl mx-auto w-full flex flex-col gap-6 pb-10 anim-fade-up">
      {/* Header */}
      <section className="et-surface rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--accent)]">
            <Award size={14} />
            <span>{isEn ? 'Student Progress' : 'Tiến độ học tập'}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            {isEn ? 'Your Learning Progress' : 'Tiến độ của học sinh'}
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            {isEn
              ? 'Track completed lessons, stars, streaks, and spaced-repetition reviews across all subjects.'
              : 'Theo dõi bài đã hoàn thành, số sao, chuỗi ngày học và ôn tập ngắt quãng Leitner.'}
          </p>
        </div>

        <Link
          to="/khoa-hoc"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#114B36] hover:bg-[#0D3B2A] text-white text-xs sm:text-sm font-semibold transition-colors shrink-0"
        >
          <BookOpen size={15} />
          <span>{isEn ? 'Browse courses' : 'Xem khóa học'}</span>
        </Link>
      </section>

      {/* Summary Stats */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[
          {
            label: isEn ? 'Completed Lessons' : 'Bài đã hoàn thành',
            value: totalCompleted,
            icon: CheckCircle2,
            tone: 'text-emerald-500',
          },
          {
            label: isEn ? 'Total XP' : 'Tổng điểm XP',
            value: progress.xp.toLocaleString(),
            icon: Zap,
            tone: 'text-indigo-500',
          },
          {
            label: isEn ? 'Day Streak' : 'Chuỗi ngày học',
            value: `${progress.streakDays} ${isEn ? 'days' : 'ngày'}`,
            icon: Flame,
            tone: 'text-amber-500',
          },
          {
            label: isEn ? 'Total Stars' : 'Tổng số sao',
            value: totalStars,
            icon: Star,
            tone: 'text-yellow-500',
          },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="et-surface rounded-xl p-4 sm:p-5 flex items-center gap-3.5">
              <span className={`w-10 h-10 rounded-xl et-well flex items-center justify-center shrink-0 ${stat.tone}`}>
                <Icon size={18} />
              </span>
              <div className="min-w-0">
                <div className="text-[11px] sm:text-xs text-[var(--text-muted)] truncate">{stat.label}</div>
                <div className="text-xl sm:text-2xl font-bold font-mono tabular-nums">{stat.value}</div>
              </div>
            </div>
          );
        })}
      </section>

      {/* Subject Progress Cards */}
      <section className="space-y-3">
        <h2 className="text-base sm:text-lg font-bold">
          {isEn ? 'Progress by Subject' : 'Tiến độ theo từng môn'}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {orderedSubjects.map((subj) => {
            const stats = getSubjectMasteryStats(progress.mastery, subj.id, loadedNodesBySubject[subj.id]);
            const pct = stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0;
            return (
              <div key={subj.id} className="et-surface rounded-xl p-5 flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-bold text-sm sm:text-base">{isEn ? subj.nameEn : subj.name}</div>
                  {selectedSubject === subj.id && (
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent)]">
                      {isEn ? 'Active' : 'Đang chọn'}
                    </span>
                  )}
                </div>
                <div className="flex items-baseline justify-between text-xs text-[var(--text-secondary)]">
                  <span>
                    <strong className="text-[var(--text-primary)] font-mono">{stats.completed}</strong> / {stats.total}{' '}
                    {isEn ? 'lessons' : 'bài'}
                  </span>
                  <span className="font-mono font-semibold">{pct}%</span>
                </div>
                <div className="h-2 w-full rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${pct}%`, backgroundColor: subj.accentHex }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)] pt-1">
                  <span>
                    {stats.totalStars} {isEn ? 'stars' : 'sao'} · {stats.masteryPct}% {isEn ? 'mastery' : 'thành thạo'}
                  </span>
                  <Link
                    to="/khoa-hoc"
                    className="font-semibold text-[var(--accent)] hover:underline inline-flex items-center gap-1"
                  >
                    {isEn ? 'Study' : 'Học'}
                    <ArrowRight size={11} />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Leitner Spaced Repetition Boxes */}
      <section className="et-surface rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold">{t('leitner_title')}</h2>
            <p className="text-xs text-[var(--text-secondary)]">{t('leitner_subtitle')}</p>
          </div>
          <div className="flex flex-wrap p-1 rounded-lg et-well gap-1">
            {([
              { id: 'all' as const, label: t('leitner_all_subjects') },
              { id: 'intl-informatics' as const, label: 'IC3' },
              { id: 'informatics' as const, label: isEn ? 'Informatics' : 'Tin học' },
              { id: 'math' as const, label: isEn ? 'Math' : 'Toán học' },
            ]).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setScope(opt.id)}
                className={`px-3 py-1.5 text-xs rounded-md cursor-pointer transition-colors ${
                  scope === opt.id
                    ? 'bg-[var(--bg-surface)] font-semibold shadow-sm text-[var(--accent)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {boxes.map(({ box, interval, tone, bar }) => (
            <div key={box} className="et-well rounded-xl p-4 space-y-1.5">
              <div className={`text-xs font-semibold ${tone}`}>
                {isEn ? `Box ${box}` : `Hộp ${box}`}
              </div>
              <div className="text-2xl font-bold font-mono tabular-nums">{boxCounts[box]}</div>
              <div className="text-[11px] text-[var(--text-muted)]">{interval}</div>
              <div className="h-1 rounded-full bg-[var(--border-subtle)] overflow-hidden pt-0">
                <div className={`h-full ${bar}`} style={{ width: boxCounts[box] > 0 ? '100%' : '0%' }} />
              </div>
            </div>
          ))}
        </div>

        {/* Due for review list */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[var(--text-primary)]">
              {isEn ? 'Lessons due for review' : 'Bài cần ôn lại hôm nay'} ({dueNodes.length})
            </span>
            <span className="text-[var(--text-muted)] font-mono">
              {scopedNodes.length} {t('leitner_in_scope')}
            </span>
          </div>

          {dueNodes.length === 0 ? (
            <div className="et-well rounded-xl p-5 text-center text-xs sm:text-sm text-[var(--text-secondary)]">
              {isEn
                ? 'Great job! No lessons are due for review right now.'
                : 'Tuyệt vời! Hiện tại chưa có bài nào đến hạn ôn tập.'}
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)] border border-[var(--border-subtle)] rounded-xl overflow-hidden">
              {dueNodes.map((node) => {
                const subj = node.subject || inferSubjectFromNodeId(node.id);
                const rec = progress.mastery[node.id];
                return (
                  <Link
                    key={node.id}
                    to={getLessonPath(node.id)}
                    className="flex items-center justify-between gap-3 px-4 py-3 bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold truncate">
                        <MathText text={node.title} />
                      </div>
                      <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
                        {formatGradeOrLevelLabel(node.grade, subj, isEn ? 'en' : 'vi')} ·{' '}
                        {isEn ? `Box ${rec?.box || 1}` : `Hộp ${rec?.box || 1}`}
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)] shrink-0">
                      {isEn ? 'Review' : 'Ôn ngay'}
                      <ArrowRight size={13} />
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
