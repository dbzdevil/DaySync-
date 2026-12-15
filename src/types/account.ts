export interface MasterGroup {
  id: string;
  name: string;
  createdAt: string;
}

export type AssignmentStatus = 'assigned' | 'none' | 'done' | 'limit_end';

export type LinkColorKey =
  | 'cyan'
  | 'violet'
  | 'amber'
  | 'teal'
  | 'fuchsia'
  | 'blue';

export interface EmailAccount {
  id: string;
  masterId: string;
  email: string;
  taskName: string;
  assignment?: AssignmentStatus;
  markedRed?: boolean;
  alertEnabled?: boolean;
  linkGroupId?: string | null;
  linkColor?: LinkColorKey | null;
  resetAt: string;
  renewAt?: string | null;
  lastResetAt?: string | null;
  notifiedAt?: string | null;
  acknowledgedAt?: string | null;
  createdAt: string;
}

export interface ResetAlert {
  id: string;
  accountId: string;
  masterName: string;
  taskName: string;
  email: string;
  triggeredAt: string;
  read: boolean;
  reason?: 'daily' | 'renew';
}

export type AccountStatus = 'reset_ready' | 'due_soon' | 'waiting';

export type StatusFilter = 'all' | 'waiting' | 'reset_ready';

export interface MasterSummary {
  master: MasterGroup;
  totalCount: number;
  readyCount: number;
  waitingCount: number;
}

export interface UserPreferences {
  soundEnabled: boolean;
  desktopAlertsEnabled: boolean;
}
