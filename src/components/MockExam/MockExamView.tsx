import {
  AlertCircle,
  Check,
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

  const startExam = (overrideCount?: number, overrideMinutes?: number) => {
    const targetCount = overrideCount ?? questionCount;
    const targetMinutes = overrideMinutes ?? durationMin;
    if (overrideCount) setQuestionCount(overrideCount);
    if (overrideMinutes) setDurationMin(overrideMinutes);

    let pool = [...scopedPool];
    if (sourceMode === 'weak-unseen') {
      const priority = pool.filter((q) => {
        const p = profile.questionProgress[q.id];
        return !p || p.attempts === 0 || isWeakQuestion(p);
      });
      if (priority.length >= Math.min(10, targetCount)) {
        pool = priority;
      }
    }

    let chosen: Question[] = [];
    if (chapterScope === 'ALL' && sourceMode === 'balanced-all') {
      const byChapter = new Map<string, Question[]>();
      for (const q of pool) {
        const arr = byChapter.get(q.chapter) ?? [];
        arr.push(q);
        byChapter.set(q.chapter, arr);
      }
      const targetTotal = Math.min(targetCount, pool.length);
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
      chosen = shuffleArray(pool).slice(0, Math.min(targetCount, pool.length));
    }

    setExamQuestions(chosen);
    setExamOptionSeed(Date.now());
    setAnswers({});
    setCurrentIdx(0);
    setSecondsLeft(targetMinutes * 60);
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
      <div className="space-y-12 pt-2">
        {/* Notion Pricing Hero (sub_pricing_top.png) */}
        <section className="max-w-3xl space-y-4">
          <h1 className="text-4xl leading-[1.06] font-semibold tracking-[-0.035em] text-[var(--text-primary)] sm:text-[52px]">
            Một phòng thi chuẩn để kiểm chứng năng lực.
          </h1>
          <p className="text-sm text-[var(--text-secondary)] sm:text-base">
            Không hiện đáp án giữa chừng. Tự động đảo vị trí A–D chống học vẹt và chấm điểm hệ 10 kèm phân tích điểm yếu theo chương.
          </p>
        </section>

        {/* Top Segmented Timer Toggle Bar (sub_pricing_top.png billing toggle pattern) */}
        <section className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex rounded-full bg-[var(--bg-callout)] p-1">
                <button
                  type="button"
                  onClick={() => setStrictTimer(true)}
                  className={`rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
                    strictTimer
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xs'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  Bấm giờ chuẩn
                </button>
                <button
                  type="button"
                  onClick={() => setStrictTimer(false)}
                  className={`rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
                    !strictTimer
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xs'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  Luyện tự do
                </button>
              </div>
              <span className="text-xs text-[var(--text-muted)]">
                {strictTimer
                  ? 'Tự động nộp bài khi hết đồng hồ đếm ngược'
                  : 'Không giới hạn thời gian — phù hợp luyện tốc độ đọc'}
              </span>
            </div>

            <span className="tabular-nums font-mono text-xs text-[var(--text-muted)]">
              Nguồn hiện có: {scopedPool.length} câu
            </span>
          </div>

          {/* 2 Side-by-Side Notion Pricing Containers */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Left White Container: Quick & Mid Tiers */}
            <div className="flex flex-col justify-between rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8">
              <div>
                <h2 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
                  Ôn nhanh &amp; củng cố tốc độ.
                </h2>

                <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2">
                  {/* Tier 1: 15q */}
                  <div className="flex flex-col justify-between space-y-5">
                    <div>
                      <p className="text-sm font-semibold text-[var(--text-primary)]">
                        Khởi động nhanh
                      </p>
                      <div className="mt-2 flex items-baseline gap-1.5">
                        <span className="tabular-nums text-3xl font-bold text-[var(--text-primary)]">
                          15 câu
                        </span>
                        <span className="text-xs text-[var(--text-muted)]">
                          {strictTimer ? '/ 15 phút' : '/ tự do'}
                        </span>
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                        Kiểm tra phản xạ nhanh trước giờ học hoặc trước khi ngủ.
                      </p>

                      <ul className="mt-4 space-y-2 text-xs text-[var(--text-secondary)]">
                        <li className="flex items-center gap-2">
                          <Check className="h-3.5 w-3.5 shrink-0 text-[var(--semantic-pass)]" />
                          <span>Đảo thứ tự A–D tự động</span>
                        </li>
                        <li className="flex items-center gap-2">
                          <Check className="h-3.5 w-3.5 shrink-0 text-[var(--semantic-pass)]" />
                          <span>Chấm hệ 10 &amp; chữa câu sai</span>
                        </li>
                      </ul>
                    </div>

                    <button
                      type="button"
                      disabled={scopedPool.length === 0}
                      onClick={() => startExam(15, 15)}
                      className="notion-pill-secondary pressable w-full py-2.5 text-xs disabled:opacity-45"
                    >
                      Làm đề 15 câu
                    </button>
                  </div>

                  {/* Tier 2: 30q */}
                  <div className="flex flex-col justify-between space-y-5 border-t border-[var(--border-subtle)] pt-5 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-6">
                    <div>
                      <p className="text-sm font-semibold text-[var(--text-primary)]">
                        Luyện chuyên sâu
                      </p>
                      <div className="mt-2 flex items-baseline gap-1.5">
                        <span className="tabular-nums text-3xl font-bold text-[var(--text-primary)]">
                          30 câu
                        </span>
                        <span className="text-xs text-[var(--text-muted)]">
                          {strictTimer ? '/ 35 phút' : '/ tự do'}
                        </span>
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                        Tăng sức bền đọc code dài và luyện nhịp 60 giây mỗi câu.
                      </p>

                      <ul className="mt-4 space-y-2 text-xs text-[var(--text-secondary)]">
                        <li className="flex items-center gap-2">
                          <Check className="h-3.5 w-3.5 shrink-0 text-[var(--semantic-pass)]" />
                          <span>Rà đều các bẫy hay nhầm</span>
                        </li>
                        <li className="flex items-center gap-2">
                          <Check className="h-3.5 w-3.5 shrink-0 text-[var(--semantic-pass)]" />
                          <span>Thống kê chính xác từng chương</span>
                        </li>
                      </ul>
                    </div>

                    <button
                      type="button"
                      disabled={scopedPool.length === 0}
                      onClick={() => startExam(30, 35)}
                      className="notion-pill-secondary pressable w-full py-2.5 text-xs disabled:opacity-45"
                    >
                      Làm đề 30 câu
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Featured Warm-Stone Container: Real 45q Exam + Scope Controls */}
            <div className="flex flex-col justify-between space-y-6 rounded-[24px] bg-[var(--bg-callout)] p-6 sm:p-8">
              <div className="space-y-4">
                <h2 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
                  Mô phỏng phòng thi thật.
                </h2>

                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-[var(--text-primary)]">
                      Đề thật cuối kỳ
                    </span>
                    <span className="rounded-full bg-[var(--accent-primary)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--accent-on-primary)]">
                      Được đề xuất
                    </span>
                  </div>

                  <div className="mt-2 flex items-baseline gap-1.5">
                    <span className="tabular-nums text-3xl font-bold text-[var(--text-primary)]">
                      45 câu
                    </span>
                    <span className="text-xs text-[var(--text-muted)]">
                      {strictTimer ? '/ 60 phút' : '/ không giới hạn'}
                    </span>
                  </div>
                </div>

                <ul className="grid grid-cols-1 gap-2 text-xs text-[var(--text-secondary)] sm:grid-cols-2">
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 shrink-0 text-[var(--semantic-pass)]" />
                    <span>Phân bổ tỷ lệ chuẩn C1–C6</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 shrink-0 text-[var(--semantic-pass)]" />
                    <span>Đảo đáp án A–D mọi câu</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 shrink-0 text-[var(--semantic-pass)]" />
                    <span>Mở khóa huy hiệu Đề thật 8.0+</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 shrink-0 text-[var(--semantic-pass)]" />
                    <span>Chữa chi tiết kèm g++17 log</span>
                  </li>
                </ul>
              </div>

              {/* Clean White Config Box inside Featured Panel */}
              <div className="space-y-4 rounded-2xl bg-[var(--bg-surface)] p-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="exam-scope"
                      className="block text-[11.5px] font-medium text-[var(--text-secondary)]"
                    >
                      Phạm vi đề thi
                    </label>
                    <select
                      id="exam-scope"
                      value={chapterScope}
                      onChange={(e) => setChapterScope(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)]"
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
                      className="block text-[11.5px] font-medium text-[var(--text-secondary)]"
                    >
                      Cách bốc câu hỏi
                    </label>
                    <select
                      id="exam-source"
                      value={sourceMode}
                      onChange={(e) => setSourceMode(e.target.value as ExamSource)}
                      className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)]"
                    >
                      <option value="balanced-all">Cân bằng ngẫu nhiên theo chương</option>
                      <option value="weak-unseen">Ưu tiên câu chưa làm &amp; hay sai</option>
                    </select>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={scopedPool.length === 0}
                  onClick={() => startExam(45, 60)}
                  className="notion-pill-primary pressable flex w-full items-center justify-center gap-2 py-2.5 text-sm disabled:opacity-45"
                >
                  <Play className="h-4 w-4" />
                  <span>
                    Bắt đầu làm đề thật ({Math.min(45, scopedPool.length)} câu
                    {strictTimer ? ' · 60 phút' : ''})
                  </span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Recent History */}
        {profile.examHistory.length > 0 && (
          <section className="rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
            <h2 className="mb-4 text-base font-semibold text-[var(--text-primary)]">
              Lịch sử thi thử gần đây
            </h2>
            <div className="divide-y divide-[var(--border-subtle)]">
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
                            ? 'text-[var(--accent-ink)]'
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
                      <span className="text-[var(--accent-ink)]">+{ex.xpEarned} XP</span>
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
      <div className="space-y-6 pt-2">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[var(--bg-callout)] px-4 py-3">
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
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 tabular-nums font-mono text-sm font-semibold ${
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
              className="notion-pill-primary pressable inline-flex items-center gap-1.5 px-4 py-1.5 text-xs"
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
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[var(--tint-blue)] px-5 py-3.5"
          >
            <div className="flex items-center gap-2 text-sm text-[var(--text-primary)]">
              <AlertCircle className="h-4 w-4 shrink-0 text-[var(--accent-ink)]" />
              <span>
                Bạn đã chọn <strong>{answeredCount}/{examQuestions.length}</strong> câu. Nộp bài ngay để chấm điểm?
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmSubmit(false)}
                className="notion-pill-secondary px-3.5 py-1.5 text-xs"
              >
                Làm tiếp
              </button>
              <button
                type="button"
                onClick={submitExam}
                className="notion-pill-primary pressable px-4 py-1.5 text-xs"
              >
                Xác nhận nộp bài
              </button>
            </div>
          </div>
        )}

        <div className="flex flex-wrap gap-1.5">
          {examQuestions.map((q, idx) => {
            const answered = typeof answers[q.id] === 'number';
            const isCurrent = idx === currentIdx;
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => setCurrentIdx(idx)}
                className={`h-7 min-w-8 rounded-lg border px-1.5 tabular-nums font-mono text-xs font-medium transition-colors ${
                  answered
                    ? 'border-[var(--accent-ink)]/40 bg-[var(--tint-blue)] text-[var(--accent-ink)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                } ${isCurrent ? 'ring-2 ring-[var(--accent-ink)]' : ''}`}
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
              <span className="font-mono font-semibold text-[var(--accent-ink)]">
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
                    className={`pressable flex w-full items-center gap-3 rounded-xl border px-3.5 py-3 text-left ${
                      chosen
                        ? 'border-[var(--accent-ink)] bg-[var(--tint-blue)] text-[var(--text-primary)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md font-mono text-xs font-semibold ${
                        chosen
                          ? 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)]'
                          : 'bg-[var(--bg-callout)] text-[var(--text-muted)]'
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
                className="notion-pill-secondary pressable inline-flex items-center gap-1 px-4 py-1.5 text-xs disabled:opacity-35"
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
                className="notion-pill-primary pressable inline-flex items-center gap-1 px-4 py-1.5 text-xs disabled:opacity-35"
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
    <div className="space-y-8 pt-2">
      {lastAttempt && (
        <section className="flex flex-col justify-between gap-6 rounded-[24px] bg-[var(--bg-callout)] p-6 sm:flex-row sm:items-end sm:p-8">
          <div>
            <p className="text-xs font-medium text-[var(--text-secondary)]">
              Kết quả bài thi thử
            </p>
            <div className="mt-1 flex items-baseline gap-3">
              <h1 className="tabular-nums text-4xl font-bold tracking-tight text-[var(--text-primary)]">
                {grade10} / 10
              </h1>
              <span className="tabular-nums font-mono text-sm text-[var(--text-secondary)]">
                ({lastAttempt.correctCount}/{lastAttempt.totalQuestions} câu ·{' '}
                {lastAttempt.scorePercent}%)
              </span>
            </div>
            <p className="mt-1.5 text-xs text-[var(--text-muted)]">
              Thời gian làm bài: <strong className="tabular-nums font-mono text-[var(--text-secondary)]">{formatSeconds(lastAttempt.durationSec)}</strong> · Nhận{' '}
              <strong className="tabular-nums font-mono text-[var(--accent-ink)]">
                +{lastAttempt.xpEarned} XP
              </strong>
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setPhase('setup')}
              className="notion-pill-secondary pressable inline-flex items-center gap-1.5 bg-[var(--bg-surface)] px-4 py-2 text-xs"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Thi đề mới</span>
            </button>
            {lastAttempt.wrongQuestionIds.length > 0 && (
              <button
                type="button"
                onClick={() => launchPractice({ chapterId: 'ALL', filterMode: 'wrong' })}
                className="notion-pill-primary pressable inline-flex items-center gap-1.5 px-4 py-2 text-xs"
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
              className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3"
            >
              <p className="font-mono text-xs font-semibold text-[var(--accent-ink)]">{ch}</p>
              <p className="mt-0.5 tabular-nums font-mono text-sm font-semibold text-[var(--text-primary)]">
                {stat.correct}/{stat.total}
              </p>
            </div>
          ))}
        </section>
      )}

      {/* Review Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
        <h2 className="text-lg font-semibold text-[var(--text-primary)]">
          Chữa bài chi tiết ({reviewQuestions.length} câu)
        </h2>
        <div className="inline-flex rounded-full bg-[var(--bg-callout)] p-1 text-xs">
          <button
            type="button"
            onClick={() => setReviewFilter('wrong')}
            className={`rounded-full px-3 py-1 font-medium ${
              reviewFilter === 'wrong'
                ? 'bg-[var(--bg-surface)] text-[var(--semantic-fail)] shadow-2xs'
                : 'text-[var(--text-secondary)]'
            }`}
          >
            Câu sai ({examQuestions.length - (lastAttempt?.correctCount ?? 0)})
          </button>
          <button
            type="button"
            onClick={() => setReviewFilter('all')}
            className={`rounded-full px-3 py-1 font-medium ${
              reviewFilter === 'all'
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xs'
                : 'text-[var(--text-secondary)]'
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
                <span className="font-mono font-semibold text-[var(--accent-ink)]">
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
