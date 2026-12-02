import {
  Anchor,
  Award,
  Braces,
  Bug,
  CalendarCheck,
  CalendarDays,
  Cpu,
  Crown,
  FileText,
  Flame,
  Layers,
  Lock,
  Medal,
  Moon,
  Play,
  ShieldAlert,
  Terminal,
  Timer,
  Trophy,
  Zap,
} from 'lucide-react';

interface AchievementIconProps {
  name: string;
  className?: string;
}

export function AchievementIcon({ name, className = 'w-5 h-5' }: AchievementIconProps) {
  switch (name) {
    case 'Terminal':
      return <Terminal className={className} />;
    case 'Play':
      return <Play className={className} />;
    case 'Layers':
      return <Layers className={className} />;
    case 'FileText':
      return <FileText className={className} />;
    case 'Zap':
      return <Zap className={className} />;
    case 'Flame':
      return <Flame className={className} />;
    case 'Crown':
      return <Crown className={className} />;
    case 'ShieldAlert':
      return <ShieldAlert className={className} />;
    case 'Cpu':
      return <Cpu className={className} />;
    case 'Braces':
      return <Braces className={className} />;
    case 'Lock':
      return <Lock className={className} />;
    case 'Anchor':
      return <Anchor className={className} />;
    case 'Bug':
      return <Bug className={className} />;
    case 'Timer':
      return <Timer className={className} />;
    case 'Award':
      return <Award className={className} />;
    case 'Trophy':
      return <Trophy className={className} />;
    case 'CalendarCheck':
      return <CalendarCheck className={className} />;
    case 'CalendarDays':
      return <CalendarDays className={className} />;
    case 'Medal':
      return <Medal className={className} />;
    case 'Moon':
      return <Moon className={className} />;
    default:
      return <Award className={className} />;
  }
}
