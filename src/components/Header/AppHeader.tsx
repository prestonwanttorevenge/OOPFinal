import {
  Award,
  BookMarked,
  BookOpen,
  Compass,
  Flame,
  LayoutDashboard,
  Moon,
  Sun,
  Timer,
} from 'lucide-react';
import { useArena } from '../../context/ArenaContext';
import type { AppTab } from '../../types/quiz';
import { BrandLogo } from '../BrandLogo';

const NAV_ITEMS: { id: AppTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Tổng quan', icon: LayoutDashboard },
  { id: 'practice', label: 'Luyện tập', icon: BookOpen },
  { id: 'exam', label: 'Thi thử', icon: Timer },
  { id: 'guide', label: 'Lý thuyết', icon: Compass },
  { id: 'cheatsheet', label: 'Sổ mẹo', icon: BookMarked },
  { id: 'achievements', label: 'Thành tựu', icon: Award },
];

export function AppHeader() {
  const {
    theme,
    toggleTheme,
    activeTab,
    setActiveTab,
    questions,
    profile,
    rankInfo,
    achievementStates,
  } = useArena();

  const unlockedCount = achievementStates.filter((a) => a.unlocked).length;
  const cheatSheetCount = questions.reduce((acc, q) => {
    const p = profile.questionProgress[q.id];
    if (p && (p.wrongCount > 0 || p.flagged || p.personalNote.trim().length > 0)) {
      return acc + 1;
    }
    return acc;
  }, 0);

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/90 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        {/* Geometric Hex Crest Brand Lockup */}
        <button
          type="button"
          onClick={() => setActiveTab('dashboard')}
          className="pressable flex items-center gap-2.5 rounded-md py-1 pr-2 text-left"
        >
          <BrandLogo className="h-8 w-8 shrink-0" />
          <div className="flex items-baseline gap-1.5">
            <span className="text-[15px] font-bold tracking-tight text-[var(--text-primary)]">
              OOP Final
            </span>
            <span className="font-mono text-[11px] font-semibold tracking-wider text-[var(--accent-primary)]">
              ARENA
            </span>
          </div>
        </button>

        {/* Desktop Underline Navigation */}
        <nav aria-label="Điều hướng chính" className="hidden h-14 items-center gap-6 md:flex">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`relative flex h-full items-center gap-1.5 text-sm font-medium transition-colors duration-150 ${
                  isActive
                    ? 'text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span>{item.label}</span>
                {item.id === 'cheatsheet' && cheatSheetCount > 0 && (
                  <span className="tabular-nums text-xs text-[var(--text-muted)]">
                    {cheatSheetCount}
                  </span>
                )}
                {item.id === 'achievements' && (
                  <span className="tabular-nums text-xs text-[var(--text-muted)]">
                    {unlockedCount}/{achievementStates.length}
                  </span>
                )}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute right-0 bottom-0 left-0 h-0.5 bg-[var(--accent-primary)]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Quiet Telemetry Strip */}
        <div className="flex items-center gap-4">
          <div
            className="hidden items-center gap-1.5 text-xs text-[var(--text-secondary)] sm:flex"
            title="Chuỗi ngày học liên tiếp"
          >
            <Flame
              className={`h-3.5 w-3.5 ${
                profile.currentStreak > 0
                  ? 'text-[var(--accent-primary)]'
                  : 'text-[var(--text-muted)]'
              }`}
            />
            <span className="tabular-nums font-medium">{profile.currentStreak}d</span>
          </div>

          <button
            type="button"
            onClick={() => setActiveTab('achievements')}
            className="pressable flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
            title={`Cấp ${rankInfo.current.level}: ${rankInfo.current.title}`}
          >
            <span className="hidden font-medium text-[var(--text-primary)] sm:inline">
              Lv.{rankInfo.current.level}
            </span>
            <span className="tabular-nums font-mono text-[var(--accent-primary)]">
              {profile.xp} XP
            </span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
            className="pressable flex h-8 w-8 items-center justify-center rounded-md text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Nav */}
      <nav
        aria-label="Điều hướng di động"
        className="grid grid-cols-6 border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)] md:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center justify-center gap-1 px-1 py-2 text-[10.5px] font-medium whitespace-nowrap transition-colors ${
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
