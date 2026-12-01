import type { TextbookFilterId } from './curriculumFilter';

const STORAGE_PREFS_KEY = 'easytin_preferences_v1';
const VALID_TEXTBOOKS: readonly TextbookFilterId[] = ['all', 'kntt', 'canhdieu', 'ctst'];

export interface AppPreferences {
  reducedMotion: boolean;
  largeFont: boolean;
  soundMuted: boolean;
  selectedTextbook: TextbookFilterId;
}

const DEFAULT_PREFS: AppPreferences = {
  reducedMotion: false,
  largeFont: false,
  soundMuted: false,
  selectedTextbook: 'kntt',
};

let memoryPrefs: AppPreferences = { ...DEFAULT_PREFS };

function sanitizeTextbook(value: unknown): TextbookFilterId {
  return typeof value === 'string' && VALID_TEXTBOOKS.includes(value as TextbookFilterId)
    ? (value as TextbookFilterId)
    : DEFAULT_PREFS.selectedTextbook;
}

function readPrefs(): AppPreferences {
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(STORAGE_PREFS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<AppPreferences>;
        return {
          reducedMotion: Boolean(parsed.reducedMotion),
          largeFont: Boolean(parsed.largeFont),
          soundMuted: Boolean(parsed.soundMuted),
          selectedTextbook: sanitizeTextbook(parsed.selectedTextbook),
        };
      }
    }
  } catch {}
  return { ...memoryPrefs };
}

function writePrefs(prefs: AppPreferences): void {
  memoryPrefs = { ...prefs };
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_PREFS_KEY, JSON.stringify(prefs));
    }
  } catch {}
  applyPreferencesToDom(prefs);
}

export function applyPreferencesToDom(prefs: AppPreferences): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.setAttribute('data-reduced-motion', String(prefs.reducedMotion));
  root.setAttribute('data-font-scale', prefs.largeFont ? 'large' : 'normal');
}

export class PreferencesManager {
  static getPreferences(): AppPreferences {
    return readPrefs();
  }

  static setReducedMotion(value: boolean): AppPreferences {
    const next = { ...readPrefs(), reducedMotion: value };
    writePrefs(next);
    return next;
  }

  static setLargeFont(value: boolean): AppPreferences {
    const next = { ...readPrefs(), largeFont: value };
    writePrefs(next);
    return next;
  }

  static setSoundMuted(value: boolean): AppPreferences {
    const next = { ...readPrefs(), soundMuted: value };
    writePrefs(next);
    return next;
  }

  /** Persist active textbook series filter ('kntt' by default). */
  static setSelectedTextbook(value: TextbookFilterId): AppPreferences {
    const next = { ...readPrefs(), selectedTextbook: sanitizeTextbook(value) };
    writePrefs(next);
    return next;
  }

  static applyCurrent(): void {
    applyPreferencesToDom(readPrefs());
  }
}
