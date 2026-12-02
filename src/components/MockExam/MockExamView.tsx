import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Play,
  RotateCcw,
  Send,
  Trophy,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useArena } from '../../context/ArenaContext';
import { isWeakQuestion } from '../../lib/spacedRepetition';
import { TOPIC_LABELS, type ExamAttempt, type Question } from '../../types/quiz';
import { CodeSpecimen } from '../CodeSpecimen/CodeSpecimen';
import { ExplanationPanel } from '../ExplanationPanel/ExplanationPanel';

type ExamPhase = 'setup' | 'active' | 'results';
type ExamSource = 'random-all' | 'weak-unseen';

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];

function formatSeconds(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function MockExamView() {
  const { questions, profile, recordExamAttempt, launchPractice } = useArena();

  const [phase, setPhase] = useState<ExamPhase>('setup');
  const [questionCount, setQuestionCount] = useState<number>(20);
  const [durationMin, setDurationMin] = useState<number>(25);
  const [sourceMode, setSourceMode] = useState<ExamSource>('random-all');
  const [strictTimer, setStrictTimer] = useState<boolean>(true);

  const [examQuestions, setExamQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [currentIdx, setCurrentIdx] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [startedAt, setStartedAt] = useState(0);
  const [confirmSubmit, setConfirmSubmit] = useState(false);

  const [lastAttempt, setLastAttempt] = useState<ExamAttempt | null>(null);
  const [reviewFilter, setReviewFilter] = useState<'wrong' | 'all'>('wrong');

  const startExam = () => {
    let pool = [...questions];
    if (sourceMode === 'weak-unseen') {
      const priority = pool.filter((q) => {
        const p = profile.questionProgress[q.id];
        return !p || p.attempts === 0 || isWeakQuestion(p);
      });
      if (priority.length >= Math.min(10, questionCount)) {
        pool = priority;
      }
    }

    // Fisher-Yates shuffle
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }

    const chosen = pool.slice(0, Math.min(questionCount, pool.length));
    setExamQuestions(chosen);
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

    const { savedAttempt } = recordExamAttempt({
      totalQuestions: examQuestions.length,
      correctCount,
      durationSec,
      timeLimitSec: strictTimer ? durationMin * 60 : 0,
      scorePercent,
      chapterFilter: sourceMode === 'weak-unseen' ? 'C1 (Yếu & Mới)' : 'C1 (Tổng hợp)',
      wrongQuestionIds: wrongIds,
      answersMap: answers,
      questionList: examQuestions,
    });

    setLastAttempt(savedAttempt);
    setReviewFilter(wrongIds.length > 0 ? 'wrong' : 'all');
    setPhase('results');
  }, [answers, durationMin, examQuestions, recordExamAttempt, sourceMode, startedAt, strictTimer]);

  // Countdown interval during active exam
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

  // Auto-submit when strict timer hits 0
  useEffect(() => {
    if (phase === 'active' && strictTimer && secondsLeft === 0 && examQuestions.length > 0) {
      submitExam();
    }
  }, [examQuestions.length, phase, secondsLeft, strictTimer, submitExam]);

  const answeredCount = Object.keys(answers).length;
  const activeQuestion = examQuestions[currentIdx] ?? null;

  const reviewQuestions = useMemo(() => {
    if (reviewFilter === 'all') return examQuestions;
    return examQuestions.filter((q) => answers[q.id] !== q.correctIndex);
  }, [answers, examQuestions, reviewFilter]);

  if (phase === 'setup') {
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 className="text-lg font-semibold text-[var(--text-primary)]">
                Phòng thi thử C++ OOP
              </h1>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">
                Mô phỏng áp lực phòng thi thật: không hiện đáp án giữa chừng, chấm điểm và phân tích lỗ hổng sau khi nộp bài.
              </p>
            </div>
            <span className="shrink-0 rounded bg-[var(--accent-primary-soft)] px-2.5 py-1 font-mono text-xs font-semibold text-[var(--accent-primary)]">
              Ngân hàng C1 ({questions.length} câu)
            </span>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
            {/* Question count */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[var(--text-secondary)]">
                Số lượng câu hỏi
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[15, 30, 45].map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => {
                      setQuestionCount(cnt);
                      setDurationMin(cnt === 15 ? 18 : cnt === 30 ? 35 : 50);
                    }}
                    className={`rounded-md border py-2 font-mono text-sm font-semibold transition-colors ${
                      questionCount === cnt
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {cnt} câu
                  </button>
                ))}
              </div>
            </div>

            {/* Timer toggle & duration */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[var(--text-secondary)]">
                Thời gian làm bài
              </label>
              <div className="flex items-center gap-2">
                {[18, 35, 50].map((m) => (
                  <button
                    key={m}
                    type="button"
                    disabled={!strictTimer}
                    onClick={() => setDurationMin(m)}
                    className={`flex-1 rounded-md border py-2 font-mono text-sm font-semibold transition-colors disabled:opacity-40 ${
                      durationMin === m && strictTimer
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {m}p
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setStrictTimer((v) => !v)}
                  className={`rounded-md border px-3 py-2 text-xs font-medium ${
                    !strictTimer
                      ? 'border-[var(--accent-gold)] bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                  }`}
                >
                  {strictTimer ? 'Có giờ' : 'Tự do'}
                </button>
              </div>
            </div>
          </div>

          {/* Source pool */}
          <div className="mt-5 space-y-2">
            <label className="block text-xs font-semibold text-[var(--text-secondary)]">
              Nguồn chọn đề
            </label>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setSourceMode('random-all')}
                className={`rounded-md border p-3.5 text-left transition-colors ${
                  sourceMode === 'random-all'
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]'
                }`}
              >
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  Trộn ngẫu nhiên toàn bộ Chương 1
                </p>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  Phân bố tự nhiên đủ các dạng output, lỗi biên dịch và lý thuyết.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setSourceMode('weak-unseen')}
                className={`rounded-md border p-3.5 text-left transition-colors ${
                  sourceMode === 'weak-unseen'
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]'
                }`}
              >
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  Ưu tiên câu chưa làm & từng sai
                </p>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  Tập trung vào phần bạn chưa vững để tăng hiệu suất ôn thi.
                </p>
              </button>
            </div>
          </div>

          <div className="mt-6 flex justify-end">
            <button
              type="button"
              disabled={questions.length === 0}
              onClick={startExam}
              className="inline-flex items-center gap-2 rounded-md bg-[var(--accent-primary)] px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              <Play className="h-4 w-4" />
              <span>Bắt đầu làm bài thi thử</span>
            </button>
          </div>
        </div>

        {/* Recent Mock Exam History */}
        {profile.examHistory.length > 0 && (
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Lịch sử thi thử gần đây
            </h2>
            <div className="mt-3 divide-y divide-[var(--border-subtle)]">
              {profile.examHistory.slice(0, 6).map((ex) => (
                <div
                  key={ex.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`font-mono font-semibold ${
                        ex.scorePercent >= 80
                          ? 'text-[var(--semantic-pass)]'
                          : ex.scorePercent >= 50
                          ? 'text-[var(--accent-gold)]'
                          : 'text-[var(--semantic-fail)]'
                      }`}
                    >
                      {ex.scorePercent}%
                    </span>
                    <span className="text-[var(--text-primary)]">
                      {ex.correctCount}/{ex.totalQuestions} câu đúng · {ex.chapterFilter}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 font-mono text-[var(--text-muted)]">
                    <span>{formatSeconds(ex.durationSec)}</span>
                    <span className="text-[var(--accent-gold)]">+{ex.xpEarned} XP</span>
                    <span>
                      {new Date(ex.timestamp).toLocaleDateString('vi-VN')}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  if (phase === 'active' && activeQuestion) {
    const timeDanger = strictTimer && secondsLeft <= 120;
    return (
      <div className="space-y-4">
        {/* Top exam bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3">
          <div className="flex items-center gap-3">
            <span className="font-mono text-sm font-semibold text-[var(--text-primary)]">
              Câu {currentIdx + 1}/{examQuestions.length}
            </span>
            <span className="text-xs text-[var(--text-secondary)]">
              Đã chọn {answeredCount}/{examQuestions.length}
            </span>
          </div>

          <div className="flex items-center gap-3">
            {strictTimer && (
              <span
                className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-sm font-semibold ${
                  timeDanger
                    ? 'border-[var(--semantic-fail)] bg-[var(--semantic-fail-soft)] text-[var(--semantic-fail)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                }`}
              >
                <Clock className="h-3.5 w-3.5" />
                {formatSeconds(secondsLeft)}
              </span>
            )}

            <button
              type="button"
              onClick={() => setConfirmSubmit(true)}
              className="inline-flex items-center gap-1.5 rounded-md bg-[var(--semantic-pass)] px-3.5 py-1.5 text-xs font-semibold text-white transition-opacity hover:opacity-90"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Nộp bài</span>
            </button>
          </div>
        </div>

        {/* Confirm submit modal strip */}
        {confirmSubmit && (
          <div
            role="alertdialog"
            aria-label="Xác nhận nộp bài"
            className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--accent-gold)]/60 bg-[var(--accent-gold-soft)] px-4 py-3"
          >
            <div className="flex items-center gap-2 text-sm text-[var(--text-primary)]">
              <AlertCircle className="h-4 w-4 shrink-0 text-[var(--accent-gold)]" />
              <span>
                Bạn đã trả lời <strong>{answeredCount}/{examQuestions.length}</strong> câu. Nộp bài ngay để chấm điểm?
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmSubmit(false)}
                className="rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)]"
              >
                Làm tiếp
              </button>
              <button
                type="button"
                onClick={submitExam}
                className="rounded bg-[var(--semantic-pass)] px-3.5 py-1.5 text-xs font-semibold text-white"
              >
                Xác nhận nộp bài
              </button>
            </div>
          </div>
        )}

        {/* Question palette */}
        <div className="flex flex-wrap gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
          {examQuestions.map((q, idx) => {
            const answered = typeof answers[q.id] === 'number';
            const isCurrent = idx === currentIdx;
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => setCurrentIdx(idx)}
                className={`h-7 min-w-8 rounded border px-1.5 font-mono text-xs font-medium transition-colors ${
                  answered
                    ? 'border-[var(--accent-primary)]/50 bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                } ${isCurrent ? 'ring-2 ring-[var(--accent-gold)]' : ''}`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>

        {/* Active exam question workbench */}
        <div
          className={
            activeQuestion.code
              ? 'grid grid-cols-1 gap-5 lg:grid-cols-12'
              : 'mx-auto max-w-3xl space-y-5'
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
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
              <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                <span className="font-mono">{activeQuestion.id.toUpperCase()}</span>
                <span>{TOPIC_LABELS[activeQuestion.topics[0]]}</span>
              </div>
              <h2 className="mt-2.5 text-base font-semibold text-[var(--text-primary)]">
                {activeQuestion.prompt}
              </h2>

              <div className="mt-4 space-y-2">
                {activeQuestion.options.map((opt, idx) => {
                  const chosen = answers[activeQuestion.id] === idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() =>
                        setAnswers((prev) => ({ ...prev, [activeQuestion.id]: idx }))
                      }
                      className={`flex w-full items-center gap-3 rounded-md border px-3.5 py-2.5 text-left transition-colors ${
                        chosen
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--text-primary)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded border font-mono text-xs font-semibold ${
                          chosen
                            ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                            : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                        }`}
                      >
                        {OPTION_LETTERS[idx] ?? idx + 1}
                      </span>
                      <span className="font-mono text-sm break-words">{opt}</span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3">
                <button
                  type="button"
                  disabled={currentIdx === 0}
                  onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                  className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] disabled:opacity-40"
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
                  className="inline-flex items-center gap-1 rounded-md bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40"
                >
                  <span>Tiếp</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Results phase
  return (
    <div className="space-y-6">
      {lastAttempt && (
        <section className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-4">
              <div
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border ${
                  lastAttempt.scorePercent >= 80
                    ? 'border-[var(--semantic-pass)]/40 bg-[var(--semantic-pass-soft)] text-[var(--semantic-pass)]'
                    : 'border-[var(--accent-gold)]/40 bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]'
                }`}
              >
                <Trophy className="h-6 w-6" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                  Kết quả bài thi thử
                </p>
                <h1 className="mt-0.5 text-2xl font-bold text-[var(--text-primary)]">
                  {lastAttempt.correctCount}/{lastAttempt.totalQuestions} câu đúng (
                  {lastAttempt.scorePercent}%)
                </h1>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  Thời gian: <strong className="font-mono">{formatSeconds(lastAttempt.durationSec)}</strong> · Nhận{' '}
                  <strong className="font-mono text-[var(--accent-gold)]">
                    +{lastAttempt.xpEarned} XP
                  </strong>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setPhase('setup')}
                className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--border-strong)]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Thi đề khác</span>
              </button>
              {lastAttempt.wrongQuestionIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => launchPractice({ chapterId: 'C1', filterMode: 'wrong' })}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-semibold text-white"
                >
                  <span>Luyện lại câu sai</span>
                </button>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Review controls */}
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-[var(--text-primary)]">
          Chữa bài chi tiết ({reviewQuestions.length} câu)
        </h2>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setReviewFilter('wrong')}
            className={`rounded-md px-3 py-1 text-xs font-medium ${
              reviewFilter === 'wrong'
                ? 'bg-[var(--semantic-fail)] text-white'
                : 'bg-[var(--bg-surface)] text-[var(--text-secondary)]'
            }`}
          >
            Chỉ câu sai ({examQuestions.length - (lastAttempt?.correctCount ?? 0)})
          </button>
          <button
            type="button"
            onClick={() => setReviewFilter('all')}
            className={`rounded-md px-3 py-1 text-xs font-medium ${
              reviewFilter === 'all'
                ? 'bg-[var(--accent-primary)] text-white'
                : 'bg-[var(--bg-surface)] text-[var(--text-secondary)]'
            }`}
          >
            Tất cả ({examQuestions.length})
          </button>
        </div>
      </div>

      {/* Detailed breakdown list */}
      <div className="space-y-6">
        {reviewQuestions.map((q) => {
          const userAns = answers[q.id];
          const ok = userAns === q.correctIndex;
          return (
            <article
              key={q.id}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
            >
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-[var(--bg-elevated)] px-2 py-0.5 font-mono text-xs font-semibold text-[var(--accent-primary)]">
                    {q.id.toUpperCase()}
                  </span>
                  {ok ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--semantic-pass)]">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Bạn chọn đúng (
                      {OPTION_LETTERS[userAns]})
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--semantic-fail)]">
                      <XCircle className="h-3.5 w-3.5" />
                      {typeof userAns === 'number'
                        ? `Bạn chọn ${OPTION_LETTERS[userAns]} · Đáp án đúng: ${OPTION_LETTERS[q.correctIndex]}`
                        : `Chưa chọn · Đáp án đúng: ${OPTION_LETTERS[q.correctIndex]}`}
                    </span>
                  )}
                </div>
              </div>

              <p className="mb-3 text-sm font-semibold text-[var(--text-primary)]">{q.prompt}</p>

              {q.code && (
                <div className="mb-3">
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
