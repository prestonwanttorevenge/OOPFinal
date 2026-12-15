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
    <div className="space-y-10 pt-2">
      {/* Editorial Rank Header */}
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl leading-[1.08] font-semibold tracking-[-0.03em] text-[var(--text-primary)] sm:text-[48px]">
            Lv.{rankInfo.current.level} · {rankInfo.current.title}
          </h1>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            Mở khóa <strong className="tabular-nums text-[var(--text-primary)]">{unlockedCount}/{achievementStates.length}</strong> huy hiệu · Tổng{' '}
            <strong className="tabular-nums font-mono text-[var(--accent-ink)]">{profile.xp} XP</strong> · Kỷ lục combo{' '}
            <strong className="tabular-nums font-mono text-[var(--text-primary)]">x{profile.bestCombo}</strong>
          </p>
        </div>

        <div className="inline-flex items-center gap-2 rounded-full bg-[var(--bg-callout)] px-4 py-2 text-sm text-[var(--text-secondary)]">
          <Flame className="h-4 w-4 text-[var(--semantic-warn)]" />
          <span className="tabular-nums font-semibold text-[var(--text-primary)]">
            {profile.currentStreak} ngày liên tiếp
          </span>
          <span className="text-xs text-[var(--text-muted)]">(kỷ lục {profile.bestStreak})</span>
        </div>
      </section>

      {/* 2-Column Bento Overview: Rank Ladder + 10-Day Sprint */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: 7-Rank Ladder */}
        <div className="flex flex-col justify-between rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 lg:col-span-5">
          <div>
            <div className="flex items-baseline justify-between">
              <h2 className="text-lg font-semibold text-[var(--text-primary)]">
                Lộ trình 7 cấp bậc
              </h2>
              <span className="tabular-nums font-mono text-xs text-[var(--accent-ink)]">
                {profile.xp}/{maxRankXp} XP
              </span>
            </div>

            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[var(--bg-callout)]">
              <div
                className="h-full rounded-full bg-[var(--accent-ink)] transition-[width] duration-300"
                style={{ width: `${Math.max(4, ladderPercent)}%` }}
              />
            </div>

            <div className="mt-5 space-y-2">
              {RANKS.map((r) => {
                const reached = profile.xp >= r.minXp;
                return (
                  <div
                    key={r.level}
                    className={`flex items-center justify-between rounded-xl px-3 py-2 text-xs ${
                      reached ? 'bg-[var(--bg-callout)]' : 'opacity-55'
                    }`}
                  >
                    <span className="font-medium text-[var(--text-primary)]">
                      Lv.{r.level} · {r.title}
                    </span>
                    <span className="tabular-nums font-mono text-[var(--text-muted)]">
                      {r.minXp} XP
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: 10-Day Sprint Tracker */}
        <div className="flex flex-col justify-between space-y-5 rounded-[24px] bg-[var(--bg-callout)] p-6 lg:col-span-7">
          <div className="space-y-2">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-lg font-semibold text-[var(--text-primary)]">
                Nước rút 10 ngày ({sprintGoalHitDays}/10 ngày đạt chỉ tiêu)
              </h2>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-ink)]">
                <Calendar className="h-3.5 w-3.5" />
                {sprintCountdownLabel}
              </span>
            </div>

            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              Chặng 1 (N1–N3): C1 · {studyPlan.stage1Goal} câu/ngày · Chặng 2 (N4–N7): C2–C3 · {studyPlan.stage2Goal} câu/ngày · Chặng 3 (N8–N10): C4–C6 &amp; Thi thật 45 câu
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
              <label className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--bg-surface)] px-2.5 py-1 text-[var(--text-secondary)]">
                <span>Ngày thi:</span>
                <input
                  type="date"
                  aria-label="Chọn ngày thi chính thức"
                  value={studyPlan.examDateKey}
                  onChange={(e) => setExamDate(e.target.value || null)}
                  className="bg-transparent font-mono text-xs text-[var(--text-primary)] outline-none"
                />
              </label>
              {studyPlan.hasCustomExamDate && (
                <button
                  type="button"
                  onClick={() => setExamDate(null)}
                  className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:underline"
                >
                  Đặt lại 10 ngày
                </button>
              )}
              <span className="ml-auto tabular-nums text-[var(--text-secondary)]">
                Chính xác: <strong className="font-mono text-[var(--semantic-pass)]">{profile.totalAnswered > 0 ? `${accuracyPct}%` : '—'}</strong> · Phục thù: <strong className="font-mono text-[var(--text-primary)]">{profile.comebackCount}</strong>
              </span>
            </div>
          </div>

          {/* 10 Vertical Pillars inside White Frame */}
          <div className="grid grid-cols-5 gap-2.5 rounded-2xl bg-[var(--bg-surface)] p-4 sm:grid-cols-10">
            {studyPlan.sprintDays.map((day) => {
              const doneGoal = day.count >= day.goal;
              const fillColor = doneGoal
                ? 'var(--semantic-pass)'
                : day.stage === 1
                ? 'var(--accent-ink)'
                : 'var(--text-primary)';

              return (
                <div
                  key={day.key}
                  title={`Ngày ${day.dayNum} (${day.shortDate}) · Chặng ${day.stage}: ${day.count}/${day.goal} câu`}
                  className={`flex flex-col items-center ${day.isFuture ? 'opacity-50' : ''}`}
                >
                  <span className="mb-1.5 tabular-nums font-mono text-[10.5px] text-[var(--text-secondary)]">
                    {day.count}/{day.goal}
                  </span>

                  <div
                    className={`relative flex h-24 w-full max-w-[34px] items-end overflow-hidden rounded-lg bg-[var(--bg-callout)] ${
                      day.isToday
                        ? 'ring-2 ring-[var(--accent-ink)]'
                        : day.isExamDay
                        ? 'ring-2 ring-[var(--semantic-pass)]'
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
                        ? 'text-[var(--accent-ink)]'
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
        </div>
      </section>

      {/* Marketplace Achievement Grid */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            Huy hiệu ({unlockedCount}/{achievementStates.length})
          </h2>
          <div className="inline-flex flex-wrap gap-1 rounded-full bg-[var(--bg-callout)] p-1">
            {CATEGORY_TABS.map((tab) => {
              const active = categoryFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCategoryFilter(tab.id)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                    active
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xs'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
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
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {unlockedList.map((ach) => (
              <article
                key={ach.id}
                className="flex items-start gap-3.5 rounded-[20px] bg-[var(--tint-mint)] p-5"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-surface)] text-[var(--semantic-pass)]">
                  <AchievementIcon name={ach.iconName} className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="truncate text-sm font-semibold text-[var(--text-primary)]">
                      {ach.title}
                    </h3>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--bg-surface)] px-2 py-0.5 text-xs font-medium text-[var(--semantic-pass)]">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      +{ach.xpReward}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {ach.description}
                  </p>
                </div>
              </article>
            ))}
          </div>
        )}

        {/* Locked Achievements Marketplace Grid */}
        {lockedList.length > 0 && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {lockedList.map((ach) => (
              <article
                key={ach.id}
                className="flex flex-col justify-between rounded-[20px] bg-[var(--bg-callout)] p-5"
              >
                <div className="flex items-start gap-3.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-surface)] text-[var(--text-muted)]">
                    <AchievementIcon name={ach.iconName} className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="truncate text-sm font-semibold text-[var(--text-primary)]">
                        {ach.title}
                      </span>
                      <span className="shrink-0 tabular-nums font-mono text-xs text-[var(--text-muted)]">
                        +{ach.xpReward} XP
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                      {ach.description}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex items-center gap-2.5">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--bg-surface)]">
                    <div
                      className="h-full rounded-full bg-[var(--accent-ink)] transition-[width] duration-300"
                      style={{ width: `${ach.percent}%` }}
                    />
                  </div>
                  <span className="tabular-nums font-mono text-[11px] text-[var(--text-muted)]">
                    {ach.current}/{ach.target}
                  </span>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Local Backup Callout */}
      <section className="flex flex-col justify-between gap-4 rounded-[20px] bg-[var(--bg-callout)] p-5 sm:flex-row sm:items-center sm:p-6">
        <div>
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Dữ liệu học tập trên máy
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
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
            className="notion-pill-secondary pressable inline-flex items-center gap-1.5 bg-[var(--bg-surface)] px-4 py-2 text-xs"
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
            className="notion-pill-secondary pressable inline-flex items-center gap-1.5 bg-[var(--bg-surface)] px-4 py-2 text-xs"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Nhập JSON</span>
          </button>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="pressable inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium text-[var(--semantic-fail)] hover:bg-[var(--semantic-fail-soft)]"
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
                className="rounded-full bg-[var(--semantic-fail)] px-4 py-2 text-xs font-semibold text-white"
              >
                Xác nhận
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-2.5 py-2 text-xs text-[var(--text-secondary)]"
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
