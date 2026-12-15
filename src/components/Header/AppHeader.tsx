import {
  Award,
  BookMarked,
  BookOpen,
  ChevronDown,
  Compass,
  Globe,
  LayoutDashboard,
  Menu,
  Moon,
  Sun,
  Timer,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useArena } from '../../context/ArenaContext';
import { CHAPTERS_META } from '../../data/chapters';
import type { AppTab } from '../../types/quiz';
import { BrandLogo } from '../BrandLogo';

const LEFT_NAV: { id: AppTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Tổng quan', icon: LayoutDashboard },
  { id: 'practice', label: 'Luyện tập', icon: BookOpen },
  { id: 'guide', label: 'Lý thuyết', icon: Compass },
  { id: 'cheatsheet', label: 'Sổ mẹo', icon: BookMarked },
];

const ALL_MOBILE_NAV: { id: AppTab; label: string; icon: typeof LayoutDashboard }[] = [
  ...LEFT_NAV,
  { id: 'exam', label: 'Thi thử 45 câu', icon: Timer },
  { id: 'achievements', label: 'Thành tựu', icon: Award },
];

interface WorkspaceShellProps {
  children: ReactNode;
}

export function WorkspaceShell({ children }: WorkspaceShellProps) {
  const {
    theme,
    toggleTheme,
    activeTab,
    setActiveTab,
    questions,
    profile,
    achievementStates,
    launchPractice,
  } = useArena();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [chaptersOpen, setChaptersOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const unlockedCount = achievementStates.filter((a) => a.unlocked).length;
  const cheatSheetCount = questions.reduce((acc, q) => {
    const p = profile.questionProgress[q.id];
    if (p && (p.wrongCount > 0 || p.flagged || p.personalNote.trim().length > 0)) {
      return acc + 1;
    }
    return acc;
  }, 0);

  useEffect(() => {
    if (!chaptersOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setChaptersOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setChaptersOpen(false);
    };
    window.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [chaptersOpen]);

  const handleNav = (tab: AppTab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
    setChaptersOpen(false);
  };

  const isOnExam = activeTab === 'exam';

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Symmetrical 64px borderless header matching notion.com/vi */}
      <header className="sticky top-0 z-40 bg-[var(--bg-canvas)]/94 backdrop-blur-md">
        <div className="mx-auto grid h-16 max-w-[1220px] grid-cols-2 items-center gap-4 px-5 sm:px-8 lg:grid-cols-[1fr_auto_1fr]">
          {/* Left Navigation Links (Desktop) + Mobile Brand */}
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={() => handleNav('dashboard')}
              className="flex items-center gap-2 rounded-lg py-1 pr-2 text-left lg:hidden"
            >
              <BrandLogo className="h-7 w-7 shrink-0" />
              <span className="text-[15px] font-semibold tracking-tight text-[var(--text-primary)]">
                OOP Final
              </span>
            </button>

            <nav aria-label="Điều hướng chính" className="hidden items-center gap-0.5 lg:flex">
              {LEFT_NAV.slice(0, 2).map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNav(item.id)}
                    className={`rounded-lg px-2.5 py-1.5 text-[14px] whitespace-nowrap transition-colors ${
                      isActive
                        ? 'bg-[var(--bg-callout)] font-medium text-[var(--text-primary)]'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}

              {/* Chương học Dropdown (matching Notion's Tài nguyên ▾) */}
              <div className="relative" ref={dropdownRef}>
                <button
                  type="button"
                  aria-expanded={chaptersOpen}
                  onClick={() => setChaptersOpen((v) => !v)}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[14px] whitespace-nowrap transition-colors ${
                    chaptersOpen
                      ? 'bg-[var(--bg-callout)] font-medium text-[var(--text-primary)]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <span>Chương học</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform duration-150 ${
                      chaptersOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {chaptersOpen && (
                  <div className="notion-shadow absolute top-full left-0 z-50 mt-2 w-80 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2">
                    <div className="px-2.5 py-1.5 text-[11px] font-medium text-[var(--text-muted)]">
                      NGÂN HÀNG 6 CHƯƠNG ({questions.length || 583} CÂU)
                    </div>
                    <div className="space-y-0.5">
                      {CHAPTERS_META.map((ch) => {
                        const list = questions.filter((q) => q.chapter === ch.id);
                        const total = list.length || ch.estimatedCount;
                        const mastered = list.filter(
                          (q) => profile.questionProgress[q.id]?.mastered
                        ).length;
                        const shortTitle = ch.title.replace(/^Chương \d+( & Đề tổng hợp)?:\s*/i, '');
                        return (
                          <button
                            key={ch.id}
                            type="button"
                            onClick={() => {
                              launchPractice({ chapterId: ch.id, filterMode: 'all' });
                              setChaptersOpen(false);
                            }}
                            className="flex w-full items-center justify-between gap-3 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-[var(--bg-callout)]"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-xs font-semibold text-[var(--accent-ink)]">
                                  {ch.id}
                                </span>
                                <span className="truncate text-[13px] font-medium text-[var(--text-primary)]">
                                  {shortTitle}
                                </span>
                              </div>
                            </div>
                            <span className="shrink-0 tabular-nums font-mono text-[11px] text-[var(--text-muted)]">
                              {mastered}/{total}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {LEFT_NAV.slice(2).map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNav(item.id)}
                    className={`rounded-lg px-2.5 py-1.5 text-[14px] whitespace-nowrap transition-colors ${
                      isActive
                        ? 'bg-[var(--bg-callout)] font-medium text-[var(--text-primary)]'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <span>{item.label}</span>
                    {item.id === 'cheatsheet' && cheatSheetCount > 0 && (
                      <span className="ml-1.5 tabular-nums text-xs text-[var(--text-muted)]">
                        {cheatSheetCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Center Emblem (Desktop) */}
          <div className="hidden justify-center lg:flex">
            <button
              type="button"
              onClick={() => handleNav('dashboard')}
              aria-label="Về trang Tổng quan"
              title="OOP Final Arena"
              className="pressable flex items-center gap-2 rounded-lg px-2 py-1 transition-colors hover:bg-[var(--bg-hover)]"
            >
              <BrandLogo className="h-8 w-8" />
            </button>
          </div>

          {/* Right Actions + Pure Black Full-Pill CTA */}
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => handleNav('achievements')}
              className={`hidden items-center gap-1.5 rounded-lg px-3 py-1.5 text-[14px] whitespace-nowrap transition-colors lg:inline-flex ${
                activeTab === 'achievements'
                  ? 'bg-[var(--bg-callout)] font-medium text-[var(--text-primary)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
              }`}
            >
              <span>Thành tựu</span>
              <span className="tabular-nums text-xs text-[var(--text-muted)]">
                {unlockedCount}/{achievementStates.length}
              </span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
              title={theme === 'dark' ? 'Giao diện sáng' : 'Giao diện tối'}
              className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => handleNav(isOnExam ? 'practice' : 'exam')}
              className="notion-pill-primary pressable px-4 py-1.5 text-[13.5px] whitespace-nowrap"
            >
              {isOnExam ? 'Luyện tập' : 'Thi thử 45 câu'}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Đóng menu' : 'Mở menu'}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-primary)] hover:bg-[var(--bg-hover)] lg:hidden"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Drawer */}
        {mobileMenuOpen && (
          <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-5 py-3 lg:hidden">
            <nav aria-label="Điều hướng di động" className="space-y-1">
              {ALL_MOBILE_NAV.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNav(item.id)}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm transition-colors ${
                      isActive
                        ? 'bg-[var(--bg-callout)] font-semibold text-[var(--text-primary)]'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4" />
                      <span>{item.label}</span>
                    </span>
                    {item.id === 'practice' && questions.length > 0 && (
                      <span className="font-mono text-xs text-[var(--text-muted)]">
                        {questions.length}
                      </span>
                    )}
                    {item.id === 'achievements' && (
                      <span className="font-mono text-xs text-[var(--text-muted)]">
                        {unlockedCount}/{achievementStates.length}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>
        )}
      </header>

      <main className="mx-auto w-full max-w-[1160px] flex-1 px-5 pt-4 pb-16 sm:px-8">
        {children}
      </main>

      {/* Authentic 5-Column Notion Footer (home_footer.png archetype) */}
      <footer className="mt-10 border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
        <div className="mx-auto max-w-[1160px] px-5 py-14 sm:px-8">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            {/* Brand + Editorial Quote */}
            <div className="space-y-5 lg:col-span-4">
              <button
                type="button"
                onClick={() => handleNav('dashboard')}
                className="flex items-center gap-2.5 text-left"
              >
                <BrandLogo className="h-7 w-7" />
                <span className="text-[16px] font-semibold tracking-tight text-[var(--text-primary)]">
                  OOP Final Arena
                </span>
              </button>

              <p className="max-w-xs text-[14px] italic leading-relaxed text-[var(--text-secondary)]">
                “Chúng ta hiểu C++ thật sự khi nắm vững vòng đời đối tượng và cách trình biên dịch suy nghĩ.”
              </p>

              <p className="text-xs text-[var(--text-muted)]">
                {questions.length || 583} câu hỏi · Kiểm chứng với g++ -std=c++17
              </p>
            </div>

            {/* 4 Link Columns */}
            <div className="grid grid-cols-2 gap-8 text-[13.5px] sm:grid-cols-4 lg:col-span-8">
              <div className="space-y-2.5">
                <p className="font-semibold text-[var(--text-primary)]">Học tập</p>
                <ul className="space-y-2 text-[var(--text-secondary)]">
                  <li>
                    <button type="button" onClick={() => handleNav('dashboard')} className="hover:text-[var(--text-primary)] hover:underline">
                      Tổng quan
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => launchPractice({ chapterId: 'ALL', filterMode: 'all' })} className="hover:text-[var(--text-primary)] hover:underline">
                      Luyện tập {questions.length || 583} câu
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => handleNav('exam')} className="hover:text-[var(--text-primary)] hover:underline">
                      Thi thử 45 câu
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => handleNav('cheatsheet')} className="hover:text-[var(--text-primary)] hover:underline">
                      Sổ mẹo nhớ
                    </button>
                  </li>
                </ul>
              </div>

              <div className="space-y-2.5">
                <p className="font-semibold text-[var(--text-primary)]">Lý thuyết</p>
                <ul className="space-y-2 text-[var(--text-secondary)]">
                  <li>
                    <button type="button" onClick={() => handleNav('guide')} className="hover:text-[var(--text-primary)] hover:underline">
                      Luồng đọc code 5 bước
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => handleNav('guide')} className="hover:text-[var(--text-primary)] hover:underline">
                      Lý thuyết 6 chương
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => handleNav('guide')} className="hover:text-[var(--text-primary)] hover:underline">
                      15 Bẫy kinh điển
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => handleNav('guide')} className="hover:text-[var(--text-primary)] hover:underline">
                      Chiến thuật 3 vòng
                    </button>
                  </li>
                </ul>
              </div>

              <div className="space-y-2.5">
                <p className="font-semibold text-[var(--text-primary)]">Chương học</p>
                <ul className="space-y-2 text-[var(--text-secondary)]">
                  {CHAPTERS_META.map((ch) => (
                    <li key={ch.id}>
                      <button
                        type="button"
                        onClick={() => launchPractice({ chapterId: ch.id, filterMode: 'all' })}
                        className="truncate text-left hover:text-[var(--text-primary)] hover:underline"
                      >
                        {ch.id} · {ch.title.replace(/^Chương \d+( & Đề tổng hợp)?:\s*/i, '').split(',')[0]}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-2.5">
                <p className="font-semibold text-[var(--text-primary)]">Tiến độ</p>
                <ul className="space-y-2 text-[var(--text-secondary)]">
                  <li>
                    <button type="button" onClick={() => handleNav('achievements')} className="hover:text-[var(--text-primary)] hover:underline">
                      Thành tựu ({unlockedCount}/{achievementStates.length})
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => launchPractice({ chapterId: 'ALL', filterMode: 'wrong' })} className="hover:text-[var(--text-primary)] hover:underline">
                      Câu hay sai
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => launchPractice({ chapterId: 'ALL', filterMode: 'due' })} className="hover:text-[var(--text-primary)] hover:underline">
                      Câu đến hạn ôn
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={toggleTheme} className="hover:text-[var(--text-primary)] hover:underline">
                      Đổi giao diện Sáng/Tối
                    </button>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border-subtle)] pt-6 text-xs text-[var(--text-muted)]">
            <span>OOP Final Arena · C++17 Study Workbench</span>
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)]"
            >
              <Globe className="h-3.5 w-3.5 text-[var(--text-muted)]" />
              <span>Tiếng Việt · {theme === 'dark' ? 'Dark' : 'Light'}</span>
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

export const AppHeader = WorkspaceShell;
