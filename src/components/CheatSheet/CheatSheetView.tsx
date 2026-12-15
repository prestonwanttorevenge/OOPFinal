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
      <div className="space-y-5 py-6">
        <div className="h-16 animate-pulse rounded-2xl bg-[var(--bg-callout)]" />
        <div className="h-72 animate-pulse rounded-2xl bg-[var(--bg-callout)]" />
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
    <div className="space-y-8 pt-1">
      {/* Notion Marketplace Sub-Bar (sub_templates_top.png archetype) */}
      <div className="flex flex-col justify-between gap-3 border-b border-[var(--border-subtle)] pb-4 md:flex-row md:items-center">
        <div className="flex flex-wrap items-center gap-1">
          {SCOPE_TABS.map((tab) => {
            const active = scope === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setScope(tab.id)}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13.5px] transition-colors ${
                  active
                    ? 'bg-[var(--bg-callout)] font-semibold text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span>{tab.label}</span>
                <span className="tabular-nums font-mono text-xs text-[var(--text-muted)]">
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
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--text-primary)] sm:w-48"
          >
            <option value="all">Tất cả chủ đề OOP</option>
            {availableTopics.map((tid) => (
              <option key={tid} value={tid}>
                {TOPIC_LABELS[tid] ?? tid}
              </option>
            ))}
          </select>

          <div className="relative sm:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Tìm trong ${counts.all} mẹo nhớ...`}
              aria-label="Tìm kiếm trong sổ mẹo"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-1.5 pr-3 pl-9 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
            />
          </div>
        </div>
      </div>

      {/* Editorial Heading */}
      <section className="space-y-2">
        <h1 className="text-3xl leading-[1.08] font-semibold tracking-[-0.03em] text-[var(--text-primary)] sm:text-[48px]">
          Khám phá Sổ mẹo nhớ
        </h1>
        <p className="max-w-2xl text-sm text-[var(--text-secondary)] sm:text-base">
          Gom toàn bộ mẹo trọng tâm và ghi chú cá nhân từ những câu bạn từng làm sai hoặc đánh dấu trước giờ thi.
        </p>
      </section>

      {/* Featured 2-Card Bento Strip (sub_templates_top.png) */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <button
          type="button"
          onClick={() => setScope('personal')}
          className="pressable flex items-center justify-between gap-4 rounded-[20px] bg-[var(--bg-callout)] p-6 text-left transition-colors hover:bg-[var(--bg-elevated)]"
        >
          <div>
            <p className="text-lg font-semibold text-[var(--text-primary)]">
              {counts.personal} mẹo cần ôn gấp
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
              Tự động gom từ các câu sai, câu gắn cờ (F) và câu có ghi chú (N).
            </p>
          </div>
          <span className="shrink-0 tabular-nums font-mono text-2xl font-bold text-[var(--text-primary)]">
            {counts.personal}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setScope('all')}
          className="pressable flex items-center justify-between gap-4 rounded-[20px] bg-[var(--tint-blue)] p-6 text-left transition-opacity hover:opacity-90"
        >
          <div>
            <p className="text-lg font-semibold text-[var(--text-primary)]">
              Kho {counts.all} mẹo toàn ngân hàng
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
              Mỗi câu hỏi đều có 1 câu chốt quy tắc C++ để rà nhanh trong 10 phút trước phòng thi.
            </p>
          </div>
          <span className="shrink-0 tabular-nums font-mono text-2xl font-bold text-[var(--accent-ink)]">
            {counts.all}
          </span>
        </button>
      </section>

      {/* Empty State or Marketplace Card Grid (sub_templates_mid.png) */}
      {groupedByTopic.length === 0 ? (
        <div className="rounded-[24px] bg-[var(--bg-callout)] px-6 py-14 text-center">
          <Lightbulb className="mx-auto h-6 w-6 text-[var(--accent-ink)]" />
          <p className="mt-3 text-base font-semibold text-[var(--text-primary)]">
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
              className="notion-pill-primary pressable px-5 py-2 text-xs"
            >
              Xem tất cả {counts.all} mẹo nhớ
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('practice')}
              className="notion-pill-secondary pressable inline-flex items-center gap-1.5 bg-[var(--bg-surface)] px-5 py-2 text-xs"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>Bắt đầu luyện tập</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-10">
          {groupedByTopic.map((group) => (
            <section key={group.topicId} className="space-y-4">
              <div className="flex items-baseline justify-between">
                <h2 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
                  {group.label}
                </h2>
                <span className="tabular-nums font-mono text-xs text-[var(--text-muted)]">
                  {group.items.length} mẹo
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {group.items.map((q) => {
                  const p = profile.questionProgress[q.id];
                  const wrongCount = p?.wrongCount ?? 0;
                  const isFlagged = Boolean(p?.flagged);
                  const note = p?.personalNote?.trim() ?? '';

                  return (
                    <article
                      key={q.id}
                      className="flex flex-col justify-between rounded-[20px] bg-[var(--bg-callout)] p-5"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="rounded-full bg-[var(--bg-surface)] px-2.5 py-0.5 font-mono font-semibold text-[var(--accent-ink)]">
                            {q.id.toUpperCase()}
                          </span>
                          <div className="flex items-center gap-1.5">
                            {wrongCount > 0 && (
                              <span className="rounded-full bg-[var(--semantic-fail-soft)] px-2 py-0.5 tabular-nums font-medium text-[var(--semantic-fail)]">
                                Sai {wrongCount}
                              </span>
                            )}
                            {isFlagged && (
                              <span className="rounded-full bg-[var(--tint-blue)] px-2 py-0.5 font-medium text-[var(--accent-ink)]">
                                Đánh dấu
                              </span>
                            )}
                          </div>
                        </div>

                        <p className="mt-3 text-[13.5px] leading-relaxed text-[var(--text-primary)]">
                          <InlineCodeText text={q.explanation.takeaway} />
                        </p>

                        {note && (
                          <div className="mt-3 flex items-start gap-2 rounded-xl bg-[var(--bg-surface)] px-3 py-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                            <StickyNote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent-ink)]" />
                            <span>{note}</span>
                          </div>
                        )}
                      </div>

                      <div className="mt-4 flex items-center gap-2 pt-2">
                        <button
                          type="button"
                          onClick={() => toggleFlag(q.id)}
                          aria-label={isFlagged ? 'Bỏ đánh dấu' : 'Đánh dấu câu này'}
                          className={`pressable inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                            isFlagged
                              ? 'bg-[var(--tint-blue)] text-[var(--accent-ink)]'
                              : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          <Bookmark className="h-3.5 w-3.5" />
                          <span>{isFlagged ? 'Đã lưu' : 'Đánh dấu'}</span>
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
                          className="notion-pill-primary pressable ml-auto inline-flex items-center gap-1 px-3.5 py-1.5 text-xs"
                        >
                          <span>Mở câu</span>
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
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
