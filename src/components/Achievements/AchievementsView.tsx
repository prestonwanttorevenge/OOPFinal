import {
  CheckCircle2,
  Download,
  Flame,
  Lock,
  RotateCcw,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import { useArena } from '../../context/ArenaContext';
import { RANKS } from '../../lib/achievements';
import {
  exportProfileJson,
  getLocalDateKey,
  parseImportedProfile,
} from '../../lib/storage';
import type { AchievementCategory, AchievementRarity } from '../../types/quiz';
import { AchievementIcon } from '../AchievementIcon';

const CATEGORY_TABS: { id: AchievementCategory | 'all'; label: string }[] = [
  { id: 'all', label: 'Tất cả' },
  { id: 'starter', label: 'Khởi động' },
  { id: 'streak', label: 'Chuỗi & Thi cử' },
  { id: 'mastery', label: 'Chuyên gia C++' },
  { id: 'habit', label: 'Thói quen' },
];

const RARITY_STYLES: Record<AchievementRarity, { label: string; color: string }> = {
  common: { label: 'Thường', color: '#7D8590' },
  rare: { label: 'Hiếm', color: '#2F81F7' },
  epic: { label: 'Sử thi', color: '#D2A8FF' },
  legendary: { label: 'Huyền thoại', color: '#E3B341' },
};

export function AchievementsView() {
  const {
    profile,
    questions,
    diagnostics,
    achievementStates,
    rankInfo,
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
    const list =
      categoryFilter === 'all'
        ? achievementStates
        : achievementStates.filter((a) => a.category === categoryFilter);
    return [...list].sort((a, b) => Number(b.unlocked) - Number(a.unlocked) || b.percent - a.percent);
  }, [achievementStates, categoryFilter]);

  // 10-day exam sprint tracker: Stage 1 (N1-N3) finishes C1 in 3 days; Stage 2 (N4-N10) covers C2-C6 & Mock Exams
  const stage1Total = Math.max(1, questions.length);
  const STAGE1_DAILY_GOAL = Math.ceil(stage1Total / 3);
  const STAGE2_DAILY_GOAL = 65;

  const sprintDays = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayKey = getLocalDateKey(today.getTime());

    const activeKeys = Object.keys(profile.activityByDate).sort();
    let startDate = new Date(today);
    if (activeKeys.length > 0) {
      const [y, m, d] = activeKeys[0].split('-').map(Number);
      const firstDate = new Date(y, m - 1, d);
      const diffDays = Math.round(
        (today.getTime() - firstDate.getTime()) / (24 * 60 * 60 * 1000)
      );
      if (diffDays >= 0 && diffDays <= 9) {
        startDate = firstDate;
      } else if (diffDays > 9) {
        startDate = new Date(today);
        startDate.setDate(today.getDate() - 9);
      }
    }

    const cells: {
      dayNum: number;
      key: string;
      shortDate: string;
      isToday: boolean;
      isFuture: boolean;
      isStage1: boolean;
      goal: number;
      count: number;
      correct: number;
      pct: number;
    }[] = [];

    for (let i = 0; i < 10; i++) {
      const dayNum = i + 1;
      const isStage1 = dayNum <= 3;
      const goal = isStage1 ? STAGE1_DAILY_GOAL : STAGE2_DAILY_GOAL;
      const dt = new Date(startDate);
      dt.setDate(startDate.getDate() + i);
      const key = getLocalDateKey(dt.getTime());
      const act = profile.activityByDate[key];
      const count = act?.answered ?? 0;
      const correct = act?.correct ?? 0;
      const shortDate = `${String(dt.getDate()).padStart(2, '0')}/${String(
        dt.getMonth() + 1
      ).padStart(2, '0')}`;
      cells.push({
        dayNum,
        key,
        shortDate,
        isToday: key === todayKey,
        isFuture: dt.getTime() > today.getTime(),
        isStage1,
        goal,
        count,
        correct,
        pct: Math.min(100, Math.round((count / goal) * 100)),
      });
    }
    return cells;
  }, [STAGE1_DAILY_GOAL, profile.activityByDate]);

  const sprintGoalHitDays = sprintDays.filter((d) => d.count >= d.goal).length;

  const accuracyPct =
    profile.totalAnswered > 0
      ? Math.round((profile.totalCorrect / profile.totalAnswered) * 100)
      : 0;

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
          text: 'Đã khôi phục tiến độ và thành tựu từ file sao lưu thành công.',
        });
      }
    } catch {
      setStatusMessage({ type: 'err', text: 'Không thể đọc file vừa chọn.' });
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-6">
      {/* Rank Ladder & Personal Summary */}
      <section className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
              Hồ sơ năng lực cá nhân
            </p>
            <h1 className="mt-1 text-xl font-bold text-[var(--text-primary)]">
              Lv.{rankInfo.current.level} · {rankInfo.current.title}
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Đã mở khóa <strong>{unlockedCount}/{achievementStates.length}</strong> huy hiệu · Tổng{' '}
              <strong className="font-mono text-[var(--accent-gold)]">{profile.xp} XP</strong> · Kỷ lục chuỗi{' '}
              <strong className="font-mono">{profile.bestCombo}</strong> câu đúng
            </p>
          </div>

          <div className="flex items-center gap-3 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2.5">
            <Flame className="h-5 w-5 text-[var(--accent-gold)]" />
            <div>
              <p className="font-mono text-sm font-bold text-[var(--text-primary)]">
                {profile.currentStreak} ngày liên tiếp
              </p>
              <p className="text-xs text-[var(--text-muted)]">
                Kỷ lục cao nhất: {profile.bestStreak} ngày
              </p>
            </div>
          </div>
        </div>

        {/* Rank ladder pills */}
        <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
          {RANKS.map((r) => {
            const reached = profile.xp >= r.minXp;
            return (
              <div
                key={r.level}
                className={`rounded-md border px-2.5 py-2 text-xs transition-colors ${
                  reached
                    ? 'border-[var(--border-strong)] bg-[var(--bg-elevated)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] opacity-55'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className="font-mono font-semibold"
                    style={{ color: reached ? r.badgeColor : 'var(--text-muted)' }}
                  >
                    Lv.{r.level}
                  </span>
                  <span className="font-mono text-[10px] text-[var(--text-muted)]">
                    {r.minXp}
                  </span>
                </div>
                <p className="mt-0.5 truncate font-medium text-[var(--text-primary)]">
                  {r.title}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 10-Day Exam Sprint Tracker */}
      <section className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                Lộ trình nước rút 10 ngày
              </h2>
              <span className="rounded bg-[var(--bg-elevated)] px-2 py-0.5 font-mono text-[11px] text-[var(--semantic-pass)]">
                Đạt chỉ tiêu {sprintGoalHitDays}/10 ngày
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded border border-[var(--accent-gold)]/40 bg-[var(--accent-gold-soft)] px-2 py-0.5 text-[var(--accent-gold)]">
                Chặng 1 (N1–N3): xong C1 trong 3 ngày ({diagnostics.attemptedCount}/{stage1Total} câu ·{' '}
                <strong className="font-mono">{STAGE1_DAILY_GOAL}</strong> câu/ngày)
              </span>
              <span className="rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-0.5 text-[var(--text-secondary)]">
                Chặng 2 (N4–N10): C2–C6 &amp; Thi thử ({STAGE2_DAILY_GOAL} câu/ngày)
              </span>
            </div>
          </div>

          <div className="grid shrink-0 grid-cols-3 gap-2">
            <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5">
              <p className="text-[10px] text-[var(--text-muted)]">Tổng lượt làm</p>
              <p className="font-mono text-sm font-bold text-[var(--text-primary)]">
                {profile.totalAnswered}
              </p>
            </div>
            <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5">
              <p className="text-[10px] text-[var(--text-muted)]">Chính xác</p>
              <p className="font-mono text-sm font-bold text-[var(--semantic-pass)]">
                {profile.totalAnswered > 0 ? `${accuracyPct}%` : '—'}
              </p>
            </div>
            <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5">
              <p className="text-[10px] text-[var(--text-muted)]">Phục thù sai</p>
              <p className="font-mono text-sm font-bold text-[var(--accent-gold)]">
                {profile.comebackCount}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5 lg:grid-cols-10">
          {sprintDays.map((day) => {
            const doneGoal = day.count >= day.goal;
            const acc = day.count > 0 ? Math.round((day.correct / day.count) * 100) : 0;

            return (
              <div
                key={day.key}
                title={`${day.shortDate}: ${day.count}/${day.goal} câu`}
                className={`flex flex-col justify-between rounded-md border p-2.5 transition-colors ${
                  day.isToday
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)]'
                    : doneGoal
                    ? 'border-[var(--semantic-pass)]/50 bg-[var(--semantic-pass-soft)]'
                    : day.isStage1
                    ? 'border-[var(--accent-gold)]/35 bg-[var(--bg-elevated)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]'
                } ${day.isFuture ? 'opacity-65' : ''}`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-mono text-[11px] font-semibold text-[var(--text-primary)]">
                    N{day.dayNum}
                  </span>
                  <span className="font-mono text-[10px] text-[var(--text-muted)]">
                    {day.isToday ? 'Hôm nay' : day.shortDate}
                  </span>
                </div>

                {day.isStage1 ? (
                  <span className="mt-1 inline-block w-fit rounded bg-[var(--accent-gold-soft)] px-1.5 py-0.5 font-mono text-[9px] font-semibold text-[var(--accent-gold)]">
                    Chặng 1
                  </span>
                ) : (
                  <span className="mt-1 inline-block w-fit rounded bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-[9px] text-[var(--text-muted)]">
                    Chặng 2
                  </span>
                )}

                <div className="my-1.5">
                  <p className="font-mono text-sm font-bold text-[var(--text-primary)]">
                    {day.count > 0 ? `${day.count}` : '0'}
                    <span className="text-[10px] font-normal text-[var(--text-muted)]">
                      /{day.goal}
                    </span>
                  </p>
                  <p className="text-[10px] text-[var(--text-muted)]">
                    {day.count > 0 ? `${acc}% đúng` : day.isFuture ? 'Sắp tới' : 'Chưa học'}
                  </p>
                </div>

                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-surface)]">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${day.pct}%`,
                      backgroundColor: doneGoal
                        ? 'var(--semantic-pass)'
                        : day.isStage1
                        ? 'var(--accent-gold)'
                        : 'var(--accent-primary)',
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Trophy Cabinet */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Tủ thành tựu ({unlockedCount}/{achievementStates.length})
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {CATEGORY_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategoryFilter(tab.id)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  categoryFilter === tab.id
                    ? 'bg-[var(--accent-primary)] text-white'
                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filteredAchievements.map((ach) => {
            const rarity = RARITY_STYLES[ach.rarity];
            return (
              <article
                key={ach.id}
                className={`flex flex-col justify-between rounded-lg border p-4 transition-colors ${
                  ach.unlocked
                    ? 'border-[var(--accent-gold)]/50 bg-[var(--bg-surface)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]/70'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-md border ${
                      ach.unlocked
                        ? 'border-[var(--accent-gold)]/50 bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)]'
                    }`}
                  >
                    <AchievementIcon name={ach.iconName} className="h-5 w-5" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="font-mono text-[10px] font-semibold uppercase"
                        style={{ color: rarity.color }}
                      >
                        {rarity.label}
                      </span>
                      <span className="font-mono text-[11px] font-semibold text-[var(--accent-gold)]">
                        +{ach.xpReward} XP
                      </span>
                    </div>
                    <h3 className="mt-0.5 text-sm font-semibold text-[var(--text-primary)]">
                      {ach.title}
                    </h3>
                    <p className="mt-0.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                      {ach.description}
                    </p>
                  </div>
                </div>

                <div className="mt-3.5 border-t border-[var(--border-subtle)] pt-2.5">
                  {ach.unlocked ? (
                    <div className="flex items-center justify-between text-xs text-[var(--semantic-pass)]">
                      <span className="inline-flex items-center gap-1 font-medium">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Đã mở khóa
                      </span>
                      {ach.unlockedAt && (
                        <span className="font-mono text-[11px] text-[var(--text-muted)]">
                          {new Date(ach.unlockedAt).toLocaleDateString('vi-VN')}
                        </span>
                      )}
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <Lock className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                        <div
                          className="h-full rounded-full bg-[var(--accent-primary)] transition-all duration-300"
                          style={{ width: `${ach.percent}%` }}
                        />
                      </div>
                      <span className="font-mono text-[11px] text-[var(--text-secondary)]">
                        {ach.current}/{ach.target}
                      </span>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Local Data Backup & Restore */}
      <section className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[var(--semantic-pass)]" />
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                Quản lý dữ liệu cá nhân trên máy
              </h2>
            </div>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Tiến độ, ghi chú riêng, lịch sử thi thử và thành tựu được lưu trong trình duyệt này. Bạn nên xuất file JSON để dự phòng hoặc chuyển sang máy khác.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                exportProfileJson(profile);
                setStatusMessage({
                  type: 'ok',
                  text: 'Đã tải xuống file sao lưu JSON.',
                });
              }}
              className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)]"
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
              className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)]"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Nhập JSON</span>
            </button>

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 rounded-md border border-[var(--semantic-fail)]/40 px-3 py-1.5 text-xs font-medium text-[var(--semantic-fail)] hover:bg-[var(--semantic-fail-soft)]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Xóa tiến độ</span>
              </button>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    resetAllProgress();
                    setConfirmReset(false);
                    setStatusMessage({
                      type: 'ok',
                      text: 'Đã đặt lại toàn bộ tiến độ về trạng thái ban đầu.',
                    });
                  }}
                  className="rounded-md bg-[var(--semantic-fail)] px-3 py-1.5 text-xs font-semibold text-white"
                >
                  Xác nhận xóa
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="rounded-md px-2.5 py-1.5 text-xs text-[var(--text-secondary)]"
                >
                  Hủy
                </button>
              </div>
            )}
          </div>
        </div>

        {statusMessage && (
          <p
            role="status"
            className={`mt-3 text-xs font-medium ${
              statusMessage.type === 'ok'
                ? 'text-[var(--semantic-pass)]'
                : 'text-[var(--semantic-fail)]'
            }`}
          >
            {statusMessage.text}
          </p>
        )}
      </section>
    </div>
  );
}
