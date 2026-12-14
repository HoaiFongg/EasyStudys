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
  {
    id: 'intl-informatics',
    name: 'Tin học Quốc tế (IC3)',
    nameEn: 'International Informatics (IC3)',
    shortName: 'Tin Quốc tế',
    badgeTag: 'Spark · GS6',
    description: 'Lộ trình chứng chỉ quốc tế Certiport: Cấp 1 học IC3 Spark (Level 1, 2, 3) và Cấp 2 học IC3 GS6 (Level 1, 2, 3).',
    descriptionEn: 'Certiport IC3 track: Elementary IC3 Spark (Levels 1–3) & Middle School IC3 GS6 (Levels 1–3).',
    availableGrades: [3, 4, 5, 6, 7, 8],
    totalLessons: 44,
    accentHex: '#0ea5e9',
    highlights: ['Cấp 1: IC3 Spark Lv 1–3', 'Cấp 2: IC3 GS6 Lv 1–3', '44 bài chuẩn Certiport'],
    highlightsEn: ['Elementary: IC3 Spark Lv 1–3', 'Middle: IC3 GS6 Lv 1–3', '44 Certiport-aligned lessons'],
  },
];

/** Format either a K-12 grade or an IC3 Spark / GS6 certification level label. */
export function formatGradeOrLevelLabel(
  grade: number,
  subjectId: SubjectId,
  lang: 'vi' | 'en' = 'vi'
): string {
  if (subjectId === 'intl-informatics') {
    if (grade >= 3 && grade <= 5) return `IC3 Spark · Level ${grade - 2}`;
    if (grade >= 6 && grade <= 8) return `IC3 GS6 · Level ${grade - 5}`;
  }
  return `${lang === 'en' ? 'Grade' : 'Lớp'} ${grade}`;
}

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
  if (/^M\d+-/i.test(nodeId)) return 'math';
  if (/^IC3-/i.test(nodeId)) return 'intl-informatics';
  return 'informatics';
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
    const belongs = allowedIds
      ? allowedIds.has(id)
      : (/^([MG]\d+|IC3-[SG]\d)-/i.test(id)) && inferSubjectFromNodeId(id) === subjectId;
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
const enDictCache = new Map<SubjectId, Record<string, string>>();
const localizedCurriculumCache = new Map<string, SubjectCurriculum>();

const SKIP_TRANSLATION_KEYS = new Set([
  'id',
  'world_id',
  'template',
  'prerequisites',
  'correct_order',
  'group',
  'dir',
  'kind',
  'icon',
  'color',
  'subject',
  'allowed_blocks',
  'words',
  'unit',
]);

/** Translate curriculum text fields recursively using a string dictionary while keeping structural IDs/answers intact. */
function translateValue(
  value: unknown,
  dict: Record<string, string>,
  key = '',
  inGameStep = false
): unknown {
  if (SKIP_TRANSLATION_KEYS.has(key)) return value;
  // Never alter gradable numeric/algebraic answers inside game_config.steps
  if (key === 'answer' && inGameStep) return value;

  if (typeof value === 'string') {
    return Object.prototype.hasOwnProperty.call(dict, value) ? dict[value] : value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => translateValue(item, dict, key, inGameStep));
  }
  if (value && typeof value === 'object') {
    const obj = value as Record<string, unknown>;
    const out: Record<string, unknown> = {};
    const insideGameConfig = key === 'game_config';
    for (const [k, v] of Object.entries(obj)) {
      const childInGameStep = insideGameConfig ? k === 'steps' : inGameStep;
      out[k] = translateValue(v, dict, k, childInGameStep);
    }
    return out;
  }
  return value;
}

/** Apply an English dictionary to a loaded SubjectCurriculum with caching. */
export function applyCurriculumDictionary(
  curriculum: SubjectCurriculum,
  dict: Record<string, string>
): SubjectCurriculum {
  return {
    subject: curriculum.subject,
    worlds: translateValue(curriculum.worlds, dict) as CurriculumWorld[],
    nodes: translateValue(curriculum.nodes, dict) as CurriculumNode[],
  };
}

/** Lazily load the English translation dictionary for a subject. */
export async function loadSubjectEnDictionary(subjectId: SubjectId): Promise<Record<string, string>> {
  const cached = enDictCache.get(subjectId);
  if (cached) return cached;

  const mod =
    subjectId === 'informatics'
      ? await import('../../src/data/informatics.en.json')
      : subjectId === 'math'
      ? await import('../../src/data/math.en.json')
      : await import('../../src/data/intl-informatics.en.json');
  const dict = ((mod as { default?: Record<string, string> }).default || mod) as Record<string, string>;
  enDictCache.set(subjectId, dict);
  return dict;
}

/** Load and return a curriculum localized to the requested language ('vi' | 'en'). */
export async function loadLocalizedSubjectCurriculum(
  subjectId: SubjectId,
  lang: 'vi' | 'en'
): Promise<SubjectCurriculum> {
  const base = await loadSubjectCurriculum(subjectId);
  if (lang !== 'en') return base;

  const cacheKey = `${subjectId}:en`;
  const cached = localizedCurriculumCache.get(cacheKey);
  if (cached) return cached;

  const dict = await loadSubjectEnDictionary(subjectId);
  const localized = applyCurriculumDictionary(base, dict);
  localizedCurriculumCache.set(cacheKey, localized);
  return localized;
}

type RawCurriculumModule = {
  worlds: CurriculumWorld[];
  nodes: CurriculumNode[];
};

const customLoaders = new Map<SubjectId, () => Promise<RawCurriculumModule>>();

export function registerSubjectLoader(subjectId: SubjectId, loader: () => Promise<RawCurriculumModule>): void {
  customLoaders.set(subjectId, loader);
  curriculumCache.delete(subjectId);
  localizedCurriculumCache.delete(`${subjectId}:en`);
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
  } else if (subjectId === 'math') {
    raw = (await import('../../src/data/math.curriculum.json')) as unknown as RawCurriculumModule;
  } else {
    raw = (await import('../../src/data/intl-informatics.curriculum.json')) as unknown as RawCurriculumModule;
  }

  const normalized: SubjectCurriculum = {
    subject: subjectId,
    worlds: raw.worlds || [],
    nodes: (raw.nodes || []).map((node) => ({ ...node, subject: node.subject || subjectId })),
  };
  curriculumCache.set(subjectId, normalized);
  return normalized;
}
