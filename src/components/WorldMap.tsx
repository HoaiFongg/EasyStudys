import React, { useState, useMemo, useRef, useEffect } from 'react';
import { CurriculumNode, CurriculumWorld, Grade, NodeMasteryRecord, SubjectId } from '../../packages/domain/types';
import { AccountManager, AVATAR_OPTIONS } from '../../packages/domain/account';
import { LeitnerManager } from '../../packages/domain/mastery';
import { getSubjectMeta, SUBJECT_CATALOG } from '../../packages/domain/subjects';
import {
  filterAndGroupNodes,
  getGradesForLevel,
  getSchoolLevelForGrade,
  getTemplateLabel,
  TextbookFilterId,
} from '../../packages/domain/curriculumFilter';
import { useI18n } from '../i18nContext';
import { Button, Card } from './ui';
import { MathText } from './MathText';
import { PixelMascot } from './PixelMascot';
import { PixelElementaryIcon, PixelMiddleSchoolIcon, PixelHighSchoolIcon, PixelStarIcon } from './PixelIcons';
import { TextbookSelector } from './TextbookSelector';
import { sound } from '../../packages/game-core/audio';
import {
  Lock,
  BookOpen,
  Clock,
  GraduationCap,
  Search,
  List,
  LayoutGrid,
  FolderOpen,
  CheckCircle2,
  ChevronRight,
  ArrowRight,
  Award,
  Sparkles,
  Eye,
  Calculator,
  Laptop,
} from 'lucide-react';

interface WorldMapProps {
  selectedSubject: SubjectId;
  onSelectSubject: (subject: SubjectId) => void;
  currentWorld: CurriculumWorld;
  selectedGrade: Grade;
  nodes: CurriculumNode[];
  loadingSubject?: boolean;
  mastery: Record<string, NodeMasteryRecord>;
  onSelectNode: (node: CurriculumNode) => void;
  onGradeChange?: (grade: Grade) => void;
}

const BOOK_LABELS: Record<TextbookFilterId, string> = {
  all: 'Toàn bộ 3 bộ SGK',
  kntt: 'Kết nối tri thức',
  canhdieu: 'Cánh diều',
  ctst: 'Chân trời sáng tạo',
};

const SUBJECT_QUOTES: Record<SubjectId, string[]> = {
  informatics: [
    'Mỗi bài học Tin học hôm nay là một bước tiến rèn luyện tư duy số.',
    'Sẵn sàng chinh phục thuật toán và kỹ năng công nghệ cùng EasyTin!',
    'Tư duy logic vững vàng, lập trình và giải quyết vấn đề thật nhẹ nhàng.',
  ],
  math: [
    'Hiểu bản chất Toán học qua hình ảnh trực quan, ví dụ mẫu và thực hành tại chỗ!',
    'Mỗi bài toán là một trò chơi rèn luyện trí tuệ sắc bén từ Lớp 1 đến Lớp 12.',
    'Đừng học vẹt công thức — hãy nhìn ví dụ trực quan và tự kiểm nghiệm từng bước!',
  ],
};

const StarStrip: React.FC<{ stars: number; size?: number }> = ({ stars, size = 12 }) => (
  <div className="flex items-center gap-0.5">
    {[0, 1, 2].map((s) => (
      <PixelStarIcon key={s} size={size} filled={s < stars} className={s < stars && stars === 3 ? 'anim-shimmer-star' : ''} />
    ))}
  </div>
);

const MappingBox: React.FC<{ node: CurriculumNode; selectedBook: TextbookFilterId; compact?: boolean }> = ({
  node,
  selectedBook,
  compact,
}) => {
  const m = node.textbook_mapping;
  if (!m) return null;
  if (selectedBook === 'all') {
    return (
      <div className={`p-2 rounded-lg et-well text-[11px] flex flex-col gap-0.5 ${compact ? 'h-[64px] justify-center' : ''}`}>
        <div className="truncate"><strong className="font-mono text-emerald-500">[KNTT]</strong> {m.kntt}</div>
        <div className="truncate"><strong className="font-mono text-amber-500">[Cánh Diều]</strong> {m.canhdieu}</div>
        <div className="truncate"><strong className="font-mono text-sky-500">[CTST]</strong> {m.ctst}</div>
      </div>
    );
  }
  const tag =
    selectedBook === 'kntt'
      ? ['[KNTT]', 'text-emerald-500']
      : selectedBook === 'canhdieu'
      ? ['[Cánh Diều]', 'text-amber-500']
      : ['[CTST]', 'text-sky-500'];
  return (
    <div className={`p-2 rounded-lg et-well text-xs flex items-center ${compact ? 'h-[50px]' : ''}`}>
      <span className="line-clamp-2"><strong className={`font-mono ${tag[1]}`}>{tag[0]}</strong> {m[selectedBook]}</span>
    </div>
  );
};

export const WorldMap: React.FC<WorldMapProps> = ({
  selectedSubject,
  onSelectSubject,
  currentWorld,
  selectedGrade,
  nodes,
  loadingSubject = false,
  mastery,
  onSelectNode,
  onGradeChange,
}) => {
  const { t } = useI18n();
  const [selectedBook, setSelectedBook] = useState<TextbookFilterId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [quoteIdx, setQuoteIdx] = useState(0);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.key === '/' || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')) && document.activeElement?.tagName !== 'INPUT') {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const subjectMeta = getSubjectMeta(selectedSubject);
  const level = getSchoolLevelForGrade(selectedGrade);
  const gradesInLevel = getGradesForLevel(level, subjectMeta.availableGrades);
  const levelLabel =
    level === 'elementary' ? t('level_elementary_full') : level === 'middle' ? t('level_middle_full') : t('level_high_full');
  const mascotId = AccountManager.getActiveAccount()?.avatarId || 'tin_bot';
  const mascot = AVATAR_OPTIONS.find((a) => a.id === mascotId) || AVATAR_OPTIONS[0];
  const quotes = SUBJECT_QUOTES[selectedSubject];

  const { filteredNodes, groupedNodes } = useMemo(
    () => filterAndGroupNodes(nodes, selectedGrade, selectedBook, searchQuery),
    [nodes, selectedGrade, selectedBook, searchQuery]
  );
  const gradeNodes = useMemo(() => nodes.filter((n) => n.grade === selectedGrade), [nodes, selectedGrade]);
  const gradeDone = gradeNodes.filter((n) => mastery[n.id]?.isCompleted).length;
  const gradeThreeStars = gradeNodes.filter((n) => mastery[n.id]?.stars === 3).length;
  const masteryPct = LeitnerManager.calculateMasteryPercentage(mastery, gradeNodes.length, gradeNodes.map((n) => n.id));
  const nextLesson =
    gradeNodes.find((n) => !mastery[n.id]?.isCompleted && !n.prerequisites.some((p) => !mastery[p]?.isCompleted)) || gradeNodes[0];

  const elemGrades = getGradesForLevel('elementary', subjectMeta.availableGrades);
  const midGrades = getGradesForLevel('middle', subjectMeta.availableGrades);
  const highGrades = getGradesForLevel('high', subjectMeta.availableGrades);

  const countIn = (gs: Grade[]) => nodes.filter((n) => gs.includes(n.grade as Grade)).length;

  const levels = [
    {
      id: 'elementary' as const,
      grade: elemGrades[0] || (3 as Grade),
      title: t('level_elementary_full'),
      range: `${t('grade_prefix')} ${elemGrades[0]}–${elemGrades[elemGrades.length - 1]}`,
      sub: `${countIn(elemGrades)} ${t('lessons_suffix')} · 3 bộ SGK`,
      icon: <PixelElementaryIcon size={24} />,
    },
    {
      id: 'middle' as const,
      grade: midGrades[0] || (6 as Grade),
      title: t('level_middle_full'),
      range: `${t('grade_prefix')} 6–9`,
      sub: `${countIn(midGrades)} ${t('lessons_suffix')} · 3 bộ SGK`,
      icon: <PixelMiddleSchoolIcon size={24} />,
    },
    {
      id: 'high' as const,
      grade: highGrades[0] || (10 as Grade),
      title: t('level_high_full'),
      range: `${t('grade_prefix')} 10–12`,
      sub: `${countIn(highGrades)} ${t('lessons_suffix')} · 3 bộ SGK`,
      icon: <PixelHighSchoolIcon size={24} />,
    },
  ];

  return (
    <div className="flex flex-col gap-5 w-full max-w-[1600px] mx-auto anim-fade-up">
      {/* Breadcrumb & Multi-Subject Quick Selector Strip */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <nav className="text-xs flex items-center gap-1.5 flex-wrap text-[var(--text-muted)]">
          <span className="flex items-center gap-1.5 font-medium text-[var(--text-secondary)]">
            <GraduationCap size={14} className="text-[var(--accent)]" /> Học liệu {subjectMeta.name}
          </span>
          <ChevronRight size={12} /> <span>{levelLabel}</span>
          <ChevronRight size={12} /> <span className="font-semibold text-[var(--accent)]">{subjectMeta.name} Lớp {selectedGrade}</span>
          <ChevronRight size={12} /> <span>{BOOK_LABELS[selectedBook]}</span>
        </nav>

        <div className="flex items-center gap-2 flex-wrap">
          {SUBJECT_CATALOG.map((subj) => {
            const active = selectedSubject === subj.id;
            const Icon = subj.id === 'math' ? Calculator : Laptop;
            return (
              <button
                key={subj.id}
                type="button"
                onClick={() => { sound.playClick(); onSelectSubject(subj.id); }}
                className={`px-3 py-1.5 rounded-xl border text-xs flex items-center gap-2 transition-all cursor-pointer ${
                  active
                    ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent)] font-semibold shadow-sm'
                    : 'et-well text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                }`}
              >
                <Icon size={14} />
                <span>{subj.name}</span>
                <span className="text-[10px] font-mono opacity-80">{subj.badgeTag}</span>
              </button>
            );
          })}
          <span className="text-[10px] font-mono px-2.5 py-1 rounded-xl border border-dashed border-[var(--border-subtle)] text-[var(--text-muted)] hidden sm:inline">
            + Sắp có: Lý · Hóa · Anh
          </span>
        </div>
      </div>

      {/* Bento Hero + Grade Telemetry */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-8 et-surface rounded-2xl p-5 sm:p-6 relative overflow-hidden flex flex-col justify-between gap-4">
          <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full blur-3xl pointer-events-none" style={{ backgroundColor: 'var(--accent-soft)' }} />
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full text-[11px] font-medium bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--accent-border)]">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent)]" /> {subjectMeta.name} · {currentWorld.name}
              </div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
                {subjectMeta.name} Lớp {selectedGrade}{' '}
                <span className="text-sm font-normal text-[var(--text-muted)]">({gradeNodes.length} {t('lessons_count')})</span>
              </h1>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)] max-w-2xl">{currentWorld.description}</p>
            </div>
            {nextLesson && !loadingSubject && (
              <Button variant="primary" size="sm" className="shrink-0 self-start" onClick={() => onSelectNode(nextLesson)}>
                Học bài kế tiếp <ArrowRight size={14} />
              </Button>
            )}
          </div>
          <div className="relative z-10 flex items-center gap-3 pt-3 border-t border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={() => { sound.playJump(); setQuoteIdx((q) => (q + 1) % quotes.length); }}
              className="w-10 h-10 rounded-xl et-well flex items-center justify-center shrink-0 hover:scale-105 transition-transform cursor-pointer"
            >
              <PixelMascot mascotId={mascotId} size={30} animated={true} />
            </button>
            <div className="min-w-0">
              <div className="text-xs font-semibold">{mascot.name} <span className="text-[10px] font-normal text-[var(--text-muted)]">· {mascot.role}</span></div>
              <p className="text-xs text-[var(--text-secondary)] truncate">"{quotes[quoteIdx % quotes.length]}"</p>
            </div>
          </div>
        </div>

        <div className="xl:col-span-4 et-surface rounded-2xl p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs text-[var(--text-muted)]">Tiến độ {subjectMeta.shortName} Lớp {selectedGrade}</div>
              <div className="text-2xl font-bold font-mono tabular-nums text-[var(--accent)]">{masteryPct}%</div>
            </div>
            <div className="p-2.5 rounded-xl bg-[var(--accent-soft)] border border-[var(--accent-border)] text-[var(--accent)]"><Award size={20} /></div>
          </div>
          <div className="w-full h-2 rounded-full bg-[var(--bg-subtle)] overflow-hidden">
            <div className="h-full bg-gradient-to-r from-[var(--accent)] to-sky-400 transition-all duration-500" style={{ width: `${masteryPct}%` }} />
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            {[
              { val: `${gradeDone}/${gradeNodes.length}`, lbl: 'Hoàn thành', cls: '' },
              { val: gradeThreeStars, lbl: 'Đạt 3 sao', cls: 'text-amber-500' },
              { val: '3 SGK', lbl: 'KNTT·CD·CTST', cls: 'text-sky-500' },
            ].map((s) => (
              <div key={s.lbl} className="et-well rounded-lg p-2">
                <div className={`font-mono font-bold text-sm ${s.cls}`}>{s.val}</div>
                <div className="text-[10px] text-[var(--text-muted)]">{s.lbl}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Level & Grade Navigation */}
      <div className="et-surface rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {levels.map((lv) => {
            const active = level === lv.id;
            return (
              <button
                key={lv.id}
                onClick={() => { sound.playClick(); if (!active) onGradeChange?.(lv.grade); }}
                className={`p-3.5 text-left rounded-xl border transition-all cursor-pointer ${
                  active ? 'border-[var(--accent-border)] bg-[var(--accent-soft)]' : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] hover:border-[var(--border-strong)]'
                }`}
              >
                <div className="flex items-center justify-between">
                  {lv.icon}
                  <span className={`text-[10px] font-mono px-2 py-0.5 rounded border ${active ? 'bg-[var(--bg-surface)] text-[var(--accent)] border-[var(--accent-border)] font-semibold' : 'bg-[var(--bg-surface)] text-[var(--text-muted)] border-[var(--border-subtle)]'}`}>{lv.range}</span>
                </div>
                <div className="font-semibold text-sm mt-2">{lv.title}</div>
                <div className="text-xs text-[var(--text-muted)]">{lv.sub}</div>
              </button>
            );
          })}
        </div>
        <div className="pt-3 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium text-[var(--text-secondary)]">Khối lớp trong {levelLabel} ({subjectMeta.shortName}):</span>
          <div className="flex flex-wrap gap-2">
            {gradesInLevel.map((g) => (
              <button
                key={g}
                onClick={() => { sound.playClick(); onGradeChange?.(g); }}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-lg border flex items-center gap-2 cursor-pointer transition-all ${
                  selectedGrade === g
                    ? 'bg-[var(--accent)] text-white border-[var(--accent-border)]'
                    : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                }`}
              >
                <span>{t('grade_prefix')} {g}</span>
                <span className={`text-[10px] font-mono px-1.5 rounded ${selectedGrade === g ? 'bg-white/20' : 'bg-[var(--bg-surface)] text-[var(--text-muted)]'}`}>
                  {nodes.filter((n) => n.grade === g).length}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <TextbookSelector selectedBook={selectedBook} onSelectBook={setSelectedBook} selectedGrade={selectedGrade} nodes={nodes} />

      {/* Search & View Mode Bar */}
      <div className="et-surface rounded-xl p-3.5 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" />
          <input
            ref={searchRef}
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={`Tìm bài ${subjectMeta.shortName} theo tên, mã bài, chủ đề hoặc phân phối SGK (phím / hoặc Ctrl+K)...`}
            className="et-input w-full pl-9 pr-8 py-2 text-xs"
          />
          {searchQuery && <button onClick={() => setSearchQuery('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-[var(--text-muted)]">✕</button>}
        </div>
        <div className="flex items-center justify-between md:justify-end gap-3 shrink-0">
          <span className="text-xs text-[var(--text-muted)]"><strong className="font-mono text-[var(--accent)]">{filteredNodes.length}</strong> bài · {groupedNodes.length} chủ đề</span>
          <div className="flex p-1 rounded-lg et-well gap-1">
            {([{ id: 'list' as const, label: 'Mục lục SGK', Icon: List }, { id: 'grid' as const, label: 'Thẻ chuyên đề', Icon: LayoutGrid }]).map(({ id, label, Icon }) => (
              <button
                key={id}
                onClick={() => { sound.playClick(); setViewMode(id); }}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${viewMode === id ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm' : 'text-[var(--text-muted)]'}`}
              >
                <Icon size={14} /> <span className="hidden sm:inline">{label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Topic List / Bento Grid */}
      {loadingSubject ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map((sk) => (
            <div key={sk} className="et-surface rounded-2xl p-5 h-36 animate-pulse flex flex-col justify-between">
              <div className="h-4 w-2/3 rounded bg-[var(--bg-subtle)]" />
              <div className="h-3 w-full rounded bg-[var(--bg-subtle)]" />
              <div className="h-8 w-24 rounded-lg bg-[var(--bg-subtle)] self-end" />
            </div>
          ))}
        </div>
      ) : groupedNodes.length > 0 ? (
        <div className="flex flex-col gap-5">
          {groupedNodes.map((group, gIdx) => {
            const doneCount = group.items.filter((it) => mastery[it.id]?.isCompleted).length;
            const allDone = doneCount === group.items.length;
            return (
              <section key={group.domain} className="et-surface rounded-2xl overflow-hidden">
                <div className="px-4 sm:px-5 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)] flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2.5">
                    <div className={`p-2 rounded-lg ${allDone ? 'bg-[var(--accent-soft)] text-[var(--accent)]' : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border border-[var(--border-subtle)]'}`}>
                      <FolderOpen size={16} />
                    </div>
                    <div>
                      <h2 className="font-semibold text-sm">{group.domain}</h2>
                      <div className="text-[11px] text-[var(--text-muted)]">Mạch / Chủ đề {gIdx + 1} · {group.items.length} bài học</div>
                    </div>
                  </div>
                  <span className={`text-[11px] font-mono px-2.5 py-0.5 rounded-full border flex items-center gap-1 ${allDone ? 'bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--accent-border)]' : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)]'}`}>
                    <CheckCircle2 size={12} /> {doneCount}/{group.items.length} hoàn thành
                  </span>
                </div>

                {viewMode === 'list' ? (
                  <div className="divide-y divide-[var(--border-subtle)]">
                    {group.items.map((node, idx) => {
                      const rec = mastery[node.id];
                      const completed = rec?.isCompleted || false;
                      const locked = node.prerequisites.some((p) => !mastery[p]?.isCompleted);
                      const hasVisual = node.lesson_data.theory?.sections?.some((s) => Boolean(s.visual)) || node.lesson_data.theory?.worked_examples?.some((e) => Boolean(e.visual));
                      const hasExamples = Boolean(node.lesson_data.theory?.worked_examples?.length);

                      return (
                        <div key={node.id} className={`p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 ${completed ? 'bg-[var(--accent-soft)]/50' : 'hover:bg-[var(--bg-subtle)]'} ${locked ? 'opacity-60' : ''}`}>
                          <div className="flex items-start gap-3 flex-1 min-w-0">
                            <div className="shrink-0 flex flex-col items-center pt-0.5 gap-1">
                              <span className={`text-xs font-mono font-semibold px-2 py-0.5 rounded border ${completed ? 'bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--accent-border)]' : 'et-well'}`}>Bài {idx + 1}</span>
                              <StarStrip stars={rec?.stars || 0} size={11} />
                            </div>
                            <div className="min-w-0 flex-1">
                              <h3 onClick={() => !locked && onSelectNode(node)} className={`text-sm font-semibold leading-snug ${locked ? 'cursor-not-allowed' : 'cursor-pointer hover:text-[var(--accent)]'}`}>
                                <MathText text={node.title} />
                              </h3>
                              <div className="flex items-center gap-2 mt-1.5 text-[10px] text-[var(--text-muted)] flex-wrap">
                                <span className="px-2 py-0.5 rounded et-well text-[var(--text-secondary)]">{getTemplateLabel(node.template)}</span>
                                {hasVisual && (
                                  <span className="px-2 py-0.5 rounded bg-sky-500/10 text-sky-500 border border-sky-500/20 inline-flex items-center gap-1">
                                    <Eye size={10} /> Hình minh họa
                                  </span>
                                )}
                                {hasExamples && (
                                  <span className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-500 border border-amber-500/20 inline-flex items-center gap-1">
                                    <Sparkles size={10} /> Ví dụ giải mẫu
                                  </span>
                                )}
                                <span className="font-mono flex items-center gap-1"><Clock size={10} /> ~{node.estimated_minutes}p</span>
                              </div>
                            </div>
                          </div>
                          <div className="lg:w-[320px] shrink-0"><MappingBox node={node} selectedBook={selectedBook} /></div>
                          <div className="shrink-0 flex justify-end">
                            {locked ? (
                              <span className="flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg et-well text-[var(--text-muted)]"><Lock size={13} /> Chưa mở</span>
                            ) : (
                              <Button variant={completed ? 'ghost' : 'primary'} size="sm" onClick={() => onSelectNode(node)}>
                                <BookOpen size={13} /> {completed ? 'Ôn tập' : 'Vào học'}
                              </Button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {group.items.map((node, idx) => {
                      const rec = mastery[node.id];
                      const completed = rec?.isCompleted || false;
                      const locked = node.prerequisites.some((p) => !mastery[p]?.isCompleted);
                      return (
                        <Card key={node.id} variant={completed ? 'green' : 'default'} className={`flex flex-col justify-between h-full et-card-hover ${locked ? 'opacity-60' : ''}`}>
                          <div className="flex flex-col flex-1">
                            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2 mb-2">
                              <span className="text-xs font-mono font-semibold">Bài {idx + 1}</span>
                              <StarStrip stars={rec?.stars || 0} size={13} />
                            </div>
                            <h3 className="font-semibold text-sm leading-snug line-clamp-2 min-h-[2.5rem] mb-2"><MathText text={node.title} /></h3>
                            <div className="mt-auto"><MappingBox node={node} selectedBook={selectedBook} compact /></div>
                          </div>
                          <div className="mt-3 pt-2.5 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2">
                            <span className="text-[10px] font-mono text-[var(--text-muted)] flex items-center gap-1"><Clock size={10} /> {node.estimated_minutes}p · {getTemplateLabel(node.template)}</span>
                            {locked ? <Lock size={13} className="text-[var(--text-muted)]" /> : (
                              <Button variant={completed ? 'ghost' : 'primary'} size="sm" onClick={() => onSelectNode(node)}>{completed ? 'Ôn' : 'Học'}</Button>
                            )}
                          </div>
                        </Card>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      ) : (
        <div className="et-surface rounded-2xl text-center py-12 p-6 space-y-2">
          <BookOpen size={32} className="mx-auto text-[var(--text-muted)]" />
          <div className="font-semibold text-sm">Không tìm thấy bài học phù hợp</div>
          {searchQuery && <Button variant="ghost" size="sm" onClick={() => setSearchQuery('')}>Xóa bộ lọc</Button>}
        </div>
      )}
    </div>
  );
};
