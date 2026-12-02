import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Play,
  RotateCcw,
  Send,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { CHAPTERS_META } from '../../data/chapters';
import { useArena } from '../../context/ArenaContext';
import { OPTION_LETTERS, getOptionOrder } from '../../lib/optionShuffle';
import { isWeakQuestion } from '../../lib/spacedRepetition';
import { TOPIC_LABELS, type ExamAttempt, type Question } from '../../types/quiz';
import { CodeSpecimen } from '../CodeSpecimen/CodeSpecimen';
import { ExplanationPanel } from '../ExplanationPanel/ExplanationPanel';

type ExamPhase = 'setup' | 'active' | 'results';
type ExamSource = 'balanced-all' | 'weak-unseen';

const EXAM_PRESETS = [
  { id: 'real', label: 'Đề thi thật', count: 45, minutes: 60, note: 'Chuẩn đề cuối kỳ · 45 câu / 60 phút' },
  { id: 'mid', label: 'Luyện nhanh 30', count: 30, minutes: 40, note: 'Kiểm tra tốc độ trung bình' },
  { id: 'sprint', label: 'Test nhanh 15', count: 15, minutes: 20, note: 'Ôn gọn trước giờ ngủ' },
];

function formatSeconds(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function MockExamView() {
  const { questions, profile, recordExamAttempt, launchPractice } = useArena();

  const [phase, setPhase] = useState<ExamPhase>('setup');
  const [questionCount, setQuestionCount] = useState<number>(45);
  const [durationMin, setDurationMin] = useState<number>(60);
  const [chapterScope, setChapterScope] = useState<string>('ALL');
  const [sourceMode, setSourceMode] = useState<ExamSource>('balanced-all');
  const [strictTimer, setStrictTimer] = useState<boolean>(true);

  const [examQuestions, setExamQuestions] = useState<Question[]>([]);
  const [examOptionSeed, setExamOptionSeed] = useState<number>(1);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [currentIdx, setCurrentIdx] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [startedAt, setStartedAt] = useState(0);
  const [confirmSubmit, setConfirmSubmit] = useState(false);

  const [lastAttempt, setLastAttempt] = useState<ExamAttempt | null>(null);
  const [reviewFilter, setReviewFilter] = useState<'wrong' | 'all'>('wrong');

  const scopedPool = useMemo(() => {
    return chapterScope === 'ALL'
      ? questions
      : questions.filter((q) => q.chapter === chapterScope);
  }, [chapterScope, questions]);

  const startExam = () => {
    let pool = [...scopedPool];
    if (sourceMode === 'weak-unseen') {
      const priority = pool.filter((q) => {
        const p = profile.questionProgress[q.id];
        return !p || p.attempts === 0 || isWeakQuestion(p);
      });
      if (priority.length >= Math.min(10, questionCount)) {
        pool = priority;
      }
    }

    let chosen: Question[] = [];
    if (chapterScope === 'ALL' && sourceMode === 'balanced-all') {
      // Proportional stratified sampling across C1..C6
      const byChapter = new Map<string, Question[]>();
      for (const q of pool) {
        const arr = byChapter.get(q.chapter) ?? [];
        arr.push(q);
        byChapter.set(q.chapter, arr);
      }
      const targetTotal = Math.min(questionCount, pool.length);
      const pickedIds = new Set<string>();
      for (const [, list] of byChapter) {
        const shuffled = shuffleArray(list);
        const quota = Math.max(1, Math.round((list.length / pool.length) * targetTotal));
        for (const q of shuffled.slice(0, quota)) {
          if (chosen.length < targetTotal) {
            chosen.push(q);
            pickedIds.add(q.id);
          }
        }
      }
      if (chosen.length < targetTotal) {
        for (const q of shuffleArray(pool)) {
          if (!pickedIds.has(q.id) && chosen.length < targetTotal) {
            chosen.push(q);
            pickedIds.add(q.id);
          }
        }
      }
      chosen = shuffleArray(chosen);
    } else {
      chosen = shuffleArray(pool).slice(0, Math.min(questionCount, pool.length));
    }

    setExamQuestions(chosen);
    setExamOptionSeed(Date.now());
    setAnswers({});
    setCurrentIdx(0);
    setSecondsLeft(durationMin * 60);
    setStartedAt(Date.now());
    setConfirmSubmit(false);
    setLastAttempt(null);
    setPhase('active');
  };

  const submitExam = useCallback(() => {
    if (examQuestions.length === 0) return;
    let correctCount = 0;
    const wrongIds: string[] = [];

    for (const q of examQuestions) {
      if (answers[q.id] === q.correctIndex) {
        correctCount += 1;
      } else {
        wrongIds.push(q.id);
      }
    }

    const durationSec = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
    const scorePercent = Math.round((correctCount / examQuestions.length) * 100);
    const scopeLabel = chapterScope === 'ALL' ? 'Tổng hợp C1–C6' : chapterScope;

    const { savedAttempt } = recordExamAttempt({
      totalQuestions: examQuestions.length,
      correctCount,
      durationSec,
      timeLimitSec: strictTimer ? durationMin * 60 : 0,
      scorePercent,
      chapterFilter: `${scopeLabel} · ${examQuestions.length} câu`,
      wrongQuestionIds: wrongIds,
      answersMap: answers,
      questionList: examQuestions,
    });

    setLastAttempt(savedAttempt);
    setReviewFilter(wrongIds.length > 0 ? 'wrong' : 'all');
    setPhase('results');
  }, [
    answers,
    chapterScope,
    durationMin,
    examQuestions,
    recordExamAttempt,
    startedAt,
    strictTimer,
  ]);

  useEffect(() => {
    if (phase !== 'active' || !strictTimer) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase, strictTimer]);

  useEffect(() => {
    if (phase === 'active' && strictTimer && secondsLeft === 0 && examQuestions.length > 0) {
      submitExam();
    }
  }, [examQuestions.length, phase, secondsLeft, strictTimer, submitExam]);

  const answeredCount = Object.keys(answers).length;
  const activeQuestion = examQuestions[currentIdx] ?? null;

  const activeOptionOrder = useMemo(
    () =>
      activeQuestion
        ? getOptionOrder(activeQuestion.id, activeQuestion.options, examOptionSeed, true)
        : [],
    [activeQuestion, examOptionSeed]
  );

  const reviewQuestions = useMemo(() => {
    if (reviewFilter === 'all') return examQuestions;
    return examQuestions.filter((q) => answers[q.id] !== q.correctIndex);
  }, [answers, examQuestions, reviewFilter]);

  const chapterBreakdown = useMemo(() => {
    if (phase !== 'results') return [];
    const map = new Map<string, { total: number; correct: number }>();
    for (const q of examQuestions) {
      const cur = map.get(q.chapter) ?? { total: 0, correct: 0 };
      cur.total += 1;
      if (answers[q.id] === q.correctIndex) cur.correct += 1;
      map.set(q.chapter, cur);
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [answers, examQuestions, phase]);

  if (phase === 'setup') {
    return (
      <div className="mx-auto max-w-4xl space-y-10">
        <section className="border-b border-[var(--border-subtle)] pb-8">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
                Thi thử cuối kỳ
              </h1>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">
                Không hiện đáp án giữa chừng. Đáp án A–D tự động đảo vị trí để tránh học vẹt chữ cái, chấm điểm hệ 10 sau khi nộp bài.
              </p>
            </div>
            <span className="tabular-nums font-mono text-xs text-[var(--text-muted)]">
              Nguồn hiện có: {scopedPool.length} câu
            </span>
          </div>

          {/* Preset selector */}
          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {EXAM_PRESETS.map((preset) => {
              const selected =
                questionCount === preset.count && durationMin === preset.minutes;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setQuestionCount(preset.count);
                    setDurationMin(preset.minutes);
                  }}
                  className={`pressable rounded-lg border p-4 text-left ${
                    selected
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <p className="text-sm font-semibold text-[var(--text-primary)]">
                    {preset.label}
                  </p>
                  <p className="mt-1 tabular-nums font-mono text-xs font-medium text-[var(--accent-primary)]">
                    {preset.count} câu · {preset.minutes} phút
                  </p>
                  <p className="mt-1 text-xs text-[var(--text-muted)]">{preset.note}</p>
                </button>
              );
            })}
          </div>

          {/* Scope & options */}
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="exam-scope"
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                Phạm vi đề thi
              </label>
              <select
                id="exam-scope"
                value={chapterScope}
                onChange={(e) => setChapterScope(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)]"
              >
                <option value="ALL">Tổng hợp toàn bộ (C1–C6)</option>
                {CHAPTERS_META.map((ch) => (
                  <option key={ch.id} value={ch.id}>
                    Chỉ {ch.id}: {ch.title.replace(/^Chương \d+( & Đề tổng hợp)?:\s*/i, '')}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="exam-source"
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                Cách bốc câu hỏi
              </label>
              <select
                id="exam-source"
                value={sourceMode}
                onChange={(e) => setSourceMode(e.target.value as ExamSource)}
                className="mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)]"
              >
                <option value="balanced-all">Cân bằng ngẫu nhiên theo chương</option>
                <option value="weak-unseen">Ưu tiên câu chưa làm &amp; hay sai</option>
              </select>
            </div>

            <div>
              <span className="block text-xs font-medium text-[var(--text-secondary)]">
                Đồng hồ đếm ngược
              </span>
              <button
                type="button"
                onClick={() => setStrictTimer((v) => !v)}
                className={`pressable mt-1.5 w-full rounded-lg border px-3 py-2 text-left text-xs font-medium ${
                  strictTimer
                    ? 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                    : 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                }`}
              >
                {strictTimer
                  ? `Bấm giờ chuẩn (${durationMin} phút — tự nộp khi hết)`
                  : 'Không giới hạn giờ (tự do)'}
              </button>
            </div>
          </div>

          <div className="mt-6 flex justify-end">
            <button
              type="button"
              disabled={scopedPool.length === 0}
              onClick={startExam}
              className="pressable inline-flex items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-on-primary)] hover:opacity-92 disabled:opacity-45"
            >
              <Play className="h-4 w-4" />
              <span>
                Bắt đầu làm đề ({Math.min(questionCount, scopedPool.length)} câu
                {strictTimer ? ` · ${durationMin} phút` : ''})
              </span>
            </button>
          </div>
        </section>

        {/* Recent History */}
        {profile.examHistory.length > 0 && (
          <section>
            <h2 className="mb-3 text-base font-semibold text-[var(--text-primary)]">
              Lịch sử thi thử gần đây
            </h2>
            <div className="divide-y divide-[var(--border-subtle)] border-t border-b border-[var(--border-subtle)]">
              {profile.examHistory.slice(0, 8).map((ex) => {
                const grade10 = ((ex.correctCount / Math.max(1, ex.totalQuestions)) * 10).toFixed(1);
                return (
                  <div
                    key={ex.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`tabular-nums font-mono font-semibold ${
                          ex.scorePercent >= 80
                            ? 'text-[var(--semantic-pass)]'
                            : ex.scorePercent >= 50
                            ? 'text-[var(--accent-primary)]'
                            : 'text-[var(--semantic-fail)]'
                        }`}
                      >
                        {grade10}/10
                      </span>
                      <span className="text-[var(--text-primary)]">
                        {ex.correctCount}/{ex.totalQuestions} đúng ({ex.scorePercent}%) ·{' '}
                        {ex.chapterFilter}
                      </span>
                    </div>
                    <div className="flex items-center gap-4 tabular-nums font-mono text-[var(--text-muted)]">
                      <span>{formatSeconds(ex.durationSec)}</span>
                      <span className="text-[var(--accent-primary)]">+{ex.xpEarned} XP</span>
                      <span>{new Date(ex.timestamp).toLocaleDateString('vi-VN')}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>
    );
  }

  if (phase === 'active' && activeQuestion) {
    const timeDanger = strictTimer && secondsLeft <= 180;
    return (
      <div className="mx-auto max-w-6xl space-y-5">
        {/* Top bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3.5">
          <div className="flex items-center gap-4 text-sm">
            <span className="tabular-nums font-mono font-semibold text-[var(--text-primary)]">
              Câu {currentIdx + 1}/{examQuestions.length}
            </span>
            <span className="tabular-nums text-xs text-[var(--text-secondary)]">
              Đã chọn {answeredCount}/{examQuestions.length}
            </span>
          </div>

          <div className="flex items-center gap-3">
            {strictTimer && (
              <span
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 tabular-nums font-mono text-sm font-semibold ${
                  timeDanger
                    ? 'bg-[var(--semantic-fail-soft)] text-[var(--semantic-fail)]'
                    : 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
                }`}
              >
                <Clock className="h-3.5 w-3.5" />
                {formatSeconds(secondsLeft)}
              </span>
            )}

            <button
              type="button"
              onClick={() => setConfirmSubmit(true)}
              className="pressable inline-flex items-center gap-1.5 rounded-md bg-[var(--accent-primary)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-on-primary)]"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Nộp bài</span>
            </button>
          </div>
        </div>

        {confirmSubmit && (
          <div
            role="alertdialog"
            aria-label="Xác nhận nộp bài"
            className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--accent-primary)]/40 bg-[var(--accent-primary-soft)] px-4 py-3"
          >
            <div className="flex items-center gap-2 text-sm text-[var(--text-primary)]">
              <AlertCircle className="h-4 w-4 shrink-0 text-[var(--accent-primary)]" />
              <span>
                Bạn đã chọn <strong>{answeredCount}/{examQuestions.length}</strong> câu. Nộp bài ngay để chấm điểm?
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmSubmit(false)}
                className="rounded-md px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                Làm tiếp
              </button>
              <button
                type="button"
                onClick={submitExam}
                className="pressable rounded-md bg-[var(--accent-primary)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-on-primary)]"
              >
                Xác nhận nộp bài
              </button>
            </div>
          </div>
        )}

        {/* Question palette */}
        <div className="flex flex-wrap gap-1.5">
          {examQuestions.map((q, idx) => {
            const answered = typeof answers[q.id] === 'number';
            const isCurrent = idx === currentIdx;
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => setCurrentIdx(idx)}
                className={`h-7 min-w-8 rounded border px-1.5 tabular-nums font-mono text-xs font-medium transition-colors ${
                  answered
                    ? 'border-[var(--accent-primary)]/50 bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                } ${isCurrent ? 'ring-2 ring-[var(--accent-primary)]' : ''}`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>

        <div
          className={
            activeQuestion.code
              ? 'grid grid-cols-1 items-start gap-8 lg:grid-cols-12'
              : 'mx-auto max-w-3xl'
          }
        >
          {activeQuestion.code && (
            <div className="lg:col-span-7">
              <CodeSpecimen
                code={activeQuestion.code}
                filename={`exam_q${String(currentIdx + 1).padStart(2, '0')}.cpp`}
                revealHighlights={false}
              />
            </div>
          )}

          <div className={activeQuestion.code ? 'lg:col-span-5' : ''}>
            <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
              <span className="font-mono font-semibold text-[var(--accent-primary)]">
                {activeQuestion.id.toUpperCase()}
              </span>
              <span>{TOPIC_LABELS[activeQuestion.topics[0]]}</span>
            </div>
            <h2 className="mt-2.5 text-[17px] leading-snug font-semibold text-[var(--text-primary)]">
              {activeQuestion.prompt}
            </h2>

            <div className="mt-4 space-y-2">
              {activeOptionOrder.map((originalIdx, displayIdx) => {
                const opt = activeQuestion.options[originalIdx];
                const chosen = answers[activeQuestion.id] === originalIdx;
                return (
                  <button
                    key={originalIdx}
                    type="button"
                    onClick={() =>
                      setAnswers((prev) => ({ ...prev, [activeQuestion.id]: originalIdx }))
                    }
                    className={`pressable flex w-full items-center gap-3 rounded-lg border px-3.5 py-3 text-left ${
                      chosen
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--text-primary)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded font-mono text-xs font-semibold ${
                        chosen
                          ? 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)]'
                          : 'bg-[var(--bg-elevated)] text-[var(--text-muted)]'
                      }`}
                    >
                      {OPTION_LETTERS[displayIdx] ?? displayIdx + 1}
                    </span>
                    <span className="font-mono text-sm break-words">{opt}</span>
                  </button>
                );
              })}
            </div>

            <div className="mt-5 flex items-center justify-between">
              <button
                type="button"
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                className="pressable inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] disabled:opacity-35"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <span>Trước</span>
              </button>
              <button
                type="button"
                disabled={currentIdx >= examQuestions.length - 1}
                onClick={() =>
                  setCurrentIdx((i) => Math.min(examQuestions.length - 1, i + 1))
                }
                className="pressable inline-flex items-center gap-1 rounded-md bg-[var(--accent-primary)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-on-primary)] disabled:opacity-35"
              >
                <span>Câu tiếp</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const grade10 = lastAttempt
    ? ((lastAttempt.correctCount / Math.max(1, lastAttempt.totalQuestions)) * 10).toFixed(1)
    : '0.0';

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      {lastAttempt && (
        <section className="flex flex-col justify-between gap-6 border-b border-[var(--border-subtle)] pb-8 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-medium text-[var(--text-secondary)]">
              Kết quả bài thi thử
            </p>
            <div className="mt-1 flex items-baseline gap-3">
              <h1 className="tabular-nums text-3xl font-bold text-[var(--text-primary)]">
                {grade10} / 10
              </h1>
              <span className="tabular-nums font-mono text-sm text-[var(--text-secondary)]">
                ({lastAttempt.correctCount}/{lastAttempt.totalQuestions} câu ·{' '}
                {lastAttempt.scorePercent}%)
              </span>
            </div>
            <p className="mt-1.5 text-xs text-[var(--text-muted)]">
              Thời gian làm bài: <strong className="tabular-nums font-mono text-[var(--text-secondary)]">{formatSeconds(lastAttempt.durationSec)}</strong> · Nhận{' '}
              <strong className="tabular-nums font-mono text-[var(--accent-primary)]">
                +{lastAttempt.xpEarned} XP
              </strong>
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setPhase('setup')}
              className="pressable inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--border-strong)]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Thi đề mới</span>
            </button>
            {lastAttempt.wrongQuestionIds.length > 0 && (
              <button
                type="button"
                onClick={() => launchPractice({ chapterId: 'ALL', filterMode: 'wrong' })}
                className="pressable inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-semibold text-[var(--accent-on-primary)]"
              >
                <span>Luyện lại câu sai</span>
              </button>
            )}
          </div>
        </section>
      )}

      {chapterBreakdown.length > 1 && (
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {chapterBreakdown.map(([ch, stat]) => (
            <div
              key={ch}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2.5"
            >
              <p className="font-mono text-xs font-semibold text-[var(--accent-primary)]">{ch}</p>
              <p className="mt-0.5 tabular-nums font-mono text-sm font-semibold text-[var(--text-primary)]">
                {stat.correct}/{stat.total}
              </p>
            </div>
          ))}
        </section>
      )}

      {/* Review Filter */}
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
        <h2 className="text-base font-semibold text-[var(--text-primary)]">
          Chữa bài chi tiết ({reviewQuestions.length} câu)
        </h2>
        <div className="flex gap-4 text-xs">
          <button
            type="button"
            onClick={() => setReviewFilter('wrong')}
            className={`border-b-2 pb-1 font-medium ${
              reviewFilter === 'wrong'
                ? 'border-[var(--semantic-fail)] text-[var(--text-primary)]'
                : 'border-transparent text-[var(--text-secondary)]'
            }`}
          >
            Câu sai ({examQuestions.length - (lastAttempt?.correctCount ?? 0)})
          </button>
          <button
            type="button"
            onClick={() => setReviewFilter('all')}
            className={`border-b-2 pb-1 font-medium ${
              reviewFilter === 'all'
                ? 'border-[var(--accent-primary)] text-[var(--text-primary)]'
                : 'border-transparent text-[var(--text-secondary)]'
            }`}
          >
            Tất cả ({examQuestions.length})
          </button>
        </div>
      </div>

      <div className="space-y-10">
        {reviewQuestions.map((q) => {
          const userAns = answers[q.id];
          const ok = userAns === q.correctIndex;
          const order = getOptionOrder(q.id, q.options, examOptionSeed, true);
          const userDisplayIdx = typeof userAns === 'number' ? order.indexOf(userAns) : -1;
          const correctDisplayIdx = order.indexOf(q.correctIndex);
          const shortOpt = (txt: string) => (txt.length > 48 ? `${txt.slice(0, 45)}...` : txt);
          const userLabel =
            userDisplayIdx >= 0
              ? `${OPTION_LETTERS[userDisplayIdx] ?? userDisplayIdx + 1} ("${shortOpt(q.options[userAns])}")`
              : '';
          const correctLabel = `${OPTION_LETTERS[correctDisplayIdx] ?? correctDisplayIdx + 1} ("${shortOpt(q.options[q.correctIndex])}")`;

          return (
            <article
              key={q.id}
              className="border-b border-[var(--border-subtle)] pb-8 last:border-b-0"
            >
              <div className="mb-3 flex flex-wrap items-center gap-3 text-xs">
                <span className="font-mono font-semibold text-[var(--accent-primary)]">
                  {q.id.toUpperCase()}
                </span>
                {ok ? (
                  <span className="inline-flex items-center gap-1 font-semibold text-[var(--semantic-pass)]">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Chọn đúng {userLabel}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 font-semibold text-[var(--semantic-fail)]">
                    <XCircle className="h-3.5 w-3.5" />
                    {userLabel
                      ? `Chọn ${userLabel} · Đáp án đúng: ${correctLabel}`
                      : `Bỏ trống · Đáp án đúng: ${correctLabel}`}
                  </span>
                )}
              </div>

              <p className="mb-4 text-base font-semibold text-[var(--text-primary)]">{q.prompt}</p>

              {q.code && (
                <div className="mb-4">
                  <CodeSpecimen
                    code={q.code}
                    filename={`${q.id.replace('-', '_')}.cpp`}
                    highlightLines={q.highlightLines}
                    revealHighlights={true}
                    compilerCheck={q.compilerCheck}
                  />
                </div>
              )}

              <ExplanationPanel question={q} isCorrect={ok} />
            </article>
          );
        })}
      </div>
    </div>
  );
}
