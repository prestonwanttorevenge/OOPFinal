import type { Question, QuestionProgress } from '../types/quiz';

const HOUR_MS = 60 * 60 * 1000;

export function createInitialQuestionProgress(): QuestionProgress {
  return {
    attempts: 0,
    correctCount: 0,
    wrongCount: 0,
    consecutiveCorrect: 0,
    lastAnsweredAt: 0,
    nextReviewAt: 0,
    intervalHours: 0,
    avgTimeMs: 0,
    flagged: false,
    personalNote: '',
    mastered: false,
  };
}

/**
 * Lightweight SM-2 inspired scheduler tuned for intense exam prep.
 */
export function updateQuestionProgress(
  prev: QuestionProgress | undefined,
  isCorrect: boolean,
  elapsedMs: number,
  now: number = Date.now()
): { next: QuestionProgress; isComeback: boolean } {
  const base = prev ?? createInitialQuestionProgress();
  const clampedElapsed = Math.max(400, Math.min(elapsedMs, 300_000));
  const attempts = base.attempts + 1;
  const avgTimeMs =
    base.attempts === 0
      ? clampedElapsed
      : Math.round((base.avgTimeMs * base.attempts + clampedElapsed) / attempts);

  if (isCorrect) {
    const consecutiveCorrect = base.consecutiveCorrect + 1;
    let intervalHours = 12;
    if (consecutiveCorrect === 1) intervalHours = 12;
    else if (consecutiveCorrect === 2) intervalHours = 48;
    else intervalHours = Math.min(24 * 14, Math.round(Math.max(24, base.intervalHours) * 2.2));

    const isComeback = base.wrongCount > 0 && base.consecutiveCorrect === 0;
    const mastered = consecutiveCorrect >= 2 || (base.wrongCount === 0 && consecutiveCorrect >= 1);

    return {
      isComeback,
      next: {
        ...base,
        attempts,
        correctCount: base.correctCount + 1,
        consecutiveCorrect,
        lastAnsweredAt: now,
        intervalHours,
        nextReviewAt: now + intervalHours * HOUR_MS,
        avgTimeMs,
        mastered,
      },
    };
  }

  // Wrong answer: reset streak and schedule quick review in 2 hours
  return {
    isComeback: false,
    next: {
      ...base,
      attempts,
      wrongCount: base.wrongCount + 1,
      consecutiveCorrect: 0,
      lastAnsweredAt: now,
      intervalHours: 2,
      nextReviewAt: now + 2 * HOUR_MS,
      avgTimeMs,
      mastered: false,
    },
  };
}

export function isDueForReview(progress: QuestionProgress | undefined, now: number = Date.now()): boolean {
  if (!progress || progress.attempts === 0) return false;
  if (progress.wrongCount > 0 && progress.consecutiveCorrect === 0) return true;
  return progress.nextReviewAt > 0 && progress.nextReviewAt <= now;
}

export function isWeakQuestion(progress: QuestionProgress | undefined): boolean {
  if (!progress || progress.attempts === 0) return false;
  return progress.wrongCount > 0 && progress.consecutiveCorrect < 2;
}

export function sortSmartReview(
  questions: Question[],
  progressMap: Record<string, QuestionProgress>,
  now: number = Date.now()
): Question[] {
  return [...questions].sort((a, b) => {
    const pa = progressMap[a.id];
    const pb = progressMap[b.id];
    const score = (p?: QuestionProgress) => {
      if (!p || p.attempts === 0) return 50;
      if (p.wrongCount > 0 && p.consecutiveCorrect === 0) return 100 + p.wrongCount * 10;
      if (p.nextReviewAt <= now) return 75;
      if (p.flagged) return 60;
      return 10 - Math.min(9, p.consecutiveCorrect);
    };
    return score(pb) - score(pa);
  });
}
