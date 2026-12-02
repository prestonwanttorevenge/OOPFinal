import {
  TOPIC_LABELS,
  type Question,
  type TopicId,
  type UserProfile,
} from '../types/quiz';
import { isDueForReview, isWeakQuestion } from './spacedRepetition';

export interface TopicStat {
  topicId: TopicId;
  label: string;
  totalQuestions: number;
  attemptedQuestions: number;
  masteredQuestions: number;
  attempts: number;
  correct: number;
  wrong: number;
  accuracy: number;
  masteryPercent: number;
  avgTimeMs: number;
}

export interface DiagnosticSummary {
  totalQuestions: number;
  attemptedCount: number;
  masteredCount: number;
  dueCount: number;
  weakCount: number;
  flaggedCount: number;
  readinessScore: number;
  accuracyPercent: number;
  topicStats: TopicStat[];
  weakestTopics: TopicStat[];
  strongestTopic: TopicStat | null;
  compileTrapInsight: string;
}

export function computeDiagnostics(
  questions: Question[],
  profile: UserProfile,
  now: number = Date.now()
): DiagnosticSummary {
  const topicAgg = new Map<
    TopicId,
    {
      totalQuestions: number;
      attemptedQuestions: number;
      masteredQuestions: number;
      attempts: number;
      correct: number;
      wrong: number;
      timeSum: number;
      timeCount: number;
    }
  >();

  let attemptedCount = 0;
  let masteredCount = 0;
  let dueCount = 0;
  let weakCount = 0;
  let flaggedCount = 0;

  let compileTotalAttempts = 0;
  let compileWrongAttempts = 0;

  for (const q of questions) {
    const p = profile.questionProgress[q.id];
    const attempted = Boolean(p && p.attempts > 0);
    if (attempted) attemptedCount += 1;
    if (p?.mastered) masteredCount += 1;
    if (isDueForReview(p, now)) dueCount += 1;
    if (isWeakQuestion(p)) weakCount += 1;
    if (p?.flagged) flaggedCount += 1;

    if (q.type === 'compile-error' && p && p.attempts > 0) {
      compileTotalAttempts += p.attempts;
      compileWrongAttempts += p.wrongCount;
    }

    for (const tid of q.topics) {
      let agg = topicAgg.get(tid);
      if (!agg) {
        agg = {
          totalQuestions: 0,
          attemptedQuestions: 0,
          masteredQuestions: 0,
          attempts: 0,
          correct: 0,
          wrong: 0,
          timeSum: 0,
          timeCount: 0,
        };
        topicAgg.set(tid, agg);
      }
      agg.totalQuestions += 1;
      if (p && p.attempts > 0) {
        agg.attemptedQuestions += 1;
        if (p.mastered) agg.masteredQuestions += 1;
        agg.attempts += p.attempts;
        agg.correct += p.correctCount;
        agg.wrong += p.wrongCount;
        if (p.avgTimeMs > 0) {
          agg.timeSum += p.avgTimeMs;
          agg.timeCount += 1;
        }
      }
    }
  }

  const topicStats: TopicStat[] = Array.from(topicAgg.entries())
    .map(([topicId, agg]) => {
      const accuracy = agg.attempts > 0 ? Math.round((agg.correct / agg.attempts) * 100) : 0;
      const masteryPercent =
        agg.totalQuestions > 0
          ? Math.round((agg.masteredQuestions / agg.totalQuestions) * 100)
          : 0;
      return {
        topicId,
        label: TOPIC_LABELS[topicId] ?? topicId,
        totalQuestions: agg.totalQuestions,
        attemptedQuestions: agg.attemptedQuestions,
        masteredQuestions: agg.masteredQuestions,
        attempts: agg.attempts,
        correct: agg.correct,
        wrong: agg.wrong,
        accuracy,
        masteryPercent,
        avgTimeMs: agg.timeCount > 0 ? Math.round(agg.timeSum / agg.timeCount) : 0,
      };
    })
    .sort((a, b) => {
      // Attempted topics with lowest accuracy first, then unattempted with largest question pool
      if (a.attempts > 0 && b.attempts === 0) return -1;
      if (a.attempts === 0 && b.attempts > 0) return 1;
      if (a.attempts > 0 && b.attempts > 0) {
        if (a.accuracy !== b.accuracy) return a.accuracy - b.accuracy;
        return b.wrong - a.wrong;
      }
      return b.totalQuestions - a.totalQuestions;
    });

  const attemptedTopics = topicStats.filter((t) => t.attempts >= 1);
  const weakestTopics = attemptedTopics.filter((t) => t.accuracy < 80).slice(0, 3);
  const strongestTopic =
    attemptedTopics.length > 0
      ? [...attemptedTopics].sort((a, b) => b.accuracy - a.accuracy)[0]
      : null;

  const accuracyPercent =
    profile.totalAnswered > 0
      ? Math.round((profile.totalCorrect / profile.totalAnswered) * 100)
      : 0;

  const coverageRatio = questions.length > 0 ? masteredCount / questions.length : 0;
  const accuracyRatio = accuracyPercent / 100;
  const readinessScore =
    profile.totalAnswered === 0
      ? 0
      : Math.min(100, Math.round(coverageRatio * 60 + accuracyRatio * 40));

  let compileTrapInsight =
    'Chưa đủ dữ liệu bẫy biên dịch — làm thêm các câu Compile Error để hệ thống phân tích.';
  if (compileTotalAttempts >= 3) {
    const errRate = Math.round((compileWrongAttempts / compileTotalAttempts) * 100);
    if (errRate >= 40) {
      compileTrapInsight = `Bạn hay dính bẫy lỗi biên dịch (${errRate}% sai ở dạng Compile Error). Hãy chú ý const, private/protected và chữ ký toán tử trước khi trace output.`;
    } else if (errRate >= 20) {
      compileTrapInsight = `Độ nhạy với lỗi biên dịch ở mức khá (${100 - errRate}% chính xác). Nên rà thêm vài câu bẫy chữ ký hàm.`;
    } else {
      compileTrapInsight = `Mắt bắt lỗi biên dịch rất sắc (${100 - errRate}% chính xác ở các câu Compile Error).`;
    }
  }

  return {
    totalQuestions: questions.length,
    attemptedCount,
    masteredCount,
    dueCount,
    weakCount,
    flaggedCount,
    readinessScore,
    accuracyPercent,
    topicStats,
    weakestTopics,
    strongestTopic,
    compileTrapInsight,
  };
}
