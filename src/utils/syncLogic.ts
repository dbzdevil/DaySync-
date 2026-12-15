import type {
  AppSettings,
  DirectoryMergeResult,
  EmailTimeEntry,
  Priority,
  SyncMergeResult,
  Task,
  TaskAccent,
  TaskVisualThemeId,
} from '../types/task';
import { getLocalDateKey, isValidEmail } from './taskLogic';

export interface DayRecallExportPayload {
  app: 'DayRecall';
  version: 1;
  exportedAt: string;
  savedEmail: string;
  tasks: Task[];
  emailDirectory: EmailTimeEntry[];
}

export interface ParsedSyncPayload {
  mode: 'directory_only' | 'tasks_and_directory';
  directoryEntries: EmailTimeEntry[];
  tasks: Task[];
  discoveredEmail: string | null;
  error: string | null;
}

const DATE_YYYY_MM_DD = /^(\d{4}-\d{2}-\d{2})/;
const TIME_24H = /\b([01]?\d|2[0-3]):([0-5]\d)\b/;
const TIME_12H = /\b(1[0-2]|0?\d):([0-5]\d)\s*(am|pm)\b/i;

export function buildExportPayload(
  tasks: Task[],
  settings: AppSettings,
  emailDirectory: EmailTimeEntry[] = []
): DayRecallExportPayload {
  return {
    app: 'DayRecall',
    version: 1,
    exportedAt: new Date().toISOString(),
    savedEmail: settings.savedEmail,
    tasks,
    emailDirectory,
  };
}

export function serializeExportJson(
  tasks: Task[],
  settings: AppSettings,
  emailDirectory: EmailTimeEntry[] = []
): string {
  return JSON.stringify(buildExportPayload(tasks, settings, emailDirectory), null, 2);
}

export function validateSyncUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return 'Enter a JSON endpoint URL to sync.';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return 'Sync URL must start with https:// or http://.';
    }
    return null;
  } catch {
    return 'Enter a valid URL (for example, https://your-app.com/api/backup.json).';
  }
}

export function normalizePriority(value: unknown): Priority {
  if (typeof value !== 'string') return 'medium';
  const normalized = value.trim().toLowerCase();
  if (normalized === 'critical') return 'critical';
  if (normalized === 'urgent') return 'urgent';
  if (['high', 'p1', 'important', '1'].includes(normalized)) {
    return 'high';
  }
  if (normalized === 'normal') return 'normal';
  if (['followup', 'follow-up', 'follow up'].includes(normalized)) return 'followup';
  if (normalized === 'waiting') return 'waiting';
  if (['someday', 'backlog'].includes(normalized)) return 'someday';
  if (['low', 'minor', 'p3', '3'].includes(normalized)) {
    return 'low';
  }
  return 'medium';
}

export function extractTimeHHMM(value: unknown): string {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (!trimmed) return '';

  // 12-hour clock format (e.g., "2:30 PM")
  const match12 = trimmed.match(TIME_12H);
  if (match12) {
    let hours = Number(match12[1]);
    const minutes = match12[2];
    const meridiem = match12[3].toLowerCase();
    if (meridiem === 'pm' && hours < 12) hours += 12;
    if (meridiem === 'am' && hours === 12) hours = 0;
    return `${String(hours).padStart(2, '0')}:${minutes}`;
  }

  // ISO timestamp (e.g., "2026-12-03T11:40:00.000Z") -> convert to local HH:MM
  if (trimmed.includes('T') && !Number.isNaN(Date.parse(trimmed))) {
    const date = new Date(trimmed);
    return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(
      2,
      '0'
    )}`;
  }

  // Plain 24-hour HH:MM
  const match24 = trimmed.match(TIME_24H);
  if (match24) {
    return `${match24[1].padStart(2, '0')}:${match24[2]}`;
  }

  return '';
}

export function extractDateKey(value: unknown, fallbackDate: string): string {
  if (typeof value !== 'string') return fallbackDate;
  const trimmed = value.trim();
  if (!trimmed) return fallbackDate;

  // ISO timestamp with time -> convert to local calendar YYYY-MM-DD
  if (trimmed.includes('T') && !Number.isNaN(Date.parse(trimmed))) {
    return getLocalDateKey(new Date(trimmed));
  }

  const isoMatch = trimmed.match(DATE_YYYY_MM_DD);
  if (isoMatch) return isoMatch[1];

  const parsedMs = Date.parse(trimmed);
  if (!Number.isNaN(parsedMs)) {
    return getLocalDateKey(new Date(parsedMs));
  }

  return fallbackDate;
}

function pickFirstString(record: Record<string, unknown>, keys: string[]): string {
  for (const key of keys) {
    const val = record[key];
    if (typeof val === 'string' && val.trim()) {
      return val.trim();
    }
  }
  return '';
}

function pickBoolean(record: Record<string, unknown>, keys: string[], fallback: boolean): boolean {
  for (const key of keys) {
    const val = record[key];
    if (typeof val === 'boolean') return val;
    if (typeof val === 'string') {
      const low = val.trim().toLowerCase();
      if (['true', 'yes', 'done', 'completed', 'daily', '1'].includes(low)) return true;
      if (['false', 'no', 'pending', 'open', '0'].includes(low)) return false;
    }
  }
  return fallback;
}

function extractEmailTimeEntry(
  rec: Record<string, unknown>,
  fallbackDate: string
): EmailTimeEntry | null {
  const emailRaw = pickFirstString(rec, [
    'email',
    'mail',
    'sender',
    'from',
    'to',
    'recipient',
    'contact',
    'address',
  ]);
  if (!isValidEmail(emailRaw)) return null;

  const rawTimeSource =
    rec.resetAt ??
    rec.reminderTime ??
    rec.time ??
    rec.dueTime ??
    rec.remindAt ??
    rec.scheduledTime ??
    rec.timestamp ??
    rec.dateTime;

  const reminderTime = extractTimeHHMM(rawTimeSource);
  const rawDateSource = rec.resetAt ?? rec.dueDate ?? rec.date ?? rec.scheduledDate ?? rawTimeSource;
  const dueDate = rawDateSource ? extractDateKey(rawDateSource, fallbackDate) : '';
  const resetAt = typeof rec.resetAt === 'string' ? rec.resetAt : '';

  return {
    email: emailRaw,
    reminderTime,
    dueDate,
    resetAt,
  };
}

function isObjectRecord(item: unknown): item is Record<string, unknown> {
  return Boolean(item && typeof item === 'object' && !Array.isArray(item));
}

/**
 * Parses either:
 * 1) Daily Workspace backup JSON (`{ app: "Daily Workspace", accounts: [{ email, resetAt, ... }] }`)
 *    -> Extracts ONLY email + local time/date into directoryEntries (0 tasks created!).
 * 2) DayRecall backup JSON (`{ app: "DayRecall", tasks: [...], emailDirectory: [...] }`)
 *    -> Restores tasks + emailDirectory.
 * 3) External email-time JSON lists (`[{ email, resetAt | time }]`) -> directoryEntries only.
 * 4) External task JSON lists (`[{ title, email, time, ... }]`) -> tasks + directoryEntries.
 */
export function parseSyncedJson(
  rawJson: string,
  fallbackEmail: string = '',
  now: Date = new Date()
): ParsedSyncPayload {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return {
      mode: 'directory_only',
      directoryEntries: [],
      tasks: [],
      discoveredEmail: null,
      error: 'Invalid JSON format. Check brackets, quotes, and commas.',
    };
  }

  const todayKey = getLocalDateKey(now);

  // Case 1: Daily Workspace format (or any JSON with `accounts` array) -> ONLY email & resetAt time!
  if (isObjectRecord(parsed) && Array.isArray(parsed.accounts)) {
    const entries: EmailTimeEntry[] = [];
    for (const item of parsed.accounts) {
      if (!isObjectRecord(item)) continue;
      const entry = extractEmailTimeEntry(item, todayKey);
      if (entry && entry.reminderTime) {
        entries.push(entry);
      } else if (entry) {
        entries.push(entry);
      }
    }

    if (entries.length === 0) {
      return {
        mode: 'directory_only',
        directoryEntries: [],
        tasks: [],
        discoveredEmail: null,
        error: 'No valid email & time entries found in accounts.',
      };
    }

    return {
      mode: 'directory_only',
      directoryEntries: entries,
      tasks: [],
      discoveredEmail: null,
      error: null,
    };
  }

  // Case 2: DayRecall full backup format
  if (isObjectRecord(parsed) && parsed.app === 'DayRecall') {
    const topEmailCandidate = pickFirstString(parsed, ['savedEmail', 'email']);
    const topEmail = isValidEmail(topEmailCandidate) ? topEmailCandidate : null;

    const rawDir = Array.isArray(parsed.emailDirectory) ? parsed.emailDirectory : [];
    const directoryEntries: EmailTimeEntry[] = [];
    for (const item of rawDir) {
      if (!isObjectRecord(item)) continue;
      const entry = extractEmailTimeEntry(item, todayKey);
      if (entry) directoryEntries.push(entry);
    }

    const rawTasks = Array.isArray(parsed.tasks) ? parsed.tasks : [];
    const tasks = normalizeTaskRecords(rawTasks.filter(isObjectRecord), topEmail, fallbackEmail, now);

    if (tasks.length === 0 && directoryEntries.length === 0) {
      return {
        mode: 'tasks_and_directory',
        directoryEntries: [],
        tasks: [],
        discoveredEmail: topEmail,
        error: 'Backup file contained no tasks or email times.',
      };
    }

    return {
      mode: tasks.length > 0 ? 'tasks_and_directory' : 'directory_only',
      directoryEntries,
      tasks,
      discoveredEmail: topEmail,
      error: null,
    };
  }

  // Case 3: Generic array or object wrapper (`tasks`, `emails`, `items`, `records`, `notes`, etc.)
  let records: Record<string, unknown>[] = [];
  let topEmail: string | null = null;

  if (Array.isArray(parsed)) {
    records = parsed.filter(isObjectRecord);
  } else if (isObjectRecord(parsed)) {
    const topEmailCandidate = pickFirstString(parsed, ['savedEmail', 'email', 'userEmail']);
    topEmail = isValidEmail(topEmailCandidate) ? topEmailCandidate : null;

    const listKeys = ['tasks', 'emails', 'items', 'records', 'notes', 'entries', 'reminders', 'data'];
    for (const key of listKeys) {
      if (Array.isArray(parsed[key])) {
        records = (parsed[key] as unknown[]).filter(isObjectRecord);
        break;
      }
    }

    if (records.length === 0) {
      records = [parsed];
    }
  }

  if (records.length === 0) {
    return {
      mode: 'directory_only',
      directoryEntries: [],
      tasks: [],
      discoveredEmail: topEmail,
      error: 'No readable email or task records found in JSON.',
    };
  }

  // Detect if records are strictly email+time directory records (no explicit task title/note)
  const hasExplicitTaskContent = records.some((rec) =>
    Boolean(pickFirstString(rec, ['title', 'task', 'name', 'subject', 'todo', 'note', 'notes']))
  );

  const directoryEntries: EmailTimeEntry[] = [];
  for (const rec of records) {
    const entry = extractEmailTimeEntry(rec, todayKey);
    if (entry) directoryEntries.push(entry);
  }

  if (!hasExplicitTaskContent && directoryEntries.length > 0) {
    return {
      mode: 'directory_only',
      directoryEntries,
      tasks: [],
      discoveredEmail: topEmail,
      error: null,
    };
  }

  const tasks = normalizeTaskRecords(records, topEmail, fallbackEmail, now);
  if (tasks.length === 0 && directoryEntries.length === 0) {
    return {
      mode: 'directory_only',
      directoryEntries: [],
      tasks: [],
      discoveredEmail: topEmail,
      error: 'Records were found, but none contained a valid email, time, or task.',
    };
  }

  return {
    mode: tasks.length > 0 ? 'tasks_and_directory' : 'directory_only',
    directoryEntries,
    tasks,
    discoveredEmail: topEmail || directoryEntries[0]?.email || null,
    error: null,
  };
}

function normalizeTaskRecords(
  records: Record<string, unknown>[],
  topEmail: string | null,
  fallbackEmail: string,
  now: Date
): Task[] {
  const todayKey = getLocalDateKey(now);
  const normalizedTasks: Task[] = [];

  records.forEach((rec, index) => {
    const emailRaw = pickFirstString(rec, [
      'email',
      'mail',
      'sender',
      'from',
      'to',
      'recipient',
      'contact',
      'address',
    ]);
    const hasExplicitEmptyEmail =
      'email' in rec && typeof rec.email === 'string' && rec.email.trim() === '';
    const email = isValidEmail(emailRaw)
      ? emailRaw
      : hasExplicitEmptyEmail
        ? ''
        : topEmail || fallbackEmail;

    const explicitTitle = pickFirstString(rec, [
      'title',
      'task',
      'name',
      'subject',
      'heading',
      'todo',
      'summary',
    ]);
    const rawNotes = pickFirstString(rec, [
      'notes',
      'note',
      'body',
      'details',
      'description',
      'memo',
      'message',
      'content',
      'text',
    ]);

    let title = explicitTitle;
    let notes = rawNotes;

    if (!title && rawNotes) {
      title = rawNotes.slice(0, 140);
      notes = rawNotes.length > 140 ? rawNotes : '';
    }
    if (!title) return;

    const rawTime =
      rec.reminderTime ??
      rec.resetAt ??
      rec.time ??
      rec.dueTime ??
      rec.remindAt ??
      rec.scheduledTime ??
      rec.timestamp ??
      rec.dateTime;
    const reminderTime = extractTimeHHMM(rawTime);

    const rawDate =
      rec.dueDate ?? rec.resetAt ?? rec.date ?? rec.scheduledDate ?? rec.day ?? rec.timestamp;
    const dueDate = extractDateKey(rawDate, todayKey);

    const priority = normalizePriority(rec.priority ?? rec.level ?? rec.urgency ?? rec.tag);
    const repeatDaily = pickBoolean(rec, ['repeatDaily', 'daily', 'recurring', 'repeat'], false);
    const completed = pickBoolean(rec, ['completed', 'done', 'isDone', 'status'], false);

    const explicitKey = pickFirstString(rec, ['syncKey', 'id', '_id', 'uid']);
    const syncKey = explicitKey
      ? `ext:${explicitKey}`
      : `sig:${title.toLowerCase().trim()}|${email.toLowerCase().trim()}|${dueDate}|${reminderTime}`;

    const idRaw = pickFirstString(rec, ['id', '_id']);
    const id = idRaw || `sync-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 6)}`;

    const preservedCompletedAt =
      completed && typeof rec.completedAt === 'string' && !Number.isNaN(Date.parse(rec.completedAt))
        ? rec.completedAt
        : completed
          ? now.toISOString()
          : null;

    normalizedTasks.push({
      id,
      title: title.slice(0, 160),
      email,
      priority,
      dueDate,
      reminderTime,
      repeatDaily,
      notes: notes.slice(0, 500),
      completed,
      completedAt: preservedCompletedAt,
      createdAt:
        typeof rec.createdAt === 'string' && !Number.isNaN(Date.parse(rec.createdAt))
          ? rec.createdAt
          : now.toISOString(),
      lastNotifiedDate: typeof rec.lastNotifiedDate === 'string' ? rec.lastNotifiedDate : null,
      snoozedUntil:
        typeof rec.snoozedUntil === 'string' && !Number.isNaN(Date.parse(rec.snoozedUntil))
          ? rec.snoozedUntil
          : null,
      syncKey,
      ...(typeof rec.accentColor === 'string' && rec.accentColor
        ? { accentColor: rec.accentColor as TaskAccent }
        : {}),
      ...(typeof rec.visualTheme === 'string' && rec.visualTheme
        ? { visualTheme: rec.visualTheme as TaskVisualThemeId }
        : {}),
      ...(typeof rec.customImageUrl === 'string'
        ? { customImageUrl: rec.customImageUrl }
        : {}),
    });
  });

  return normalizedTasks;
}

export function mergeEmailDirectory(
  existing: EmailTimeEntry[],
  incoming: EmailTimeEntry[]
): DirectoryMergeResult {
  const map = new Map<string, EmailTimeEntry>();
  for (const item of existing) {
    map.set(item.email.trim().toLowerCase(), item);
  }

  let added = 0;
  let updated = 0;
  let unchanged = 0;

  for (const entry of incoming) {
    const key = entry.email.trim().toLowerCase();
    if (!key) continue;

    const current = map.get(key);
    if (!current) {
      map.set(key, entry);
      added += 1;
    } else {
      const nextTime = entry.reminderTime || current.reminderTime;
      const nextDate = entry.dueDate || current.dueDate;
      const nextReset = entry.resetAt || current.resetAt;
      if (
        current.reminderTime !== nextTime ||
        current.dueDate !== nextDate ||
        current.resetAt !== nextReset
      ) {
        map.set(key, {
          email: entry.email.trim(),
          reminderTime: nextTime,
          dueDate: nextDate,
          resetAt: nextReset,
        });
        updated += 1;
      } else {
        unchanged += 1;
      }
    }
  }

  const directory = Array.from(map.values()).sort((a, b) => a.email.localeCompare(b.email));
  return { directory, added, updated, unchanged };
}

/**
 * Updates reminderTime (and dueDate) of existing pending tasks whose email matches
 * an updated entry in the synced directory, without creating any new tasks.
 */
export function syncExistingTasksWithDirectory(
  tasks: Task[],
  directory: EmailTimeEntry[]
): { tasks: Task[]; updatedTaskCount: number } {
  const lookup = new Map<string, EmailTimeEntry>();
  for (const entry of directory) {
    lookup.set(entry.email.trim().toLowerCase(), entry);
  }

  let updatedTaskCount = 0;
  const nextTasks = tasks.map((task) => {
    if (task.completed || !task.email) return task;
    const match = lookup.get(task.email.trim().toLowerCase());
    if (!match || !match.reminderTime) return task;

    const timeDiff = task.reminderTime !== match.reminderTime;
    const dateDiff = Boolean(match.dueDate && task.dueDate !== match.dueDate);
    if (!timeDiff && !dateDiff) return task;

    updatedTaskCount += 1;
    return {
      ...task,
      reminderTime: match.reminderTime,
      dueDate: match.dueDate || task.dueDate,
      lastNotifiedDate: timeDiff ? null : task.lastNotifiedDate,
      snoozedUntil: timeDiff ? null : task.snoozedUntil,
    };
  });

  return { tasks: nextTasks, updatedTaskCount };
}

export function findExactEmailEntry(
  directory: EmailTimeEntry[],
  email: string
): EmailTimeEntry | null {
  const normalized = email.trim().toLowerCase();
  if (!normalized) return null;
  return directory.find((entry) => entry.email.trim().toLowerCase() === normalized) ?? null;
}

export function findMatchingEmailEntries(
  directory: EmailTimeEntry[],
  query: string,
  limit = 6
): EmailTimeEntry[] {
  const q = query.trim().toLowerCase();
  if (!q) return directory.slice(0, limit);

  const startsWith: EmailTimeEntry[] = [];
  const contains: EmailTimeEntry[] = [];

  for (const entry of directory) {
    const low = entry.email.toLowerCase();
    if (low.startsWith(q)) {
      startsWith.push(entry);
    } else if (low.includes(q)) {
      contains.push(entry);
    }
  }

  return [...startsWith, ...contains].slice(0, limit);
}

function getTaskFingerprint(task: Task): string {
  if (task.syncKey) return task.syncKey;
  return `sig:${task.title.toLowerCase().trim()}|${task.email.toLowerCase().trim()}|${task.dueDate}|${task.reminderTime}`;
}

export function mergeSyncedTasks(
  existingTasks: Task[],
  incomingTasks: Task[],
  discoveredEmail: string | null = null
): SyncMergeResult {
  const merged = [...existingTasks];
  const byId = new Map<string, number>();
  const byKey = new Map<string, number>();
  const byTitleEmail = new Map<string, number>();

  const rebuildIndex = () => {
    byId.clear();
    byKey.clear();
    byTitleEmail.clear();
    merged.forEach((task, idx) => {
      byId.set(task.id, idx);
      byKey.set(getTaskFingerprint(task), idx);
      byTitleEmail.set(`${task.title.toLowerCase().trim()}|${task.email.toLowerCase().trim()}`, idx);
    });
  };

  rebuildIndex();

  let added = 0;
  let updated = 0;
  let unchanged = 0;

  for (const incoming of incomingTasks) {
    const incomingKey = getTaskFingerprint(incoming);
    const titleEmailKey = `${incoming.title.toLowerCase().trim()}|${incoming.email
      .toLowerCase()
      .trim()}`;

    const matchIdx =
      byKey.get(incomingKey) ?? byId.get(incoming.id) ?? byTitleEmail.get(titleEmailKey);

    if (matchIdx === undefined) {
      merged.unshift(incoming);
      rebuildIndex();
      added += 1;
      continue;
    }

    const current = merged[matchIdx];
    const nextEmail = incoming.email || current.email;
    const nextTime = incoming.reminderTime || current.reminderTime;
    const nextNotes = incoming.notes || current.notes;
    const nextDate = incoming.dueDate || current.dueDate;
    const nextPriority = incoming.priority;
    const nextCompleted = current.completed || incoming.completed;

    const nextAccentColor = incoming.accentColor ?? current.accentColor;
    const nextVisualTheme = incoming.visualTheme ?? current.visualTheme;
    const nextCustomImageUrl =
      incoming.customImageUrl !== undefined ? incoming.customImageUrl : current.customImageUrl;

    const didChange =
      current.title !== incoming.title ||
      current.email !== nextEmail ||
      current.reminderTime !== nextTime ||
      current.notes !== nextNotes ||
      current.dueDate !== nextDate ||
      current.priority !== nextPriority ||
      current.completed !== nextCompleted ||
      current.repeatDaily !== incoming.repeatDaily ||
      current.accentColor !== nextAccentColor ||
      current.visualTheme !== nextVisualTheme ||
      current.customImageUrl !== nextCustomImageUrl;

    if (didChange) {
      merged[matchIdx] = {
        ...current,
        title: incoming.title,
        email: nextEmail,
        reminderTime: nextTime,
        notes: nextNotes,
        dueDate: nextDate,
        priority: nextPriority,
        repeatDaily: incoming.repeatDaily,
        completed: nextCompleted,
        completedAt: nextCompleted ? current.completedAt || incoming.completedAt : null,
        syncKey: current.syncKey || incoming.syncKey,
        accentColor: nextAccentColor,
        visualTheme: nextVisualTheme,
        customImageUrl: nextCustomImageUrl,
      };
      updated += 1;
    } else {
      unchanged += 1;
    }
  }

  return {
    tasks: merged,
    added,
    updated,
    unchanged,
    discoveredEmail,
  };
}
