export type MazeDirection = 'N' | 'E' | 'S' | 'W';
export type MazeCommand = 'forward' | 'turn_left' | 'turn_right' | 'repeat_2';
export type ElementaryMazeCommand = 'forward' | 'turn_left' | 'turn_right';

export interface MazePos {
  x: number;
  y: number;
  dir: MazeDirection;
}

export interface MazeSpec {
  gridSize: number;
  start: MazePos;
  target: { x: number; y: number };
  walls: Array<{ x: number; y: number }>;
}

const clamp01 = (v: number): number => (Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0);

/**
 * Tính điểm tổng hợp 5 chặng bài học trung thực:
 * không tự thưởng điểm quiz = 1 khi chưa làm bài và không ép sàn 0.8.
 */
export function computeLessonScore(
  gameScore: number,
  quizScore: number,
  quizSubmitted: boolean,
  hasQuiz: boolean = true
): number {
  const g = clamp01(gameScore);
  const q = quizSubmitted ? clamp01(quizScore) : 0;
  if (!hasQuiz) return g;
  return clamp01((g + q) / 2);
}

/**
 * Tính điểm cho BranchStoryGame từ danh sách kết quả đúng/sai của từng tình huống.
 */
export function scoreBranchStory(outcomes: boolean[]): number {
  if (outcomes.length === 0) return 0;
  const correct = outcomes.filter(Boolean).length;
  return clamp01(correct / outcomes.length);
}

/**
 * Tính điểm cho SortDragGame (tránh chia 0 khi items rỗng).
 */
export function scoreSortDrag(
  items: Array<{ id: string; group: string }>,
  placements: Record<string, string>
): number {
  if (items.length === 0) return 0;
  let correct = 0;
  for (const item of items) {
    if (placements[item.id] === item.group) correct++;
  }
  return clamp01(correct / items.length);
}

/**
 * Giải nén lệnh lặp repeat_2 an toàn (xử lý được cả chuỗi lồng/cuối mảng).
 */
export function expandMazeCommands(commands: MazeCommand[]): ElementaryMazeCommand[] {
  const expanded: ElementaryMazeCommand[] = [];
  for (let i = 0; i < commands.length; i++) {
    const cmd = commands[i];
    if (cmd === 'repeat_2') {
      const next = commands[i + 1];
      if (next && next !== 'repeat_2') {
        expanded.push(next, next);
        i++;
      } else if (expanded.length > 0) {
        // Nếu đặt sau lệnh thường ở cuối chuỗi, lặp lại chính lệnh đứng ngay trước nó
        expanded.push(expanded[expanded.length - 1]);
      }
    } else {
      expanded.push(cmd);
    }
  }
  return expanded;
}

export function simulateMaze(
  spec: MazeSpec,
  commands: MazeCommand[]
): { trace: MazePos[]; crashed: boolean; reached: boolean } {
  const DIRS: readonly MazeDirection[] = ['N', 'E', 'S', 'W'];
  const wallSet = new Set(spec.walls.map((w) => `${w.x},${w.y}`));
  const cur: MazePos = { ...spec.start };
  const trace: MazePos[] = [{ ...cur }];

  for (const step of expandMazeCommands(commands)) {
    if (step === 'turn_left') {
      cur.dir = DIRS[(DIRS.indexOf(cur.dir) + 3) % 4];
    } else if (step === 'turn_right') {
      cur.dir = DIRS[(DIRS.indexOf(cur.dir) + 1) % 4];
    } else {
      let nx = cur.x;
      let ny = cur.y;
      if (cur.dir === 'N') ny--;
      if (cur.dir === 'S') ny++;
      if (cur.dir === 'E') nx++;
      if (cur.dir === 'W') nx--;

      if (nx < 0 || nx >= spec.gridSize || ny < 0 || ny >= spec.gridSize || wallSet.has(`${nx},${ny}`)) {
        return { trace, crashed: true, reached: false };
      }
      cur.x = nx;
      cur.y = ny;
    }
    trace.push({ ...cur });
  }

  return {
    trace,
    crashed: false,
    reached: cur.x === spec.target.x && cur.y === spec.target.y,
  };
}

export function evaluateLogicPuzzle(bits: number[], weights: number[]): number {
  return weights.reduce((acc, w, idx) => acc + (bits[idx] ? w : 0), 0);
}

export function evaluateBossHit(
  maxHp: number,
  questionCount: number,
  correctCount: number,
  damagePerHit?: number
): { bossHp: number; percentageDefeated: number; score: number } {
  const safeMax = Math.max(1, maxHp);
  const safeQ = Math.max(1, questionCount);
  const dmg = damagePerHit && damagePerHit > 0 ? damagePerHit : Math.ceil(safeMax / safeQ);
  const clampedCorrect = Math.max(0, Math.min(safeQ, correctCount));
  const bossHp = Math.max(0, safeMax - clampedCorrect * dmg);
  const percentageDefeated = Math.round(((safeMax - bossHp) / safeMax) * 100);
  const score = clamp01(clampedCorrect / safeQ);
  return { bossHp, percentageDefeated, score };
}

export function shuffleFisherYates<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function computeRepelOffset(
  px: number,
  py: number,
  mx: number,
  my: number
): { rx: number; ry: number; extraAlpha: number } {
  const dx = px - mx;
  const dy = py - my;
  const dist = Math.hypot(dx, dy);
  if (dist > 0.001 && dist < 80) {
    const repel = (1 - dist / 80) * 12;
    return { rx: (dx / dist) * repel, ry: (dy / dist) * repel, extraAlpha: 0.2 };
  }
  return { rx: 0, ry: 0, extraAlpha: dist <= 0.001 ? 0.2 : 0 };
}

export interface MathSolveStep {
  id: string;
  answer: string;
}

/**
 * Chuẩn hóa đáp số Toán học: bỏ khoảng trắng, đổi dấu phẩy thập phân VN sang chấm, chữ thường.
 */
export function normalizeMathAnswer(raw: string): string {
  return String(raw || '')
    .trim()
    .replace(/(\d),(\d)/g, '$1.$2')
    .replace(/−/g, '-')
    .replace(/\s+/g, '')
    .toLowerCase();
}

function parseNumericOrFraction(norm: string): number | null {
  if (/^[+-]?\d+(\.\d+)?$/.test(norm)) {
    const n = Number(norm);
    return Number.isFinite(n) ? n : null;
  }
  const frac = norm.match(/^([+-]?\d+)\/([+-]?\d+)$/);
  if (frac) {
    const den = Number(frac[2]);
    if (den === 0) return null;
    const val = Number(frac[1]) / den;
    return Number.isFinite(val) ? val : null;
  }
  return null;
}

export function isMathAnswerMatch(userInput: string, expected: string): boolean {
  const u = normalizeMathAnswer(userInput);
  const e = normalizeMathAnswer(expected);
  if (!u || !e) return false;
  if (u === e) return true;
  const uNum = parseNumericOrFraction(u);
  const eNum = parseNumericOrFraction(e);
  if (uNum !== null && eNum !== null) {
    return Math.abs(uNum - eNum) < 1e-6;
  }
  return false;
}

export function scoreMathSolve(steps: MathSolveStep[], answers: Record<string, string>): number {
  if (steps.length === 0) return 0;
  let correct = 0;
  for (const s of steps) {
    if (isMathAnswerMatch(answers[s.id] || '', s.answer)) correct++;
  }
  return clamp01(correct / steps.length);
}

export function scoreMathOrder(orderedIds: string[], expectedIds: string[]): number {
  if (expectedIds.length === 0 || orderedIds.length === 0) return 0;
  let matches = 0;
  const len = Math.min(orderedIds.length, expectedIds.length);
  for (let i = 0; i < len; i++) {
    if (orderedIds[i] === expectedIds[i]) matches++;
  }
  return clamp01(matches / expectedIds.length);
}
