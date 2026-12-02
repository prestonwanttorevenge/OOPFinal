import {
  Award,
  BookOpen,
  Flame,
  LayoutDashboard,
  Moon,
  Sun,
  Timer,
} from 'lucide-react';
import { useArena } from '../../context/ArenaContext';
import type { AppTab } from '../../types/quiz';

const NAV_ITEMS: { id: AppTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Tổng quan', icon: LayoutDashboard },
  { id: 'practice', label: 'Luyện tập', icon: BookOpen },
  { id: 'exam', label: 'Thi thử', icon: Timer },
  { id: 'achievements', label: 'Thành tựu', icon: Award },
];

export function AppHeader() {
  const {
    theme,
    toggleTheme,
    activeTab,
    setActiveTab,
    profile,
    rankInfo,
    achievementStates,
  } = useArena();

  const unlockedCount = achievementStates.filter((a) => a.unlocked).length;

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-[1360px] items-center justify-between gap-3 px-4 sm:px-6">
        {/* Brand mark */}
        <button
          type="button"
          onClick={() => setActiveTab('dashboard')}
          className="flex items-center gap-2.5 rounded-md py-1 pr-2 text-left transition-colors hover:opacity-90"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-md border border-[var(--accent-primary)]/40 bg-[var(--bg-code)] font-mono text-xs font-semibold text-[var(--accent-primary)]">
            C++
          </span>
          <div className="leading-tight">
            <span className="block text-sm font-semibold tracking-tight text-[var(--text-primary)]">
              OOP Final Arena
            </span>
            <span className="hidden text-[11px] text-[var(--text-muted)] sm:block">
              Compiler Workbench
            </span>
          </div>
        </button>

        {/* Desktop Nav */}
        <nav aria-label="Điều hướng chính" className="hidden items-center gap-1 md:flex">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
                {item.id === 'achievements' && (
                  <span className="rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--text-muted)]">
                    {unlockedCount}/{achievementStates.length}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Right telemetry strip */}
        <div className="flex items-center gap-2">
          <div
            className="hidden items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-xs sm:flex"
            title="Chuỗi ngày học liên tiếp"
          >
            <Flame
              className={`h-3.5 w-3.5 ${
                profile.currentStreak > 0
                  ? 'text-[var(--accent-gold)]'
                  : 'text-[var(--text-muted)]'
              }`}
            />
            <span className="font-mono font-semibold text-[var(--text-primary)]">
              {profile.currentStreak}d
            </span>
          </div>

          <button
            type="button"
            onClick={() => setActiveTab('achievements')}
            className="flex items-center gap-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-xs transition-colors hover:border-[var(--border-strong)]"
            title={`Cấp ${rankInfo.current.level}: ${rankInfo.current.title}`}
          >
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: rankInfo.current.badgeColor }}
            />
            <span className="hidden font-medium text-[var(--text-primary)] sm:inline">
              Lv.{rankInfo.current.level}
            </span>
            <span className="font-mono font-semibold text-[var(--accent-gold)]">
              {profile.xp} XP
            </span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
            className="flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Nav */}
      <nav
        aria-label="Điều hướng di động"
        className="grid grid-cols-4 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] md:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center justify-center gap-1 py-2 text-[11px] font-medium transition-colors ${
                isActive
                  ? 'text-[var(--accent-primary)]'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </header>
  );
}
