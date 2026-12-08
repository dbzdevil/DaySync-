import type { AssignmentStatus } from './account';

export type Priority =
  | 'critical'
  | 'urgent'
  | 'high'
  | 'medium'
  | 'normal'
  | 'low'
  | 'followup'
  | 'waiting'
  | 'someday';

export type ViewTab = 'today' | 'upcoming' | 'all' | 'completed';

export type WorkspaceView = ViewTab | 'vault';

export type SortOption = 'custom' | 'priority' | 'time' | 'newest';

export type TaskAccent =
  | 'ruby'
  | 'coral'
  | 'amber'
  | 'lime'
  | 'emerald'
  | 'teal'
  | 'cyan'
  | 'sapphire'
  | 'indigo'
  | 'violet'
  | 'fuchsia'
  | 'pink';

export type TaskVisualThemeId =
  | 'exam'
  | 'bangladesh'
  | 'india'
  | 'work'
  | 'video'
  | 'fitness'
  | 'travel'
  | 'coding'
  | 'finance'
  | 'cricket'
  | 'medical'
  | 'food'
  | 'celebration'
  | 'music'
  | 'doodle'
  | 'default';

export interface Task {
  id: string;
  title: string;
  email: string;
  priority: Priority;
  dueDate: string; // YYYY-MM-DD
  reminderTime: string; // HH:MM (24h) or empty string
  repeatDaily: boolean;
  notes: string;
  completed: boolean;
  completedAt: string | null;
  createdAt: string;
  lastNotifiedDate: string | null; // YYYY-MM-DD when last pushed
  snoozedUntil: string | null; // ISO timestamp
  syncKey?: string; // Stable deduplication key for external backup sync
  accentColor?: TaskAccent; // Optional luminous Apple glass tint per task
  visualTheme?: TaskVisualThemeId; // Optional manual theme override
  customImageUrl?: string; // Optional uploaded or keyless web image URL
}

export interface TaskDraft {
  title: string;
  email: string;
  priority: Priority;
  dueDate: string;
  reminderTime: string;
  repeatDaily: boolean;
  notes: string;
  accentColor?: TaskAccent;
  visualTheme?: TaskVisualThemeId;
  customImageUrl?: string;
}

export interface ValidationErrors {
  title?: string;
  email?: string;
  dueDate?: string;
  reminderTime?: string;
}

export interface TaskStats {
  total: number;
  todayCount: number;
  todayTotal: number;
  todayCompleted: number;
  todayProgressRate: number;
  upcomingCount: number;
  pending: number;
  completed: number;
  highPriorityPending: number;
  dailyRoutines: number;
  completionRate: number;
}

export interface PushAlertItem {
  id: string;
  taskId?: string;
  accountId?: string;
  kind?: 'task' | 'vault_reset';
  masterName?: string;
  title: string;
  body: string;
  priority?: Priority;
  email?: string;
  timestamp: string;
}

export interface AppSettings {
  savedEmail: string;
  pushEnabled: boolean;
  soundEnabled: boolean;
  lastActiveDate: string; // YYYY-MM-DD
  syncUrl: string;
  autoSyncMinutes: number; // 0 = manual, 1, 5, 15
  lastSyncedAt: string | null;
}

export interface EmailTimeEntry {
  email: string;
  reminderTime: string; // Local HH:MM derived from resetAt / time
  dueDate: string; // Local YYYY-MM-DD derived from resetAt / date (or '')
  resetAt: string; // Original ISO timestamp if available
  masterName?: string;
  taskName?: string;
  assignment?: AssignmentStatus;
  accountId?: string;
  source?: 'vault' | 'external';
}

export interface SyncMergeResult {
  tasks: Task[];
  added: number;
  updated: number;
  unchanged: number;
  discoveredEmail: string | null;
}

export interface DirectoryMergeResult {
  directory: EmailTimeEntry[];
  added: number;
  updated: number;
  unchanged: number;
}
