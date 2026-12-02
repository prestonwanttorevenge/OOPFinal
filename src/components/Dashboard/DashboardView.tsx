import {
  AlertTriangle,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  ChevronRight,
  Crosshair,
  Flame,
  Lock,
  Sparkles,
  Target,
  Zap,
} from 'lucide-react';
import { useMemo } from 'react';
import { CHAPTERS_META } from '../../data/chapters';
import { useArena } from '../../context/ArenaContext';
import { getLocalDateKey } from '../../lib/storage';
import { AchievementIcon } from '../AchievementIcon';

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
  } = useArena();

  const todayStats = profile.activityByDate[getLocalDateKey()] ?? {
    answered: 0,
    correct: 0,
    xp: 0,
  };

  const unseenCount = Math.max(0, diagnostics.totalQuestions - diagnostics.attemptedCount);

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
        sub: 'Tập trung dứt điểm những bẫy bạn vừa nhầm',
        mode: 'wrong' as const,
      };
    }
    if (unseenCount > 0) {
      return {
        label: `Chinh phục câu mới (${unseenCount} câu)`,
        sub: 'Tiếp tục lộ trình Chương 1 với code C++ chuẩn g++17',
        mode: 'unseen' as const,
      };
    }
    return {
      label: 'Luyện tập tổng hợp Chương 1',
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

  const unlockedCount = achievementStates.filter((a) => a.unlocked).length;

  return (
    <div className="space-y-6">
      {/* Rank & Readiness Strip */}
      <section className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <span
                className="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-xs font-semibold"
                style={{
                  borderColor: `${rankInfo.current.badgeColor}55`,
                  backgroundColor: `${rankInfo.current.badgeColor}18`,
                  color: rankInfo.current.badgeColor,
                }}
              >
                Lv.{rankInfo.current.level} · {rankInfo.current.title}
              </span>
              <span className="font-mono text-xs text-[var(--text-secondary)]">
                {profile.xp} XP
              </span>
              {rankInfo.next && (
                <span className="text-xs text-[var(--text-muted)]">
                  · Còn {rankInfo.xpToNext} XP lên{' '}
                  <span className="font-medium text-[var(--text-secondary)]">
                    {rankInfo.next.title}
                  </span>
                </span>
              )}
            </div>

            <div className="max-w-xl">
              <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${rankInfo.progressPercent}%`,
                    backgroundColor: rankInfo.current.badgeColor,
                  }}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[var(--text-secondary)]">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-[var(--semantic-pass)]" />
                Hôm nay:{' '}
                <strong className="font-mono text-[var(--text-primary)]">
                  {todayStats.answered}
                </strong>{' '}
                câu
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Target className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                Độ chính xác:{' '}
                <strong className="font-mono text-[var(--text-primary)]">
                  {profile.totalAnswered > 0 ? `${diagnostics.accuracyPercent}%` : '—'}
                </strong>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Zap className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
                Best Combo:{' '}
                <strong className="font-mono text-[var(--text-primary)]">
                  x{profile.bestCombo}
                </strong>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Flame className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
                Streak:{' '}
                <strong className="font-mono text-[var(--text-primary)]">
                  {profile.currentStreak} ngày
                </strong>
              </span>
            </div>
          </div>

          <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center lg:flex-col lg:items-end">
            <button
              type="button"
              disabled={isLoadingQuestions || questions.length === 0}
              onClick={() =>
                launchPractice({
                  chapterId: 'C1',
                  filterMode: smartCta.mode,
                })
              }
              className="inline-flex items-center gap-2 rounded-md bg-[var(--accent-primary)] px-4 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              <span>{smartCta.label}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            <span className="text-xs text-[var(--text-muted)]">{smartCta.sub}</span>
          </div>
        </div>
      </section>

      {/* Main 2-column workbench grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Chapter Library */}
        <div className="space-y-4 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h1 className="text-base font-semibold text-[var(--text-primary)]">
              Ngân hàng câu hỏi theo chương
            </h1>
            <span className="font-mono text-xs text-[var(--text-muted)]">
              Đã thành thạo {diagnostics.masteredCount}/{diagnostics.totalQuestions} câu C1
            </span>
          </div>

          {/* Active Chapter 1 Card */}
          <div className="rounded-lg border border-[var(--accent-primary)]/40 bg-[var(--bg-surface)] p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-[var(--accent-primary-soft)] px-2 py-0.5 font-mono text-xs font-semibold text-[var(--accent-primary)]">
                    C1 · ĐANG HOẠT ĐỘNG
                  </span>
                  <span className="font-mono text-xs text-[var(--text-muted)]">
                    {isLoadingQuestions ? '...' : `${questions.length} câu hỏi · g++17 verified`}
                  </span>
                </div>
                <h2 className="text-lg font-semibold text-[var(--text-primary)]">
                  {CHAPTERS_META[0].title}
                </h2>
                <p className="text-sm text-[var(--text-secondary)]">
                  {CHAPTERS_META[0].subtitle}
                </p>
              </div>
            </div>

            {/* Mastery progress bar */}
            <div className="mt-4 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[var(--text-secondary)]">
                  Chặng 1 (3 ngày xong C1 · mục tiêu ~{Math.ceil(Math.max(1, diagnostics.totalQuestions) / 3)} câu/ngày · còn {unseenCount} câu)
                </span>
                <span className="font-mono font-semibold text-[var(--text-primary)]">
                  {diagnostics.totalQuestions > 0
                    ? Math.round(
                        (diagnostics.masteredCount / diagnostics.totalQuestions) * 100
                      )
                    : 0}
                  %
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                <div
                  className="h-full rounded-full bg-[var(--semantic-pass)] transition-all duration-300"
                  style={{
                    width: `${
                      diagnostics.totalQuestions > 0
                        ? Math.round(
                            (diagnostics.masteredCount / diagnostics.totalQuestions) * 100
                          )
                        : 0
                    }%`,
                  }}
                />
              </div>
            </div>

            {/* Quick launch mode chips */}
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
              <button
                type="button"
                onClick={() => launchPractice({ chapterId: 'C1', filterMode: 'unseen' })}
                className="flex items-center justify-between rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-left text-xs transition-colors hover:border-[var(--accent-primary)]"
              >
                <span className="text-[var(--text-secondary)]">Chưa làm</span>
                <span className="font-mono font-semibold text-[var(--text-primary)]">
                  {unseenCount}
                </span>
              </button>

              <button
                type="button"
                onClick={() => launchPractice({ chapterId: 'C1', filterMode: 'wrong' })}
                className="flex items-center justify-between rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-left text-xs transition-colors hover:border-[var(--semantic-fail)]"
              >
                <span className="text-[var(--text-secondary)]">Hay sai</span>
                <span className="font-mono font-semibold text-[var(--semantic-fail)]">
                  {diagnostics.weakCount}
                </span>
              </button>

              <button
                type="button"
                onClick={() => launchPractice({ chapterId: 'C1', filterMode: 'flagged' })}
                className="flex items-center justify-between rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-left text-xs transition-colors hover:border-[var(--accent-gold)]"
              >
                <span className="inline-flex items-center gap-1 text-[var(--text-secondary)]">
                  <Bookmark className="h-3 w-3 text-[var(--accent-gold)]" />
                  Đánh dấu
                </span>
                <span className="font-mono font-semibold text-[var(--accent-gold)]">
                  {diagnostics.flaggedCount}
                </span>
              </button>

              <button
                type="button"
                onClick={() => launchPractice({ chapterId: 'C1', filterMode: 'all' })}
                className="flex items-center justify-between rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-left text-xs transition-colors hover:border-[var(--border-strong)]"
              >
                <span className="text-[var(--text-secondary)]">Tất cả</span>
                <span className="font-mono font-semibold text-[var(--text-primary)]">
                  {diagnostics.totalQuestions}
                </span>
              </button>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => launchPractice({ chapterId: 'C1', filterMode: 'all' })}
                className="inline-flex items-center gap-1.5 rounded-md bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] ring-1 ring-[var(--border-strong)] transition-colors hover:bg-[var(--accent-primary-soft)] hover:text-[var(--accent-primary)]"
              >
                <span>Mở bàn luyện Chương 1</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('exam')}
                className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] px-3.5 py-2 text-xs font-semibold text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
              >
                <span>Làm đề thi thử bấm giờ</span>
              </button>
            </div>
          </div>

          {/* Upcoming Chapters Roadmap */}
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 py-2.5">
              <span className="text-xs font-semibold text-[var(--text-secondary)]">
                Lộ trình các chương tiếp theo (Đợt 2)
              </span>
              <span className="font-mono text-[11px] text-[var(--text-muted)]">
                ~440 câu từ nguồn gốc
              </span>
            </div>
            <div className="divide-y divide-[var(--border-subtle)]">
              {CHAPTERS_META.slice(1).map((ch) => (
                <div
                  key={ch.id}
                  className="flex items-center justify-between gap-3 px-4 py-3 opacity-80"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-[var(--text-muted)]">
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
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="font-mono text-xs text-[var(--text-muted)]">
                      ~{ch.estimatedCount} câu
                    </span>
                    <span className="inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-0.5 text-[11px] text-[var(--text-muted)]">
                      <Lock className="h-3 w-3" />
                      Đợt 2
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Personal Diagnostic & Next Achievements */}
        <div className="space-y-4 lg:col-span-5">
          {/* Personal Diagnostics */}
          <section className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Crosshair className="h-4 w-4 text-[var(--accent-primary)]" />
                <h2 className="text-base font-semibold text-[var(--text-primary)]">
                  Chẩn đoán cá nhân
                </h2>
              </div>
              <span className="rounded bg-[var(--bg-elevated)] px-2 py-0.5 font-mono text-xs font-semibold text-[var(--text-primary)]">
                Sẵn sàng: {diagnostics.readinessScore}%
              </span>
            </div>

            <div className="mt-3 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2.5 text-xs leading-relaxed text-[var(--text-secondary)]">
              <span className="mr-1 inline-flex items-center gap-1 font-semibold text-[var(--text-primary)]">
                <AlertTriangle className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
                Phân tích bẫy biên dịch:
              </span>
              {diagnostics.compileTrapInsight}
            </div>

            <div className="mt-4 space-y-2.5">
              <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                <span>Chủ đề (xếp từ điểm yếu nhất)</span>
                <span>Chính xác / Đã làm</span>
              </div>

              {diagnostics.topicStats.slice(0, 6).map((stat) => {
                const hasData = stat.attempts > 0;
                const barColor = !hasData
                  ? 'var(--border-strong)'
                  : stat.accuracy >= 80
                  ? 'var(--semantic-pass)'
                  : stat.accuracy >= 55
                  ? 'var(--accent-gold)'
                  : 'var(--semantic-fail)';

                return (
                  <div key={stat.topicId} className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="truncate font-medium text-[var(--text-primary)]">
                        {stat.label}
                      </span>
                      <div className="flex shrink-0 items-center gap-2">
                        <span className="font-mono text-[11px] text-[var(--text-secondary)]">
                          {hasData ? `${stat.accuracy}%` : 'Chưa làm'} ({stat.attemptedQuestions}/
                          {stat.totalQuestions})
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            launchPractice({
                              chapterId: 'C1',
                              filterMode: 'all',
                              topicFilter: stat.topicId,
                            })
                          }
                          className="rounded border border-[var(--border-subtle)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--accent-primary)] transition-colors hover:bg-[var(--accent-primary-soft)]"
                        >
                          Luyện
                        </button>
                      </div>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${hasData ? Math.max(6, stat.accuracy) : 0}%`,
                          backgroundColor: barColor,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Closest Achievements */}
          <section className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[var(--accent-gold)]" />
                <h2 className="text-base font-semibold text-[var(--text-primary)]">
                  Thành tựu sắp mở khóa
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('achievements')}
                className="text-xs font-medium text-[var(--accent-primary)] hover:underline"
              >
                Xem tủ ({unlockedCount}/{achievementStates.length})
              </button>
            </div>

            <div className="mt-3 space-y-2.5">
              {nextAchievements.length === 0 ? (
                <p className="py-4 text-center text-xs text-[var(--text-secondary)]">
                  Bạn đã mở khóa toàn bộ thành tựu hiện có!
                </p>
              ) : (
                nextAchievements.map((ach) => (
                  <div
                    key={ach.id}
                    className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3"
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-start gap-2.5">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--accent-gold)]">
                          <AchievementIcon name={ach.iconName} className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-[var(--text-primary)]">
                            {ach.title}
                          </p>
                          <p className="text-xs text-[var(--text-muted)]">
                            {ach.description}
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 font-mono text-[11px] font-semibold text-[var(--accent-gold)]">
                        +{ach.xpReward} XP
                      </span>
                    </div>
                    <div className="mt-2.5 flex items-center gap-2">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--bg-surface)]">
                        <div
                          className="h-full rounded-full bg-[var(--accent-gold)] transition-all duration-300"
                          style={{ width: `${ach.percent}%` }}
                        />
                      </div>
                      <span className="font-mono text-[11px] text-[var(--text-secondary)]">
                        {ach.current}/{ach.target}
                      </span>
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
