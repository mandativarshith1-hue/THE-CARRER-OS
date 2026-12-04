import {
  Award,
  Compass,
  FileBadge2,
  FolderKanban,
  GraduationCap,
  LayoutDashboard,
  Map,
  Radar,
  Settings,
} from 'lucide-react';
import type { LiquidNavItem } from '../components/effects';
import type { AppRoute } from '../types/career';

export const PRIMARY_NAV_ITEMS: LiquidNavItem<AppRoute>[] = [
  { id: 'dashboard', label: 'Command Center', icon: LayoutDashboard },
  { id: 'discovery', label: 'Career Discovery', icon: Compass },
  { id: 'roadmap', label: 'Smart Roadmap', icon: Map },
  { id: 'skills', label: 'Skill Development', icon: GraduationCap },
  { id: 'projects', label: 'Project Studio', icon: FolderKanban },
  { id: 'opportunities', label: 'Opportunity Radar', icon: Radar },
  { id: 'identity', label: 'Professional Identity', icon: FileBadge2 },
  { id: 'progress', label: 'Progress & XP', icon: Award },
  { id: 'settings', label: 'Personalisation', icon: Settings },
];
