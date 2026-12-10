import {
  LayoutDashboard,
  Target,
  CalendarDays,
  FolderKanban,
  Repeat,
  Wallet,
  BookOpen,
  Layers,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  label: string;
  path: string;
  icon: LucideIcon;
  phaseReady: boolean;
}

export const PRIMARY_NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', path: '/', icon: LayoutDashboard, phaseReady: true },
  { label: 'My Goals', path: '/goals', icon: Target, phaseReady: true },
  { label: 'Planner', path: '/planner', icon: CalendarDays, phaseReady: true },
  { label: 'Projects', path: '/projects', icon: FolderKanban, phaseReady: true },
  { label: 'Habits', path: '/habits', icon: Repeat, phaseReady: true },
  { label: 'Finance', path: '/finance', icon: Wallet, phaseReady: true },
  { label: 'Journal', path: '/journal', icon: BookOpen, phaseReady: true },
  { label: 'Life Areas', path: '/life-areas', icon: Layers, phaseReady: true },
];
