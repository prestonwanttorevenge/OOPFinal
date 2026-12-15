import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckSquare,
  Clock,
  Compass,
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

  const GUIDE_TABS: { id: GuideTab; label: string; icon: typeof Compass; badge?: string }[] = [
    { id: 'workflow', label: 'Luồng đọc code', icon: FileCode2, badge: '5 bước' },
    { id: 'theory', label: 'Lý thuyết 6 chương', icon: BookOpen, badge: 'C1–C6' },
    { id: 'traps', label: 'Mẹo & Bẫy kinh điển', icon: AlertTriangle, badge: `${EXAM_TRAPS.length}` },
    { id: 'speed', label: 'Chiến thuật tốc độ', icon: Zap, badge: '3 vòng' },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      {/* Header */}
      <section className="flex flex-col justify-between gap-4 border-b border-[var(--border-subtle)] pb-6 sm:flex-row sm:items-end">
        <div className="max-w-2xl">
          <p className="font-mono text-xs font-medium tracking-wide text-[var(--accent-primary)]">
            CẨM NANG ÔN TẬP &amp; PHÒNG THI C++ OOP
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            Lý thuyết, luồng đọc code &amp; chiến thuật thi
          </h1>
          <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
            Quy trình đọc mã C++ trong 35 giây, tóm tắt trọng tâm 6 chương ({questions.length || 583} câu),
            15 bẫy hay rớt điểm và chiến thuật làm bài thi 45 phút.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => launchPractice({ chapterId: 'ALL', filterMode: 'all', topicFilter: 'all' })}
            className="pressable inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)]"
          >
            <BookOpen className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
            <span>Vào luyện tập</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('exam')}
            className="pressable inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-semibold text-[var(--accent-on-primary)]"
          >
            <Timer className="h-3.5 w-3.5" />
            <span>Thi thử 45 câu</span>
          </button>
        </div>
      </section>

      {/* Sub-navigation tabs */}
      <div className="flex flex-wrap items-center gap-5 border-b border-[var(--border-subtle)] pb-3">
        {GUIDE_TABS.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`flex items-center gap-2 border-b-2 pb-2 text-xs font-medium transition-colors ${
                active
                  ? 'border-[var(--accent-primary)] text-[var(--text-primary)]'
                  : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Icon className={`h-3.5 w-3.5 ${active ? 'text-[var(--accent-primary)]' : 'text-[var(--text-muted)]'}`} />
              <span>{item.label}</span>
              {item.badge && (
                <span className="rounded bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-[10.5px] text-[var(--text-muted)]">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: CODE READING WORKFLOW */}
      {tab === 'workflow' && (
        <div className="space-y-8">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                Nguyên tắc vàng: Đọc từ dưới lên (Đáp án → <code className="font-mono text-[var(--accent-primary)]">main()</code> → Cờ đỏ)
              </h2>
              <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[var(--accent-primary)]">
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
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex h-6 items-center rounded-md bg-[var(--accent-primary-soft)] px-2 font-mono text-xs font-semibold text-[var(--accent-primary)]">
                      Bước {s.step}
                    </span>
                    <h3 className="text-[15px] font-semibold text-[var(--text-primary)]">
                      {s.title}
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
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent-primary)]" />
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
                        className="rounded-md bg-[var(--semantic-fail-soft)] px-2 py-0.5 text-[var(--semantic-fail)]"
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
          <section className="space-y-4">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Thực hành áp dụng luồng đọc trên 2 mẫu kinh điển
            </h2>
            <div className="space-y-6">
              {WORKED_EXAMPLES.map((ex) => (
                <div
                  key={ex.id}
                  className="space-y-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                      {ex.title}
                    </h3>
                    <span className="rounded-md bg-[var(--accent-primary-soft)] px-2 py-0.5 font-mono text-xs font-medium text-[var(--accent-primary)]">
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
          </section>
        </div>
      )}

      {/* TAB 2: 6-CHAPTER THEORY */}
      {tab === 'theory' && (
        <div className="space-y-6">
          {/* Chapter quick filter pills */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedChapter('ALL')}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                selectedChapter === 'ALL'
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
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
                  onClick={() => setSelectedChapter(ch.id as GuideTab extends never ? never : typeof selectedChapter)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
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
                  className="space-y-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-[var(--accent-primary-soft)] px-2 py-0.5 font-mono text-xs font-semibold text-[var(--accent-primary)]">
                          {ch.chapterId}
                        </span>
                        {count > 0 && (
                          <span className="font-mono text-xs text-[var(--text-muted)]">
                            {count} câu trong ngân hàng
                          </span>
                        )}
                      </div>
                      <h2 className="mt-1.5 text-base font-semibold text-[var(--text-primary)]">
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
                      className="pressable inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)]"
                    >
                      <span>Luyện {ch.chapterId}</span>
                      <ArrowRight className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                    </button>
                  </div>

                  {/* Key rules */}
                  <ul className="space-y-2">
                    {ch.keyRules.map((rule, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2.5 text-[13.5px] leading-relaxed text-[var(--text-primary)]"
                      >
                        <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent-primary)]" />
                        <span>
                          <InlineCodeText text={rule} />
                        </span>
                      </li>
                    ))}
                  </ul>

                  {/* Quick Comparison Table */}
                  {ch.quickTable && (
                    <div className="overflow-x-auto rounded-lg border border-[var(--border-subtle)]">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-[var(--bg-elevated)] text-[var(--text-secondary)]">
                          <tr>
                            {ch.quickTable.headers.map((h, i) => (
                              <th key={i} className="px-3 py-2 font-semibold">
                                <InlineCodeText text={h} />
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--border-subtle)] bg-[var(--bg-canvas)]">
                          {ch.quickTable.rows.map((row, rIdx) => (
                            <tr key={rIdx}>
                              {row.map((cell, cIdx) => (
                                <td key={cIdx} className="px-3 py-2 text-[var(--text-primary)]">
                                  <InlineCodeText text={cell} />
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* Code specimen */}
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
          {/* Filters */}
          <div className="flex flex-col gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="search"
                value={trapQuery}
                onChange={(e) => setTrapQuery(e.target.value)}
                placeholder="Tìm bẫy (vd: sizeof, virtual, friend, static, catch)..."
                aria-label="Tìm kiếm bẫy OOP"
                className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-1.5 pr-3 pl-8 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
              />
            </div>

            <div className="flex items-center gap-2">
              <Filter className="h-3.5 w-3.5 text-[var(--text-muted)]" />
              <select
                aria-label="Lọc theo chủ đề"
                value={trapTopic}
                onChange={(e) => setTrapTopic(e.target.value as TopicId | 'all')}
                className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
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
                className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
              >
                <option value="all">Mọi mức độ</option>
                <option value="high">Hay rớt điểm nhất</option>
                <option value="medium">Mức trung bình</option>
              </select>
            </div>
          </div>

          {filteredTraps.length === 0 ? (
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-12 text-center text-sm text-[var(--text-secondary)]">
              Không có bẫy nào khớp bộ lọc hiện tại.
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {filteredTraps.map((trap, idx) => (
                <article
                  key={trap.id}
                  className="flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-mono font-semibold text-[var(--text-muted)]">
                        #{String(idx + 1).padStart(2, '0')} · {TOPIC_LABELS[trap.topicId]}
                      </span>
                      <span
                        className={`rounded px-2 py-0.5 font-medium ${
                          trap.severity === 'high'
                            ? 'bg-[var(--semantic-fail-soft)] text-[var(--semantic-fail)]'
                            : 'bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                        }`}
                      >
                        {trap.severity === 'high' ? 'Rất dễ dính bẫy' : 'Lưu ý'}
                      </span>
                    </div>

                    <h3 className="text-[14.5px] font-semibold leading-snug text-[var(--text-primary)]">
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

                    <div className="rounded-lg bg-[var(--accent-primary-soft)] px-3 py-2 text-xs leading-relaxed text-[var(--text-primary)]">
                      <strong className="text-[var(--accent-primary)]">Mẹo xử lý nhanh: </strong>
                      <InlineCodeText text={trap.shortcut} />
                    </div>
                  </div>

                  <div className="mt-3 flex justify-end border-t border-[var(--border-subtle)] pt-2.5">
                    <button
                      type="button"
                      onClick={() =>
                        launchPractice({
                          chapterId: 'ALL',
                          filterMode: 'all',
                          topicFilter: trap.topicId,
                        })
                      }
                      className="pressable inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-primary)] hover:underline"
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
          {/* 3-Pass Pacing */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                Chiến thuật 3 vòng cho đề 45 câu / 45 phút
              </h2>
              <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[var(--accent-primary)]">
                <Flame className="h-3.5 w-3.5" />
                Trung bình 60 giây / câu — giữ nhịp vòng 1 dưới 35 giây
              </span>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              {SPEED_STRATEGIES.passes.map((p) => (
                <article
                  key={p.pass}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
                >
                  <span className="inline-block rounded bg-[var(--accent-primary-soft)] px-2 py-0.5 font-mono text-xs font-semibold text-[var(--accent-primary)]">
                    {p.timeWindow}
                  </span>
                  <h3 className="mt-2 text-sm font-semibold text-[var(--text-primary)]">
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
          </section>

          {/* Elimination Tactics */}
          <section className="space-y-4">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              4 kỹ thuật loại trừ đáp án siêu tốc
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {SPEED_STRATEGIES.eliminations.map((el) => (
                <article
                  key={el.title}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
                >
                  <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                    <InlineCodeText text={el.title} />
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                    <strong className="text-[var(--text-primary)]">Khi gặp: </strong>
                    <InlineCodeText text={el.when} />
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--text-primary)]">
                    <strong className="text-[var(--accent-primary)]">Cách làm: </strong>
                    <InlineCodeText text={el.how} />
                  </p>
                </article>
              ))}
            </div>
          </section>

          {/* 60s Pre-Exam Checklist */}
          <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <CheckSquare className="h-4 w-4 text-[var(--accent-primary)]" />
                <h2 className="text-base font-semibold text-[var(--text-primary)]">
                  Checklist 60 giây trước khi bấm bắt đầu thi
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('exam')}
                className="pressable inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-semibold text-[var(--accent-on-primary)]"
              >
                <Timer className="h-3.5 w-3.5" />
                <span>Áp dụng vào Thi thử ngay</span>
              </button>
            </div>

            <ol className="mt-4 grid gap-2.5 sm:grid-cols-2">
              {SPEED_STRATEGIES.checklist.map((item, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 rounded-lg bg-[var(--bg-canvas)] px-3 py-2.5 text-xs leading-relaxed text-[var(--text-primary)]"
                >
                  <span className="font-mono font-semibold text-[var(--accent-primary)]">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span>
                    <InlineCodeText text={item} />
                  </span>
                </li>
              ))}
            </ol>
          </section>
        </div>
      )}
    </div>
  );
}
