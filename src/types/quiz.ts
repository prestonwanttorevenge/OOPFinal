export type TopicId =
  | 'class-object'
  | 'constructor-destructor'
  | 'const-static'
  | 'pointer-memory'
  | 'operator-overloading'
  | 'friend-access'
  | 'reference-parameter'
  | 'namespace-scope'
  | 'inheritance'
  | 'polymorphism-virtual'
  | 'template-exception'
  | 'compile-error';

export const TOPIC_LABELS: Record<TopicId, string> = {
  'class-object': 'Lớp & Đối tượng',
  'constructor-destructor': 'Hàm dựng & Hủy',
  'const-static': 'Const & Static',
  'pointer-memory': 'Con trỏ & Bộ nhớ',
  'operator-overloading': 'Nạp chồng toán tử',
  'friend-access': 'Friend & Phạm vi truy cập',
  'reference-parameter': 'Tham chiếu & Tham số',
  'namespace-scope': 'Namespace & Scope',
  inheritance: 'Kế thừa',
  'polymorphism-virtual': 'Đa hình & Virtual',
  'template-exception': 'Template & Ngoại lệ',
  'compile-error': 'Bẫy lỗi biên dịch',
};

export type QuestionType = 'code-output' | 'compile-error' | 'theory' | 'spot-bug';

export interface QuestionExplanation {
  verdict: string;
  steps: string[];
  whyOthersWrong: string[];
  takeaway: string;
}

export interface CompilerCheck {
  status: 'compiled-ok' | 'compile-error' | 'runtime-error' | 'timeout';
  output: string;
  verified: boolean;
}

export interface Question {
  id: string;
  chapter: string;
  sourceId: string;
  sourceOrder: number;
  type: QuestionType;
  prompt: string;
  code: string | null;
  highlightLines: number[];
  options: string[];
  correctIndex: number;
  synthesizedOptions?: boolean;
  topics: TopicId[];
  difficulty: 1 | 2 | 3;
  explanation: QuestionExplanation;
  rawNote?: string;
  compilerCheck?: CompilerCheck;
}

export interface ChapterMeta {
  id: string;
  title: string;
  subtitle: string;
  estimatedCount: number;
  available: boolean;
}

export interface QuestionProgress {
  attempts: number;
  correctCount: number;
  wrongCount: number;
  consecutiveCorrect: number;
  lastAnsweredAt: number;
  nextReviewAt: number;
  intervalHours: number;
  avgTimeMs: number;
  flagged: boolean;
  personalNote: string;
  mastered: boolean;
}

export interface DailyActivity {
  answered: number;
  correct: number;
  xp: number;
}

export interface ExamAttempt {
  id: string;
  timestamp: number;
  totalQuestions: number;
  correctCount: number;
  durationSec: number;
  timeLimitSec: number;
  scorePercent: number;
  xpEarned: number;
  chapterFilter: string;
  wrongQuestionIds: string[];
}

export interface UserProfile {
  version: 1;
  xp: number;
  currentCombo: number;
  bestCombo: number;
  currentStreak: number;
  bestStreak: number;
  lastActiveDate: string | null;
  totalAnswered: number;
  totalCorrect: number;
  comebackCount: number;
  questionProgress: Record<string, QuestionProgress>;
  unlockedAchievements: Record<string, number>;
  examHistory: ExamAttempt[];
  activityByDate: Record<string, DailyActivity>;
  lastQuestionByChapter?: Record<string, string>;
  examDate?: string | null;
}

export type AchievementCategory = 'starter' | 'streak' | 'mastery' | 'habit';

export type AchievementRarity = 'common' | 'rare' | 'epic' | 'legendary';

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  category: AchievementCategory;
  rarity: AchievementRarity;
  xpReward: number;
  iconName: string;
  evaluate: (ctx: AchievementEvalContext) => { current: number; target: number };
}

export interface AchievementEvalContext {
  profile: UserProfile;
  questions: Question[];
  justAnsweredAt?: number;
}

export interface AchievementState extends AchievementDef {
  unlocked: boolean;
  unlockedAt?: number;
  current: number;
  target: number;
  percent: number;
}

export interface RankDef {
  level: number;
  title: string;
  minXp: number;
  badgeColor: string;
}

export type AppTab = 'dashboard' | 'practice' | 'exam' | 'guide' | 'cheatsheet' | 'achievements';

export type PracticeFilterMode = 'all' | 'unseen' | 'wrong' | 'due' | 'flagged';

export interface PracticePreset {
  chapterId?: string;
  filterMode?: PracticeFilterMode;
  topicFilter?: TopicId | 'all';
  questionId?: string;
  nonce: number;
}
