import { useEffect } from 'react';
import { AchievementToastContainer } from './components/AchievementToast/AchievementToast';
import { AchievementsView } from './components/Achievements/AchievementsView';
import { CheatSheetView } from './components/CheatSheet/CheatSheetView';
import { DashboardView } from './components/Dashboard/DashboardView';
import { AppHeader } from './components/Header/AppHeader';
import { MockExamView } from './components/MockExam/MockExamView';
import { PracticeView } from './components/Practice/PracticeView';
import { StudyGuideView } from './components/StudyGuide/StudyGuideView';
import { ArenaProvider, useArena } from './context/ArenaContext';

function ArenaShell() {
  const { activeTab } = useArena();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [activeTab]);

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <AppHeader />
      <AchievementToastContainer />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        {activeTab === 'dashboard' && <DashboardView />}
        {activeTab === 'practice' && <PracticeView />}
        {activeTab === 'exam' && <MockExamView />}
        {activeTab === 'guide' && <StudyGuideView />}
        {activeTab === 'cheatsheet' && <CheatSheetView />}
        {activeTab === 'achievements' && <AchievementsView />}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <ArenaProvider>
      <ArenaShell />
    </ArenaProvider>
  );
}
