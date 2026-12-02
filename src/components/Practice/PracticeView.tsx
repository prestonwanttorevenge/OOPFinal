import {
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Grid3X3,
  Search,
  Shuffle,
  StickyNote,
  XCircle,
  Zap,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useArena } from '../../context/ArenaContext';
import { isDueForReview, isWeakQuestion } from '../../lib/spacedRepetition';
import { TOPIC_LABELS, type PracticeFilterMode, type Question, type TopicId } from '../../types/quiz';
import { CodeSpecimen } from '../CodeSpecimen/CodeSpecimen';
import { ExplanationPanel } from '../ExplanationPanel/ExplanationPanel';

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];

const FILTER_LABELS: { id: PracticeFilterMode; label: string }[] = [
  { id: 'all', label: 'Tất cả' },
  { id: 'unseen', label: 'Chưa làm' },
  { id: 'wrong', label: 'Hay sai' },
  { id: 'due', label: 'Đến hạn ôn' },
  { id: 'flagged', label: 'Đánh dấu' },
];

const DIFFICULTY_LABELS: Record<1 | 2 | 3, { label: string; color: string }> = {
  1: { label: 'Cơ bản', color: 'var(--semantic-pass)' },
  2: { label: 'Trung bình', color: 'var(--accent-primary)' },
  3: { label: 'Bẫy khó', color: 'var(--accent-gold)' },
};

export function PracticeView() {
  const {
    questions,
    isLoadingQuestions,
    profile,
    practicePreset,
    recordAnswer,
    toggleFlag,
    updatePersonalNote,
  } = useArena();

  const [filterMode, setFilterMode] = useState<PracticeFilterMode>('all');
  const [topicFilter, setTopicFilter] = useState<TopicId | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [shuffled, setShuffled] = useState(false);
  const [shuffleSeed, setShuffleSeed] = useState(0);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [lastOutcomeXp, setLastOutcomeXp] = useState<number | undefined>(undefined);
  const [showNavigator, setShowNavigator] = useState(false);
  const [showNoteEditor, setShowNoteEditor] = useState(false);
  const [noteDraft, setNoteDraft] = useState('');

  const questionStartRef = useRef<number>(Date.now());
  const noteInputRef = useRef<HTMLTextAreaElement>(null);

  // Sync preset when launched from Dashboard
  useEffect(() => {
    if (!practicePreset) return;
    if (practicePreset.filterMode) setFilterMode(practicePreset.filterMode);
    if (practicePreset.topicFilter) setTopicFilter(practicePreset.topicFilter);
    setCurrentIndex(0);
    setSelectedOption(null);
    setLastOutcomeXp(undefined);
  }, [practicePreset]);

  const availableTopics = useMemo(() => {
    const set = new Set<TopicId>();
    for (const q of questions) {
      for (const t of q.topics) set.add(t);
    }
    return Array.from(set);
  }, [questions]);

  // Snapshot filter match IDs when filter/topic/search/shuffle change,
  // but keep current question visible after answering even if filter is 'unseen' or 'wrong'!
  const [lockedSessionIds, setLockedSessionIds] = useState<string[] | null>(null);

  const computedFiltered = useMemo(() => {
    const now = Date.now();
    const qLower = searchQuery.trim().toLowerCase();
    const list = questions.filter((q) => {
      const p = profile.questionProgress[q.id];
      if (filterMode === 'unseen' && p && p.attempts > 0) return false;
      if (filterMode === 'wrong' && !isWeakQuestion(p)) return false;
      if (filterMode === 'due' && !isDueForReview(p, now)) return false;
      if (filterMode === 'flagged' && !p?.flagged) return false;
      if (topicFilter !== 'all' && !q.topics.includes(topicFilter)) return false;
      if (qLower) {
        const hay = `${q.id} ${q.prompt} ${q.code ?? ''} ${q.options.join(' ')}`.toLowerCase();
        if (!hay.includes(qLower)) return false;
      }
      return true;
    });

    if (!shuffled) return list;
    const copy = [...list];
    let seed = shuffleSeed + 1;
    for (let i = copy.length - 1; i > 0; i--) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const j = seed % (i + 1);
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
    // Intentionally depend on filter criteria & shuffle, not profile mutations mid-question
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [questions, filterMode, topicFilter, searchQuery, shuffled, shuffleSeed]);

  useEffect(() => {
    setLockedSessionIds(computedFiltered.map((q) => q.id));
    setCurrentIndex(0);
    setSelectedOption(null);
    setLastOutcomeXp(undefined);
  }, [computedFiltered]);

  const activeList = useMemo(() => {
    if (!lockedSessionIds) return computedFiltered;
    const map = new Map(questions.map((q) => [q.id, q]));
    return lockedSessionIds
      .map((id) => map.get(id))
      .filter((q): q is Question => Boolean(q));
  }, [lockedSessionIds, computedFiltered, questions]);

  const currentQuestion = activeList[currentIndex] ?? null;
  const currentProgress = currentQuestion
    ? profile.questionProgress[currentQuestion.id]
    : undefined;

  useEffect(() => {
    questionStartRef.current = Date.now();
    setNoteDraft(currentProgress?.personalNote ?? '');
    setShowNoteEditor(false);
  }, [currentQuestion?.id]);

  const handleSelectOption = (optionIdx: number) => {
    if (!currentQuestion || selectedOption !== null) return;
    const elapsed = Date.now() - questionStartRef.current;
    setSelectedOption(optionIdx);
    const outcome = recordAnswer(currentQuestion, optionIdx, elapsed);
    setLastOutcomeXp(outcome.xpEarned);
  };

  const handleNavigate = (nextIdx: number) => {
    if (nextIdx < 0 || nextIdx >= activeList.length) return;
    setCurrentIndex(nextIdx);
    setSelectedOption(null);
    setLastOutcomeXp(undefined);
  };

  // Keyboard shortcuts (ignored when typing inside inputs/textareas/selects)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (!currentQuestion) return;

      if (selectedOption === null && ['1', '2', '3', '4', '5', '6', '7'].includes(e.key)) {
        const idx = Number(e.key) - 1;
        if (idx < currentQuestion.options.length) {
          e.preventDefault();
          handleSelectOption(idx);
        }
        return;
      }

      if (e.key === 'Enter' || e.key === 'ArrowRight') {
        if (currentIndex < activeList.length - 1) {
          e.preventDefault();
          handleNavigate(currentIndex + 1);
        }
        return;
      }

      if (e.key === 'ArrowLeft') {
        if (currentIndex > 0) {
          e.preventDefault();
          handleNavigate(currentIndex - 1);
        }
        return;
      }

      if (e.key.toLowerCase() === 'f') {
        e.preventDefault();
        toggleFlag(currentQuestion.id);
        return;
      }

      if (e.key.toLowerCase() === 'n') {
        e.preventDefault();
        setShowNoteEditor((v) => !v);
        window.setTimeout(() => noteInputRef.current?.focus(), 30);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  if (isLoadingQuestions) {
    return (
      <div className="space-y-4 py-8">
        <div className="h-12 animate-pulse rounded-lg bg-[var(--bg-surface)]" />
        <div className="h-96 animate-pulse rounded-lg bg-[var(--bg-surface)]" />
      </div>
    );
  }

  const isAnswered = selectedOption !== null;
  const isCorrect =
    isAnswered && currentQuestion ? selectedOption === currentQuestion.correctIndex : false;

  return (
    <div className="space-y-4">
      {/* Compact filter & telemetry bar */}
      <div className="flex flex-col gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {FILTER_LABELS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilterMode(f.id)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  filterMode === f.id
                    ? 'bg-[var(--accent-primary)] text-white'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {profile.currentCombo > 0 && (
              <span className="inline-flex items-center gap-1 rounded-md border border-[var(--accent-gold)]/40 bg-[var(--accent-gold-soft)] px-2.5 py-1 font-mono text-xs font-semibold text-[var(--accent-gold)]">
                <Zap className="h-3.5 w-3.5" />
                Combo x{profile.currentCombo}
              </span>
            )}

            <button
              type="button"
              onClick={() => {
                if (!shuffled) {
                  setShuffled(true);
                  setShuffleSeed((s) => s + 1);
                } else {
                  setShuffleSeed((s) => s + 1);
                }
              }}
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                shuffled
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Shuffle className="h-3.5 w-3.5" />
              <span>Trộn</span>
            </button>

            {shuffled && (
              <button
                type="button"
                onClick={() => setShuffled(false)}
                className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                Theo thứ tự
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowNavigator((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            >
              <Grid3X3 className="h-3.5 w-3.5" />
              <span className="font-mono">
                {activeList.length > 0 ? `${currentIndex + 1}/${activeList.length}` : '0/0'}
              </span>
            </button>
          </div>
        </div>

        {/* Topic + Search row */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <select
            aria-label="Lọc theo chủ đề"
            value={topicFilter}
            onChange={(e) => setTopicFilter(e.target.value as TopicId | 'all')}
            className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] sm:w-56"
          >
            <option value="all">Tất cả chủ đề OOP</option>
            {availableTopics.map((tid) => (
              <option key={tid} value={tid}>
                {TOPIC_LABELS[tid] ?? tid}
              </option>
            ))}
          </select>

          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm theo từ khóa C++, tên hàm, mã câu (vd: friend, operator<<, c1-014)..."
              aria-label="Tìm kiếm câu hỏi"
              className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-1.5 pr-3 pl-8 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
            />
          </div>
        </div>

        {/* Question Palette Drawer */}
        {showNavigator && activeList.length > 0 && (
          <div className="border-t border-[var(--border-subtle)] pt-3">
            <div className="mb-2 flex flex-wrap items-center gap-4 text-[11px] text-[var(--text-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[var(--semantic-pass)]" /> Thành thạo
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[var(--semantic-fail)]" /> Từng sai
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[var(--accent-gold)]" /> Đánh dấu
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[var(--bg-elevated)] ring-1 ring-[var(--border-strong)]" /> Chưa làm
              </span>
            </div>
            <div className="grid max-h-44 grid-cols-8 gap-1.5 overflow-y-auto sm:grid-cols-12 md:grid-cols-16">
              {activeList.map((q, idx) => {
                const p = profile.questionProgress[q.id];
                const isCurrent = idx === currentIndex;
                let tileStyle =
                  'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]';
                if (p?.mastered) {
                  tileStyle =
                    'border-[var(--semantic-pass)]/40 bg-[var(--semantic-pass-soft)] text-[var(--semantic-pass)]';
                } else if (isWeakQuestion(p)) {
                  tileStyle =
                    'border-[var(--semantic-fail)]/40 bg-[var(--semantic-fail-soft)] text-[var(--semantic-fail)]';
                } else if (p?.flagged) {
                  tileStyle =
                    'border-[var(--accent-gold)]/50 bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]';
                }

                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => {
                      handleNavigate(idx);
                      setShowNavigator(false);
                    }}
                    className={`rounded border py-1 font-mono text-[11px] font-medium transition-colors ${tileStyle} ${
                      isCurrent ? 'ring-2 ring-[var(--accent-primary)]' : ''
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Empty filter state */}
      {!currentQuestion ? (
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-6 py-14 text-center">
          <p className="text-base font-medium text-[var(--text-primary)]">
            Không có câu hỏi nào khớp bộ lọc hiện tại.
          </p>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Hãy đổi bộ lọc trạng thái hoặc xóa từ khóa tìm kiếm để tiếp tục.
          </p>
          <button
            type="button"
            onClick={() => {
              setFilterMode('all');
              setTopicFilter('all');
              setSearchQuery('');
            }}
            className="mt-4 rounded-md bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white"
          >
            Hiển thị tất cả câu Chương 1
          </button>
        </div>
      ) : (
        <div
          className={
            currentQuestion.code
              ? 'grid grid-cols-1 gap-5 lg:grid-cols-12'
              : 'mx-auto max-w-3xl space-y-5'
          }
        >
          {/* Left column: C++ Code Workbench */}
          {currentQuestion.code && (
            <div className="lg:col-span-7">
              <CodeSpecimen
                code={currentQuestion.code}
                filename={`${currentQuestion.id.replace('-', '_')}.cpp`}
                highlightLines={currentQuestion.highlightLines}
                revealHighlights={isAnswered}
                compilerCheck={currentQuestion.compilerCheck}
              />
            </div>
          )}

          {/* Right column: Question, Options, Explanation */}
          <div className={currentQuestion.code ? 'space-y-4 lg:col-span-5' : 'space-y-4'}>
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5">
              {/* Question metadata header */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded bg-[var(--bg-elevated)] px-2 py-0.5 font-mono text-xs font-semibold text-[var(--accent-primary)]">
                    {currentQuestion.id.toUpperCase()}
                  </span>
                  <span
                    className="rounded border border-[var(--border-subtle)] px-2 py-0.5 text-[11px] font-medium"
                    style={{ color: DIFFICULTY_LABELS[currentQuestion.difficulty].color }}
                  >
                    {DIFFICULTY_LABELS[currentQuestion.difficulty].label}
                  </span>
                  {currentQuestion.topics.slice(0, 2).map((t) => (
                    <span
                      key={t}
                      className="rounded bg-[var(--bg-elevated)] px-2 py-0.5 text-[11px] text-[var(--text-secondary)]"
                    >
                      {TOPIC_LABELS[t] ?? t}
                    </span>
                  ))}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => toggleFlag(currentQuestion.id)}
                    aria-label="Đánh dấu câu khó (phím F)"
                    title="Đánh dấu câu khó (F)"
                    className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-xs transition-colors ${
                      currentProgress?.flagged
                        ? 'border-[var(--accent-gold)] bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <Bookmark className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowNoteEditor((v) => !v);
                      window.setTimeout(() => noteInputRef.current?.focus(), 30);
                    }}
                    aria-label="Ghi chú cá nhân (phím N)"
                    title="Ghi chú cá nhân (N)"
                    className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-xs transition-colors ${
                      currentProgress?.personalNote
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <StickyNote className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Prompt */}
              <h2 className="mt-3 text-base leading-snug font-semibold text-[var(--text-primary)]">
                {currentQuestion.prompt}
              </h2>

              {currentQuestion.synthesizedOptions && (
                <p className="mt-1.5 text-[11px] text-[var(--text-muted)]">
                  Lưu ý: Ảnh gốc bị cắt mép dưới nên các phương án nhiễu còn lại đã được bổ sung chuẩn C++.
                </p>
              )}

              {/* Personal Note Drawer */}
              {showNoteEditor && (
                <div className="mt-3 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
                  <label
                    htmlFor="personal-note"
                    className="block text-xs font-medium text-[var(--text-secondary)]"
                  >
                    Ghi chú riêng của bạn cho câu này (lưu trên máy)
                  </label>
                  <textarea
                    id="personal-note"
                    ref={noteInputRef}
                    rows={2}
                    value={noteDraft}
                    onChange={(e) => setNoteDraft(e.target.value)}
                    placeholder="Ví dụ: Nhớ phân biệt constructor sao chép vs toán tử gán..."
                    className="mt-1.5 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                  />
                  <div className="mt-2 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowNoteEditor(false)}
                      className="rounded px-2.5 py-1 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    >
                      Đóng
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        updatePersonalNote(currentQuestion.id, noteDraft.trim());
                        setShowNoteEditor(false);
                      }}
                      className="rounded bg-[var(--accent-primary)] px-3 py-1 text-xs font-semibold text-white"
                    >
                      Lưu ghi chú
                    </button>
                  </div>
                </div>
              )}

              {/* Options */}
              <div className="mt-4 space-y-2" role="radiogroup" aria-label="Các phương án trả lời">
                {currentQuestion.options.map((opt, idx) => {
                  const isSelected = selectedOption === idx;
                  const isAnswer = idx === currentQuestion.correctIndex;

                  let containerCls =
                    'border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)] text-[var(--text-primary)]';
                  let keycapCls =
                    'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-secondary)]';

                  if (isAnswered) {
                    if (isAnswer) {
                      containerCls =
                        'border-[var(--semantic-pass)] bg-[var(--semantic-pass-soft)] text-[var(--text-primary)]';
                      keycapCls =
                        'border-[var(--semantic-pass)] bg-[var(--semantic-pass)] text-white';
                    } else if (isSelected && !isAnswer) {
                      containerCls =
                        'border-[var(--semantic-fail)] bg-[var(--semantic-fail-soft)] text-[var(--text-primary)]';
                      keycapCls =
                        'border-[var(--semantic-fail)] bg-[var(--semantic-fail)] text-white';
                    } else {
                      containerCls =
                        'border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 text-[var(--text-muted)]';
                    }
                  }

                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={isAnswered}
                      onClick={() => handleSelectOption(idx)}
                      className={`flex w-full items-center justify-between gap-3 rounded-md border px-3.5 py-2.5 text-left transition-colors ${containerCls}`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded border font-mono text-xs font-semibold ${keycapCls}`}
                        >
                          {OPTION_LETTERS[idx] ?? idx + 1}
                        </span>
                        <span className="font-mono text-sm break-words">{opt}</span>
                      </div>

                      {isAnswered && isAnswer && (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--semantic-pass)]" />
                      )}
                      {isAnswered && isSelected && !isAnswer && (
                        <XCircle className="h-4 w-4 shrink-0 text-[var(--semantic-fail)]" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Navigation & shortcut hints */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={currentIndex === 0}
                    onClick={() => handleNavigate(currentIndex - 1)}
                    className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] disabled:opacity-40"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    <span>Trước</span>
                  </button>
                  <button
                    type="button"
                    disabled={currentIndex >= activeList.length - 1}
                    onClick={() => handleNavigate(currentIndex + 1)}
                    className="inline-flex items-center gap-1 rounded-md bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-40"
                  >
                    <span>Câu tiếp</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                <span className="hidden font-mono text-[11px] text-[var(--text-muted)] sm:inline">
                  1-{currentQuestion.options.length} Chọn · Enter Tiếp · F Đánh dấu · N Ghi chú
                </span>
              </div>
            </div>

            {isAnswered && (
              <ExplanationPanel
                question={currentQuestion}
                isCorrect={isCorrect}
                xpEarned={lastOutcomeXp}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
