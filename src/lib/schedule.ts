import type { Question, UserProfile } from '../types/quiz';
import { getLocalDateKey } from './storage';

const DAY_MS = 24 * 60 * 60 * 1000;

export function parseLocalDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d, 0, 0, 0, 0);
}

export function addDaysToDateKey(key: string, days: number): string {
  const dt = parseLocalDateKey(key);
  dt.setDate(dt.getDate() + days);
  return getLocalDateKey(dt.getTime());
}

export function diffLocalDays(fromKey: string, toKey: string): number {
  const fromDt = parseLocalDateKey(fromKey);
  const toDt = parseLocalDateKey(toKey);
  return Math.round((toDt.getTime() - fromDt.getTime()) / DAY_MS);
}

export function formatShortDateVi(key: string): string {
  const dt = parseLocalDateKey(key);
  const dd = String(dt.getDate()).padStart(2, '0');
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}`;
}

export interface SprintDay {
  dayNum: number;
  stage: 1 | 2 | 3;
  goal: number;
  key: string;
  shortDate: string;
  isToday: boolean;
  isFuture: boolean;
  isExamDay: boolean;
  count: number;
  correct: number;
  pct: number;
}

export interface StudyPlan {
  startDateKey: string;
  examDateKey: string;
  hasCustomExamDate: boolean;
  daysUntilExam: number;
  studyDaysRemaining: number;
  masteredCount: number;
  remainingToMaster: number;
  dynamicDailyTarget: number;
  stage1Goal: number;
  stage2Goal: number;
  stage3Goal: number;
  sprintDays: SprintDay[];
}

export function computeStudyPlan(
  profile: UserProfile,
  questions: Question[],
  todayKey: string = getLocalDateKey()
): StudyPlan {
  const activeKeys = Object.keys(profile.activityByDate).sort();
  let startDateKey = todayKey;
  if (activeKeys.length > 0) {
    const firstKey = activeKeys[0];
    const diffFromFirst = diffLocalDays(firstKey, todayKey);
    if (diffFromFirst >= 0 && diffFromFirst <= 20) {
      startDateKey = firstKey;
    }
  }

  const hasCustomExamDate = Boolean(
    profile.examDate && /^\d{4}-\d{2}-\d{2}$/.test(profile.examDate)
  );
  const examDateKey = hasCustomExamDate
    ? profile.examDate!
    : addDaysToDateKey(startDateKey, 9);

  const daysUntilExam = diffLocalDays(todayKey, examDateKey);
  const studyDaysRemaining = Math.max(1, daysUntilExam + 1);

  const totalQuestions = questions.length;
  const masteredCount = questions.filter((q) => profile.questionProgress[q.id]?.mastered).length;
  const remainingToMaster = Math.max(0, totalQuestions - masteredCount);
  const dynamicDailyTarget =
    remainingToMaster === 0
      ? 45
      : Math.max(15, Math.ceil(remainingToMaster / studyDaysRemaining));

  const c1Count = questions.filter((q) => q.chapter === 'C1').length || 168;
  const c23Count =
    questions.filter((q) => q.chapter === 'C2' || q.chapter === 'C3').length || 215;
  const c46Count =
    questions.filter((q) => ['C4', 'C5', 'C6'].includes(q.chapter)).length || 135;

  const stage1Goal = Math.ceil(c1Count / 3);
  const stage2Goal = Math.ceil(c23Count / 4);
  const stage3Goal = Math.max(45, Math.ceil(c46Count / 3));

  let windowStartKey: string;
  if (hasCustomExamDate) {
    if (daysUntilExam <= 9) {
      windowStartKey = addDaysToDateKey(examDateKey, -9);
    } else {
      windowStartKey = todayKey;
    }
  } else {
    const diffFromStart = diffLocalDays(startDateKey, todayKey);
    windowStartKey =
      diffFromStart > 9 ? addDaysToDateKey(todayKey, -9) : startDateKey;
  }

  const sprintDays: SprintDay[] = Array.from({ length: 10 }, (_, i) => {
    const dayNum = i + 1;
    const stage: 1 | 2 | 3 = dayNum <= 3 ? 1 : dayNum <= 7 ? 2 : 3;
    const key = addDaysToDateKey(windowStartKey, i);
    const stageGoal = stage === 1 ? stage1Goal : stage === 2 ? stage2Goal : stage3Goal;
    const goal =
      hasCustomExamDate && key >= todayKey && key <= examDateKey
        ? dynamicDailyTarget
        : stageGoal;
    const act = profile.activityByDate[key];
    const count = act?.answered ?? 0;
    const correct = act?.correct ?? 0;

    return {
      dayNum,
      stage,
      goal,
      key,
      shortDate: formatShortDateVi(key),
      isToday: key === todayKey,
      isFuture: key > todayKey,
      isExamDay: key === examDateKey,
      count,
      correct,
      pct: Math.min(100, Math.round((count / Math.max(1, goal)) * 100)),
    };
  });

  return {
    startDateKey,
    examDateKey,
    hasCustomExamDate,
    daysUntilExam,
    studyDaysRemaining,
    masteredCount,
    remainingToMaster,
    dynamicDailyTarget,
    stage1Goal,
    stage2Goal,
    stage3Goal,
    sprintDays,
  };
}
