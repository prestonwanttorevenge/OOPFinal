import {
  Calendar,
  CheckCircle2,
  Download,
  Flame,
  RotateCcw,
  Upload,
} from 'lucide-react';
import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import { useArena } from '../../context/ArenaContext';
import { RANKS } from '../../lib/achievements';
import { computeStudyPlan, formatShortDateVi } from '../../lib/schedule';
import {
  exportProfileJson,
  parseImportedProfile,
} from '../../lib/storage';
import type { AchievementCategory } from '../../types/quiz';
import { AchievementIcon } from '../AchievementIcon';

const CATEGORY_TABS: { id: AchievementCategory | 'all'; label: string }[] = [
  { id: 'all', label: 'Tất cả' },
  { id: 'starter', label: 'Khởi động' },
  { id: 'streak', label: 'Chuỗi & Thi cử' },
  { id: 'mastery', label: 'Chuyên gia C++' },
  { id: 'habit', label: 'Thói quen' },
];

export function AchievementsView() {
  const {
    profile,
    questions,
    achievementStates,
    rankInfo,
    setExamDate,
    replaceProfile,
    resetAllProgress,
  } = useArena();

  const [categoryFilter, setCategoryFilter] = useState<AchievementCategory | 'all'>('all');
  const [statusMessage, setStatusMessage] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const unlockedCount = achievementStates.filter((a) => a.unlocked).length;

  const filteredAchievements = useMemo(() => {
    return categoryFilter === 'all'
      ? achievementStates
      : achievementStates.filter((a) => a.category === categoryFilter);
  }, [achievementStates, categoryFilter]);

  const unlockedList = useMemo(
    () => filteredAchievements.filter((a) => a.unlocked),
    [filteredAchievements]
  );

  const lockedList = useMemo(
    () =>
      filteredAchievements
        .filter((a) => !a.unlocked)
        .sort((a, b) => b.percent - a.percent || a.xpReward - b.xpReward),
    [filteredAchievements]
  );

  const studyPlan = useMemo(
    () => computeStudyPlan(profile, questions),
    [profile, questions]
  );

  const sprintGoalHitDays = studyPlan.sprintDays.filter((d) => d.count >= d.goal).length;
  const accuracyPct =
    profile.totalAnswered > 0
      ? Math.round((profile.totalCorrect / profile.totalAnswered) * 100)
      : 0;
  const examDateShort = formatShortDateVi(studyPlan.examDateKey);
  const sprintCountdownLabel =
    studyPlan.daysUntilExam > 0
      ? `Còn ${studyPlan.daysUntilExam} ngày (${examDateShort})`
      : studyPlan.daysUntilExam === 0
      ? `Hôm nay thi (${examDateShort})`
      : `Đã qua (${examDateShort})`;

  const handleImportFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseImportedProfile(text);
      if (!parsed) {
        setStatusMessage({
          type: 'err',
          text: 'File JSON không đúng định dạng sao lưu OOP Final Arena.',
        });
      } else {
        replaceProfile(parsed);
        setStatusMessage({
          type: 'ok',
          text: 'Đã khôi phục tiến độ và thành tựu từ file sao lưu.',
        });
      }
    } catch {
      setStatusMessage({ type: 'err', text: 'Không thể đọc file vừa chọn.' });
    } finally {
      e.target.value = '';
    }
  };

  const maxRankXp = RANKS[RANKS.length - 1].minXp;
  const ladderPercent = Math.min(100, Math.round((profile.xp / maxRankXp) * 100));

  return (
    <div className="mx-auto max-w-5xl space-y-10">
      {/* Open Rank Header + Continuous Milestone Track */}
      <section className="space-y-6 border-b border-[var(--border-subtle)] pb-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
              Lv.{rankInfo.current.level} · {rankInfo.current.title}
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Mở khóa <strong className="tabular-nums text-[var(--text-primary)]">{unlockedCount}/{achievementStates.length}</strong> huy hiệu · Tổng{' '}
              <strong className="tabular-nums font-mono text-[var(--accent-primary)]">{profile.xp} XP</strong> · Kỷ lục combo{' '}
              <strong className="tabular-nums font-mono text-[var(--text-primary)]">x{profile.bestCombo}</strong>
            </p>
          </div>

          <div className="flex items-center gap-2 text-sm text-[var(--text-secondary)]">
            <Flame className="h-4 w-4 text-[var(--accent-primary)]" />
            <span className="tabular-nums font-semibold text-[var(--text-primary)]">
              {profile.currentStreak} ngày liên tiếp
            </span>
            <span className="text-[var(--text-muted)]">(kỷ lục {profile.bestStreak})</span>
          </div>
        </div>

        {/* Continuous 7-Rank Milestone Track */}
        <div className="space-y-2.5 pt-1">
          <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
            <div
              className="h-full rounded-full bg-[var(--accent-primary)] transition-[width] duration-300"
              style={{ width: `${Math.max(3, ladderPercent)}%` }}
            />
          </div>
          <div className="grid grid-cols-2 gap-y-2 sm:grid-cols-4 lg:grid-cols-7">
            {RANKS.map((r) => {
              const reached = profile.xp >= r.minXp;
              return (
                <div key={r.level} className="pr-2 text-xs">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        reached ? 'bg-[var(--accent-primary)]' : 'bg-[var(--border-strong)]'
                      }`}
                    />
                    <span
                      className={`tabular-nums font-mono font-semibold ${
                        reached ? 'text-[var(--text-primary)]' : 'text-[var(--text-muted)]'
                      }`}
                    >
                      Lv.{r.level}
                    </span>
                    <span className="tabular-nums font-mono text-[11px] text-[var(--text-muted)]">
                      {r.minXp}
                    </span>
                  </div>
                  <p
                    className={`mt-0.5 truncate ${
                      reached ? 'text-[var(--text-secondary)]' : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {r.title}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 10-Day 3-Stage Vertical Pillar Sprint Tracker */}
      <section className="space-y-5 border-b border-[var(--border-subtle)] pb-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="space-y-1.5">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Lộ trình nước rút 10 ngày ({sprintGoalHitDays}/10 ngày đạt chỉ tiêu)
            </h2>
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              Chặng 1 (N1–N3): C1 · {studyPlan.stage1Goal} câu/ngày &nbsp;·&nbsp; Chặng 2 (N4–N7): C2–C3 · {studyPlan.stage2Goal} câu/ngày &nbsp;·&nbsp; Chặng 3 (N8–N10): C4–C6 &amp; Thi thật 45 câu/60p
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
              <span className="inline-flex items-center gap-1.5 font-medium text-[var(--accent-primary)]">
                <Calendar className="h-3.5 w-3.5" />
                <span>{sprintCountdownLabel}</span>
              </span>
              <span className="text-[var(--text-muted)]">·</span>
              <span className="tabular-nums text-[var(--text-secondary)]">
                Mục tiêu động hôm nay:{' '}
                <strong className="font-mono text-[var(--text-primary)]">
                  {studyPlan.dynamicDailyTarget} câu/ngày
                </strong>
              </span>
              <label className="inline-flex items-center gap-1.5 text-[var(--text-muted)]">
                <span>Ngày thi:</span>
                <input
                  type="date"
                  aria-label="Chọn ngày thi chính thức"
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
          </div>

          <div className="flex items-center gap-6 text-xs">
            <div>
              <span className="text-[var(--text-muted)]">Tổng lượt</span>
              <p className="tabular-nums font-mono text-base font-semibold text-[var(--text-primary)]">
                {profile.totalAnswered}
              </p>
            </div>
            <div>
              <span className="text-[var(--text-muted)]">Chính xác</span>
              <p className="tabular-nums font-mono text-base font-semibold text-[var(--semantic-pass)]">
                {profile.totalAnswered > 0 ? `${accuracyPct}%` : '—'}
              </p>
            </div>
            <div>
              <span className="text-[var(--text-muted)]">Phục thù</span>
              <p className="tabular-nums font-mono text-base font-semibold text-[var(--accent-primary)]">
                {profile.comebackCount}
              </p>
            </div>
          </div>
        </div>

        {/* 10 Vertical Pillars */}
        <div className="grid grid-cols-5 gap-3 sm:grid-cols-10">
          {studyPlan.sprintDays.map((day) => {
            const doneGoal = day.count >= day.goal;
            const fillColor = doneGoal
              ? 'var(--semantic-pass)'
              : day.stage === 1
              ? 'var(--accent-primary)'
              : 'var(--accent-ink)';

            return (
              <div
                key={day.key}
                title={`Ngày ${day.dayNum} (${day.shortDate}) · Chặng ${day.stage}: ${day.count}/${day.goal} câu`}
                className={`flex flex-col items-center ${day.isFuture ? 'opacity-55' : ''}`}
              >
                <span className="mb-1.5 tabular-nums font-mono text-[11px] text-[var(--text-secondary)]">
                  {day.count}/{day.goal}
                </span>

                <div
                  className={`relative flex h-24 w-full max-w-[38px] items-end overflow-hidden rounded-md bg-[var(--bg-elevated)] ${
                    day.isToday
                      ? 'ring-1 ring-[var(--accent-primary)]'
                      : day.isExamDay
                      ? 'ring-1 ring-[var(--semantic-pass)]'
                      : ''
                  }`}
                >
                  <div
                    className="w-full rounded-t-sm transition-[height] duration-300"
                    style={{
                      height: `${day.count > 0 ? Math.max(8, day.pct) : 0}%`,
                      backgroundColor: fillColor,
                    }}
                  />
                </div>

                <span
                  className={`mt-2 tabular-nums font-mono text-xs font-semibold ${
                    day.isToday
                      ? 'text-[var(--accent-primary)]'
                      : day.isExamDay
                      ? 'text-[var(--semantic-pass)]'
                      : 'text-[var(--text-primary)]'
                  }`}
                >
                  N{day.dayNum}
                </span>
                <span className="tabular-nums text-[10px] text-[var(--text-muted)]">
                  {day.isToday ? 'Hôm nay' : day.isExamDay ? 'Ngày thi' : day.shortDate}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Trophy Cabinet: Unlocked Showcase + Clean 2-Col Hairline List */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Thành tựu ({unlockedCount}/{achievementStates.length})
          </h2>
          <div className="flex flex-wrap gap-4">
            {CATEGORY_TABS.map((tab) => {
              const active = categoryFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCategoryFilter(tab.id)}
                  className={`border-b-2 pb-1 text-xs font-medium transition-colors ${
                    active
                      ? 'border-[var(--accent-primary)] text-[var(--text-primary)]'
                      : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Unlocked Achievements */}
        {unlockedList.length > 0 && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {unlockedList.map((ach) => (
              <article
                key={ach.id}
                className="flex items-start gap-3 rounded-lg bg-[var(--accent-primary-soft)] p-4"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[var(--bg-surface)] text-[var(--accent-primary)]">
                  <AchievementIcon name={ach.iconName} className="h-4.5 w-4.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="truncate text-sm font-semibold text-[var(--text-primary)]">
                      {ach.title}
                    </h3>
                    <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-[var(--semantic-pass)]">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      +{ach.xpReward}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {ach.description}
                  </p>
                </div>
              </article>
            ))}
          </div>
        )}

        {/* Remaining Achievements (Clean hairline-divided 2-col list) */}
        {lockedList.length > 0 && (
          <div className="grid grid-cols-1 gap-x-10 divide-y divide-[var(--border-subtle)] border-t border-b border-[var(--border-subtle)] md:grid-cols-2">
            {lockedList.map((ach) => (
              <div key={ach.id} className="flex items-start gap-3.5 py-3.5">
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[var(--bg-surface)] text-[var(--text-muted)]">
                  <AchievementIcon name={ach.iconName} className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="truncate text-sm font-medium text-[var(--text-primary)]">
                      {ach.title}
                    </span>
                    <span className="shrink-0 tabular-nums font-mono text-xs text-[var(--text-muted)]">
                      +{ach.xpReward} XP
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                    {ach.description}
                  </p>
                  <div className="mt-2 flex items-center gap-2.5">
                    <div className="h-1 flex-1 overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                      <div
                        className="h-full rounded-full bg-[var(--accent-primary)] transition-[width] duration-300"
                        style={{ width: `${ach.percent}%` }}
                      />
                    </div>
                    <span className="tabular-nums font-mono text-[11px] text-[var(--text-muted)]">
                      {ach.current}/{ach.target}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Quiet Local Backup Row */}
      <section className="flex flex-col justify-between gap-4 border-t border-[var(--border-subtle)] pt-6 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-sm font-medium text-[var(--text-primary)]">
            Dữ liệu học tập trên máy
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            Toàn bộ tiến độ, ghi chú và lịch sử thi thử lưu trên trình duyệt này. Xuất file JSON khi cần chuyển máy.
          </p>
          {statusMessage && (
            <p
              role="status"
              className={`mt-2 text-xs font-medium ${
                statusMessage.type === 'ok'
                  ? 'text-[var(--semantic-pass)]'
                  : 'text-[var(--semantic-fail)]'
              }`}
            >
              {statusMessage.text}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              exportProfileJson(profile);
              setStatusMessage({ type: 'ok', text: 'Đã tải xuống file sao lưu JSON.' });
            }}
            className="pressable inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Xuất JSON</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleImportFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="pressable inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)]"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Nhập JSON</span>
          </button>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="pressable inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs text-[var(--semantic-fail)] hover:bg-[var(--semantic-fail-soft)]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Đặt lại</span>
            </button>
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  resetAllProgress();
                  setConfirmReset(false);
                  setStatusMessage({ type: 'ok', text: 'Đã đặt lại toàn bộ tiến độ.' });
                }}
                className="rounded-md bg-[var(--semantic-fail)] px-3 py-1.5 text-xs font-semibold text-white"
              >
                Xác nhận
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-2 py-1.5 text-xs text-[var(--text-secondary)]"
              >
                Hủy
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
