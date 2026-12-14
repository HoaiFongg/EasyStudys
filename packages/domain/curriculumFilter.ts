import { CurriculumNode, GameTemplateType, Grade, NodeMasteryRecord } from './types';

export type SchoolLevel = 'elementary' | 'middle' | 'high';
export type TextbookFilterId = 'all' | 'kntt' | 'canhdieu' | 'ctst';
export type NodeLockReason = 'none' | 'first-lesson' | 'prerequisite';

export interface NodeLockState {
  locked: boolean;
  reason: NodeLockReason;
  firstLesson: CurriculumNode | undefined;
  missingSameGradePrereqIds: string[];
}

function parseNodeOrder(id: string): number {
  const match = /-(\d+)$/.exec(id);
  return match ? Number.parseInt(match[1], 10) : Number.MAX_SAFE_INTEGER;
}

/** Sort nodes of a grade by numeric ID suffix ascending while preserving input order on ties. */
export function sortGradeNodes(nodes: CurriculumNode[]): CurriculumNode[] {
  return [...nodes].sort((a, b) => parseNodeOrder(a.id) - parseNodeOrder(b.id));
}

/** Return the canonical first lesson for a grade, or undefined if the grade has no lessons. */
export function getFirstLessonOfGrade(
  nodes: CurriculumNode[],
  grade: Grade
): CurriculumNode | undefined {
  const inGrade = nodes.filter((n) => n.grade === grade);
  if (inGrade.length === 0) return undefined;
  return sortGradeNodes(inGrade)[0];
}

/**
 * Evaluate whether a lesson node is locked under the grade-entry unlock policy:
 * 1) Any grade/level is open to start — its first lesson is always unlocked (cross-grade prerequisites never block entry).
 * 2) Subsequent lessons require completing the grade's first lesson AND any same-grade prerequisites.
 */
export function getNodeLockState(
  node: CurriculumNode,
  nodesInScope: CurriculumNode[],
  mastery: Record<string, NodeMasteryRecord>,
  bypassLock = false
): NodeLockState {
  const inGrade = nodesInScope.filter((n) => n.grade === node.grade);
  const firstLesson = inGrade.length > 0 ? sortGradeNodes(inGrade)[0] : undefined;

  if (bypassLock || !firstLesson || node.id === firstLesson.id) {
    return {
      locked: false,
      reason: 'none',
      firstLesson,
      missingSameGradePrereqIds: [],
    };
  }

  const inGradeIds = new Set(inGrade.map((n) => n.id));
  const missingSameGradePrereqIds = node.prerequisites.filter(
    (prereqId) => inGradeIds.has(prereqId) && !mastery[prereqId]?.isCompleted
  );

  if (!mastery[firstLesson.id]?.isCompleted) {
    return {
      locked: true,
      reason: 'first-lesson',
      firstLesson,
      missingSameGradePrereqIds,
    };
  }

  if (missingSameGradePrereqIds.length > 0) {
    return {
      locked: true,
      reason: 'prerequisite',
      firstLesson,
      missingSameGradePrereqIds,
    };
  }

  return {
    locked: false,
    reason: 'none',
    firstLesson,
    missingSameGradePrereqIds: [],
  };
}

/** Convenience boolean check mirroring getNodeLockState(node, nodesInScope, mastery).locked. */
export function isNodeLocked(
  node: CurriculumNode,
  nodesInScope: CurriculumNode[],
  mastery: Record<string, NodeMasteryRecord>,
  bypassLock = false
): boolean {
  return getNodeLockState(node, nodesInScope, mastery, bypassLock).locked;
}

export interface TopicGroup {
  domain: string;
  items: CurriculumNode[];
}

export function getSchoolLevelForGrade(grade: Grade): SchoolLevel {
  if (grade <= 5) return 'elementary';
  if (grade <= 9) return 'middle';
  return 'high';
}

export function getGradesForLevel(level: SchoolLevel, allowedGrades?: Grade[]): Grade[] {
  const base: Grade[] =
    level === 'elementary' ? [1, 2, 3, 4, 5] : level === 'middle' ? [6, 7, 8, 9] : [10, 11, 12];
  if (!allowedGrades) return level === 'elementary' ? [3, 4, 5] : base;
  return base.filter((g) => allowedGrades.includes(g));
}

export function countByTextbook(nodes: CurriculumNode[], grade: Grade): Record<TextbookFilterId, number> {
  const inGrade = nodes.filter((n) => n.grade === grade);
  return {
    all: inGrade.length,
    kntt: inGrade.filter((n) => Boolean(n.textbook_mapping?.kntt)).length,
    canhdieu: inGrade.filter((n) => Boolean(n.textbook_mapping?.canhdieu)).length,
    ctst: inGrade.filter((n) => Boolean(n.textbook_mapping?.ctst)).length,
  };
}

export function filterAndGroupNodes(
  nodes: CurriculumNode[],
  grade: Grade,
  selectedBook: TextbookFilterId,
  searchQuery: string
): { filteredNodes: CurriculumNode[]; groupedNodes: TopicGroup[] } {
  const q = searchQuery.trim().toLowerCase();

  const filteredNodes = nodes.filter((n) => {
    if (n.grade !== grade) return false;
    if (selectedBook !== 'all' && n.textbook_mapping && !n.textbook_mapping[selectedBook]) return false;
    if (!q) return true;

    return (
      n.title.toLowerCase().includes(q) ||
      n.standard_domain.toLowerCase().includes(q) ||
      n.id.toLowerCase().includes(q) ||
      Boolean(n.textbook_mapping?.kntt?.toLowerCase().includes(q)) ||
      Boolean(n.textbook_mapping?.canhdieu?.toLowerCase().includes(q)) ||
      Boolean(n.textbook_mapping?.ctst?.toLowerCase().includes(q))
    );
  });

  const groupsMap = new Map<string, CurriculumNode[]>();
  for (const node of filteredNodes) {
    const domain = node.standard_domain || 'Chủ đề chung';
    const arr = groupsMap.get(domain);
    if (arr) arr.push(node);
    else groupsMap.set(domain, [node]);
  }

  const groupedNodes: TopicGroup[] = [];
  for (const [domain, items] of groupsMap.entries()) {
    groupedNodes.push({ domain, items });
  }

  return { filteredNodes, groupedNodes };
}

const TEMPLATE_LABELS: Record<GameTemplateType, string> = {
  'sort-drag': 'Kéo thả phân loại',
  'block-maze': 'Thuật toán mê cung',
  'logic-puzzle': 'Câu đố tư duy số',
  'type-run': 'Luyện gõ bàn phím',
  'match-memory': 'Ghép đôi kiến thức',
  'branch-story': 'Xử lý tình huống',
  'bug-hunt': 'Tìm & sửa lỗi',
  'boss-quiz': 'Trắc nghiệm củng cố',
  'math-solve': 'Giải toán từng bước',
  'math-order': 'Sắp xếp thứ tự & chứng minh',
};

const TEMPLATE_LABELS_EN: Record<GameTemplateType, string> = {
  'sort-drag': 'Sort & Classify',
  'block-maze': 'Algorithm Maze',
  'logic-puzzle': 'Binary & Logic Puzzle',
  'type-run': 'Keyboard Fluency',
  'match-memory': 'Concept Matching',
  'branch-story': 'Scenario Decision',
  'bug-hunt': 'Bug Hunt & Fix',
  'boss-quiz': 'Mastery Challenge',
  'math-solve': 'Step-by-Step Math Solver',
  'math-order': 'Order & Proof Builder',
};

export function getTemplateLabel(template: GameTemplateType, lang: 'vi' | 'en' = 'vi'): string {
  const table = lang === 'en' ? TEMPLATE_LABELS_EN : TEMPLATE_LABELS;
  return table[template] || (lang === 'en' ? 'Interactive Exercise' : 'Bài tập tương tác');
}
