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
    <AppHeader>
      <AchievementToastContainer />
      {activeTab === 'dashboard' && <DashboardView />}
      {activeTab === 'practice' && <PracticeView />}
      {activeTab === 'exam' && <MockExamView />}
      {activeTab === 'guide' && <StudyGuideView />}
      {activeTab === 'cheatsheet' && <CheatSheetView />}
      {activeTab === 'achievements' && <AchievementsView />}
    </AppHeader>
  );
}

export default function App() {
  return (
    <ArenaProvider>
      <ArenaShell />
    </ArenaProvider>
  );
}
