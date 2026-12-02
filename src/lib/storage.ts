import type { UserProfile } from '../types/quiz';

export const PROFILE_STORAGE_KEY = 'oop_arena_profile_v1';
export const THEME_STORAGE_KEY = 'oop_arena_theme';

export function getLocalDateKey(ts: number = Date.now()): string {
  const d = new Date(ts);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getPreviousDateKey(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() - 1);
  return getLocalDateKey(dt.getTime());
}

export function createDefaultProfile(): UserProfile {
  return {
    version: 1,
    xp: 0,
    currentCombo: 0,
    bestCombo: 0,
    currentStreak: 0,
    bestStreak: 0,
    lastActiveDate: null,
    totalAnswered: 0,
    totalCorrect: 0,
    comebackCount: 0,
    questionProgress: {},
    unlockedAchievements: {},
    examHistory: [],
    activityByDate: {},
    lastQuestionByChapter: {},
    examDate: null,
  };
}

export function loadProfile(): UserProfile {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return createDefaultProfile();
    const parsed = JSON.parse(raw) as Partial<UserProfile>;
    if (parsed.version !== 1 || typeof parsed.questionProgress !== 'object') {
      return createDefaultProfile();
    }
    return {
      ...createDefaultProfile(),
      ...parsed,
      questionProgress: parsed.questionProgress ?? {},
      unlockedAchievements: parsed.unlockedAchievements ?? {},
      examHistory: Array.isArray(parsed.examHistory) ? parsed.examHistory : [],
      activityByDate: parsed.activityByDate ?? {},
      lastQuestionByChapter: parsed.lastQuestionByChapter ?? {},
      examDate: typeof parsed.examDate === 'string' ? parsed.examDate : null,
    };
  } catch {
    return createDefaultProfile();
  }
}

export function saveProfile(profile: UserProfile): void {
  try {
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function exportProfileJson(profile: UserProfile): void {
  const blob = new Blob([JSON.stringify(profile, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `oop-final-arena-backup-${getLocalDateKey()}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function parseImportedProfile(rawText: string): UserProfile | null {
  try {
    const parsed = JSON.parse(rawText) as Partial<UserProfile>;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      parsed.version !== 1 ||
      typeof parsed.xp !== 'number' ||
      typeof parsed.questionProgress !== 'object' ||
      parsed.questionProgress === null
    ) {
      return null;
    }
    return {
      ...createDefaultProfile(),
      ...parsed,
      questionProgress: parsed.questionProgress,
      unlockedAchievements: parsed.unlockedAchievements ?? {},
      examHistory: Array.isArray(parsed.examHistory) ? parsed.examHistory : [],
      activityByDate: parsed.activityByDate ?? {},
      lastQuestionByChapter: parsed.lastQuestionByChapter ?? {},
      examDate: typeof parsed.examDate === 'string' ? parsed.examDate : null,
    };
  } catch {
    return null;
  }
}

export function loadTheme(): 'dark' | 'light' {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    return saved === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

export function saveTheme(theme: 'dark' | 'light'): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore storage error
  }
}
