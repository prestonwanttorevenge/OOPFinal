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
          className="animate-toast-enter pointer-events-auto flex items-start gap-3 rounded-lg border border-[var(--accent-gold)]/55 bg-[var(--bg-surface)] p-3.5 shadow-lg"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-[var(--accent-gold)]/40 bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]">
            <AchievementIcon name={achievement.iconName} className="h-5 w-5" />
          </div>

          <button
            type="button"
            onClick={() => {
              setActiveTab('achievements');
              dismissToast(uid);
            }}
            className="min-w-0 flex-1 text-left"
          >
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--accent-gold)]">
                Mở khóa thành tựu
              </span>
              <span className="font-mono text-[11px] font-semibold text-[var(--semantic-pass)]">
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
            className="rounded p-1 text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
