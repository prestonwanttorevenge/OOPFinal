import type {
  AchievementDef,
  AchievementEvalContext,
  AchievementState,
  Question,
  RankDef,
  TopicId,
  UserProfile,
} from '../types/quiz';

export const RANKS: RankDef[] = [
  { level: 1, title: 'int main()', minXp: 0, badgeColor: '#7D8590' },
  { level: 2, title: 'Stack Apprentice', minXp: 150, badgeColor: '#3FB950' },
  { level: 3, title: 'Reference Guard', minXp: 450, badgeColor: '#2F81F7' },
  { level: 4, title: 'Pointer Architect', minXp: 900, badgeColor: '#58A6FF' },
  { level: 5, title: 'Virtual Tactician', minXp: 1600, badgeColor: '#D2A8FF' },
  { level: 6, title: 'Compiler Whisperer', minXp: 2600, badgeColor: '#E3B341' },
  { level: 7, title: 'OOP Grandmaster', minXp: 4000, badgeColor: '#F0883E' },
];

export function getRankInfo(xp: number): {
  current: RankDef;
  next: RankDef | null;
  progressPercent: number;
  xpToNext: number;
} {
  let current = RANKS[0];
  let next: RankDef | null = RANKS[1] ?? null;
  for (let i = 0; i < RANKS.length; i++) {
    if (xp >= RANKS[i].minXp) {
      current = RANKS[i];
      next = RANKS[i + 1] ?? null;
    }
  }
  if (!next) {
    return { current, next: null, progressPercent: 100, xpToNext: 0 };
  }
  const span = next.minXp - current.minXp;
  const gained = xp - current.minXp;
  return {
    current,
    next,
    progressPercent: Math.min(100, Math.max(0, Math.round((gained / span) * 100))),
    xpToNext: Math.max(0, next.minXp - xp),
  };
}

export function calculateAnswerXp(
  difficulty: 1 | 2 | 3,
  isCorrect: boolean,
  newCombo: number,
  isComeback: boolean,
  isFirstAttempt: boolean
): number {
  if (!isCorrect) return 2; // Small participation XP for reviewing mistakes
  const base = difficulty === 3 ? 24 : difficulty === 2 ? 16 : 12;
  const comboBonus = Math.min(18, Math.max(0, newCombo - 1) * 2);
  const comebackBonus = isComeback ? 10 : 0;
  const repeatFactor = isFirstAttempt || isComeback ? 1 : 0.4;
  return Math.round(base * repeatFactor) + comboBonus + comebackBonus;
}

function countCorrectByTopic(
  profile: UserProfile,
  questions: Question[],
  topic: TopicId
): number {
  let count = 0;
  for (const q of questions) {
    if (!q.topics.includes(topic)) continue;
    const p = profile.questionProgress[q.id];
    if (p && p.correctCount > 0) count += 1;
  }
  return count;
}

function countCorrectCompileError(profile: UserProfile, questions: Question[]): number {
  let count = 0;
  for (const q of questions) {
    if (q.type !== 'compile-error' && !q.topics.includes('compile-error')) continue;
    const p = profile.questionProgress[q.id];
    if (p && p.correctCount > 0) count += 1;
  }
  return count;
}

function countChapterMastered(
  profile: UserProfile,
  questions: Question[],
  chapter: string
): { mastered: number; total: number } {
  const chQuestions = questions.filter((q) => q.chapter === chapter);
  const mastered = chQuestions.filter((q) => profile.questionProgress[q.id]?.mastered).length;
  return { mastered, total: chQuestions.length };
}

function countNotes(profile: UserProfile): number {
  return Object.values(profile.questionProgress).filter(
    (p) => p.personalNote && p.personalNote.trim().length > 0
  ).length;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first-compile',
    title: 'First Compile',
    description: 'Trả lời đúng câu hỏi C++ OOP đầu tiên.',
    category: 'starter',
    rarity: 'common',
    xpReward: 25,
    iconName: 'Terminal',
    evaluate: ({ profile }) => ({ current: Math.min(1, profile.totalCorrect), target: 1 }),
  },
  {
    id: 'warmup-20',
    title: 'Warm-up Build',
    description: 'Hoàn thành 20 lượt làm câu hỏi ôn tập.',
    category: 'starter',
    rarity: 'common',
    xpReward: 40,
    iconName: 'Play',
    evaluate: ({ profile }) => ({ current: Math.min(20, profile.totalAnswered), target: 20 }),
  },
  {
    id: 'century-100',
    title: 'Century Build',
    description: 'Chinh phục 100 lượt trả lời câu hỏi.',
    category: 'starter',
    rarity: 'rare',
    xpReward: 100,
    iconName: 'Layers',
    evaluate: ({ profile }) => ({ current: Math.min(100, profile.totalAnswered), target: 100 }),
  },
  {
    id: 'note-taker',
    title: 'Code Annotator',
    description: 'Tự viết ghi chú cá nhân cho ít nhất 5 câu hỏi.',
    category: 'habit',
    rarity: 'common',
    xpReward: 35,
    iconName: 'FileText',
    evaluate: ({ profile }) => ({ current: Math.min(5, countNotes(profile)), target: 5 }),
  },
  {
    id: 'combo-5',
    title: 'Clean Pipeline',
    description: 'Đạt chuỗi đúng liên tiếp 5 câu (Combo x5).',
    category: 'streak',
    rarity: 'common',
    xpReward: 35,
    iconName: 'Zap',
    evaluate: ({ profile }) => ({ current: Math.min(5, profile.bestCombo), target: 5 }),
  },
  {
    id: 'combo-15',
    title: 'Zero Warning Streak',
    description: 'Đạt chuỗi đúng liên tiếp 15 câu (Combo x15).',
    category: 'streak',
    rarity: 'rare',
    xpReward: 80,
    iconName: 'Flame',
    evaluate: ({ profile }) => ({ current: Math.min(15, profile.bestCombo), target: 15 }),
  },
  {
    id: 'combo-30',
    title: 'Unstoppable Runtime',
    description: 'Đạt chuỗi đúng liên tiếp 30 câu không trượt phát nào.',
    category: 'streak',
    rarity: 'legendary',
    xpReward: 180,
    iconName: 'Crown',
    evaluate: ({ profile }) => ({ current: Math.min(30, profile.bestCombo), target: 30 }),
  },
  {
    id: 'compiler-eye',
    title: 'Compiler Eye',
    description: 'Bắt đúng 15 câu chứa bẫy lỗi biên dịch.',
    category: 'mastery',
    rarity: 'rare',
    xpReward: 75,
    iconName: 'ShieldAlert',
    evaluate: ({ profile, questions }) => ({
      current: Math.min(15, countCorrectCompileError(profile, questions)),
      target: 15,
    }),
  },
  {
    id: 'pointer-tamer',
    title: 'Pointer Tamer',
    description: 'Trả lời đúng 15 câu về Con trỏ & Bộ nhớ.',
    category: 'mastery',
    rarity: 'rare',
    xpReward: 75,
    iconName: 'Cpu',
    evaluate: ({ profile, questions }) => ({
      current: Math.min(15, countCorrectByTopic(profile, questions, 'pointer-memory')),
      target: 15,
    }),
  },
  {
    id: 'operator-master',
    title: 'Operator Master',
    description: 'Trả lời đúng 10 câu về Nạp chồng toán tử.',
    category: 'mastery',
    rarity: 'rare',
    xpReward: 65,
    iconName: 'Braces',
    evaluate: ({ profile, questions }) => ({
      current: Math.min(10, countCorrectByTopic(profile, questions, 'operator-overloading')),
      target: 10,
    }),
  },
  {
    id: 'access-guardian',
    title: 'Access Guardian',
    description: 'Trả lời đúng 10 câu về Friend & Phạm vi truy cập.',
    category: 'mastery',
    rarity: 'common',
    xpReward: 60,
    iconName: 'Lock',
    evaluate: ({ profile, questions }) => ({
      current: Math.min(10, countCorrectByTopic(profile, questions, 'friend-access')),
      target: 10,
    }),
  },
  {
    id: 'static-sentinel',
    title: 'Const & Static Sentinel',
    description: 'Trả lời đúng 10 câu về Const & Static.',
    category: 'mastery',
    rarity: 'common',
    xpReward: 60,
    iconName: 'Anchor',
    evaluate: ({ profile, questions }) => ({
      current: Math.min(10, countCorrectByTopic(profile, questions, 'const-static')),
      target: 10,
    }),
  },
  {
    id: 'bug-crusher',
    title: 'Bug Crusher',
    description: 'Phục thù thành công 10 câu từng làm sai.',
    category: 'mastery',
    rarity: 'epic',
    xpReward: 110,
    iconName: 'Bug',
    evaluate: ({ profile }) => ({ current: Math.min(10, profile.comebackCount), target: 10 }),
  },
  {
    id: 'mock-challenger',
    title: 'Exam Ready',
    description: 'Hoàn thành bài thi thử bấm giờ đầu tiên.',
    category: 'streak',
    rarity: 'common',
    xpReward: 50,
    iconName: 'Timer',
    evaluate: ({ profile }) => ({
      current: Math.min(1, profile.examHistory.length),
      target: 1,
    }),
  },
  {
    id: 'zero-segfault',
    title: 'Đề thật 8.0+',
    description: 'Đạt từ 80% (8.0/10) trở lên ở chế độ thi thật 45 câu.',
    category: 'streak',
    rarity: 'epic',
    xpReward: 160,
    iconName: 'Award',
    evaluate: ({ profile }) => {
      const hit = profile.examHistory.some(
        (e) => e.totalQuestions >= 45 && e.scorePercent >= 80
      );
      return { current: hit ? 1 : 0, target: 1 };
    },
  },
  {
    id: 'flawless-build',
    title: 'Flawless Build',
    description: 'Đạt điểm tuyệt đối 100% ở bài thi thử từ 15 câu.',
    category: 'streak',
    rarity: 'legendary',
    xpReward: 220,
    iconName: 'Trophy',
    evaluate: ({ profile }) => {
      const hit = profile.examHistory.some(
        (e) => e.totalQuestions >= 15 && e.scorePercent === 100
      );
      return { current: hit ? 1 : 0, target: 1 };
    },
  },
  {
    id: 'streak-3',
    title: '3-Day Momentum',
    description: 'Duy trì học 3 ngày liên tiếp.',
    category: 'habit',
    rarity: 'common',
    xpReward: 55,
    iconName: 'CalendarCheck',
    evaluate: ({ profile }) => ({ current: Math.min(3, profile.bestStreak), target: 3 }),
  },
  {
    id: 'streak-7',
    title: '7-Day Discipline',
    description: 'Duy trì học 7 ngày liên tiếp không nghỉ.',
    category: 'habit',
    rarity: 'epic',
    xpReward: 150,
    iconName: 'CalendarDays',
    evaluate: ({ profile }) => ({ current: Math.min(7, profile.bestStreak), target: 7 }),
  },
  {
    id: 'c1-conqueror',
    title: 'Chặng 1 Hoàn tất',
    description: 'Thành thạo ít nhất 80% ngân hàng câu hỏi Chương 1.',
    category: 'mastery',
    rarity: 'legendary',
    xpReward: 250,
    iconName: 'Medal',
    evaluate: ({ profile, questions }) => {
      const { mastered, total } = countChapterMastered(profile, questions, 'C1');
      const target = Math.max(1, Math.ceil(total * 0.8));
      return { current: Math.min(target, mastered), target };
    },
  },
  {
    id: 'night-compiler',
    title: 'Night Compiler',
    description: 'Luyện tập C++ OOP trong khung giờ khuya (22:00 – 04:59).',
    category: 'habit',
    rarity: 'rare',
    xpReward: 40,
    iconName: 'Moon',
    evaluate: ({ profile, justAnsweredAt }) => {
      if (profile.unlockedAchievements['night-compiler']) {
        return { current: 1, target: 1 };
      }
      if (justAnsweredAt) {
        const hour = new Date(justAnsweredAt).getHours();
        if (hour >= 22 || hour < 5) {
          return { current: 1, target: 1 };
        }
      }
      return { current: 0, target: 1 };
    },
  },
];

export function computeAchievementStates(
  ctx: AchievementEvalContext
): AchievementState[] {
  return ACHIEVEMENTS.map((def) => {
    const unlockedAt = ctx.profile.unlockedAchievements[def.id];
    const unlocked = typeof unlockedAt === 'number';
    const { current, target } = def.evaluate(ctx);
    const effectiveCurrent = unlocked ? target : Math.min(target, current);
    const percent = target > 0 ? Math.round((effectiveCurrent / target) * 100) : 0;
    return {
      ...def,
      unlocked,
      unlockedAt,
      current: effectiveCurrent,
      target,
      percent,
    };
  });
}

export function evaluateNewUnlocks(
  profile: UserProfile,
  questions: Question[],
  justAnsweredAt?: number
): { newlyUnlocked: AchievementDef[]; bonusXp: number } {
  const ctx: AchievementEvalContext = { profile, questions, justAnsweredAt };
  const newlyUnlocked: AchievementDef[] = [];
  let bonusXp = 0;

  for (const def of ACHIEVEMENTS) {
    if (profile.unlockedAchievements[def.id]) continue;
    const { current, target } = def.evaluate(ctx);
    if (current >= target) {
      newlyUnlocked.push(def);
      bonusXp += def.xpReward;
    }
  }

  return { newlyUnlocked, bonusXp };
}
