import { X } from 'lucide-react';
import { useArena } from '../../context/ArenaContext';
import { AchievementIcon } from '../AchievementIcon';

export function AchievementToastContainer() {
  const { toasts, dismissToast, setActiveTab } = useArena();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed top-16 right-4 z-50 flex w-full max-w-sm flex-col gap-2 sm:right-6"
    >
      {toasts.map(({ uid, achievement }) => (
        <div
          key={uid}
          role="status"
          style={{ boxShadow: 'var(--shadow-toast)' }}
          className="animate-toast-enter pointer-events-auto flex items-start gap-3 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-3.5"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]">
            <AchievementIcon name={achievement.iconName} className="h-4.5 w-4.5" />
          </div>

          <button
            type="button"
            onClick={() => {
              setActiveTab('achievements');
              dismissToast(uid);
            }}
            className="min-w-0 flex-1 text-left"
          >
            <div className="flex items-center gap-2 text-xs">
              <span className="font-medium text-[var(--accent-primary)]">
                Mở khóa thành tựu
              </span>
              <span className="tabular-nums font-mono text-[var(--text-muted)]">
                +{achievement.xpReward} XP
              </span>
            </div>
            <p className="mt-0.5 truncate text-sm font-semibold text-[var(--text-primary)]">
              {achievement.title}
            </p>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              {achievement.description}
            </p>
          </button>

          <button
            type="button"
            onClick={() => dismissToast(uid)}
            aria-label="Đóng thông báo thành tựu"
            className="rounded p-1 text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
