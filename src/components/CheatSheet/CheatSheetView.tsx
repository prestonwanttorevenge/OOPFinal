import {
  ArrowUpRight,
  Bookmark,
  BookOpen,
  Lightbulb,
  Search,
  StickyNote,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useArena } from '../../context/ArenaContext';
import { TOPIC_LABELS, type Question, type TopicId } from '../../types/quiz';
import { InlineCodeText } from '../ExplanationPanel/ExplanationPanel';

type CheatSheetScope = 'personal' | 'flagged' | 'noted' | 'all';

export function CheatSheetView() {
  const {
    questions,
    isLoadingQuestions,
    profile,
    toggleFlag,
    launchPractice,
    setActiveTab,
  } = useArena();

  const [scope, setScope] = useState<CheatSheetScope>('personal');
  const [topicFilter, setTopicFilter] = useState<TopicId | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const counts = useMemo(() => {
    let personal = 0;
    let flagged = 0;
    let noted = 0;
    for (const q of questions) {
      const p = profile.questionProgress[q.id];
      const hasWrong = (p?.wrongCount ?? 0) > 0;
      const isFlagged = Boolean(p?.flagged);
      const hasNote = Boolean(p?.personalNote?.trim());
      if (isFlagged) flagged += 1;
      if (hasNote) noted += 1;
      if (hasWrong || isFlagged || hasNote) personal += 1;
    }
    return { personal, flagged, noted, all: questions.length };
  }, [profile.questionProgress, questions]);

  const availableTopics = useMemo(() => {
    const set = new Set<TopicId>();
    for (const q of questions) {
      if (q.topics[0]) set.add(q.topics[0]);
    }
    return Array.from(set);
  }, [questions]);

  const filteredQuestions = useMemo(() => {
    const qLower = searchQuery.trim().toLowerCase();
    return questions.filter((q) => {
      const p = profile.questionProgress[q.id];
      const hasWrong = (p?.wrongCount ?? 0) > 0;
      const isFlagged = Boolean(p?.flagged);
      const hasNote = Boolean(p?.personalNote?.trim());

      if (scope === 'personal' && !hasWrong && !isFlagged && !hasNote) return false;
      if (scope === 'flagged' && !isFlagged) return false;
      if (scope === 'noted' && !hasNote) return false;
      if (topicFilter !== 'all' && !q.topics.includes(topicFilter)) return false;

      if (qLower) {
        const hay = `${q.id} ${q.explanation.takeaway} ${p?.personalNote ?? ''} ${q.prompt} ${
          q.code ?? ''
        }`.toLowerCase();
        if (!hay.includes(qLower)) return false;
      }
      return true;
    });
  }, [profile.questionProgress, questions, scope, searchQuery, topicFilter]);

  const groupedByTopic = useMemo(() => {
    const groups = new Map<TopicId, Question[]>();
    for (const q of filteredQuestions) {
      const primary = q.topics[0] ?? 'class-object';
      const arr = groups.get(primary) ?? [];
      arr.push(q);
      groups.set(primary, arr);
    }

    return Array.from(groups.entries())
      .map(([topicId, list]) => {
        const sorted = [...list].sort((a, b) => {
          const wa = profile.questionProgress[a.id]?.wrongCount ?? 0;
          const wb = profile.questionProgress[b.id]?.wrongCount ?? 0;
          if (wb !== wa) return wb - wa;
          const fa = profile.questionProgress[a.id]?.flagged ? 1 : 0;
          const fb = profile.questionProgress[b.id]?.flagged ? 1 : 0;
          if (fb !== fa) return fb - fa;
          return a.id.localeCompare(b.id);
        });
        return {
          topicId,
          label: TOPIC_LABELS[topicId] ?? topicId,
          items: sorted,
        };
      })
      .sort((a, b) => b.items.length - a.items.length);
  }, [filteredQuestions, profile.questionProgress]);

  if (isLoadingQuestions) {
    return (
      <div className="mx-auto max-w-5xl space-y-5 py-6">
        <div className="h-16 animate-pulse rounded-lg bg-[var(--bg-surface)]" />
        <div className="h-72 animate-pulse rounded-lg bg-[var(--bg-surface)]" />
      </div>
    );
  }

  const SCOPE_TABS: { id: CheatSheetScope; label: string; count: number }[] = [
    { id: 'personal', label: 'Cần nhớ', count: counts.personal },
    { id: 'flagged', label: 'Đánh dấu', count: counts.flagged },
    { id: 'noted', label: 'Ghi chú riêng', count: counts.noted },
    { id: 'all', label: 'Tất cả mẹo', count: counts.all },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      {/* Open Header */}
      <section className="flex flex-col justify-between gap-4 border-b border-[var(--border-subtle)] pb-6 sm:flex-row sm:items-end">
        <div className="max-w-2xl">
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            Sổ mẹo nhớ
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Rà nhanh toàn bộ mẹo trọng tâm và ghi chú cá nhân từ câu hay sai &amp; đánh dấu trước giờ thi.
          </p>
        </div>

        <div className="flex items-baseline gap-2 text-xs text-[var(--text-muted)]">
          <span className="tabular-nums font-mono text-base font-semibold text-[var(--accent-primary)]">
            {counts.personal}
          </span>
          <span>cần nhớ</span>
          <span>/</span>
          <span className="tabular-nums font-mono text-[var(--text-secondary)]">
            {counts.all} mẹo
          </span>
        </div>
      </section>

      {/* Filter Bar */}
      <div className="space-y-4 border-b border-[var(--border-subtle)] pb-4">
        <div className="flex flex-wrap items-center gap-5">
          {SCOPE_TABS.map((tab) => {
            const active = scope === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setScope(tab.id)}
                className={`flex items-center gap-1.5 border-b-2 pb-1.5 text-xs font-medium transition-colors ${
                  active
                    ? 'border-[var(--accent-primary)] text-[var(--text-primary)]'
                    : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span>{tab.label}</span>
                <span className="tabular-nums font-mono text-[11px] text-[var(--text-muted)]">
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <select
            aria-label="Lọc sổ mẹo theo chủ đề"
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
              placeholder="Tìm mẹo nhớ, ghi chú riêng, hoặc mã câu (vd: virtual, const, c3-012)..."
              aria-label="Tìm kiếm trong sổ mẹo"
              className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-1.5 pr-3 pl-8 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
            />
          </div>
        </div>
      </div>

      {/* Empty State or Topic-Grouped List */}
      {groupedByTopic.length === 0 ? (
        <div className="py-14 text-center">
          <Lightbulb className="mx-auto h-6 w-6 text-[var(--accent-primary)]" />
          <p className="mt-3 text-base font-medium text-[var(--text-primary)]">
            {searchQuery.trim() || topicFilter !== 'all'
              ? 'Không tìm thấy mẹo nhớ nào khớp bộ lọc.'
              : 'Chưa có câu hay sai, đánh dấu hay ghi chú riêng nào.'}
          </p>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {searchQuery.trim() || topicFilter !== 'all'
              ? 'Thử xóa từ khóa tìm kiếm hoặc đổi sang chủ đề khác.'
              : 'Khi bạn làm sai, gắn cờ (F) hoặc viết ghi chú (N), mẹo trọng tâm sẽ tự động gom về đây.'}
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                setScope('all');
                setTopicFilter('all');
                setSearchQuery('');
              }}
              className="pressable rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-[var(--accent-on-primary)]"
            >
              Xem tất cả mẹo nhớ
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('practice')}
              className="pressable inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)]"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>Bắt đầu luyện tập</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-8">
          {groupedByTopic.map((group) => (
            <section key={group.topicId}>
              <div className="mb-2.5 flex items-baseline justify-between">
                <h2 className="text-base font-semibold text-[var(--text-primary)]">
                  {group.label}
                </h2>
                <span className="tabular-nums font-mono text-xs text-[var(--text-muted)]">
                  {group.items.length} mẹo
                </span>
              </div>

              <div className="divide-y divide-[var(--border-subtle)] border-t border-b border-[var(--border-subtle)]">
                {group.items.map((q) => {
                  const p = profile.questionProgress[q.id];
                  const wrongCount = p?.wrongCount ?? 0;
                  const isFlagged = Boolean(p?.flagged);
                  const note = p?.personalNote?.trim() ?? '';

                  return (
                    <article key={q.id} className="py-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="font-mono font-semibold text-[var(--accent-primary)]">
                            {q.id.toUpperCase()}
                          </span>
                          {wrongCount > 0 && (
                            <span className="tabular-nums font-medium text-[var(--semantic-fail)]">
                              Sai {wrongCount} lần
                            </span>
                          )}
                          {isFlagged && (
                            <span className="font-medium text-[var(--accent-primary)]">
                              Đánh dấu
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => toggleFlag(q.id)}
                            aria-label={isFlagged ? 'Bỏ đánh dấu' : 'Đánh dấu câu này'}
                            title={isFlagged ? 'Bỏ đánh dấu' : 'Đánh dấu'}
                            className={`pressable rounded p-1 transition-colors ${
                              isFlagged
                                ? 'bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                                : 'text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            <Bookmark className="h-3.5 w-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              launchPractice({
                                chapterId: 'ALL',
                                filterMode: 'all',
                                topicFilter: 'all',
                                questionId: q.id,
                              })
                            }
                            className="pressable inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)]"
                          >
                            <span>Mở câu</span>
                            <ArrowUpRight className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                          </button>
                        </div>
                      </div>

                      <p className="mt-2 text-[14.5px] leading-relaxed text-[var(--text-primary)]">
                        <InlineCodeText text={q.explanation.takeaway} />
                      </p>

                      {note && (
                        <div className="mt-2.5 flex items-start gap-2 rounded-md bg-[var(--accent-primary-soft)] px-3 py-2 text-xs leading-relaxed text-[var(--text-primary)]">
                          <StickyNote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent-primary)]" />
                          <span>{note}</span>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
