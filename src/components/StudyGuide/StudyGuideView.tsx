import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckSquare,
  Clock,
  FileCode2,
  Filter,
  Flame,
  Search,
  Timer,
  Zap,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useArena } from '../../context/ArenaContext';
import { CHAPTERS_META } from '../../data/chapters';
import {
  CHAPTER_THEORY,
  CODE_READING_STEPS,
  EXAM_TRAPS,
  SPEED_STRATEGIES,
  WORKED_EXAMPLES,
} from '../../data/studyGuide';
import { TOPIC_LABELS, type TopicId } from '../../types/quiz';
import { CodeSpecimen } from '../CodeSpecimen/CodeSpecimen';
import { InlineCodeText } from '../ExplanationPanel/ExplanationPanel';

type GuideTab = 'workflow' | 'theory' | 'traps' | 'speed';

export function StudyGuideView() {
  const { questions, launchPractice, setActiveTab } = useArena();

  const [tab, setTab] = useState<GuideTab>('workflow');
  const [selectedChapter, setSelectedChapter] = useState<'ALL' | 'C1' | 'C2' | 'C3' | 'C4' | 'C5' | 'C6'>('ALL');
  const [trapQuery, setTrapQuery] = useState('');
  const [trapTopic, setTrapTopic] = useState<TopicId | 'all'>('all');
  const [trapSeverity, setTrapSeverity] = useState<'all' | 'high' | 'medium'>('all');

  const chapterCountMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const q of questions) {
      map.set(q.chapter, (map.get(q.chapter) ?? 0) + 1);
    }
    return map;
  }, [questions]);

  const visibleChapters = useMemo(() => {
    if (selectedChapter === 'ALL') return CHAPTER_THEORY;
    return CHAPTER_THEORY.filter((c) => c.chapterId === selectedChapter);
  }, [selectedChapter]);

  const trapTopics = useMemo(() => {
    const set = new Set<TopicId>();
    for (const t of EXAM_TRAPS) set.add(t.topicId);
    return Array.from(set);
  }, []);

  const filteredTraps = useMemo(() => {
    const qLower = trapQuery.trim().toLowerCase();
    return EXAM_TRAPS.filter((trap) => {
      if (trapSeverity !== 'all' && trap.severity !== trapSeverity) return false;
      if (trapTopic !== 'all' && trap.topicId !== trapTopic) return false;
      if (qLower) {
        const hay = `${trap.title} ${trap.signal} ${trap.rule} ${trap.shortcut} ${TOPIC_LABELS[trap.topicId]}`.toLowerCase();
        if (!hay.includes(qLower)) return false;
      }
      return true;
    });
  }, [trapQuery, trapSeverity, trapTopic]);

  const WIKI_CARDS: {
    id: GuideTab;
    title: string;
    subtitle: string;
    icon: typeof FileCode2;
    iconColor: string;
  }[] = [
    {
      id: 'workflow',
      title: 'Luồng đọc code',
      subtitle: '5 bước · 38s/câu',
      icon: FileCode2,
      iconColor: '#097FE8',
    },
    {
      id: 'theory',
      title: 'Lý thuyết 6 chương',
      subtitle: 'C1–C6 chuẩn đề',
      icon: BookOpen,
      iconColor: '#0F7B6C',
    },
    {
      id: 'traps',
      title: '15 Bẫy & Mẹo',
      subtitle: 'Dấu hiệu nhận diện 2s',
      icon: AlertTriangle,
      iconColor: '#D9730D',
    },
    {
      id: 'speed',
      title: 'Chiến thuật tốc độ',
      subtitle: '3 vòng · 45 phút',
      icon: Zap,
      iconColor: '#7C3AED',
    },
  ];

  return (
    <div className="space-y-8 pt-2">
      {/* Wiki Hero (sub_wikis_top.png archetype) */}
      <section className="max-w-3xl space-y-5">
        <h1 className="text-4xl leading-[1.06] font-semibold tracking-[-0.035em] text-[var(--text-primary)] sm:text-[52px]">
          Cẩm nang C++ OOP định nghĩa lại cách ôn thi.
        </h1>
        <p className="max-w-2xl text-base leading-relaxed text-[var(--text-secondary)] sm:text-[17px]">
          Thay vì đọc lan man từ dòng 1 của <code className="font-mono text-sm">class</code>, hãy tập trung toàn bộ quy trình đọc code 38 giây, lý thuyết {questions.length || 583} câu và 15 bẫy hay rớt điểm vào cùng một trang wiki.
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            onClick={() => launchPractice({ chapterId: 'ALL', filterMode: 'all', topicFilter: 'all' })}
            className="notion-pill-primary pressable inline-flex items-center gap-2 px-5 py-2.5 text-sm"
          >
            <BookOpen className="h-4 w-4" />
            <span>Vào luyện tập ngay</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('exam')}
            className="notion-pill-secondary pressable inline-flex items-center gap-2 px-5 py-2.5 text-sm"
          >
            <Timer className="h-4 w-4" />
            <span>Thi thử 45 câu</span>
          </button>
        </div>
      </section>

      {/* 4 Wiki Selector Cards (sub_wikis_top.png 4-card row) */}
      <section className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        {WIKI_CARDS.map((card) => {
          const Icon = card.icon;
          const active = tab === card.id;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => setTab(card.id)}
              className={`pressable rounded-2xl p-4 text-left transition-all ${
                active
                  ? 'notion-shadow border border-[var(--border-strong)] bg-[var(--bg-surface)]'
                  : 'border border-transparent bg-[var(--bg-callout)] hover:bg-[var(--bg-elevated)]'
              }`}
            >
              <Icon className="h-5 w-5" style={{ color: card.iconColor }} />
              <p className="mt-3 text-[15px] font-semibold text-[var(--text-primary)]">
                {card.title}
              </p>
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">{card.subtitle}</p>
            </button>
          );
        })}
      </section>

      {/* Framed Wiki Content Sheet */}
      <section className="rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-8">
        {/* TAB 1: CODE READING WORKFLOW */}
        {tab === 'workflow' && (
          <div className="space-y-8">
            <div className="rounded-2xl bg-[var(--tint-blue)] p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-semibold text-[var(--text-primary)]">
                  Nguyên tắc vàng: Đọc từ dưới lên (Đáp án → <code className="font-mono text-[var(--accent-ink)]">main()</code> → Cờ đỏ)
                </h2>
                <span className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-[var(--accent-ink)]">
                  <Clock className="h-3.5 w-3.5" />
                  Tổng ngân sách ~38 giây / câu
                </span>
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                Phần lớn thí sinh mất thời gian vì đọc tuần tự từ dòng 1 của <code className="font-mono">class</code> trước khi biết{' '}
                <code className="font-mono">main()</code> dùng những hàm nào. Hãy bám sát 5 bước dưới đây để loại nhiễu và bắt lỗi ngay lập tức.
              </p>
            </div>

            <div className="space-y-4">
              {CODE_READING_STEPS.map((s) => (
                <article
                  key={s.step}
                  className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="inline-flex h-6 items-center rounded-full bg-[var(--bg-callout)] px-2.5 font-mono text-xs font-semibold text-[var(--accent-ink)]">
                        Bước {s.step}
                      </span>
                      <h3 className="text-[15px] font-semibold text-[var(--text-primary)]">
                        <InlineCodeText text={s.title} />
                      </h3>
                    </div>
                    <span className="font-mono text-xs text-[var(--text-muted)]">
                      ~{s.timeBudget}
                    </span>
                  </div>

                  <p className="mt-2 text-sm text-[var(--text-secondary)]">
                    <strong className="font-medium text-[var(--text-primary)]">Mục tiêu:</strong>{' '}
                    <InlineCodeText text={s.goal} />
                  </p>

                  <ul className="mt-3 space-y-2 border-t border-[var(--border-subtle)] pt-3">
                    {s.checklist.map((line, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2.5 text-[13.5px] leading-relaxed text-[var(--text-primary)]"
                      >
                        <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent-ink)]" />
                        <span>
                          <InlineCodeText text={line} />
                        </span>
                      </li>
                    ))}
                  </ul>

                  {s.redFlags.length > 0 && (
                    <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-3 text-xs">
                      <span className="font-medium text-[var(--semantic-fail)]">Tín hiệu cần cảnh giác:</span>
                      {s.redFlags.map((rf, idx) => (
                        <span
                          key={idx}
                          className="rounded-full bg-[var(--semantic-fail-soft)] px-2.5 py-0.5 text-[var(--semantic-fail)]"
                        >
                          <InlineCodeText text={rf} />
                        </span>
                      ))}
                    </div>
                  )}
                </article>
              ))}
            </div>

            {/* Worked Examples */}
            <div className="space-y-4">
              <h2 className="text-lg font-semibold text-[var(--text-primary)]">
                Thực hành áp dụng luồng đọc trên 2 mẫu kinh điển
              </h2>
              <div className="space-y-6">
                {WORKED_EXAMPLES.map((ex) => (
                  <div
                    key={ex.id}
                    className="space-y-4 rounded-2xl bg-[var(--bg-callout)] p-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                        {ex.title}
                      </h3>
                      <span className="rounded-full bg-[var(--bg-surface)] px-3 py-0.5 font-mono text-xs font-medium text-[var(--accent-ink)]">
                        {ex.badge} · Đáp án: {ex.answer}
                      </span>
                    </div>

                    <CodeSpecimen
                      code={ex.code}
                      filename={ex.filename}
                      highlightLines={ex.highlightLines}
                      revealHighlights
                    />

                    <ul className="space-y-1.5">
                      {ex.walkthrough.map((step, i) => (
                        <li key={i} className="text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
                          <InlineCodeText text={step} />
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: 6-CHAPTER THEORY */}
        {tab === 'theory' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedChapter('ALL')}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  selectedChapter === 'ALL'
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)]'
                    : 'bg-[var(--bg-callout)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                Tất cả 6 chương
              </button>
              {CHAPTERS_META.map((ch) => {
                const count = chapterCountMap.get(ch.id) ?? ch.estimatedCount;
                const active = selectedChapter === ch.id;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setSelectedChapter(ch.id as typeof selectedChapter)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? 'bg-[var(--accent-primary)] text-[var(--accent-on-primary)]'
                        : 'bg-[var(--bg-callout)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {ch.id} <span className="font-mono text-[11px] opacity-75">({count})</span>
                  </button>
                );
              })}
            </div>

            <div className="space-y-6">
              {visibleChapters.map((ch) => {
                const count = chapterCountMap.get(ch.chapterId) ?? 0;
                return (
                  <article
                    key={ch.chapterId}
                    className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-5 sm:p-6"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="rounded-full bg-[var(--tint-blue)] px-2.5 py-0.5 font-mono text-xs font-semibold text-[var(--accent-ink)]">
                            {ch.chapterId}
                          </span>
                          {count > 0 && (
                            <span className="font-mono text-xs text-[var(--text-muted)]">
                              {count} câu trong ngân hàng
                            </span>
                          )}
                        </div>
                        <h2 className="mt-1.5 text-lg font-semibold text-[var(--text-primary)]">
                          {ch.title}
                        </h2>
                        <p className="mt-1 text-sm text-[var(--text-secondary)]">
                          <InlineCodeText text={ch.summary} />
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          launchPractice({
                            chapterId: ch.chapterId,
                            filterMode: 'all',
                            topicFilter: 'all',
                          })
                        }
                        className="notion-pill-secondary pressable inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs"
                      >
                        <span>Luyện {ch.chapterId}</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <ul className="space-y-2">
                      {ch.keyRules.map((rule, idx) => (
                        <li
                          key={idx}
                          className="flex items-start gap-2.5 text-[13.5px] leading-relaxed text-[var(--text-primary)]"
                        >
                          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent-ink)]" />
                          <span>
                            <InlineCodeText text={rule} />
                          </span>
                        </li>
                      ))}
                    </ul>

                    {ch.quickTable && (
                      <div className="overflow-x-auto rounded-xl border border-[var(--border-subtle)]">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-[var(--bg-callout)] text-[var(--text-secondary)]">
                            <tr>
                              {ch.quickTable.headers.map((h, i) => (
                                <th key={i} className="px-3.5 py-2.5 font-semibold">
                                  <InlineCodeText text={h} />
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[var(--border-subtle)] bg-[var(--bg-surface)]">
                            {ch.quickTable.rows.map((row, rIdx) => (
                              <tr key={rIdx}>
                                {row.map((cell, cIdx) => (
                                  <td key={cIdx} className="px-3.5 py-2.5 text-[var(--text-primary)]">
                                    <InlineCodeText text={cell} />
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}

                    <div className="space-y-2">
                      <CodeSpecimen
                        code={ch.example.code}
                        filename={ch.example.filename}
                        highlightLines={ch.example.highlightLines}
                        revealHighlights
                      />
                      <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                        <InlineCodeText text={ch.example.note} />
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 3: EXAM TRAPS & TIPS */}
        {tab === 'traps' && (
          <div className="space-y-6">
            <div className="flex flex-col gap-2.5 rounded-2xl bg-[var(--bg-callout)] p-4 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                  type="search"
                  value={trapQuery}
                  onChange={(e) => setTrapQuery(e.target.value)}
                  placeholder="Tìm bẫy (vd: sizeof, virtual, friend, static, catch)..."
                  aria-label="Tìm kiếm bẫy OOP"
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-2 pr-3 pl-9 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                />
              </div>

              <div className="flex items-center gap-2">
                <Filter className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                <select
                  aria-label="Lọc theo chủ đề"
                  value={trapTopic}
                  onChange={(e) => setTrapTopic(e.target.value as TopicId | 'all')}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)]"
                >
                  <option value="all">Tất cả chủ đề</option>
                  {trapTopics.map((tid) => (
                    <option key={tid} value={tid}>
                      {TOPIC_LABELS[tid]}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Lọc theo mức độ"
                  value={trapSeverity}
                  onChange={(e) => setTrapSeverity(e.target.value as 'all' | 'high' | 'medium')}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)]"
                >
                  <option value="all">Mọi mức độ</option>
                  <option value="high">Hay rớt điểm nhất</option>
                  <option value="medium">Mức trung bình</option>
                </select>
              </div>
            </div>

            {filteredTraps.length === 0 ? (
              <div className="rounded-2xl bg-[var(--bg-callout)] py-12 text-center text-sm text-[var(--text-secondary)]">
                Không có bẫy nào khớp bộ lọc hiện tại.
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {filteredTraps.map((trap, idx) => (
                  <article
                    key={trap.id}
                    className="flex flex-col justify-between rounded-2xl bg-[var(--bg-callout)] p-5"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-mono font-semibold text-[var(--text-muted)]">
                          #{String(idx + 1).padStart(2, '0')} · {TOPIC_LABELS[trap.topicId]}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 font-medium ${
                            trap.severity === 'high'
                              ? 'bg-[var(--semantic-fail-soft)] text-[var(--semantic-fail)]'
                              : 'bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                          }`}
                        >
                          {trap.severity === 'high' ? 'Rất dễ dính bẫy' : 'Lưu ý'}
                        </span>
                      </div>

                      <h3 className="text-[15px] font-semibold leading-snug text-[var(--text-primary)]">
                        <InlineCodeText text={trap.title} />
                      </h3>

                      <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                        <strong className="text-[var(--text-primary)]">Dấu hiệu 2s: </strong>
                        <InlineCodeText text={trap.signal} />
                      </p>

                      <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                        <strong className="text-[var(--text-primary)]">Bản chất: </strong>
                        <InlineCodeText text={trap.rule} />
                      </p>

                      <div className="rounded-xl bg-[var(--bg-surface)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--text-primary)]">
                        <strong className="text-[var(--accent-ink)]">Mẹo xử lý nhanh: </strong>
                        <InlineCodeText text={trap.shortcut} />
                      </div>
                    </div>

                    <div className="mt-4 flex justify-end">
                      <button
                        type="button"
                        onClick={() =>
                          launchPractice({
                            chapterId: 'ALL',
                            filterMode: 'all',
                            topicFilter: trap.topicId,
                          })
                        }
                        className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-ink)] hover:underline"
                      >
                        <span>Luyện chủ đề {TOPIC_LABELS[trap.topicId]}</span>
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: SPEED STRATEGY */}
        {tab === 'speed' && (
          <div className="space-y-8">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-semibold text-[var(--text-primary)]">
                  Chiến thuật 3 vòng cho đề 45 câu / 45 phút
                </h2>
                <span className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-[var(--accent-ink)]">
                  <Flame className="h-3.5 w-3.5" />
                  Trung bình 60 giây / câu — giữ nhịp vòng 1 dưới 35 giây
                </span>
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                {SPEED_STRATEGIES.passes.map((p) => (
                  <article
                    key={p.pass}
                    className="rounded-2xl bg-[var(--bg-callout)] p-5"
                  >
                    <span className="inline-block rounded-full bg-[var(--bg-surface)] px-2.5 py-0.5 font-mono text-xs font-semibold text-[var(--accent-ink)]">
                      {p.timeWindow}
                    </span>
                    <h3 className="mt-2.5 text-sm font-semibold text-[var(--text-primary)]">
                      {p.pass}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                      {p.target}
                    </p>
                    <ul className="mt-3 space-y-1.5 border-t border-[var(--border-subtle)] pt-3">
                      {p.actions.map((act, i) => (
                        <li key={i} className="text-xs leading-relaxed text-[var(--text-primary)]">
                          • <InlineCodeText text={act} />
                        </li>
                      ))}
                    </ul>
                  </article>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              <h2 className="text-lg font-semibold text-[var(--text-primary)]">
                4 kỹ thuật loại trừ đáp án siêu tốc
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                {SPEED_STRATEGIES.eliminations.map((el) => (
                  <article
                    key={el.title}
                    className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-5"
                  >
                    <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                      <InlineCodeText text={el.title} />
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                      <strong className="text-[var(--text-primary)]">Khi gặp: </strong>
                      <InlineCodeText text={el.when} />
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--text-primary)]">
                      <strong className="text-[var(--accent-ink)]">Cách làm: </strong>
                      <InlineCodeText text={el.how} />
                    </p>
                  </article>
                ))}
              </div>
            </div>

            <div className="rounded-2xl bg-[var(--tint-blue)] p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <CheckSquare className="h-4 w-4 text-[var(--accent-ink)]" />
                  <h2 className="text-base font-semibold text-[var(--text-primary)]">
                    Checklist 60 giây trước khi bấm bắt đầu thi
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('exam')}
                  className="notion-pill-primary pressable inline-flex items-center gap-1.5 px-4 py-2 text-xs"
                >
                  <Timer className="h-3.5 w-3.5" />
                  <span>Áp dụng vào Thi thử ngay</span>
                </button>
              </div>

              <ol className="mt-4 grid gap-2.5 sm:grid-cols-2">
                {SPEED_STRATEGIES.checklist.map((item, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 rounded-xl bg-[var(--bg-surface)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--text-primary)]"
                  >
                    <span className="font-mono font-semibold text-[var(--accent-ink)]">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span>
                      <InlineCodeText text={item} />
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
