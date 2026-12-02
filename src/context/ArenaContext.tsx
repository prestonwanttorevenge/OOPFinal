import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { loadAllChapters } from '../data/chapters';
import {
  ACHIEVEMENTS,
  calculateAnswerXp,
  computeAchievementStates,
  evaluateNewUnlocks,
  getRankInfo,
} from '../lib/achievements';
import { computeDiagnostics, type DiagnosticSummary } from '../lib/diagnostics';
import {
  createInitialQuestionProgress,
  updateQuestionProgress,
} from '../lib/spacedRepetition';
import {
  createDefaultProfile,
  getLocalDateKey,
  getPreviousDateKey,
  loadProfile,
  loadTheme,
  saveProfile,
  saveTheme,
} from '../lib/storage';
import type {
  AchievementDef,
  AchievementState,
  AppTab,
  ExamAttempt,
  PracticePreset,
  Question,
  UserProfile,
} from '../types/quiz';

export interface ToastNotification {
  uid: string;
  achievement: AchievementDef;
}

interface AnswerOutcome {
  xpEarned: number;
  isComeback: boolean;
  newCombo: number;
  newlyUnlocked: AchievementDef[];
}

interface ArenaContextValue {
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;
  practicePreset: PracticePreset | null;
  launchPractice: (preset: Omit<PracticePreset, 'nonce'>) => void;
  questions: Question[];
  isLoadingQuestions: boolean;
  profile: UserProfile;
  diagnostics: DiagnosticSummary;
  achievementStates: AchievementState[];
  rankInfo: ReturnType<typeof getRankInfo>;
  toasts: ToastNotification[];
  dismissToast: (uid: string) => void;
  recordAnswer: (question: Question, selectedIndex: number, elapsedMs: number) => AnswerOutcome;
  toggleFlag: (questionId: string) => void;
  updatePersonalNote: (questionId: string, note: string) => void;
  setLastQuestion: (scopeKey: string, questionId: string) => void;
  setExamDate: (dateKey: string | null) => void;
  recordExamAttempt: (attempt: Omit<ExamAttempt, 'id' | 'timestamp' | 'xpEarned'> & {
    answersMap: Record<string, number>;
    questionList: Question[];
  }) => { savedAttempt: ExamAttempt; newlyUnlocked: AchievementDef[] };
  replaceProfile: (next: UserProfile) => void;
  resetAllProgress: () => void;
}

const ArenaContext = createContext<ArenaContextValue | null>(null);

function updateStreakFields(profile: UserProfile, todayKey: string): {
  currentStreak: number;
  bestStreak: number;
  lastActiveDate: string;
} {
  if (profile.lastActiveDate === todayKey) {
    return {
      currentStreak: Math.max(1, profile.currentStreak),
      bestStreak: Math.max(1, profile.bestStreak),
      lastActiveDate: todayKey,
    };
  }
  const yesterdayKey = getPreviousDateKey(todayKey);
  const nextStreak =
    profile.lastActiveDate === yesterdayKey ? profile.currentStreak + 1 : 1;
  return {
    currentStreak: nextStreak,
    bestStreak: Math.max(profile.bestStreak, nextStreak),
    lastActiveDate: todayKey,
  };
}

export function ArenaProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => loadTheme());
  const [activeTab, setActiveTabState] = useState<AppTab>('dashboard');
  const [practicePreset, setPracticePreset] = useState<PracticePreset | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [isLoadingQuestions, setIsLoadingQuestions] = useState(true);
  const [profile, setProfile] = useState<UserProfile>(() => loadProfile());
  const [toasts, setToasts] = useState<ToastNotification[]>([]);
  const profileRef = useRef<UserProfile>(profile);
  profileRef.current = profile;
  const prevUnlockedRef = useRef<Set<string>>(
    new Set(Object.keys(profile.unlockedAchievements))
  );

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'light') {
      root.classList.remove('dark');
      root.classList.add('light');
    } else {
      root.classList.remove('light');
      root.classList.add('dark');
    }
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    let active = true;
    setIsLoadingQuestions(true);
    loadAllChapters()
      .then((data) => {
        if (active) {
          setQuestions(data);
          setIsLoadingQuestions(false);
        }
      })
      .catch(() => {
        if (active) setIsLoadingQuestions(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    saveProfile(profile);
  }, [profile]);

  useEffect(() => {
    const prevSet = prevUnlockedRef.current;
    const newlyIds = Object.keys(profile.unlockedAchievements).filter(
      (id) => !prevSet.has(id)
    );
    if (newlyIds.length > 0) {
      for (const id of newlyIds) prevSet.add(id);
      const defs = ACHIEVEMENTS.filter((a) => newlyIds.includes(a.id));
      if (defs.length > 0) {
        const now = Date.now();
        const added = defs.map((d, i) => ({
          uid: `${d.id}-${now}-${i}`,
          achievement: d,
        }));
        setToasts((prev) => [...prev, ...added]);
        for (const item of added) {
          window.setTimeout(() => {
            setToasts((prev) => prev.filter((t) => t.uid !== item.uid));
          }, 4800);
        }
      }
    }
  }, [profile.unlockedAchievements]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const dismissToast = useCallback((uid: string) => {
    setToasts((prev) => prev.filter((t) => t.uid !== uid));
  }, []);

  const setActiveTab = useCallback((tab: AppTab) => {
    setPracticePreset(null);
    setActiveTabState(tab);
  }, []);

  const launchPractice = useCallback((preset: Omit<PracticePreset, 'nonce'>) => {
    setPracticePreset({ ...preset, nonce: Date.now() });
    setActiveTabState('practice');
  }, []);

  const recordAnswer = useCallback(
    (question: Question, selectedIndex: number, elapsedMs: number): AnswerOutcome => {
      const now = Date.now();
      const todayKey = getLocalDateKey(now);
      const isCorrect = selectedIndex === question.correctIndex;
      const prev = profileRef.current;

      const prevQ = prev.questionProgress[question.id];
      const isFirstAttempt = !prevQ || prevQ.attempts === 0;
      const { next: nextQ, isComeback } = updateQuestionProgress(
        prevQ,
        isCorrect,
        elapsedMs,
        now
      );

      const newCombo = isCorrect ? prev.currentCombo + 1 : 0;
      const bestCombo = Math.max(prev.bestCombo, newCombo);
      const answerXp = calculateAnswerXp(
        question.difficulty,
        isCorrect,
        newCombo,
        isComeback,
        isFirstAttempt
      );

      const streakInfo = updateStreakFields(prev, todayKey);
      const prevDay = prev.activityByDate[todayKey] ?? {
        answered: 0,
        correct: 0,
        xp: 0,
      };

      const candidate: UserProfile = {
        ...prev,
        xp: prev.xp + answerXp,
        currentCombo: newCombo,
        bestCombo,
        ...streakInfo,
        totalAnswered: prev.totalAnswered + 1,
        totalCorrect: prev.totalCorrect + (isCorrect ? 1 : 0),
        comebackCount: prev.comebackCount + (isComeback ? 1 : 0),
        questionProgress: {
          ...prev.questionProgress,
          [question.id]: nextQ,
        },
        activityByDate: {
          ...prev.activityByDate,
          [todayKey]: {
            answered: prevDay.answered + 1,
            correct: prevDay.correct + (isCorrect ? 1 : 0),
            xp: prevDay.xp + answerXp,
          },
        },
      };

      const { newlyUnlocked, bonusXp } = evaluateNewUnlocks(candidate, questions, now);
      const unlockedMap = { ...candidate.unlockedAchievements };
      for (const a of newlyUnlocked) {
        unlockedMap[a.id] = now;
      }

      const finalDay = candidate.activityByDate[todayKey];
      const finalProfile: UserProfile = {
        ...candidate,
        xp: candidate.xp + bonusXp,
        unlockedAchievements: unlockedMap,
        activityByDate: {
          ...candidate.activityByDate,
          [todayKey]: {
            ...finalDay,
            xp: finalDay.xp + bonusXp,
          },
        },
      };

      profileRef.current = finalProfile;
      setProfile(finalProfile);

      return {
        xpEarned: answerXp + bonusXp,
        isComeback,
        newCombo,
        newlyUnlocked,
      };
    },
    [questions]
  );

  const toggleFlag = useCallback((questionId: string) => {
    setProfile((prev) => {
      const existing = prev.questionProgress[questionId] ?? createInitialQuestionProgress();
      return {
        ...prev,
        questionProgress: {
          ...prev.questionProgress,
          [questionId]: {
            ...existing,
            flagged: !existing.flagged,
          },
        },
      };
    });
  }, []);

  const updatePersonalNote = useCallback(
    (questionId: string, note: string) => {
      const now = Date.now();
      const prev = profileRef.current;
      const existing = prev.questionProgress[questionId] ?? createInitialQuestionProgress();
      const candidate: UserProfile = {
        ...prev,
        questionProgress: {
          ...prev.questionProgress,
          [questionId]: {
            ...existing,
            personalNote: note,
          },
        },
      };

      const { newlyUnlocked, bonusXp } = evaluateNewUnlocks(candidate, questions);
      if (newlyUnlocked.length === 0) {
        profileRef.current = candidate;
        setProfile(candidate);
        return;
      }

      const unlockedMap = { ...candidate.unlockedAchievements };
      for (const a of newlyUnlocked) unlockedMap[a.id] = now;
      const finalProfile: UserProfile = {
        ...candidate,
        xp: candidate.xp + bonusXp,
        unlockedAchievements: unlockedMap,
      };
      profileRef.current = finalProfile;
      setProfile(finalProfile);
    },
    [questions]
  );

  const setLastQuestion = useCallback((scopeKey: string, questionId: string) => {
    setProfile((prev) => {
      if (prev.lastQuestionByChapter?.[scopeKey] === questionId) return prev;
      const next: UserProfile = {
        ...prev,
        lastQuestionByChapter: {
          ...(prev.lastQuestionByChapter ?? {}),
          [scopeKey]: questionId,
        },
      };
      profileRef.current = next;
      return next;
    });
  }, []);

  const setExamDate = useCallback((dateKey: string | null) => {
    setProfile((prev) => {
      const normalized =
        dateKey && /^\d{4}-\d{2}-\d{2}$/.test(dateKey) ? dateKey : null;
      if ((prev.examDate ?? null) === normalized) return prev;
      const next: UserProfile = {
        ...prev,
        examDate: normalized,
      };
      profileRef.current = next;
      return next;
    });
  }, []);

  const recordExamAttempt = useCallback(
    (
      payload: Omit<ExamAttempt, 'id' | 'timestamp' | 'xpEarned'> & {
        answersMap: Record<string, number>;
        questionList: Question[];
      }
    ) => {
      const now = Date.now();
      const todayKey = getLocalDateKey(now);
      const prev = profileRef.current;
      const nextProgress = { ...prev.questionProgress };
      let comebacks = 0;
      let answeredNow = 0;

      for (const q of payload.questionList) {
        const sel = payload.answersMap[q.id];
        if (typeof sel !== 'number') continue;
        answeredNow += 1;
        const isCorrect = sel === q.correctIndex;
        const { next, isComeback } = updateQuestionProgress(
          nextProgress[q.id],
          isCorrect,
          Math.round((payload.durationSec * 1000) / Math.max(1, payload.totalQuestions)),
          now
        );
        nextProgress[q.id] = next;
        if (isComeback) comebacks += 1;
      }

      const baseExamXp = payload.correctCount * 15 + (payload.scorePercent >= 80 ? 45 : 15);
      const attempt: ExamAttempt = {
        id: `exam-${now}`,
        timestamp: now,
        totalQuestions: payload.totalQuestions,
        correctCount: payload.correctCount,
        durationSec: payload.durationSec,
        timeLimitSec: payload.timeLimitSec,
        scorePercent: payload.scorePercent,
        xpEarned: baseExamXp,
        chapterFilter: payload.chapterFilter,
        wrongQuestionIds: payload.wrongQuestionIds,
      };

      const streakInfo = updateStreakFields(prev, todayKey);
      const prevDay = prev.activityByDate[todayKey] ?? {
        answered: 0,
        correct: 0,
        xp: 0,
      };

      const candidate: UserProfile = {
        ...prev,
        xp: prev.xp + baseExamXp,
        ...streakInfo,
        totalAnswered: prev.totalAnswered + answeredNow,
        totalCorrect: prev.totalCorrect + payload.correctCount,
        comebackCount: prev.comebackCount + comebacks,
        questionProgress: nextProgress,
        examHistory: [attempt, ...prev.examHistory].slice(0, 30),
        activityByDate: {
          ...prev.activityByDate,
          [todayKey]: {
            answered: prevDay.answered + answeredNow,
            correct: prevDay.correct + payload.correctCount,
            xp: prevDay.xp + baseExamXp,
          },
        },
      };

      const { newlyUnlocked, bonusXp } = evaluateNewUnlocks(candidate, questions, now);
      const unlockedMap = { ...candidate.unlockedAchievements };
      for (const a of newlyUnlocked) unlockedMap[a.id] = now;

      attempt.xpEarned += bonusXp;
      const finalProfile: UserProfile = {
        ...candidate,
        xp: candidate.xp + bonusXp,
        unlockedAchievements: unlockedMap,
        examHistory: [attempt, ...prev.examHistory].slice(0, 30),
        activityByDate: {
          ...candidate.activityByDate,
          [todayKey]: {
            ...candidate.activityByDate[todayKey],
            xp: candidate.activityByDate[todayKey].xp + bonusXp,
          },
        },
      };

      profileRef.current = finalProfile;
      setProfile(finalProfile);

      return { savedAttempt: attempt, newlyUnlocked };
    },
    [questions]
  );

  const replaceProfile = useCallback((next: UserProfile) => {
    prevUnlockedRef.current = new Set(Object.keys(next.unlockedAchievements));
    profileRef.current = next;
    setProfile(next);
  }, []);

  const resetAllProgress = useCallback(() => {
    const fresh = createDefaultProfile();
    prevUnlockedRef.current = new Set();
    profileRef.current = fresh;
    setProfile(fresh);
  }, []);

  const diagnostics = useMemo(
    () => computeDiagnostics(questions, profile),
    [questions, profile]
  );

  const achievementStates = useMemo(
    () => computeAchievementStates({ profile, questions }),
    [profile, questions]
  );

  const rankInfo = useMemo(() => getRankInfo(profile.xp), [profile.xp]);

  const value = useMemo<ArenaContextValue>(
    () => ({
      theme,
      toggleTheme,
      activeTab,
      setActiveTab,
      practicePreset,
      launchPractice,
      questions,
      isLoadingQuestions,
      profile,
      diagnostics,
      achievementStates,
      rankInfo,
      toasts,
      dismissToast,
      recordAnswer,
      toggleFlag,
      updatePersonalNote,
      setLastQuestion,
      setExamDate,
      recordExamAttempt,
      replaceProfile,
      resetAllProgress,
    }),
    [
      theme,
      toggleTheme,
      activeTab,
      setActiveTab,
      practicePreset,
      launchPractice,
      questions,
      isLoadingQuestions,
      profile,
      diagnostics,
      achievementStates,
      rankInfo,
      toasts,
      dismissToast,
      recordAnswer,
      toggleFlag,
      updatePersonalNote,
      setLastQuestion,
      setExamDate,
      recordExamAttempt,
      replaceProfile,
      resetAllProgress,
    ]
  );

  return <ArenaContext.Provider value={value}>{children}</ArenaContext.Provider>;
}

export function useArena(): ArenaContextValue {
  const ctx = useContext(ArenaContext);
  if (!ctx) throw new Error('useArena must be used inside ArenaProvider');
  return ctx;
}
