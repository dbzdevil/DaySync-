import type { EmailAccount, MasterGroup, ResetAlert } from '../types/account';
import type { AppSettings, EmailTimeEntry, Task } from '../types/task';
import { getLocalDateKey, resetDailyTasksForNewDay } from './taskLogic';

const STORAGE_KEYS = {
  tasks: 'dayvault_tasks_v1',
  settings: 'dayvault_settings_v1',
  externalDir: 'dayvault_external_dir_v1',
  masters: 'dayvault_masters_v1',
  accounts: 'dayvault_accounts_v1',
  resetAlerts: 'dayvault_reset_alerts_v1',
  initialized: 'dayvault_initialized_v1',
  cleanPublishV1: 'dayvault_clean_publish_v1',
};

const DEMO_SEED_TASK_IDS = new Set(['seed-task-1', 'seed-task-2', 'seed-task-3']);
const DEMO_SEED_MASTER_IDS = new Set(['master_ai_pool', 'master_outreach']);
const DEMO_SEED_ACCOUNT_IDS = new Set([
  'acc_seed_1',
  'acc_seed_2',
  'acc_seed_3',
  'acc_seed_4',
  'acc_seed_5',
  'acc_seed_6',
]);
const DEMO_SEED_ALERT_IDS = new Set(['alert_seed_1']);
const DEMO_SEED_EMAIL = 'research.lead@studio-ops.io';

export interface UnifiedInitialState {
  tasks: Task[];
  settings: AppSettings;
  externalEmailDirectory: EmailTimeEntry[];
  masters: MasterGroup[];
  accounts: EmailAccount[];
  resetAlerts: ResetAlert[];
  didAutoReset: boolean;
}

export function createEmptySettings(todayKey: string = getLocalDateKey()): AppSettings {
  return {
    savedEmail: '',
    pushEnabled: true,
    soundEnabled: true,
    lastActiveDate: todayKey,
    syncUrl: '',
    autoSyncMinutes: 0,
    lastSyncedAt: null,
  };
}

export function loadUnifiedInitialState(): UnifiedInitialState {
  const nowMs = Date.now();
  const todayKey = getLocalDateKey(new Date(nowMs));
  const defaultSettings = createEmptySettings(todayKey);

  try {
    const initialized = window.localStorage.getItem(STORAGE_KEYS.initialized);

    if (!initialized) {
      persistMasters([]);
      persistAccounts([]);
      persistResetAlerts([]);
      persistTasks([]);
      persistSettings(defaultSettings);
      persistExternalEmailDirectory([]);
      window.localStorage.setItem(STORAGE_KEYS.initialized, '1');
      window.localStorage.setItem(STORAGE_KEYS.cleanPublishV1, '1');

      return {
        tasks: [],
        settings: defaultSettings,
        externalEmailDirectory: [],
        masters: [],
        accounts: [],
        resetAlerts: [],
        didAutoReset: false,
      };
    }

    const rawSettings = window.localStorage.getItem(STORAGE_KEYS.settings);
    let parsedSettings: AppSettings = rawSettings
      ? { ...defaultSettings, ...JSON.parse(rawSettings) }
      : defaultSettings;

    const rawMasters = window.localStorage.getItem(STORAGE_KEYS.masters);
    let masters: MasterGroup[] = rawMasters ? JSON.parse(rawMasters) : [];
    if (!Array.isArray(masters)) masters = [];

    const rawAccounts = window.localStorage.getItem(STORAGE_KEYS.accounts);
    let accounts: EmailAccount[] = rawAccounts ? JSON.parse(rawAccounts) : [];
    if (!Array.isArray(accounts)) accounts = [];

    const rawResetAlerts = window.localStorage.getItem(STORAGE_KEYS.resetAlerts);
    let resetAlerts: ResetAlert[] = rawResetAlerts ? JSON.parse(rawResetAlerts) : [];
    if (!Array.isArray(resetAlerts)) resetAlerts = [];

    const rawTasks = window.localStorage.getItem(STORAGE_KEYS.tasks);
    let tasks: Task[] = rawTasks ? JSON.parse(rawTasks) : [];
    if (!Array.isArray(tasks)) {
      tasks = [];
    } else {
      tasks = tasks.map((t) => ({ ...t, dueDate: t.dueDate || todayKey }));
    }

    const rawDir = window.localStorage.getItem(STORAGE_KEYS.externalDir);
    const externalEmailDirectory: EmailTimeEntry[] = rawDir ? JSON.parse(rawDir) : [];

    // One-time cleanup: strip any legacy demo seed records from browsers that tested earlier previews
    if (!window.localStorage.getItem(STORAGE_KEYS.cleanPublishV1)) {
      tasks = tasks.filter((t) => !DEMO_SEED_TASK_IDS.has(t.id));
      accounts = accounts.filter((a) => !DEMO_SEED_ACCOUNT_IDS.has(a.id));
      masters = masters.filter(
        (m) =>
          !DEMO_SEED_MASTER_IDS.has(m.id) ||
          accounts.some((a) => a.masterId === m.id)
      );
      resetAlerts = resetAlerts.filter((a) => !DEMO_SEED_ALERT_IDS.has(a.id));
      if (parsedSettings.savedEmail === DEMO_SEED_EMAIL) {
        parsedSettings = { ...parsedSettings, savedEmail: '' };
      }

      persistTasks(tasks);
      persistAccounts(accounts);
      persistMasters(masters);
      persistResetAlerts(resetAlerts);
      persistSettings(parsedSettings);
      window.localStorage.setItem(STORAGE_KEYS.cleanPublishV1, '1');
    }

    let didAutoReset = false;
    if (parsedSettings.lastActiveDate && parsedSettings.lastActiveDate !== todayKey) {
      tasks = resetDailyTasksForNewDay(tasks, todayKey);
      didAutoReset = true;
    }

    return {
      tasks,
      settings: { ...parsedSettings, lastActiveDate: todayKey },
      externalEmailDirectory: Array.isArray(externalEmailDirectory) ? externalEmailDirectory : [],
      masters,
      accounts,
      resetAlerts,
      didAutoReset,
    };
  } catch {
    return {
      tasks: [],
      settings: defaultSettings,
      externalEmailDirectory: [],
      masters: [],
      accounts: [],
      resetAlerts: [],
      didAutoReset: false,
    };
  }
}

export function clearAllUnifiedWorkspaceData(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEYS.tasks);
    window.localStorage.removeItem(STORAGE_KEYS.settings);
    window.localStorage.removeItem(STORAGE_KEYS.externalDir);
    window.localStorage.removeItem(STORAGE_KEYS.masters);
    window.localStorage.removeItem(STORAGE_KEYS.accounts);
    window.localStorage.removeItem(STORAGE_KEYS.resetAlerts);
    window.localStorage.setItem(STORAGE_KEYS.initialized, '1');
    window.localStorage.setItem(STORAGE_KEYS.cleanPublishV1, '1');
  } catch {
    // Ignore storage errors
  }
}

export function persistTasks(tasks: Task[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEYS.tasks, JSON.stringify(tasks));
  } catch {
    // Ignore storage quota errors
  }
}

export function persistSettings(settings: AppSettings): void {
  try {
    window.localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

export function persistExternalEmailDirectory(directory: EmailTimeEntry[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEYS.externalDir, JSON.stringify(directory));
  } catch {
    // Ignore storage quota errors
  }
}

export function persistMasters(masters: MasterGroup[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEYS.masters, JSON.stringify(masters));
  } catch {
    // Ignore storage quota errors
  }
}

export function persistAccounts(accounts: EmailAccount[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEYS.accounts, JSON.stringify(accounts));
  } catch {
    // Ignore storage quota errors
  }
}

export function persistResetAlerts(alerts: ResetAlert[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEYS.resetAlerts, JSON.stringify(alerts.slice(0, 50)));
  } catch {
    // Ignore storage quota errors
  }
}
