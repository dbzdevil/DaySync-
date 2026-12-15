import type {
  AccountStatus,
  EmailAccount,
  MasterGroup,
  ResetAlert,
  UserPreferences,
} from '../types/account';
import type { AppSettings, EmailTimeEntry, SortOption, Task, TaskDraft } from '../types/task';
import { getAccountStatus, parseWorkspaceBackup } from './resetLogic';
import {
  extractDateKey,
  extractTimeHHMM,
  parseSyncedJson,
  syncExistingTasksWithDirectory,
} from './syncLogic';
import { getLocalDateKey, isValidEmail } from './taskLogic';

export interface VaultPulseItem {
  account: EmailAccount;
  masterName: string;
  status: AccountStatus;
  msRemaining: number;
}

export interface UnifiedSearchResults {
  tasks: Task[];
  accounts: Array<{ account: EmailAccount; masterName: string }>;
  masters: MasterGroup[];
}

export interface UnifiedBackupPayload {
  app: 'DayVault';
  version: 1;
  exportedAt: string;
  savedEmail: string;
  settings: AppSettings;
  sortBy?: SortOption;
  masters: MasterGroup[];
  accounts: EmailAccount[];
  resetAlerts: ResetAlert[];
  tasks: Task[];
  emailDirectory: EmailTimeEntry[];
  externalEmailDirectory: EmailTimeEntry[];
}

export type UnifiedBackupImportResult =
  | {
      ok: true;
      kind: 'unified';
      masters: MasterGroup[];
      accounts: EmailAccount[];
      resetAlerts: ResetAlert[];
      tasks: Task[];
      directoryEntries: EmailTimeEntry[];
      externalEmailDirectory: EmailTimeEntry[];
      discoveredEmail: string | null;
      settings?: Partial<AppSettings>;
      sortBy?: SortOption;
      prefs?: Partial<UserPreferences>;
    }
  | {
      ok: true;
      kind: 'vault_only';
      masters: MasterGroup[];
      accounts: EmailAccount[];
      resetAlerts: ResetAlert[];
      prefs: UserPreferences;
    }
  | {
      ok: true;
      kind: 'tasks_and_directory' | 'directory_only';
      tasks: Task[];
      directoryEntries: EmailTimeEntry[];
      discoveredEmail: string | null;
    }
  | {
      ok: false;
      error: string;
    };

/**
 * Derives live EmailTimeEntry items directly from Email Vault accounts.
 * Because Email Vault is part of the same app, any add/edit/reset time change
 * immediately updates the Task workspace's autocomplete and auto-fill directory.
 */
export function deriveVaultEmailEntries(
  accounts: EmailAccount[],
  mastersById: Record<string, MasterGroup>,
  now: Date = new Date()
): EmailTimeEntry[] {
  const fallbackDate = getLocalDateKey(now);
  const byEmail = new Map<string, EmailTimeEntry>();

  for (const account of accounts) {
    const email = account.email.trim();
    if (!isValidEmail(email)) continue;

    const key = email.toLowerCase();
    const reminderTime = extractTimeHHMM(account.resetAt);
    const dueDate = account.resetAt ? extractDateKey(account.resetAt, fallbackDate) : fallbackDate;
    const masterName = mastersById[account.masterId]?.name ?? 'Email Vault';

    const entry: EmailTimeEntry = {
      email,
      reminderTime,
      dueDate,
      resetAt: account.resetAt,
      masterName,
      taskName: account.taskName,
      assignment: account.assignment ?? 'assigned',
      accountId: account.id,
      source: 'vault',
    };

    const existing = byEmail.get(key);
    if (!existing) {
      byEmail.set(key, entry);
      continue;
    }

    // Prefer the earliest upcoming resetAt if the same email appears twice
    const existingMs = Date.parse(existing.resetAt);
    const nextMs = Date.parse(entry.resetAt);
    if (!Number.isNaN(nextMs) && (Number.isNaN(existingMs) || nextMs < existingMs)) {
      byEmail.set(key, entry);
    }
  }

  return Array.from(byEmail.values());
}

/**
 * Combines live Email Vault accounts (always authoritative) with any
 * externally imported email directory entries.
 */
export function buildUnifiedEmailDirectory(
  accounts: EmailAccount[],
  mastersById: Record<string, MasterGroup>,
  externalDirectory: EmailTimeEntry[],
  now: Date = new Date()
): EmailTimeEntry[] {
  const vaultEntries = deriveVaultEmailEntries(accounts, mastersById, now);
  const byEmail = new Map<string, EmailTimeEntry>();

  for (const entry of externalDirectory) {
    const email = entry.email.trim();
    if (!isValidEmail(email)) continue;
    byEmail.set(email.toLowerCase(), {
      ...entry,
      email,
      source: 'external',
    });
  }

  // Vault accounts override external entries with live reset times & master metadata
  for (const entry of vaultEntries) {
    byEmail.set(entry.email.toLowerCase(), entry);
  }

  return Array.from(byEmail.values());
}

/**
 * Finds the matching Email Vault account for a task email (case-insensitive).
 */
export function findVaultAccountByEmail(
  accounts: EmailAccount[],
  email: string
): EmailAccount | null {
  const normalized = email.trim().toLowerCase();
  if (!normalized) return null;
  return accounts.find((acc) => acc.email.trim().toLowerCase() === normalized) ?? null;
}

/**
 * Keeps pending tasks linked to Email Vault accounts automatically synchronized
 * whenever an account's reset time changes in Email Vault.
 */
export function syncTasksWithVaultAccounts(
  tasks: Task[],
  accounts: EmailAccount[],
  mastersById: Record<string, MasterGroup>,
  now: Date = new Date()
): { tasks: Task[]; updatedTaskCount: number } {
  const vaultDirectory = deriveVaultEmailEntries(accounts, mastersById, now);
  if (vaultDirectory.length === 0) {
    return { tasks, updatedTaskCount: 0 };
  }
  return syncExistingTasksWithDirectory(tasks, vaultDirectory);
}

/**
 * Bi-directional status sync: completing a Vault-linked task automatically marks
 * the corresponding Vault account as 'done' (when it was 'assigned'), and unchecking
 * restores it back to 'assigned'.
 */
export function syncVaultAssignmentFromTaskCompletion(
  accounts: EmailAccount[],
  taskEmail: string,
  completed: boolean
): { accounts: EmailAccount[]; didSync: boolean } {
  const normalized = taskEmail.trim().toLowerCase();
  if (!normalized) return { accounts, didSync: false };

  let didSync = false;
  const next = accounts.map((acc) => {
    if (acc.email.trim().toLowerCase() !== normalized) return acc;
    const current = acc.assignment ?? 'assigned';
    if (completed && current === 'assigned') {
      didSync = true;
      return { ...acc, assignment: 'done' as const };
    }
    if (!completed && current === 'done') {
      didSync = true;
      return { ...acc, assignment: 'assigned' as const };
    }
    return acc;
  });

  return { accounts: didSync ? next : accounts, didSync };
}

/**
 * Ranks Email Vault accounts for the Live Vault Pulse widget on the Today screen:
 * 1) Accounts currently in 'reset_ready' (Limit Reset) first
 * 2) Then 'due_soon' and 'waiting' ordered by shortest remaining countdown
 */
export function getVaultPulseAccounts(
  accounts: EmailAccount[],
  mastersById: Record<string, MasterGroup>,
  nowMs: number = Date.now(),
  limit: number = 4
): VaultPulseItem[] {
  const rank = (status: AccountStatus): number =>
    status === 'reset_ready' ? 0 : status === 'due_soon' ? 1 : 2;

  return accounts
    .filter((account) => account.assignment !== 'limit_end')
    .map((account) => {
      const status = getAccountStatus(account, nowMs);
      const targetMs = Date.parse(account.resetAt);
      const msRemaining = Number.isNaN(targetMs) ? Number.MAX_SAFE_INTEGER : Math.max(0, targetMs - nowMs);
      return {
        account,
        masterName: mastersById[account.masterId]?.name ?? 'Email Vault',
        status,
        msRemaining,
      };
    })
    .sort((a, b) => {
      const rankDiff = rank(a.status) - rank(b.status);
      if (rankDiff !== 0) return rankDiff;
      return a.msRemaining - b.msRemaining;
    })
    .slice(0, limit);
}

/**
 * Unified fuzzy substring search across Tasks, Email Vault accounts, and Master groups
 * for the global Command Palette (⌘K).
 */
export function searchUnifiedWorkspace(
  query: string,
  tasks: Task[],
  accounts: EmailAccount[],
  mastersById: Record<string, MasterGroup>,
  limitPerGroup: number = 5
): UnifiedSearchResults {
  const q = query.trim().toLowerCase();
  const mastersList = Object.values(mastersById);

  if (!q) {
    return {
      tasks: tasks.filter((t) => !t.completed).slice(0, limitPerGroup),
      accounts: accounts.slice(0, limitPerGroup).map((account) => ({
        account,
        masterName: mastersById[account.masterId]?.name ?? 'Email Vault',
      })),
      masters: mastersList.slice(0, limitPerGroup),
    };
  }

  const matchedTasks = tasks
    .filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.email.toLowerCase().includes(q) ||
        t.notes.toLowerCase().includes(q)
    )
    .slice(0, limitPerGroup);

  const matchedAccounts = accounts
    .filter((acc) => {
      const masterName = (mastersById[acc.masterId]?.name ?? '').toLowerCase();
      return (
        acc.email.toLowerCase().includes(q) ||
        acc.taskName.toLowerCase().includes(q) ||
        masterName.includes(q)
      );
    })
    .slice(0, limitPerGroup)
    .map((account) => ({
      account,
      masterName: mastersById[account.masterId]?.name ?? 'Email Vault',
    }));

  const matchedMasters = mastersList
    .filter((m) => m.name.toLowerCase().includes(q))
    .slice(0, limitPerGroup);

  return {
    tasks: matchedTasks,
    accounts: matchedAccounts,
    masters: matchedMasters,
  };
}

/**
 * Creates a ready-to-save TaskDraft from an Email Vault account so users can
 * send any vault email straight into Today's task queue with one click.
 */
export function createTaskDraftFromVaultAccount(
  account: EmailAccount,
  masterName: string,
  now: Date = new Date()
): TaskDraft {
  const reminderTime = extractTimeHHMM(account.resetAt);
  const todayKey = getLocalDateKey(now);
  const cleanTaskName = account.taskName.trim();
  const cleanMaster = masterName.trim() || 'Email Vault';

  return {
    title: cleanTaskName || `${cleanMaster} reset check`,
    email: account.email.trim(),
    priority: account.markedRed || account.assignment === 'limit_end' ? 'high' : 'medium',
    dueDate: todayKey,
    reminderTime,
    repeatDaily: false,
    notes: `Master: ${cleanMaster}`,
  };
}

/**
 * Serializes the complete unified DayVault state (Tasks + Email Vault + Alerts + Settings).
 */
export function serializeUnifiedBackup(
  state: {
    masters: MasterGroup[];
    accounts: EmailAccount[];
    resetAlerts: ResetAlert[];
    tasks: Task[];
    externalEmailDirectory: EmailTimeEntry[];
    settings: AppSettings;
    sortBy?: SortOption;
  },
  nowMs: number = Date.now()
): string {
  const mastersById = Object.fromEntries(state.masters.map((m) => [m.id, m]));
  const combinedDirectory = buildUnifiedEmailDirectory(
    state.accounts,
    mastersById,
    state.externalEmailDirectory,
    new Date(nowMs)
  );

  const payload: UnifiedBackupPayload = {
    app: 'DayVault',
    version: 1,
    exportedAt: new Date(nowMs).toISOString(),
    savedEmail: state.settings.savedEmail,
    settings: state.settings,
    ...(state.sortBy ? { sortBy: state.sortBy } : {}),
    masters: state.masters,
    accounts: state.accounts,
    resetAlerts: state.resetAlerts,
    tasks: state.tasks,
    emailDirectory: combinedDirectory,
    externalEmailDirectory: state.externalEmailDirectory,
  };

  return JSON.stringify(payload, null, 2);
}

/**
 * Smartly parses ALL three JSON backup formats:
 * 1) Unified DayVault backup (restores both Tasks and Email Vault)
 * 2) Legacy Daily Workspace / ResetVault backup (restores Email Vault & live-syncs Tasks)
 * 3) Legacy DayRecall backup or external task/email JSON (merges Tasks / email directory)
 */
export function parseUnifiedBackup(
  rawJson: string,
  fallbackEmail: string = '',
  nowMs: number = Date.now()
): UnifiedBackupImportResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return {
      ok: false,
      error: 'Invalid JSON format. Please upload or paste a valid JSON backup.',
    };
  }

  if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
    const record = parsed as Record<string, unknown>;
    const hasVaultArrays = Array.isArray(record.masters) && Array.isArray(record.accounts);
    const hasTasksArray = Array.isArray(record.tasks);

    // Format 1: Unified DayVault backup (contains both Vault & Tasks)
    if (hasVaultArrays && (record.app === 'DayVault' || hasTasksArray)) {
      const vaultParsed = parseWorkspaceBackup(
        JSON.stringify({
          masters: record.masters,
          accounts: record.accounts,
          alerts: Array.isArray(record.resetAlerts) ? record.resetAlerts : record.alerts ?? [],
          prefs: record.prefs ?? {
            soundEnabled:
              typeof (record.settings as Record<string, unknown> | undefined)?.soundEnabled ===
              'boolean'
                ? (record.settings as Record<string, unknown>).soundEnabled
                : true,
            desktopAlertsEnabled:
              typeof (record.settings as Record<string, unknown> | undefined)?.pushEnabled ===
              'boolean'
                ? (record.settings as Record<string, unknown>).pushEnabled
                : true,
          },
        }),
        nowMs
      );

      if (!vaultParsed.ok) {
        return { ok: false, error: vaultParsed.error };
      }

      const taskParsed = parseSyncedJson(
        JSON.stringify({
          app: 'DayRecall',
          savedEmail:
            typeof record.savedEmail === 'string'
              ? record.savedEmail
              : typeof (record.settings as Record<string, unknown> | undefined)?.savedEmail ===
                  'string'
                ? (record.settings as Record<string, unknown>).savedEmail
                : fallbackEmail,
          tasks: hasTasksArray ? record.tasks : [],
          emailDirectory: Array.isArray(record.emailDirectory) ? record.emailDirectory : [],
        }),
        fallbackEmail,
        new Date(nowMs)
      );

      const rawSettings =
        record.settings && typeof record.settings === 'object' && !Array.isArray(record.settings)
          ? (record.settings as Record<string, unknown>)
          : null;

      const parsedSettings: Partial<AppSettings> = {};
      if (rawSettings) {
        if (typeof rawSettings.savedEmail === 'string') {
          parsedSettings.savedEmail = rawSettings.savedEmail;
        }
        if (typeof rawSettings.pushEnabled === 'boolean') {
          parsedSettings.pushEnabled = rawSettings.pushEnabled;
        }
        if (typeof rawSettings.soundEnabled === 'boolean') {
          parsedSettings.soundEnabled = rawSettings.soundEnabled;
        }
        if (typeof rawSettings.syncUrl === 'string') {
          parsedSettings.syncUrl = rawSettings.syncUrl;
        }
        if (typeof rawSettings.autoSyncMinutes === 'number' && Number.isFinite(rawSettings.autoSyncMinutes)) {
          parsedSettings.autoSyncMinutes = rawSettings.autoSyncMinutes;
        }
      }

      const rawExternalDir = Array.isArray(record.externalEmailDirectory)
        ? record.externalEmailDirectory
        : [];
      const externalDirParsed =
        rawExternalDir.length > 0
          ? parseSyncedJson(
              JSON.stringify({
                app: 'DayRecall',
                tasks: [],
                emailDirectory: rawExternalDir,
              }),
              '',
              new Date(nowMs)
            )
          : null;

      const parsedSortBy: SortOption | undefined =
        record.sortBy === 'priority' || record.sortBy === 'time' || record.sortBy === 'custom'
          ? record.sortBy
          : undefined;

      return {
        ok: true,
        kind: 'unified',
        masters: vaultParsed.data.masters,
        accounts: vaultParsed.data.accounts,
        resetAlerts: vaultParsed.data.alerts,
        tasks: taskParsed.error ? [] : taskParsed.tasks,
        directoryEntries: taskParsed.error ? [] : taskParsed.directoryEntries,
        externalEmailDirectory:
          externalDirParsed && !externalDirParsed.error
            ? externalDirParsed.directoryEntries
            : taskParsed.error
              ? []
              : taskParsed.directoryEntries.filter(
                  (entry) =>
                    !vaultParsed.data.accounts.some(
                      (acc) => acc.email.trim().toLowerCase() === entry.email.trim().toLowerCase()
                    )
                ),
        discoveredEmail: taskParsed.error ? null : taskParsed.discoveredEmail,
        settings: Object.keys(parsedSettings).length > 0 ? parsedSettings : undefined,
        sortBy: parsedSortBy,
        prefs: vaultParsed.data.prefs,
      };
    }

    // Format 2: Legacy Daily Workspace / ResetVault backup
    if (hasVaultArrays) {
      const vaultParsed = parseWorkspaceBackup(rawJson, nowMs);
      if (!vaultParsed.ok) {
        return { ok: false, error: vaultParsed.error };
      }
      return {
        ok: true,
        kind: 'vault_only',
        masters: vaultParsed.data.masters,
        accounts: vaultParsed.data.accounts,
        resetAlerts: vaultParsed.data.alerts,
        prefs: vaultParsed.data.prefs,
      };
    }
  }

  // Format 3: Legacy DayRecall backup or external JSON list
  const taskParsed = parseSyncedJson(rawJson, fallbackEmail, new Date(nowMs));
  if (taskParsed.error) {
    return { ok: false, error: taskParsed.error };
  }

  return {
    ok: true,
    kind: taskParsed.mode,
    tasks: taskParsed.tasks,
    directoryEntries: taskParsed.directoryEntries,
    discoveredEmail: taskParsed.discoveredEmail,
  };
}
