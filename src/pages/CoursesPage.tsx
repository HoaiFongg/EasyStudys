import React, { useMemo, useState } from 'react';
import { CurriculumNode, NodeMasteryRecord, SubjectId } from '../../packages/domain/types';
import { SUBJECT_CATALOG } from '../../packages/domain/subjects';
import { getCoursesBySubject, CourseDefinition } from '../router/courses';
import { Link } from '../router/RouterContext';
import { useI18n } from '../i18nContext';
import { ArrowRight, BookOpen, Calculator, Globe, Laptop, LucideIcon } from 'lucide-react';

interface CoursesPageProps {
  selectedSubject: SubjectId;
  mastery: Record<string, NodeMasteryRecord>;
  loadedNodesBySubject: Partial<Record<SubjectId, CurriculumNode[]>>;
}

const SUBJECT_ICONS: Record<SubjectId, LucideIcon> = {
  'intl-informatics': Globe,
  informatics: Laptop,
  math: Calculator,
};

export const CoursesPage: React.FC<CoursesPageProps> = ({
  selectedSubject,
  mastery,
  loadedNodesBySubject,
}) => {
  const { language } = useI18n();
  const isEn = language === 'en';
  const [activeTab, setActiveTab] = useState<SubjectId | 'all'>('all');

  // Show IC3 first because it matches the user's primary IC3 GS6 workflow, followed by Informatics & Math
  const orderedSubjects = useMemo(() => {
    const order: SubjectId[] = ['intl-informatics', 'informatics', 'math'];
    return order
      .map((id) => SUBJECT_CATALOG.find((s) => s.id === id)!)
      .filter(Boolean);
  }, []);

  const visibleSubjects = useMemo(() => {
    if (activeTab === 'all') return orderedSubjects;
    return orderedSubjects.filter((s) => s.id === activeTab);
  }, [activeTab, orderedSubjects]);

  const getCourseStats = (course: CourseDefinition) => {
    const nodes = loadedNodesBySubject[course.subject] || [];
    const courseNodes = nodes.filter((n) => n.grade === course.grade);
    const total = courseNodes.length;
    const completed = courseNodes.filter((n) => mastery[n.id]?.isCompleted).length;
    return { total, completed };
  };

  return (
    <div className="max-w-7xl mx-auto w-full flex flex-col gap-6 pb-10 anim-fade-up">
      {/* Page Header */}
      <section className="et-surface rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-end justify-between gap-5">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--accent)]">
            <BookOpen size={14} />
            <span>{isEn ? 'Course Catalog' : 'Danh mục khóa học'}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
            {isEn ? 'All EasyStudys Courses' : 'Tất cả khóa học EasyStudys'}
          </h1>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            {isEn
              ? 'Choose a course to view its full lesson list. Each course and lesson has its own shareable URL.'
              : 'Chọn một khóa học để xem danh sách bài học tương ứng. Mỗi khóa học và mỗi bài học đều có đường dẫn riêng.'}
          </p>
        </div>

        {/* Subject filter tabs */}
        <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl et-well shrink-0">
          {([
            { id: 'all' as const, label: isEn ? 'All subjects' : 'Tất cả môn' },
            { id: 'intl-informatics' as const, label: 'IC3' },
            { id: 'informatics' as const, label: isEn ? 'Informatics' : 'Tin học' },
            { id: 'math' as const, label: isEn ? 'Math' : 'Toán học' },
          ]).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Subject Sections */}
      {visibleSubjects.map((subject) => {
        const Icon = SUBJECT_ICONS[subject.id];
        const courses = getCoursesBySubject(subject.id);

        // Group courses by groupVi/groupEn while preserving order
        const groups: Array<{ label: string; items: CourseDefinition[] }> = [];
        for (const c of courses) {
          const label = isEn ? c.groupEn : c.groupVi;
          const existing = groups.find((g) => g.label === label);
          if (existing) existing.items.push(c);
          else groups.push({ label, items: [c] });
        }

        return (
          <section key={subject.id} className="space-y-4">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-3">
                <span
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0"
                  style={{ backgroundColor: subject.accentHex }}
                >
                  <Icon size={18} />
                </span>
                <div>
                  <h2 className="text-lg sm:text-xl font-bold text-[var(--text-primary)] flex items-center gap-2">
                    <span>{isEn ? subject.nameEn : subject.name}</span>
                    {selectedSubject === subject.id && (
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent)]">
                        {isEn ? 'Current' : 'Đang học'}
                      </span>
                    )}
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {isEn ? subject.descriptionEn : subject.description}
                  </p>
                </div>
              </div>
              {subject.id === 'math' && (
                <Link
                  to="/xuong-3d"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border border-indigo-500/30 bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 hover:bg-indigo-500/15 transition-colors"
                >
                  <span>{isEn ? '3D Geometry Lab' : 'Xưởng Hình học 3D'}</span>
                  <ArrowRight size={13} />
                </Link>
              )}
            </div>

            <div className="space-y-4">
              {groups.map((grp) => (
                <div key={grp.label} className="space-y-2.5">
                  <div className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] px-1">
                    {grp.label}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {grp.items.map((course) => {
                      const stats = getCourseStats(course);
                      const pct = stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0;
                      return (
                        <Link
                          key={course.slug}
                          to={`/khoa-hoc/${course.slug}`}
                          className="group et-surface rounded-xl p-4 sm:p-5 flex flex-col gap-3 border border-[var(--border-subtle)] hover:border-[var(--border-strong)] transition-all"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <div className="text-sm sm:text-base font-bold text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors">
                                {isEn ? course.titleEn : course.titleVi}
                              </div>
                              <div className="text-[11px] font-mono text-[var(--text-muted)] mt-0.5">
                                /khoa-hoc/{course.slug}
                              </div>
                            </div>
                            <span
                              className="w-2.5 h-2.5 rounded-full mt-1.5 shrink-0"
                              style={{ backgroundColor: subject.accentHex }}
                            />
                          </div>

                          <p className="text-xs text-[var(--text-secondary)] leading-relaxed flex-1">
                            {isEn ? course.descriptionEn : course.descriptionVi}
                          </p>

                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                              <span>
                                {stats.total > 0
                                  ? `${stats.completed}/${stats.total} ${isEn ? 'lessons done' : 'bài đã học'}`
                                  : isEn
                                    ? 'Open to view lessons'
                                    : 'Mở để xem bài học'}
                              </span>
                              <span className="inline-flex items-center gap-1 font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent)]">
                                {isEn ? 'Open' : 'Vào học'}
                                <ArrowRight size={12} />
                              </span>
                            </div>
                            {stats.total > 0 && (
                              <div className="h-1.5 w-full rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                                <div
                                  className="h-full rounded-full transition-all"
                                  style={{ width: `${pct}%`, backgroundColor: subject.accentHex }}
                                />
                              </div>
                            )}
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
};
