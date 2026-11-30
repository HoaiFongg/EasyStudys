import { CurriculumNode, GameTemplateType, Grade } from './types';

export type SchoolLevel = 'elementary' | 'middle' | 'high';
export type TextbookFilterId = 'all' | 'kntt' | 'canhdieu' | 'ctst';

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
    if (selectedBook !== 'all' && !n.textbook_mapping?.[selectedBook]) return false;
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

export function getTemplateLabel(template: GameTemplateType): string {
  return TEMPLATE_LABELS[template] || 'Bài tập tương tác';
}
