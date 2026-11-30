import { CurriculumNode, CurriculumWorld, Grade, SubjectId } from './types';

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
  accentHex: string;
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
    accentHex: '#10b981',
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
    accentHex: '#6366f1',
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
