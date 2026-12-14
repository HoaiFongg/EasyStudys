import { describe, it, expect } from 'vitest';
import katex from 'katex';
import curriculumData from './data/informatics.curriculum.json';
import mathCurriculumData from './data/math.curriculum.json';
import intlCurriculumData from './data/intl-informatics.curriculum.json';

describe('EasyTin Curriculum Schema & Data Integrity', () => {
  it('should contain all 3 primary worlds', () => {
    expect(curriculumData.worlds).toHaveLength(3);
    const worldIds = curriculumData.worlds.map((w) => w.id);
    expect(worldIds).toContain('w1');
    expect(worldIds).toContain('w2');
    expect(worldIds).toContain('w3');
  });

  it('should ensure each node has valid structure and game config', () => {
    expect(curriculumData.nodes.length).toBeGreaterThan(0);

    for (const node of curriculumData.nodes) {
      expect(node.id).toBeDefined();
      expect(node.grade).toBeGreaterThanOrEqual(3);
      expect(node.grade).toBeLessThanOrEqual(12);
      expect(node.title).toBeTruthy();
      expect(node.template).toBeDefined();
      expect(node.lesson_data).toBeDefined();
      expect(node.lesson_data.hook).toBeTruthy();
      expect(node.lesson_data.concept.summary).toBeTruthy();
      expect(node.lesson_data.concept.key_points.length).toBeGreaterThan(0);
      expect(node.lesson_data.game_config).toBeDefined();
      expect(node.lesson_data.quiz.length).toBeGreaterThan(0);

      // Verify quiz structure
      for (const q of node.lesson_data.quiz) {
        expect(q.question).toBeTruthy();
        expect(q.options.length).toBeGreaterThanOrEqual(2);
        expect(q.answer).toBeGreaterThanOrEqual(0);
        expect(q.answer).toBeLessThan(q.options.length);
        expect(q.explanation).toBeTruthy();
      }
    }
  });

  it('should ensure each node contains comprehensive theory and practice lab missions', () => {
    for (const node of curriculumData.nodes) {
      const lesson = node.lesson_data as any;
      expect(lesson.theory).toBeDefined();
      expect(lesson.theory.overview).toBeTruthy();
      expect(lesson.theory.sections.length).toBeGreaterThanOrEqual(2);
      for (const sec of lesson.theory.sections) {
        expect(sec.title).toBeTruthy();
        expect(sec.content).toBeTruthy();
      }
      expect(lesson.theory.memorize).toBeTruthy();

      expect(lesson.practice).toBeDefined();
      expect(lesson.practice.mission).toBeDefined();
      expect(lesson.practice.mission.title).toBeTruthy();
      expect(lesson.practice.mission.goal).toBeTruthy();
      expect(lesson.practice.mission.steps.length).toBeGreaterThanOrEqual(3);
      expect(lesson.practice.checklist.length).toBeGreaterThanOrEqual(2);
    }
  });

  it('should have valid textbook mappings for GDPT 2018 coverage', () => {
    for (const node of curriculumData.nodes) {
      if (node.textbook_mapping) {
        expect(node.textbook_mapping.kntt).toBeDefined();
        expect(node.textbook_mapping.canhdieu).toBeDefined();
        expect(node.textbook_mapping.ctst).toBeDefined();
      }
      expect(/thông\s*tư|32\/2018/i.test(JSON.stringify(node))).toBe(false);
    }
  });

  it('should form an acyclic prerequisite DAG and have solvable game_config across all 137 nodes', () => {
    const byId = new Map(curriculumData.nodes.map((n) => [n.id, n]));
    const visiting = new Set<string>();
    const visited = new Set<string>();

    const visit = (id: string) => {
      expect(visiting.has(id)).toBe(false);
      if (visited.has(id)) return;
      visiting.add(id);
      const node = byId.get(id);
      expect(node).toBeDefined();
      for (const prereq of node!.prerequisites) {
        const pn = byId.get(prereq);
        expect(pn).toBeDefined();
        expect(pn!.grade).toBeLessThanOrEqual(node!.grade);
        visit(prereq);
      }
      visiting.delete(id);
      visited.add(id);
    };

    for (const node of curriculumData.nodes) {
      visit(node.id);

      const cfg = node.lesson_data.game_config as Record<string, any>;
      if (node.template === 'block-maze') {
        const N = cfg.grid_size || 4;
        const s = cfg.start || { x: 0, y: 0, dir: 'E' };
        const t = cfg.target || { x: 2, y: 2 };
        const walls = new Set((cfg.walls || []).map((w: any) => `${w.x},${w.y}`));
        const DIRS = ['N', 'E', 'S', 'W'];
        const q: Array<[number, number, string, number]> = [[s.x, s.y, s.dir, 0]];
        const seen = new Set([`${s.x},${s.y},${s.dir}`]);
        let minSteps = -1;

        while (q.length > 0) {
          const [x, y, d, dist] = q.shift()!;
          if (x === t.x && y === t.y) {
            minSteps = dist;
            break;
          }
          const idx = DIRS.indexOf(d);
          for (const nd of [DIRS[(idx + 3) % 4], DIRS[(idx + 1) % 4]]) {
            const k = `${x},${y},${nd}`;
            if (!seen.has(k)) {
              seen.add(k);
              q.push([x, y, nd, dist + 1]);
            }
          }
          let nx = x, ny = y;
          if (d === 'N') ny--;
          if (d === 'S') ny++;
          if (d === 'E') nx++;
          if (d === 'W') nx--;
          if (nx >= 0 && nx < N && ny >= 0 && ny < N && !walls.has(`${nx},${ny}`)) {
            const k = `${nx},${ny},${d}`;
            if (!seen.has(k)) {
              seen.add(k);
              q.push([nx, ny, d, dist + 1]);
            }
          }
        }
        expect(minSteps).toBeGreaterThan(0);
        expect(minSteps).toBeLessThanOrEqual(cfg.max_blocks || 8);
      }

      if (node.template === 'bug-hunt') {
        expect(Array.isArray(cfg.codeLines)).toBe(true);
        expect(cfg.codeLines.length).toBeGreaterThanOrEqual(3);
        expect(cfg.codeLines.some((l: any) => l.isBug)).toBe(true);
      }
    }
  });
});

function hasBalancedLatexDelimiters(text: string): boolean {
  const clean = text.replace(/\$\$/g, '');
  let count = 0;
  for (let i = 0; i < clean.length; i++) {
    if (clean[i] === '$' && clean[i - 1] !== '\\') count++;
  }
  return count % 2 === 0;
}

describe('EasyTin GDPT 2018 Mathematics Curriculum Integrity (Grades 1–12)', () => {
  it('should define 3 worlds spanning Grades 1–12 with zero ID overlap with Informatics', () => {
    expect(mathCurriculumData.worlds).toHaveLength(3);
    const infoIds = new Set(curriculumData.nodes.map((n) => n.id));
    expect(mathCurriculumData.nodes.length).toBeGreaterThanOrEqual(144);

    for (let g = 1; g <= 12; g++) {
      const gradeNodes = mathCurriculumData.nodes.filter((n) => n.grade === g);
      expect(gradeNodes.length).toBeGreaterThanOrEqual(12);
    }

    for (const node of mathCurriculumData.nodes) {
      expect(node.id).toMatch(new RegExp(`^M${node.grade}-`));
      expect(infoIds.has(node.id)).toBe(false);
    }
  });

  it('should enforce 3-textbook mappings, balanced KaTeX syntax, visual/worked examples & valid game configs', () => {
    const byId = new Map(mathCurriculumData.nodes.map((n) => [n.id, n]));
    const visiting = new Set<string>();
    const visited = new Set<string>();

    const visit = (id: string) => {
      expect(visiting.has(id)).toBe(false);
      if (visited.has(id)) return;
      visiting.add(id);
      const node = byId.get(id);
      expect(node).toBeDefined();
      for (const p of node!.prerequisites) {
        const pn = byId.get(p);
        expect(pn).toBeDefined();
        expect(pn!.grade).toBeLessThanOrEqual(node!.grade);
        visit(p);
      }
      visiting.delete(id);
      visited.add(id);
    };

    for (const node of mathCurriculumData.nodes) {
      visit(node.id);
      expect(node.textbook_mapping?.kntt).toBeTruthy();
      expect(node.textbook_mapping?.canhdieu).toBeTruthy();
      expect(node.textbook_mapping?.ctst).toBeTruthy();
      expect(/thông\s*tư|32\/2018/i.test(JSON.stringify(node))).toBe(false);

      const lesson = node.lesson_data as any;
      expect(lesson.theory?.sections?.length).toBeGreaterThanOrEqual(2);
      expect(lesson.theory?.worked_examples?.length).toBeGreaterThanOrEqual(1);
      const checkStrings = (val: unknown): void => {
        if (typeof val === 'string') {
          expect(/[\x00-\x09\x0b-\x1f]/.test(val)).toBe(false);
          expect(hasBalancedLatexDelimiters(val)).toBe(true);
          const toks = val.match(/(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$)/g) || [];
          for (const tok of toks) {
            const displayMode = tok.startsWith('$$');
            const expr = tok.slice(displayMode ? 2 : 1, displayMode ? -2 : -1).trim();
            expect(() => katex.renderToString(expr, { displayMode, throwOnError: true, strict: false })).not.toThrow();
          }
        } else if (Array.isArray(val)) {
          val.forEach(checkStrings);
        } else if (val && typeof val === 'object') {
          Object.values(val).forEach(checkStrings);
        }
      };
      checkStrings(lesson);

      const cfg = lesson.game_config as Record<string, any>;
      if (node.template === 'math-solve') {
        expect(cfg.problem).toBeTruthy();
        expect(Array.isArray(cfg.steps)).toBe(true);
        expect(cfg.steps.length).toBeGreaterThanOrEqual(1);
        for (const st of cfg.steps) {
          expect(st.id).toBeTruthy();
          expect(st.prompt).toBeTruthy();
          expect(st.answer).toBeTruthy();
        }
      } else if (node.template === 'math-order') {
        expect(Array.isArray(cfg.items)).toBe(true);
        expect(Array.isArray(cfg.correct_order)).toBe(true);
        expect(cfg.items.length).toBe(cfg.correct_order.length);
      } else if (node.template === 'bug-hunt') {
        expect(Array.isArray(cfg.codeLines)).toBe(true);
        expect(cfg.codeLines.some((l: any) => l.isBug)).toBe(true);
      }

      for (const q of node.lesson_data.quiz) {
        expect(q.options.length).toBeGreaterThanOrEqual(2);
        expect(q.answer).toBeGreaterThanOrEqual(0);
        expect(q.answer).toBeLessThan(q.options.length);
      }
    }
  });

  it('should validate International Informatics (IC3 Spark & GS6) schema across all 44 lessons', () => {
    expect(intlCurriculumData.worlds).toHaveLength(2);
    expect(intlCurriculumData.worlds.map((w) => w.id)).toEqual(['ic3-spark', 'ic3-gs6']);
    expect(intlCurriculumData.nodes).toHaveLength(44);

    const byId = new Map(intlCurriculumData.nodes.map((n) => [n.id, n]));
    for (const grade of [3, 4, 5, 6, 7, 8]) {
      const expected = grade >= 7 ? 8 : 7;
      expect(intlCurriculumData.nodes.filter((n) => n.grade === grade)).toHaveLength(expected);
    }

    for (const node of intlCurriculumData.nodes) {
      expect(node.id).toMatch(/^IC3-[SG][1-3]-0[1-8]$/);
      expect(node.grade).toBeGreaterThanOrEqual(3);
      expect(node.grade).toBeLessThanOrEqual(8);
      expect(node.title).toBeTruthy();
      expect(node.lesson_data.hook).toBeTruthy();
      expect(node.lesson_data.concept.summary).toBeTruthy();
      expect(node.lesson_data.concept.key_points.length).toBeGreaterThan(0);
      expect(node.lesson_data.theory?.overview).toBeTruthy();
      expect(node.lesson_data.theory?.sections.length).toBeGreaterThanOrEqual(2);
      expect(node.lesson_data.practice?.mission?.steps.length).toBeGreaterThanOrEqual(3);
      expect(node.lesson_data.quiz.length).toBeGreaterThanOrEqual(2);

      for (const prereq of node.prerequisites) {
        expect(byId.has(prereq)).toBe(true);
      }
      for (const q of node.lesson_data.quiz) {
        expect(q.options.length).toBeGreaterThanOrEqual(2);
        expect(q.answer).toBeGreaterThanOrEqual(0);
        expect(q.answer).toBeLessThan(q.options.length);
      }
    }
  });
});
