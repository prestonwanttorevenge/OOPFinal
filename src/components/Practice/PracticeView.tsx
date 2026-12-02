import {
  ArrowUpDown,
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
import { CHAPTERS_META } from '../../data/chapters';
import { useArena } from '../../context/ArenaContext';
import {
  OPTION_LETTERS,
  getOptionOrder,
  loadShuffleOptionsPref,
  saveShuffleOptionsPref,
} from '../../lib/optionShuffle';
import { isDueForReview, isWeakQuestion } from '../../lib/spacedRepetition';
import {
  TOPIC_LABELS,
  type PracticeFilterMode,
  type Question,
  type TopicId,
} from '../../types/quiz';
import { CodeSpecimen } from '../CodeSpecimen/CodeSpecimen';
import { ExplanationPanel } from '../ExplanationPanel/ExplanationPanel';

const FILTER_LABELS: { id: PracticeFilterMode; label: string }[] = [
  { id: 'all', label: 'Tất cả' },
  { id: 'unseen', label: 'Chưa làm' },
  { id: 'wrong', label: 'Hay sai' },
  { id: 'due', label: 'Đến hạn' },
  { id: 'flagged', label: 'Đánh dấu' },
];

const DIFFICULTY_LABELS: Record<1 | 2 | 3, string> = {
  1: 'Cơ bản',
  2: 'Trung bình',
  3: 'Bẫy khó',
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
    setLastQuestion,
  } = useArena();

  const [chapterFilter, setChapterFilter] = useState<string>('ALL');
  const [filterMode, setFilterMode] = useState<PracticeFilterMode>('all');
  const [topicFilter, setTopicFilter] = useState<TopicId | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [shuffled, setShuffled] = useState(false);
  const [shuffleSeed, setShuffleSeed] = useState(0);
  const [shuffleOptions, setShuffleOptions] = useState<boolean>(() => loadShuffleOptionsPref());
  const [optionSeed, setOptionSeed] = useState(1);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [lastOutcomeXp, setLastOutcomeXp] = useState<number | undefined>(undefined);
  const [showNavigator, setShowNavigator] = useState(false);
  const [showNoteEditor, setShowNoteEditor] = useState(false);
  const [noteDraft, setNoteDraft] = useState('');

  const questionStartRef = useRef<number>(Date.now());
  const noteInputRef = useRef<HTMLTextAreaElement>(null);
  const pendingTargetIdRef = useRef<string | null>(null);
  const hasCommittedFilteredRef = useRef<boolean>(false);
  const lastQuestionMapRef = useRef(profile.lastQuestionByChapter);
  lastQuestionMapRef.current = profile.lastQuestionByChapter;

  useEffect(() => {
    if (!practicePreset) return;
    const nextChapter = practicePreset.chapterId?.toUpperCase() ?? 'ALL';
    const nextFilter = practicePreset.filterMode ?? 'all';
    const nextTopic = practicePreset.topicFilter ?? 'all';

    if (practicePreset.questionId) {
      pendingTargetIdRef.current = practicePreset.questionId;
      setChapterFilter(nextChapter);
      setFilterMode(nextFilter);
      setTopicFilter(nextTopic);
      setSearchQuery('');
      setShuffled(false);

      const alreadyMatching =
        chapterFilter === nextChapter &&
        filterMode === nextFilter &&
        topicFilter === nextTopic &&
        searchQuery === '' &&
        !shuffled;
      if (hasCommittedFilteredRef.current && alreadyMatching) {
        const idx = activeList.findIndex((q) => q.id === practicePreset.questionId);
        if (idx >= 0) {
          setCurrentIndex(idx);
          setSelectedOption(null);
          setLastOutcomeXp(undefined);
          pendingTargetIdRef.current = null;
        }
      }
      return;
    }

    pendingTargetIdRef.current = null;
    if (practicePreset.chapterId) setChapterFilter(nextChapter);
    if (practicePreset.filterMode) setFilterMode(nextFilter);
    if (practicePreset.topicFilter) setTopicFilter(nextTopic);
    setCurrentIndex(0);
    setSelectedOption(null);
    setLastOutcomeXp(undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [practicePreset]);

  const availableTopics = useMemo(() => {
    const set = new Set<TopicId>();
    for (const q of questions) {
      if (chapterFilter !== 'ALL' && q.chapter !== chapterFilter) continue;
      for (const t of q.topics) set.add(t);
    }
    return Array.from(set);
  }, [questions, chapterFilter]);

  const [lockedSessionIds, setLockedSessionIds] = useState<string[] | null>(null);

  const computedFiltered = useMemo(() => {
    const now = Date.now();
    const qLower = searchQuery.trim().toLowerCase();
    const list = questions.filter((q) => {
      if (chapterFilter !== 'ALL' && q.chapter !== chapterFilter) return false;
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [questions, chapterFilter, filterMode, topicFilter, searchQuery, shuffled, shuffleSeed]);

  useEffect(() => {
    setLockedSessionIds(computedFiltered.map((q) => q.id));
    let nextIdx = 0;

    if (pendingTargetIdRef.current) {
      const targetIdx = computedFiltered.findIndex(
        (q) => q.id === pendingTargetIdRef.current
      );
      if (targetIdx >= 0) {
        nextIdx = targetIdx;
      }
      if (computedFiltered.length > 0) {
        pendingTargetIdRef.current = null;
      }
    } else if (
      filterMode === 'all' &&
      topicFilter === 'all' &&
      !searchQuery.trim() &&
      !shuffled
    ) {
      const savedId = lastQuestionMapRef.current?.[chapterFilter];
      if (savedId) {
        const savedIdx = computedFiltered.findIndex((q) => q.id === savedId);
        if (savedIdx >= 0) nextIdx = savedIdx;
      }
    }

    setCurrentIndex(nextIdx);
    setSelectedOption(null);
    setLastOutcomeXp(undefined);
    if (computedFiltered.length > 0) {
      hasCommittedFilteredRef.current = true;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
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

  const optionOrder = useMemo(
    () =>
      currentQuestion
        ? getOptionOrder(
            currentQuestion.id,
            currentQuestion.options,
            optionSeed,
            shuffleOptions
          )
        : [],
    [currentQuestion, optionSeed, shuffleOptions]
  );

  useEffect(() => {
    questionStartRef.current = Date.now();
    setNoteDraft(currentProgress?.personalNote ?? '');
    setShowNoteEditor(false);
  }, [currentQuestion?.id]);

  useEffect(() => {
    if (
      currentQuestion &&
      filterMode === 'all' &&
      topicFilter === 'all' &&
      !searchQuery.trim() &&
      !shuffled &&
      !pendingTargetIdRef.current
    ) {
      setLastQuestion(chapterFilter, currentQuestion.id);
    }
  }, [
    currentQuestion,
    chapterFilter,
    filterMode,
    topicFilter,
    searchQuery,
    shuffled,
    setLastQuestion,
  ]);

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

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (!currentQuestion) return;

      if (selectedOption === null && ['1', '2', '3', '4', '5', '6', '7', '8'].includes(e.key)) {
        const displayIdx = Number(e.key) - 1;
        if (displayIdx < optionOrder.length) {
          e.preventDefault();
          handleSelectOption(optionOrder[displayIdx]);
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
      <div className="mx-auto max-w-6xl space-y-5 py-6">
        <div className="h-10 animate-pulse rounded-lg bg-[var(--bg-surface)]" />
        <div className="h-96 animate-pulse rounded-xl bg-[var(--bg-surface)]" />
      </div>
    );
  }

  const isAnswered = selectedOption !== null;
  const isCorrect =
    isAnswered && currentQuestion ? selectedOption === currentQuestion.correctIndex : false;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Calm minimal toolbar (no pill spam) */}
      <div className="space-y-3 border-b border-[var(--border-subtle)] pb-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-4">
            <select
              aria-label="Chọn chương"
              value={chapterFilter}
              onChange={(e) => setChapterFilter(e.target.value)}
              className="w-full max-w-full truncate rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] sm:w-auto"
            >
              <option value="ALL">Tất cả chương (C1–C6)</option>
              {CHAPTERS_META.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.id}: {c.title.replace(/^Chương \d+( & Đề tổng hợp)?:\s*/i, '')}
                </option>
              ))}
            </select>

            <div className="flex flex-wrap items-center gap-3">
              {FILTER_LABELS.map((f) => {
                const active = filterMode === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFilterMode(f.id)}
                    className={`border-b-2 py-1 text-xs font-medium transition-colors duration-150 ${
                      active
                        ? 'border-[var(--accent-primary)] text-[var(--text-primary)]'
                        : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {profile.currentCombo >= 2 && (
              <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-[var(--accent-primary)]">
                <Zap className="h-3.5 w-3.5" />
                x{profile.currentCombo}
              </span>
            )}

            <button
              type="button"
              onClick={() => {
                if (!shuffled) {
                  setShuffled(true);
                  setShuffleSeed((s) => s + 1);
                  setOptionSeed((s) => s + 1);
                } else {
                  setShuffled(false);
                }
              }}
              title={shuffled ? 'Đang trộn ngẫu nhiên — bấm để về thứ tự' : 'Trộn ngẫu nhiên câu hỏi'}
              className={`pressable inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs transition-colors ${
                shuffled
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                  : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Shuffle className="h-3.5 w-3.5" />
              <span>Trộn</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setShuffleOptions((prev) => {
                  const next = !prev;
                  saveShuffleOptionsPref(next);
                  if (next) setOptionSeed((s) => s + 1);
                  return next;
                });
              }}
              aria-pressed={shuffleOptions}
              title={
                shuffleOptions
                  ? 'Đang đảo vị trí đáp án A–D để tránh học vẹt'
                  : 'Giữ nguyên thứ tự đáp án gốc'
              }
              className={`pressable inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs transition-colors ${
                shuffleOptions
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                  : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <ArrowUpDown className="h-3.5 w-3.5" />
              <span>Đảo A–D</span>
            </button>

            <button
              type="button"
              onClick={() => setShowNavigator((v) => !v)}
              className="pressable inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] px-2.5 py-1 tabular-nums font-mono text-xs text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            >
              <Grid3X3 className="h-3.5 w-3.5" />
              <span>
                {activeList.length > 0 ? `${currentIndex + 1}/${activeList.length}` : '0/0'}
              </span>
            </button>
          </div>
        </div>

        {/* Topic + Search */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <select
            aria-label="Lọc theo chủ đề"
            value={topicFilter}
            onChange={(e) => setTopicFilter(e.target.value as TopicId | 'all')}
            className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] sm:w-56"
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
              placeholder="Tìm từ khóa C++, tên lớp, hoặc mã câu (vd: virtual, friend, c3-012)..."
              aria-label="Tìm kiếm câu hỏi"
              className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-1.5 pr-3 pl-8 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
            />
          </div>
        </div>

        {showNavigator && activeList.length > 0 && (
          <div className="pt-2">
            <div className="grid max-h-44 grid-cols-8 gap-1.5 overflow-y-auto sm:grid-cols-14 md:grid-cols-18">
              {activeList.map((q, idx) => {
                const p = profile.questionProgress[q.id];
                const isCurrent = idx === currentIndex;
                let tileStyle =
                  'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]';
                if (p?.mastered) {
                  tileStyle =
                    'border-[var(--semantic-pass)]/40 bg-[var(--semantic-pass-soft)] text-[var(--semantic-pass)]';
                } else if (isWeakQuestion(p)) {
                  tileStyle =
                    'border-[var(--semantic-fail)]/40 bg-[var(--semantic-fail-soft)] text-[var(--semantic-fail)]';
                } else if (p?.flagged) {
                  tileStyle =
                    'border-[var(--accent-primary)]/50 bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]';
                }

                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => {
                      handleNavigate(idx);
                      setShowNavigator(false);
                    }}
                    className={`rounded border py-1 tabular-nums font-mono text-[11px] font-medium ${tileStyle} ${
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

      {/* Empty state */}
      {!currentQuestion ? (
        <div className="py-16 text-center">
          <p className="text-base font-medium text-[var(--text-primary)]">
            Không có câu hỏi nào khớp bộ lọc hiện tại.
          </p>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Đổi bộ lọc hoặc xóa từ khóa tìm kiếm để tiếp tục ôn tập.
          </p>
          <button
            type="button"
            onClick={() => {
              setChapterFilter('ALL');
              setFilterMode('all');
              setTopicFilter('all');
              setSearchQuery('');
            }}
            className="pressable mt-4 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-[var(--accent-on-primary)]"
          >
            Xem toàn bộ ngân hàng câu hỏi
          </button>
        </div>
      ) : (
        <div
          className={
            currentQuestion.code
              ? 'grid grid-cols-1 items-start gap-8 lg:grid-cols-12'
              : 'mx-auto max-w-3xl'
          }
        >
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

          {/* Right open reading column */}
          <div className={currentQuestion.code ? 'lg:col-span-5' : ''}>
            {/* Metadata + utility icons */}
            <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono font-semibold text-[var(--accent-primary)]">
                  {currentQuestion.id.toUpperCase()}
                </span>
                <span>·</span>
                <span>{DIFFICULTY_LABELS[currentQuestion.difficulty]}</span>
                <span>·</span>
                <span>
                  {currentQuestion.topics
                    .slice(0, 2)
                    .map((t) => TOPIC_LABELS[t] ?? t)
                    .join(', ')}
                </span>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => toggleFlag(currentQuestion.id)}
                  aria-label="Đánh dấu câu khó (phím F)"
                  title="Đánh dấu câu khó (F)"
                  className={`pressable rounded p-1.5 transition-colors ${
                    currentProgress?.flagged
                      ? 'bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                      : 'text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Bookmark className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowNoteEditor((v) => !v);
                    window.setTimeout(() => noteInputRef.current?.focus(), 30);
                  }}
                  aria-label="Ghi chú cá nhân (phím N)"
                  title="Ghi chú cá nhân (N)"
                  className={`pressable rounded p-1.5 transition-colors ${
                    currentProgress?.personalNote
                      ? 'bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                      : 'text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <StickyNote className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Prompt */}
            <h2 className="mt-2.5 text-[17px] leading-snug font-semibold text-[var(--text-primary)]">
              {currentQuestion.prompt}
            </h2>

            {currentQuestion.synthesizedOptions && (
              <p className="mt-1.5 text-xs text-[var(--text-muted)]">
                Ảnh gốc bị cắt mép dưới nên các lựa chọn nhiễu bổ sung theo chuẩn C++.
              </p>
            )}

            {showNoteEditor && (
              <div className="mt-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
                <label
                  htmlFor="personal-note"
                  className="block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Ghi chú riêng cho câu này
                </label>
                <textarea
                  id="personal-note"
                  ref={noteInputRef}
                  rows={2}
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  placeholder="Ghi nhớ ngắn của riêng bạn..."
                  className="mt-1.5 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                />
                <div className="mt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowNoteEditor(false)}
                    className="px-2.5 py-1 text-xs text-[var(--text-secondary)]"
                  >
                    Đóng
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      updatePersonalNote(currentQuestion.id, noteDraft.trim());
                      setShowNoteEditor(false);
                    }}
                    className="pressable rounded bg-[var(--accent-primary)] px-3 py-1 text-xs font-semibold text-[var(--accent-on-primary)]"
                  >
                    Lưu
                  </button>
                </div>
              </div>
            )}

            {/* Tactile Options */}
            <div className="mt-4 space-y-2" role="radiogroup" aria-label="Các phương án trả lời">
              {optionOrder.map((originalIdx, displayIdx) => {
                const opt = currentQuestion.options[originalIdx];
                const isSelected = selectedOption === originalIdx;
                const isAnswer = originalIdx === currentQuestion.correctIndex;

                let containerCls =
                  'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] text-[var(--text-primary)]';
                let keyCls = 'text-[var(--text-muted)] bg-[var(--bg-elevated)]';

                if (isAnswered) {
                  if (isAnswer) {
                    containerCls =
                      'border-[var(--semantic-pass)] bg-[var(--semantic-pass-soft)] text-[var(--text-primary)]';
                    keyCls = 'bg-[var(--semantic-pass)] text-[#0F1012]';
                  } else if (isSelected && !isAnswer) {
                    containerCls =
                      'border-[var(--semantic-fail)] bg-[var(--semantic-fail-soft)] text-[var(--text-primary)]';
                    keyCls = 'bg-[var(--semantic-fail)] text-[#0F1012]';
                  } else {
                    containerCls =
                      'border-[var(--border-subtle)] bg-transparent text-[var(--text-muted)] opacity-65';
                  }
                }

                return (
                  <button
                    key={originalIdx}
                    type="button"
                    disabled={isAnswered}
                    onClick={() => handleSelectOption(originalIdx)}
                    className={`pressable flex w-full items-center justify-between gap-3 rounded-lg border px-3.5 py-3 text-left ${containerCls}`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded font-mono text-xs font-semibold ${keyCls}`}
                      >
                        {OPTION_LETTERS[displayIdx] ?? displayIdx + 1}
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

            {/* Footer Navigation */}
            <div className="mt-5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={currentIndex === 0}
                  onClick={() => handleNavigate(currentIndex - 1)}
                  className="pressable inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-35"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  <span>Trước</span>
                </button>
                <button
                  type="button"
                  disabled={currentIndex >= activeList.length - 1}
                  onClick={() => handleNavigate(currentIndex + 1)}
                  className="pressable inline-flex items-center gap-1 rounded-md bg-[var(--accent-primary)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-on-primary)] hover:opacity-92 disabled:opacity-35"
                >
                  <span>Câu tiếp</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <span className="hidden font-mono text-[11px] text-[var(--text-muted)] sm:inline">
                1–{currentQuestion.options.length} Chọn · Enter Tiếp · F Gắn cờ
              </span>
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
