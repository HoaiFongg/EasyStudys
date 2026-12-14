import { Grade, SubjectId, UserProgressState } from './types';

const STORAGE_KEY = 'easytin_user_progress_v1';

const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

const normalizeSubject = (v: unknown): SubjectId =>
  v === 'math' ? 'math' : v === 'intl-informatics' ? 'intl-informatics' : 'informatics';

export function createDefaultProgress(
  selectedGrade: Grade = 3,
  selectedSubject: SubjectId = 'informatics'
): UserProgressState {
  return {
    version: '1.0.0',
    selectedSubject,
    selectedGrade,
    xp: 0,
    streakDays: 1,
    lastActiveDate: new Date().toISOString().split('T')[0],
    avatar: { base: 'tin_bot', hat: 'explorer_cap', color: '#38b764' },
    mastery: {},
    unlockedBadges: ['welcome_badge'],
  };
}

export const DEFAULT_PROGRESS: UserProgressState = createDefaultProgress(3);

export class LocalStorageAdapter {
  static loadProgress(): UserProgressState {
    const base = createDefaultProgress(3);
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      if (!data) return base;
      const parsed = JSON.parse(data) as Partial<UserProgressState>;
      const grade =
        typeof parsed.selectedGrade === 'number' && parsed.selectedGrade >= 1 && parsed.selectedGrade <= 12
          ? (parsed.selectedGrade as Grade)
          : base.selectedGrade;
      return {
        ...base,
        ...parsed,
        selectedSubject: normalizeSubject(parsed.selectedSubject),
        selectedGrade: grade,
        xp: typeof parsed.xp === 'number' && Number.isFinite(parsed.xp) && parsed.xp >= 0 ? parsed.xp : 0,
        streakDays: typeof parsed.streakDays === 'number' && parsed.streakDays >= 1 ? parsed.streakDays : 1,
        avatar: { ...base.avatar, ...(isPlainObject(parsed.avatar) ? parsed.avatar : {}) },
        mastery: isPlainObject(parsed.mastery) ? (parsed.mastery as UserProgressState['mastery']) : {},
        unlockedBadges: Array.isArray(parsed.unlockedBadges) ? parsed.unlockedBadges : [...base.unlockedBadges],
      };
    } catch {
      return base;
    }
  }

  static saveProgress(state: UserProgressState): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {}
  }

  static exportProgressCode(state: UserProgressState): string {
    const compact = {
      sub: state.selectedSubject || 'informatics',
      g: state.selectedGrade,
      xp: state.xp,
      s: state.streakDays,
      d: state.lastActiveDate,
      a: state.avatar,
      m: state.mastery,
      b: state.unlockedBadges,
    };
    return btoa(unescape(encodeURIComponent(JSON.stringify(compact))));
  }

  static importProgressCode(code: string, current: UserProgressState): UserProgressState | null {
    try {
      const parsed = JSON.parse(decodeURIComponent(escape(atob(code.trim()))));
      if (!isPlainObject(parsed)) return null;

      const rawG = Number(parsed.g);
      const selectedGrade: Grade =
        Number.isInteger(rawG) && rawG >= 1 && rawG <= 12 ? (rawG as Grade) : current.selectedGrade;
      const rawXp = Number(parsed.xp);
      const xp = Number.isFinite(rawXp) && rawXp >= 0 ? Math.round(rawXp) : current.xp;
      const rawStreak = Number(parsed.s);
      const streakDays = Number.isInteger(rawStreak) && rawStreak >= 1 ? rawStreak : current.streakDays;
      const selectedSubject: SubjectId =
        parsed.sub !== undefined ? normalizeSubject(parsed.sub) : current.selectedSubject || 'informatics';

      return {
        ...current,
        selectedSubject,
        selectedGrade,
        xp,
        streakDays,
        lastActiveDate: typeof parsed.d === 'string' ? parsed.d : current.lastActiveDate,
        avatar: isPlainObject(parsed.a)
          ? { ...current.avatar, ...(parsed.a as Partial<UserProgressState['avatar']>) }
          : { ...current.avatar },
        mastery: isPlainObject(parsed.m) ? { ...(parsed.m as UserProgressState['mastery']) } : { ...current.mastery },
        unlockedBadges: Array.isArray(parsed.b)
          ? parsed.b.filter((x): x is string => typeof x === 'string')
          : [...current.unlockedBadges],
      };
    } catch {
      return null;
    }
  }
}
