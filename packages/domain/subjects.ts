import { CurriculumNode, CurriculumWorld, Grade, NodeMasteryRecord, SubjectId } from './types';
import { getGradesForLevel, SchoolLevel } from './curriculumFilter';

export interface SubjectCurriculum {
  subject: SubjectId;
  worlds: CurriculumWorld[];
  nodes: CurriculumNode[];
}

export interface SubjectMeta {
  id: SubjectId;
  name: string;
  nameEn: string;
  shortName: string;
  badgeTag: string;
  description: string;
  descriptionEn: string;
  availableGrades: Grade[];
  totalLessons: number;
  accentHex: string;
  highlights: string[];
  highlightsEn: string[];
}

export interface SubjectMasteryStats {
  completed: number;
  total: number;
  masteryPct: number;
  totalStars: number;
}

export const SUBJECT_CATALOG: SubjectMeta[] = [
  {
    id: 'informatics',
    name: 'Tin học',
    nameEn: 'Informatics',
    shortName: 'Tin học',
    badgeTag: 'Lớp 3–12',
    description: 'Tư duy máy tính, an toàn số, thuật toán, lập trình Python & trí tuệ nhân tạo chuẩn GDPT 2018.',
    descriptionEn: 'Computational thinking, digital literacy, algorithms, Python, and AI (Grades 3–12).',
    availableGrades: [3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
    totalLessons: 137,
    accentHex: '#10b981',
    highlights: ['137 bài · 3 bộ SGK', '8 dạng bài tập số hóa', 'Thực hành phòng máy'],
    highlightsEn: ['137 lessons · 3 series', '8 interactive labs', 'CS & ICT workflows'],
  },
  {
    id: 'math',
    name: 'Toán học',
    nameEn: 'Mathematics',
    shortName: 'Toán học',
    badgeTag: 'Lớp 1–12',
    description: 'Số học, Đại số, Hình học, Thống kê – Xác suất & Giải tích trực quan chuẩn 3 bộ SGK Bộ GD&ĐT.',
    descriptionEn: 'Arithmetic, Algebra, Geometry, Statistics, and Calculus aligned with national standards (Grades 1–12).',
    availableGrades: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
    totalLessons: 144,
    accentHex: '#6366f1',
    highlights: ['144 bài · KaTeX', '7 biểu đồ SVG trực quan', 'Góc Nháp & Giải từng bước'],
    highlightsEn: ['144 lessons · KaTeX', '7 SVG visual diagrams', 'Scratchpad & Step Solver'],
  },
];

export function getSubjectMeta(id?: SubjectId): SubjectMeta {
  return SUBJECT_CATALOG.find((s) => s.id === id) || SUBJECT_CATALOG[0];
}

export function clampGradeForSubject(grade: Grade, subjectId: SubjectId): Grade {
  const allowed = getSubjectMeta(subjectId).availableGrades;
  if (allowed.includes(grade)) return grade;
  return allowed[0];
}

export function defaultGradeForLevel(level: SchoolLevel, subjectId: SubjectId): Grade {
  const allowed = getSubjectMeta(subjectId).availableGrades;
  const gradesInLevel = getGradesForLevel(level, allowed);
  return gradesInLevel[0] || allowed[0];
}

export function inferSubjectFromNodeId(nodeId: string): SubjectId {
  return /^M\d+-/i.test(nodeId) ? 'math' : 'informatics';
}

export function getSubjectMasteryStats(
  mastery: Record<string, NodeMasteryRecord>,
  subjectId: SubjectId,
  loadedNodes?: CurriculumNode[]
): SubjectMasteryStats {
  const allowedIds = loadedNodes?.length ? new Set(loadedNodes.map((n) => n.id)) : null;
  const total = loadedNodes?.length || getSubjectMeta(subjectId).totalLessons;
  if (!Number.isFinite(total) || total <= 0) {
    return { completed: 0, total: 0, masteryPct: 0, totalStars: 0 };
  }

  let completed = 0;
  let boxScore = 0;
  let totalStars = 0;

  for (const [id, rec] of Object.entries(mastery || {})) {
    if (!rec) continue;
    const belongs = allowedIds ? allowedIds.has(id) : /^([MG])\d+-/i.test(id) && inferSubjectFromNodeId(id) === subjectId;
    if (!belongs) continue;
    if (rec.isCompleted) {
      completed += 1;
      const box = Number.isFinite(rec.box) ? Math.max(1, Math.min(4, rec.box)) : 1;
      boxScore += box;
    }
    const stars = Number.isFinite(rec.stars) ? Math.max(0, Math.min(3, rec.stars)) : 0;
    totalStars += stars;
  }

  const clampedCompleted = Math.min(total, completed);
  const masteryPct = Math.max(0, Math.min(100, Math.round((boxScore / (total * 4)) * 100)));
  return { completed: clampedCompleted, total, masteryPct, totalStars };
}

const curriculumCache = new Map<SubjectId, SubjectCurriculum>();

type RawCurriculumModule = {
  worlds: CurriculumWorld[];
  nodes: CurriculumNode[];
};

const customLoaders = new Map<SubjectId, () => Promise<RawCurriculumModule>>();

export function registerSubjectLoader(subjectId: SubjectId, loader: () => Promise<RawCurriculumModule>): void {
  customLoaders.set(subjectId, loader);
  curriculumCache.delete(subjectId);
}

export async function loadSubjectCurriculum(subjectId: SubjectId): Promise<SubjectCurriculum> {
  const cached = curriculumCache.get(subjectId);
  if (cached) return cached;

  const loader = customLoaders.get(subjectId);
  let raw: RawCurriculumModule;
  if (loader) {
    raw = await loader();
  } else if (subjectId === 'informatics') {
    raw = (await import('../../src/data/informatics.curriculum.json')) as unknown as RawCurriculumModule;
  } else {
    raw = (await import('../../src/data/math.curriculum.json')) as unknown as RawCurriculumModule;
  }

  const normalized: SubjectCurriculum = {
    subject: subjectId,
    worlds: raw.worlds || [],
    nodes: (raw.nodes || []).map((node) => ({ ...node, subject: node.subject || subjectId })),
  };
  curriculumCache.set(subjectId, normalized);
  return normalized;
}
