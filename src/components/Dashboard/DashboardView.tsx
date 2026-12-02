import { ArrowRight, Calendar, ChevronRight } from 'lucide-react';
import { useMemo } from 'react';
import { CHAPTERS_META } from '../../data/chapters';
import { useArena } from '../../context/ArenaContext';
import { computeStudyPlan, formatShortDateVi } from '../../lib/schedule';
import { getLocalDateKey } from '../../lib/storage';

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
      ? `Còn ${studyPlan.daysUntilExam} ngày tới kỳ thi (${examDateShort})`
      : studyPlan.daysUntilExam === 0
      ? `Hôm nay là ngày thi (${examDateShort})`
      : `Kỳ thi đã qua (${examDateShort})`;

  const unseenCount = Math.max(0, diagnostics.totalQuestions - diagnostics.attemptedCount);

  const chapterStats = useMemo(() => {
    return CHAPTERS_META.map((meta) => {
      const list = questions.filter((q) => q.chapter === meta.id);
      const total = list.length || meta.estimatedCount;
      const mastered = list.filter((q) => profile.questionProgress[q.id]?.mastered).length;
      const attempted = list.filter(
        (q) => (profile.questionProgress[q.id]?.attempts ?? 0) > 0
      ).length;
      const pct = total > 0 ? Math.round((mastered / total) * 100) : 0;
      return {
        ...meta,
        total,
        mastered,
        attempted,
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
    <div className="mx-auto max-w-5xl space-y-10">
      {/* Open Hero Strip directly on canvas */}
      <section className="flex flex-col justify-between gap-6 border-b border-[var(--border-subtle)] pb-8 sm:flex-row sm:items-end">
        <div className="max-w-xl space-y-3">
          <div className="flex items-center gap-2.5 text-xs text-[var(--text-secondary)]">
            <span className="font-medium text-[var(--text-primary)]">
              Lv.{rankInfo.current.level} · {rankInfo.current.title}
            </span>
            <span className="text-[var(--text-muted)]">/</span>
            <span className="tabular-nums font-mono text-[var(--accent-primary)]">
              {profile.xp} XP
            </span>
            {rankInfo.next && (
              <>
                <span className="text-[var(--text-muted)]">/</span>
                <span className="tabular-nums text-[var(--text-muted)]">
                  còn {rankInfo.xpToNext} XP lên {rankInfo.next.title}
                </span>
              </>
            )}
          </div>

          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-[28px]">
            Lộ trình {studyPlan.hasCustomExamDate ? 'ôn thi cuối kỳ' : '10 ngày'} · C++ OOP
          </h1>
          <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
            Chặng 1 (N1–N3): hoàn tất Chương 1 · Chặng 2 (N4–N7): Chương 2–3 · Chặng 3 (N8–N10): Chương 4–6 &amp; đề thi thật 45 câu / 60 phút.
          </p>

          <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--text-secondary)]">
            <span className="inline-flex items-center gap-1.5 font-medium text-[var(--accent-primary)]">
              <Calendar className="h-3.5 w-3.5" />
              <span>{countdownText}</span>
            </span>
            <label className="inline-flex items-center gap-1.5 text-[var(--text-muted)]">
              <span>Đổi ngày thi:</span>
              <input
                type="date"
                aria-label="Đặt ngày thi"
                value={studyPlan.examDateKey}
                onChange={(e) => setExamDate(e.target.value || null)}
                className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 font-mono text-xs text-[var(--text-primary)]"
              />
            </label>
            {studyPlan.hasCustomExamDate && (
              <button
                type="button"
                onClick={() => setExamDate(null)}
                className="text-[11px] text-[var(--text-muted)] underline-offset-4 hover:text-[var(--text-primary)] hover:underline"
              >
                Mặc định 10 ngày
              </button>
            )}
          </div>

          <div className="pt-1">
            <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
              <span>Tiến độ làm chủ toàn bộ ngân hàng</span>
              <span className="tabular-nums font-mono text-[var(--text-secondary)]">
                {diagnostics.masteredCount}/{diagnostics.totalQuestions} ({overallPct}%)
              </span>
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
              <div
                className="h-full rounded-full bg-[var(--accent-primary)] transition-[width] duration-300"
                style={{ width: `${overallPct}%` }}
              />
            </div>
          </div>
        </div>

        <div className="flex flex-col items-start gap-2.5 sm:items-end">
          <button
            type="button"
            disabled={isLoadingQuestions || questions.length === 0}
            onClick={() => launchPractice({ chapterId: 'ALL', filterMode: smartCta.mode })}
            className="pressable inline-flex items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-on-primary)] hover:opacity-92 disabled:opacity-45"
          >
            <span>{smartCta.label}</span>
            <ArrowRight className="h-4 w-4" />
          </button>

          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => setActiveTab('exam')}
              className="text-xs font-medium text-[var(--text-secondary)] underline-offset-4 transition-colors hover:text-[var(--text-primary)] hover:underline"
            >
              Thi thật 45 câu · 60 phút
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('cheatsheet')}
              className="text-xs font-medium text-[var(--text-secondary)] underline-offset-4 transition-colors hover:text-[var(--text-primary)] hover:underline"
            >
              Mở Sổ mẹo nhớ
            </button>
          </div>
        </div>
      </section>

      {/* Open 4-column Telemetry Strip (no boxed cards) */}
      <section className="grid grid-cols-2 gap-y-6 border-b border-[var(--border-subtle)] pb-8 sm:grid-cols-4 sm:gap-x-6">
        <div className="sm:border-r sm:border-[var(--border-subtle)] sm:pr-4">
          <p className="text-xs text-[var(--text-muted)]">Hôm nay · Chỉ tiêu</p>
          <p className="mt-1 tabular-nums text-2xl font-semibold text-[var(--text-primary)]">
            {todayStats.answered}
            <span className="text-base font-normal text-[var(--text-muted)]">
              /{studyPlan.dynamicDailyTarget}
            </span>
            <span className="ml-1 text-sm font-normal text-[var(--text-muted)]">câu</span>
          </p>
        </div>
        <div className="sm:border-r sm:border-[var(--border-subtle)] sm:pr-4">
          <p className="text-xs text-[var(--text-muted)]">Độ chính xác</p>
          <p className="mt-1 tabular-nums text-2xl font-semibold text-[var(--text-primary)]">
            {profile.totalAnswered > 0 ? `${diagnostics.accuracyPercent}%` : '—'}
          </p>
        </div>
        <div className="sm:border-r sm:border-[var(--border-subtle)] sm:pr-4">
          <p className="text-xs text-[var(--text-muted)]">Combo cao nhất</p>
          <p className="mt-1 tabular-nums text-2xl font-semibold text-[var(--text-primary)]">
            x{profile.bestCombo}
          </p>
        </div>
        <div>
          <p className="text-xs text-[var(--text-muted)]">Sẵn sàng thi</p>
          <p className="mt-1 tabular-nums text-2xl font-semibold text-[var(--accent-primary)]">
            {diagnostics.readinessScore}%
          </p>
        </div>
      </section>

      {/* Editorial 2-Column Split */}
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        {/* Left: All 6 Chapters + Quick Filter Links */}
        <div className="space-y-8 lg:col-span-7">
          <section>
            <div className="mb-3 flex items-baseline justify-between">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                Các chương ôn tập
              </h2>
              <span className="tabular-nums text-xs text-[var(--text-muted)]">
                {questions.length} câu đã biên dịch kiểm chứng
              </span>
            </div>

            <div className="divide-y divide-[var(--border-subtle)] border-t border-b border-[var(--border-subtle)]">
              {chapterStats.map((ch) => (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => launchPractice({ chapterId: ch.id, filterMode: 'all' })}
                  className="hover-row pressable group flex w-full items-center justify-between gap-4 px-2 py-3.5 text-left"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-xs font-semibold text-[var(--accent-primary)]">
                        {ch.id}
                      </span>
                      <span className="truncate text-sm font-medium text-[var(--text-primary)]">
                        {ch.title.replace(/^Chương \d+( & Đề tổng hợp)?:\s*/i, '')}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-[var(--text-muted)]">
                      {ch.subtitle}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-3">
                    <div className="hidden w-20 sm:block">
                      <div className="h-1 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                        <div
                          className="h-full rounded-full bg-[var(--semantic-pass)] transition-[width] duration-300"
                          style={{ width: `${ch.pct}%` }}
                        />
                      </div>
                    </div>
                    <span className="tabular-nums font-mono text-xs text-[var(--text-secondary)]">
                      {ch.mastered}/{ch.total}
                    </span>
                    <ChevronRight className="h-4 w-4 text-[var(--text-muted)] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[var(--text-primary)]" />
                  </div>
                </button>
              ))}
            </div>
          </section>

          {/* Quiet quick queues */}
          <section>
            <h2 className="mb-3 text-base font-semibold text-[var(--text-primary)]">
              Phiên luyện nhanh
            </h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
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
                  className="pressable rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-3 text-left transition-colors hover:border-[var(--border-strong)]"
                >
                  <p className="text-xs text-[var(--text-secondary)]">{q.label}</p>
                  <p className="mt-1 tabular-nums font-mono text-lg font-semibold text-[var(--text-primary)]">
                    {q.count}
                  </p>
                </button>
              ))}
            </div>
          </section>
        </div>

        {/* Right: Topic Weaknesses & Next Achievements */}
        <div className="space-y-8 lg:col-span-5">
          <section>
            <div className="mb-3 flex items-baseline justify-between">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                Chủ đề cần ưu tiên
              </h2>
              <span className="text-xs text-[var(--text-muted)]">Bấm dòng để luyện</span>
            </div>

            <div className="divide-y divide-[var(--border-subtle)] border-t border-b border-[var(--border-subtle)]">
              {diagnostics.topicStats.slice(0, 6).map((stat) => {
                const hasData = stat.attempts > 0;
                const barColor = !hasData
                  ? 'var(--border-strong)'
                  : stat.accuracy >= 80
                  ? 'var(--semantic-pass)'
                  : stat.accuracy >= 55
                  ? 'var(--accent-primary)'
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
                    className="hover-row pressable w-full px-2 py-2.5 text-left"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="truncate font-medium text-[var(--text-primary)]">
                        {stat.label}
                      </span>
                      <span className="shrink-0 tabular-nums font-mono text-[var(--text-secondary)]">
                        {hasData ? `${stat.accuracy}%` : '—'} · {stat.attemptedQuestions}/
                        {stat.totalQuestions}
                      </span>
                    </div>
                    <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                      <div
                        className="h-full rounded-full transition-[width] duration-300"
                        style={{
                          width: `${hasData ? Math.max(5, stat.accuracy) : 0}%`,
                          backgroundColor: barColor,
                        }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>

            <p className="mt-3 text-xs leading-relaxed text-[var(--text-muted)]">
              {diagnostics.compileTrapInsight}
            </p>
          </section>

          <section>
            <div className="mb-3 flex items-baseline justify-between">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                Mục tiêu kế tiếp
              </h2>
              <button
                type="button"
                onClick={() => setActiveTab('achievements')}
                className="text-xs font-medium text-[var(--accent-primary)] hover:underline"
              >
                Xem toàn bộ
              </button>
            </div>

            <div className="divide-y divide-[var(--border-subtle)] border-t border-b border-[var(--border-subtle)]">
              {nextAchievements.length === 0 ? (
                <p className="py-4 text-xs text-[var(--text-secondary)]">
                  Bạn đã mở khóa toàn bộ thành tựu.
                </p>
              ) : (
                nextAchievements.map((ach) => (
                  <div key={ach.id} className="py-3">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-sm font-medium text-[var(--text-primary)]">
                        {ach.title}
                      </span>
                      <span className="tabular-nums font-mono text-xs text-[var(--accent-primary)]">
                        {ach.current}/{ach.target}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-[var(--text-muted)]">{ach.description}</p>
                    <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                      <div
                        className="h-full rounded-full bg-[var(--accent-primary)] transition-[width] duration-300"
                        style={{ width: `${ach.percent}%` }}
                      />
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
