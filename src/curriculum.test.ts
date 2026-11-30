import { describe, it, expect } from 'vitest';
import curriculumData from '../curriculum.json';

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
