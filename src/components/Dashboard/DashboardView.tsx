import {
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Compass,
  Flame,
  Sparkles,
  Terminal,
} from 'lucide-react';
import { useMemo } from 'react';
import { CHAPTERS_META } from '../../data/chapters';
import { useArena } from '../../context/ArenaContext';
import { computeStudyPlan, formatShortDateVi } from '../../lib/schedule';
import { getLocalDateKey } from '../../lib/storage';

const CHAPTER_SHOWCASE: Record<
  string,
  {
    frameGradient: string;
    highlights: string[];
  }
> = {
  C1: {
    frameGradient: 'linear-gradient(135deg, #111318 0%, #272B36 100%)',
    highlights: ['Class, access & Initializer List', 'Const, static & friend function', 'Con trỏ, new/delete & destructor'],
  },
  C2: {
    frameGradient: 'linear-gradient(135deg, #7C2D12 0%, #C2410C 100%)',
    highlights: ['Tham chiếu bí danh & đối số mặc định', 'Bẫy sizeof(++x) không thực thi', 'Scope, static cục bộ & ép kiểu'],
  },
  C3: {
    frameGradient: 'linear-gradient(135deg, #3B0764 0%, #6D28D9 100%)',
    highlights: ['Thứ tự Constructor & Destructor', 'Kế thừa private mặc định & Name Hiding', 'Đa kế thừa & phạm vi truy cập'],
  },
  C4: {
    frameGradient: 'linear-gradient(135deg, #14532D 0%, #4D7C0F 100%)',
    highlights: ['Virtual method & liên kết động', 'Lớp trừu tượng & hàm thuần ảo = 0', 'Virtual destructor & Object Slicing'],
  },
  C5: {
    frameGradient: 'linear-gradient(135deg, #1E293B 0%, #475569 100%)',
    highlights: ['Toán tử thành viên vs hàm bạn', 'Tiền tố ++x vs hậu tố x++(int)', 'Nạp chồng <<, >>, [] & new/delete'],
  },
  C6: {
    frameGradient: 'linear-gradient(135deg, #134E4A 0%, #0F766E 100%)',
    highlights: ['Function & Class Template', 'Suy luận kiểu T không ép ngầm', 'Thứ tự bắt try / throw / catch'],
  },
};

export function DashboardView() {
  const {
    questions,
    isLoadingQuestions,
    profile,
    diagnostics,
    achievementStates,
    rankInfo,
    launchPractice,
    setActiveTab,
    setExamDate,
  } = useArena();

  const todayStats = profile.activityByDate[getLocalDateKey()] ?? {
    answered: 0,
    correct: 0,
    xp: 0,
  };

  const studyPlan = useMemo(
    () => computeStudyPlan(profile, questions),
    [profile, questions]
  );

  const examDateShort = formatShortDateVi(studyPlan.examDateKey);
  const countdownText =
    studyPlan.daysUntilExam > 0
      ? `Còn ${studyPlan.daysUntilExam} ngày (${examDateShort})`
      : studyPlan.daysUntilExam === 0
      ? `Hôm nay thi (${examDateShort})`
      : `Đã qua (${examDateShort})`;

  const unseenCount = Math.max(0, diagnostics.totalQuestions - diagnostics.attemptedCount);

  const chapterStats = useMemo(() => {
    return CHAPTERS_META.map((meta) => {
      const list = questions.filter((q) => q.chapter === meta.id);
      const total = list.length || meta.estimatedCount;
      const mastered = list.filter((q) => profile.questionProgress[q.id]?.mastered).length;
      const pct = total > 0 ? Math.round((mastered / total) * 100) : 0;
      return {
        ...meta,
        total,
        mastered,
        pct,
      };
    });
  }, [profile.questionProgress, questions]);

  const smartCta = useMemo(() => {
    if (diagnostics.dueCount > 0) {
      return {
        label: `Ôn ${diagnostics.dueCount} câu đến hạn`,
        sub: 'Ưu tiên câu từng sai và đến chu kỳ nhắc lại',
        mode: 'due' as const,
      };
    }
    if (diagnostics.weakCount > 0) {
      return {
        label: `Xử lý ${diagnostics.weakCount} câu còn yếu`,
        sub: 'Tập trung dứt điểm các bẫy vừa nhầm',
        mode: 'wrong' as const,
      };
    }
    if (unseenCount > 0) {
      return {
        label: `Luyện tiếp (${unseenCount} câu mới)`,
        sub: 'Ngân hàng C1–C6 đã kiểm chứng bằng g++17',
        mode: 'unseen' as const,
      };
    }
    return {
      label: 'Luyện tập tổng hợp',
      sub: 'Ôn lại toàn bộ ngân hàng câu hỏi để giữ phong độ',
      mode: 'all' as const,
    };
  }, [diagnostics.dueCount, diagnostics.weakCount, unseenCount]);

  const nextAchievements = useMemo(() => {
    return achievementStates
      .filter((a) => !a.unlocked)
      .sort((a, b) => b.percent - a.percent || a.xpReward - b.xpReward)
      .slice(0, 3);
  }, [achievementStates]);

  const overallPct =
    diagnostics.totalQuestions > 0
      ? Math.round((diagnostics.masteredCount / diagnostics.totalQuestions) * 100)
      : 0;

  return (
    <div className="space-y-20">
      {/* SECTION 1: Centered Editorial Hero + Framed Live Study Cockpit (notion.com/vi hero) */}
      <section className="pt-4 text-center sm:pt-8">
        <h1 className="mx-auto max-w-3xl text-4xl leading-[1.06] font-semibold tracking-[-0.035em] text-[var(--text-primary)] sm:text-[60px]">
          Bộ não ôn thi cuối kỳ C++ OOP.
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-[var(--text-secondary)] sm:text-[18px]">
          {questions.length || 583} câu hỏi đã biên dịch kiểm chứng bằng g++17, lộ trình bám ngày thi và cẩm nang đọc code trong 38 giây.
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            disabled={isLoadingQuestions || questions.length === 0}
            onClick={() => launchPractice({ chapterId: 'ALL', filterMode: smartCta.mode })}
            className="notion-pill-primary pressable inline-flex items-center gap-2 px-6 py-2.5 text-[15px] disabled:opacity-45"
          >
            <span>{smartCta.label}</span>
            <ArrowRight className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('guide')}
            className="notion-pill-secondary pressable inline-flex items-center gap-2 px-6 py-2.5 text-[15px]"
          >
            <Compass className="h-4 w-4" />
            <span>Đọc lý thuyết &amp; Luồng code</span>
          </button>
        </div>

        {/* Framed macOS Live Cockpit Showcase */}
        <div
          className="mt-10 overflow-hidden rounded-[22px] p-3.5 sm:p-7"
          style={{
            background:
              'radial-gradient(circle at 65% 15%, rgba(217, 70, 22, 0.72) 0%, transparent 45%), linear-gradient(135deg, #102A20 0%, #1B4D3E 38%, #2A634C 70%, #7C3AED 135%)',
          }}
        >
          <div className="overflow-hidden rounded-[16px] border border-black/10 bg-[var(--bg-surface)] text-left shadow-2xl dark:border-white/15">
            {/* macOS Window Chrome Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-callout)] px-4 py-2.5">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5" aria-hidden="true">
                  <span className="h-2.5 w-2.5 rounded-full bg-[var(--border-strong)]" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[var(--border-strong)]" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[var(--border-strong)]" />
                </div>
                <span className="rounded-md bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] shadow-2xs">
                  Lộ trình {studyPlan.hasCustomExamDate ? 'cuối kỳ' : '10 ngày'} · {countdownText}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 text-xs">
                <label className="inline-flex items-center gap-1.5 rounded-md bg-[var(--bg-surface)] px-2 py-1 text-[var(--text-secondary)]">
                  <Calendar className="h-3.5 w-3.5 text-[var(--accent-ink)]" />
                  <input
                    type="date"
                    aria-label="Đặt ngày thi"
                    value={studyPlan.examDateKey}
                    onChange={(e) => setExamDate(e.target.value || null)}
                    className="bg-transparent font-mono text-xs text-[var(--text-primary)] outline-none"
                  />
                </label>
                {studyPlan.hasCustomExamDate && (
                  <button
                    type="button"
                    onClick={() => setExamDate(null)}
                    className="rounded-md px-2 py-1 text-[11px] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                  >
                    10 ngày
                  </button>
                )}
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-surface)] px-2.5 py-1 font-mono text-[11px] font-medium text-[var(--text-primary)]">
                  <Flame className="h-3.5 w-3.5 text-[var(--semantic-warn)]" />
                  Lv.{rankInfo.current.level} · {profile.xp} XP
                </span>
              </div>
            </div>

            {/* Live Window Workspace Body */}
            <div className="p-5 sm:p-7">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                  <h2 className="text-xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-2xl">
                    Tiến độ làm chủ ngân hàng
                  </h2>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    {smartCta.sub} · Chỉ tiêu hôm nay:{' '}
                    <strong className="font-mono text-[var(--text-primary)]">
                      {studyPlan.dynamicDailyTarget} câu/ngày
                    </strong>
                  </p>
                </div>

                <span className="tabular-nums font-mono text-sm font-semibold text-[var(--text-primary)]">
                  {diagnostics.masteredCount}/{diagnostics.totalQuestions} câu ({overallPct}%)
                </span>
              </div>

              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[var(--bg-callout)]">
                <div
                  className="h-full rounded-full bg-[var(--accent-ink)] transition-[width] duration-300"
                  style={{ width: `${overallPct}%` }}
                />
              </div>

              {/* 4 Live Telemetry Cells */}
              <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl bg-[var(--bg-callout)] px-4 py-3.5">
                  <p className="text-xs text-[var(--text-muted)]">Hôm nay · Chỉ tiêu</p>
                  <p className="mt-1 tabular-nums text-2xl font-semibold text-[var(--text-primary)]">
                    {todayStats.answered}
                    <span className="text-sm font-normal text-[var(--text-muted)]">
                      /{studyPlan.dynamicDailyTarget}
                    </span>
                  </p>
                </div>
                <div className="rounded-xl bg-[var(--bg-callout)] px-4 py-3.5">
                  <p className="text-xs text-[var(--text-muted)]">Độ chính xác</p>
                  <p className="mt-1 tabular-nums text-2xl font-semibold text-[var(--text-primary)]">
                    {profile.totalAnswered > 0 ? `${diagnostics.accuracyPercent}%` : '—'}
                  </p>
                </div>
                <div className="rounded-xl bg-[var(--bg-callout)] px-4 py-3.5">
                  <p className="text-xs text-[var(--text-muted)]">Combo cao nhất</p>
                  <p className="mt-1 tabular-nums text-2xl font-semibold text-[var(--text-primary)]">
                    x{profile.bestCombo}
                  </p>
                </div>
                <div className="rounded-xl bg-[var(--bg-callout)] px-4 py-3.5">
                  <p className="text-xs text-[var(--text-muted)]">Sẵn sàng thi</p>
                  <p className="mt-1 tabular-nums text-2xl font-semibold text-[var(--accent-ink)]">
                    {diagnostics.readinessScore}%
                  </p>
                </div>
              </div>

              {/* Quick-Queue Dock Pills */}
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
                <div className="flex flex-wrap items-center gap-2">
                  {[
                    { label: 'Chưa làm', count: unseenCount, mode: 'unseen' as const },
                    { label: 'Hay sai', count: diagnostics.weakCount, mode: 'wrong' as const },
                    { label: 'Đến hạn ôn', count: diagnostics.dueCount, mode: 'due' as const },
                    { label: 'Đánh dấu', count: diagnostics.flaggedCount, mode: 'flagged' as const },
                  ].map((q) => (
                    <button
                      key={q.mode}
                      type="button"
                      onClick={() => launchPractice({ chapterId: 'ALL', filterMode: q.mode })}
                      className="pressable inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-callout)]"
                    >
                      <span>{q.label}</span>
                      <span className="tabular-nums font-mono text-[var(--text-muted)]">
                        {q.count}
                      </span>
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setActiveTab('cheatsheet')}
                  className="text-xs font-medium text-[var(--accent-ink)] hover:underline"
                >
                  Mở Sổ mẹo nhớ →
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: 3-Column Editorial Value Rhythm (notion.com/vi section 3) */}
      <section className="space-y-8">
        <h2 className="max-w-2xl text-3xl leading-[1.08] font-semibold tracking-[-0.03em] text-[var(--text-primary)] sm:text-[44px]">
          Mọi công cụ ôn thi, ở cùng một nơi.
        </h2>

        <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
          <div>
            <h3 className="text-[16px] font-semibold text-[var(--text-primary)]">
              583 câu chuẩn đề cuối kỳ
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
              Bao phủ trọn bộ đề luyện C1–C6. Mọi đoạn mã C++ đều được kiểm chứng bằng <code className="font-mono text-xs">g++ -std=c++17</code> và giải thích từng bước.
            </p>
          </div>
          <div>
            <h3 className="text-[16px] font-semibold text-[var(--text-primary)]">
              Luồng đọc code 38 giây
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
              Đọc đáp án trước, nhảy thẳng vào <code className="font-mono text-xs">main()</code>, quét 5 cờ đỏ và trace vòng đời LIFO để tránh toàn bộ 15 bẫy kinh điển.
            </p>
          </div>
          <div>
            <h3 className="text-[16px] font-semibold text-[var(--text-primary)]">
              Ôn ngắt quãng &amp; đảo A–D
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
              Tự động nhắc lại các câu bạn hay sai theo chu kỳ Spaced Repetition và đảo vị trí đáp án để chống học vẹt chữ cái.
            </p>
          </div>
        </div>
      </section>

      {/* SECTION 3: Framed Chapter Showcase Cards (notion.com/vi section 4) */}
      <section className="space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="max-w-2xl text-3xl leading-[1.08] font-semibold tracking-[-0.03em] text-[var(--text-primary)] sm:text-[44px]">
            6 chương trọng tâm từ cơ bản đến nâng cao.
          </h2>

          <button
            type="button"
            onClick={() => launchPractice({ chapterId: 'ALL', filterMode: 'all' })}
            className="notion-pill-primary pressable px-5 py-2 text-sm"
          >
            Luyện toàn bộ {questions.length || 583} câu
          </button>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {chapterStats.map((ch) => {
            const themeCfg = CHAPTER_SHOWCASE[ch.id] ?? CHAPTER_SHOWCASE.C1;
            const shortTitle = ch.title.replace(/^Chương \d+( & Đề tổng hợp)?:\s*/i, '');

            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => launchPractice({ chapterId: ch.id, filterMode: 'all' })}
                className="group flex flex-col overflow-hidden rounded-[20px] p-3.5 pb-0 text-left transition-transform duration-200 hover:-translate-y-1"
                style={{ background: themeCfg.frameGradient }}
              >
                {/* Top atmospheric brand header */}
                <div className="flex items-center justify-between gap-2 px-2 pb-3 text-white">
                  <span className="text-lg font-bold tracking-tight">{ch.id}</span>
                  <span className="rounded-full bg-white/18 px-2.5 py-0.5 font-mono text-xs font-medium backdrop-blur-xs">
                    {ch.mastered}/{ch.total} câu
                  </span>
                </div>

                {/* Inner crisp Notion workspace sheet */}
                <div className="flex flex-1 flex-col justify-between rounded-t-[14px] bg-[var(--bg-surface)] p-4 shadow-sm">
                  <div>
                    <div className="mb-2.5 flex items-center justify-between">
                      <div className="flex items-center gap-1" aria-hidden="true">
                        <span className="h-2 w-2 rounded-full bg-[var(--border-strong)]" />
                        <span className="h-2 w-2 rounded-full bg-[var(--border-strong)]" />
                        <span className="h-2 w-2 rounded-full bg-[var(--border-strong)]" />
                      </div>
                      <span className="font-mono text-[11px] text-[var(--text-muted)]">
                        {ch.pct}%
                      </span>
                    </div>

                    <h3 className="text-[15px] font-semibold leading-snug text-[var(--text-primary)]">
                      {shortTitle}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                      {ch.subtitle}
                    </p>

                    <ul className="mt-3.5 space-y-1.5 border-t border-[var(--border-subtle)] pt-3">
                      {themeCfg.highlights.map((hl) => (
                        <li
                          key={hl}
                          className="flex items-center gap-2 text-xs text-[var(--text-secondary)]"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--accent-ink)]" />
                          <span className="truncate">{hl}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-4 pt-3">
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-callout)]">
                      <div
                        className="h-full rounded-full bg-[var(--semantic-pass)] transition-[width] duration-300"
                        style={{ width: `${ch.pct}%` }}
                      />
                    </div>
                    <div className="mt-2.5 flex items-center justify-between text-xs font-medium text-[var(--text-primary)]">
                      <span>Vào luyện {ch.id}</span>
                      <ChevronRight className="h-3.5 w-3.5 text-[var(--text-muted)] transition-transform duration-150 group-hover:translate-x-0.5" />
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* SECTION 4: Stacked Topic Cards + Next Goals (notion.com/vi section 3 split) */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-[24px] bg-[var(--bg-callout)] p-6 sm:p-7 lg:col-span-7">
          <div className="mb-4 flex items-baseline justify-between">
            <h2 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
              Chủ đề cần ưu tiên
            </h2>
            <span className="text-xs text-[var(--text-muted)]">Bấm thẻ để luyện</span>
          </div>

          <div className="space-y-2.5">
            {diagnostics.topicStats.slice(0, 6).map((stat) => {
              const hasData = stat.attempts > 0;
              const barColor = !hasData
                ? 'var(--border-strong)'
                : stat.accuracy >= 80
                ? 'var(--semantic-pass)'
                : stat.accuracy >= 55
                ? 'var(--accent-ink)'
                : 'var(--semantic-fail)';

              return (
                <button
                  key={stat.topicId}
                  type="button"
                  onClick={() =>
                    launchPractice({
                      chapterId: 'ALL',
                      filterMode: 'all',
                      topicFilter: stat.topicId,
                    })
                  }
                  className="pressable block w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 text-left transition-colors hover:border-[var(--border-strong)]"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="flex items-center gap-2 font-medium text-[var(--text-primary)]">
                      <Terminal className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                      <span className="truncate">{stat.label}</span>
                    </span>
                    <span className="shrink-0 tabular-nums font-mono text-[var(--text-secondary)]">
                      {hasData ? `${stat.accuracy}%` : '—'} · {stat.attemptedQuestions}/
                      {stat.totalQuestions}
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-callout)]">
                    <div
                      className="h-full rounded-full transition-[width] duration-300"
                      style={{
                        width: `${hasData ? Math.max(6, stat.accuracy) : 0}%`,
                        backgroundColor: barColor,
                      }}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          <p className="mt-4 text-xs leading-relaxed text-[var(--text-secondary)]">
            {diagnostics.compileTrapInsight}
          </p>
        </div>

        <div className="flex flex-col justify-between gap-6 rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-7 lg:col-span-5">
          <div>
            <div className="mb-4 flex items-baseline justify-between">
              <h2 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
                Mục tiêu kế tiếp
              </h2>
              <button
                type="button"
                onClick={() => setActiveTab('achievements')}
                className="text-xs font-medium text-[var(--accent-ink)] hover:underline"
              >
                Xem toàn bộ →
              </button>
            </div>

            <div className="space-y-3">
              {nextAchievements.length === 0 ? (
                <p className="py-4 text-xs text-[var(--text-secondary)]">
                  Bạn đã mở khóa toàn bộ thành tựu.
                </p>
              ) : (
                nextAchievements.map((ach) => (
                  <div
                    key={ach.id}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-sm font-medium text-[var(--text-primary)]">
                        {ach.title}
                      </span>
                      <span className="tabular-nums font-mono text-xs text-[var(--accent-ink)]">
                        {ach.current}/{ach.target}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-[var(--text-muted)]">{ach.description}</p>
                    <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-callout)]">
                      <div
                        className="h-full rounded-full bg-[var(--accent-ink)] transition-[width] duration-300"
                        style={{ width: `${ach.percent}%` }}
                      />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setActiveTab('guide')}
            className="pressable flex items-center justify-between gap-3 rounded-2xl bg-[var(--tint-blue)] p-4 text-left transition-opacity hover:opacity-90"
          >
            <div className="flex items-start gap-3">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-ink)]" />
              <div>
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  Cẩm nang Lý thuyết &amp; 15 Bẫy
                </p>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  Nắm quy trình đọc code 38s trước khi bấm thi thử.
                </p>
              </div>
            </div>
            <BookOpen className="h-4 w-4 shrink-0 text-[var(--accent-ink)]" />
          </button>
        </div>
      </section>

      {/* SECTION 5: Closing Editorial CTA (home_footer.png archetype) */}
      <section className="py-10 text-center sm:py-14">
        <h2 className="mx-auto max-w-2xl text-3xl leading-[1.08] font-semibold tracking-[-0.03em] text-[var(--text-primary)] sm:text-[48px]">
          Sẵn sàng bứt phá điểm cuối kỳ.
        </h2>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => setActiveTab('exam')}
            className="notion-pill-primary pressable px-6 py-2.5 text-[15px]"
          >
            Bắt đầu thi thử 45 câu
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('guide')}
            className="notion-pill-secondary pressable px-6 py-2.5 text-[15px]"
          >
            Đọc lại 15 bẫy kinh điển
          </button>
        </div>
      </section>
    </div>
  );
}
