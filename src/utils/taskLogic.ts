import type {
  Priority,
  SortOption,
  Task,
  TaskAccent,
  TaskDraft,
  TaskStats,
  ValidationErrors,
  ViewTab,
} from '../types/task';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export const PRIMARY_PRIORITIES: Priority[] = ['low', 'medium', 'high'];

export const EXTRA_PRIORITIES: Priority[] = [
  'critical',
  'urgent',
  'normal',
  'followup',
  'waiting',
  'someday',
];

export const ALL_PRIORITIES: Priority[] = [
  'critical',
  'urgent',
  'high',
  'medium',
  'normal',
  'low',
  'followup',
  'waiting',
  'someday',
];

export const PRIORITY_WEIGHT: Record<Priority, number> = {
  critical: 6,
  urgent: 5,
  high: 4,
  medium: 3,
  normal: 2.5,
  low: 2,
  followup: 1.5,
  waiting: 1,
  someday: 0.5,
};

export const PRIORITY_LABEL: Record<Priority, string> = {
  critical: 'Critical',
  urgent: 'Urgent',
  high: 'High',
  medium: 'Medium',
  normal: 'Normal',
  low: 'Low',
  followup: 'Follow-up',
  waiting: 'Waiting',
  someday: 'Someday',
};

export interface PriorityStyleMeta {
  dot: string;
  text: string;
  selectedTone: string;
  description: string;
}

export const PRIORITY_META: Record<Priority, PriorityStyleMeta> = {
  critical: {
    dot: 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.95)]',
    text: 'text-red-300',
    selectedTone:
      'bg-gradient-to-b from-red-500/30 to-red-600/18 text-red-100 border border-red-400/50 shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_4px_14px_-4px_rgba(239,68,68,0.45)]',
    description: 'Immediate blocker — handle first',
  },
  urgent: {
    dot: 'bg-orange-400 shadow-[0_0_8px_rgba(251,146,60,0.9)]',
    text: 'text-orange-300',
    selectedTone:
      'bg-gradient-to-b from-orange-500/28 to-orange-600/16 text-orange-100 border border-orange-400/45 shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_4px_14px_-4px_rgba(251,146,60,0.42)]',
    description: 'Time-sensitive deadline today',
  },
  high: {
    dot: 'bg-rose-400 shadow-[0_0_8px_rgba(251,113,133,0.9)]',
    text: 'text-rose-300',
    selectedTone:
      'bg-gradient-to-b from-rose-500/28 to-rose-600/16 text-rose-100 border border-rose-400/45 shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_4px_14px_-4px_rgba(251,113,133,0.45)]',
    description: 'Top daily focus priority',
  },
  medium: {
    dot: 'bg-amber-300 shadow-[0_0_8px_rgba(252,211,77,0.9)]',
    text: 'text-amber-200',
    selectedTone:
      'bg-gradient-to-b from-amber-400/25 to-amber-500/15 text-amber-100 border border-amber-300/40 shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_4px_14px_-4px_rgba(251,191,36,0.38)]',
    description: 'Standard scheduled task',
  },
  normal: {
    dot: 'bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.85)]',
    text: 'text-sky-300',
    selectedTone:
      'bg-gradient-to-b from-sky-500/25 to-sky-600/15 text-sky-100 border border-sky-400/40 shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_4px_14px_-4px_rgba(56,189,248,0.35)]',
    description: 'Regular workflow item',
  },
  low: {
    dot: 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]',
    text: 'text-emerald-300',
    selectedTone:
      'bg-gradient-to-b from-emerald-500/25 to-emerald-600/15 text-emerald-100 border border-emerald-400/40 shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_4px_14px_-4px_rgba(52,211,153,0.4)]',
    description: 'Flexible — when time allows',
  },
  followup: {
    dot: 'bg-indigo-400 shadow-[0_0_8px_rgba(129,140,248,0.85)]',
    text: 'text-indigo-300',
    selectedTone:
      'bg-gradient-to-b from-indigo-500/26 to-indigo-600/16 text-indigo-100 border border-indigo-400/42 shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_4px_14px_-4px_rgba(129,140,248,0.38)]',
    description: 'Reply or check back later',
  },
  waiting: {
    dot: 'bg-violet-400 shadow-[0_0_8px_rgba(167,139,250,0.85)]',
    text: 'text-violet-300',
    selectedTone:
      'bg-gradient-to-b from-violet-500/26 to-violet-600/16 text-violet-100 border border-violet-400/42 shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_4px_14px_-4px_rgba(167,139,250,0.38)]',
    description: 'Waiting on reset or approval',
  },
  someday: {
    dot: 'bg-slate-400 shadow-[0_0_6px_rgba(148,163,184,0.65)]',
    text: 'text-slate-300',
    selectedTone:
      'bg-gradient-to-b from-slate-500/24 to-slate-600/15 text-slate-100 border border-slate-400/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]',
    description: 'Low-urgency backlog idea',
  },
};

export const TASK_ACCENTS: TaskAccent[] = [
  'ruby',
  'coral',
  'amber',
  'lime',
  'emerald',
  'teal',
  'cyan',
  'sapphire',
  'indigo',
  'violet',
  'fuchsia',
  'pink',
];

export function pickNextAccentColor(existingTasks: Task[], priority: Priority): TaskAccent {
  const recentAccents = new Set(
    existingTasks
      .slice(0, 4)
      .map((t) => t.accentColor)
      .filter((c): c is TaskAccent => Boolean(c))
  );

  const preferredOrder: TaskAccent[] =
    PRIORITY_WEIGHT[priority] >= PRIORITY_WEIGHT.high
      ? ['ruby', 'fuchsia', 'coral', 'pink', 'violet', 'amber', 'indigo', 'sapphire', 'cyan', 'teal', 'emerald', 'lime']
      : PRIORITY_WEIGHT[priority] <= PRIORITY_WEIGHT.low
        ? ['emerald', 'teal', 'cyan', 'lime', 'sapphire', 'indigo', 'violet', 'amber', 'coral', 'pink', 'fuchsia', 'ruby']
        : ['sapphire', 'violet', 'coral', 'teal', 'fuchsia', 'amber', 'cyan', 'indigo', 'pink', 'emerald', 'lime', 'ruby'];

  const fresh = preferredOrder.find((color) => !recentAccents.has(color));
  return fresh ?? preferredOrder[existingTasks.length % preferredOrder.length];
}

/**
 * Reorders `allTasks` when a user drags `draggedId` onto `targetId` within a
 * visible subset (`visibleIds`), preserving hidden/filtered tasks in place.
 */
export function reorderVisibleTasks(
  allTasks: Task[],
  visibleIds: string[],
  draggedId: string,
  targetId: string
): Task[] {
  if (draggedId === targetId) return allTasks;
  const fromVisible = visibleIds.indexOf(draggedId);
  const toVisible = visibleIds.indexOf(targetId);
  if (fromVisible === -1 || toVisible === -1) return allTasks;

  const nextVisibleIds = [...visibleIds];
  const [moved] = nextVisibleIds.splice(fromVisible, 1);
  nextVisibleIds.splice(toVisible, 0, moved);

  const visibleSet = new Set(visibleIds);
  const taskById = new Map(allTasks.map((t) => [t.id, t]));
  let cursor = 0;

  return allTasks.map((task) => {
    if (!visibleSet.has(task.id)) return task;
    const replacementId = nextVisibleIds[cursor++];
    return taskById.get(replacementId) ?? task;
  });
}

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getCurrentTimeHHMM(date: Date = new Date()): string {
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

export function getTimeOffsetHHMM(offsetMinutes: number, now: Date = new Date()): string {
  const target = new Date(now.getTime() + offsetMinutes * 60_000);
  return getCurrentTimeHHMM(target);
}

export function isValidEmail(email: string): boolean {
  const trimmed = email.trim();
  if (!trimmed) return false;
  return EMAIL_PATTERN.test(trimmed);
}

export function validateEmailInput(email: string, required = true): string | null {
  const trimmed = email.trim();
  if (!trimmed) {
    return required ? 'Please enter an email address.' : null;
  }
  if (!EMAIL_PATTERN.test(trimmed)) {
    return 'Please enter a valid email address (for example, name@example.com).';
  }
  return null;
}

export function validateTaskDraft(draft: TaskDraft): ValidationErrors {
  const errors: ValidationErrors = {};
  const title = draft.title.trim();

  if (!title) {
    errors.title = 'Enter a task name to save.';
  } else if (title.length > 160) {
    errors.title = 'Keep the task name under 160 characters.';
  }

  const emailErr = validateEmailInput(draft.email, false);
  if (emailErr) {
    errors.email = emailErr;
  }

  const dateVal = draft.dueDate.trim();
  if (dateVal && !DATE_PATTERN.test(dateVal)) {
    errors.dueDate = 'Select a valid date.';
  }

  const time = draft.reminderTime.trim();
  if (time && !TIME_PATTERN.test(time)) {
    errors.reminderTime = 'Use a valid 24-hour time (HH:MM).';
  }

  return errors;
}

export function hasValidationErrors(errors: ValidationErrors): boolean {
  return Boolean(errors.title || errors.email || errors.dueDate || errors.reminderTime);
}

export function createTask(
  draft: TaskDraft,
  id: string = `task-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  now: Date = new Date()
): Task {
  return {
    id,
    title: draft.title.trim(),
    email: draft.email.trim(),
    priority: draft.priority,
    dueDate: draft.dueDate.trim() || getLocalDateKey(now),
    reminderTime: draft.reminderTime.trim(),
    repeatDaily: draft.repeatDaily,
    notes: draft.notes.trim(),
    completed: false,
    completedAt: null,
    createdAt: now.toISOString(),
    lastNotifiedDate: null,
    snoozedUntil: null,
    accentColor: draft.accentColor,
    visualTheme: draft.visualTheme,
    customImageUrl: draft.customImageUrl?.trim() || undefined,
  };
}

export function isTaskForToday(task: Task, todayKey: string = getLocalDateKey()): boolean {
  if (task.completed && task.completedAt) {
    const completedDate = getLocalDateKey(new Date(task.completedAt));
    if (completedDate < todayKey) return false;
  }
  if (task.repeatDaily) return true;
  if (!task.dueDate) return true;
  return task.dueDate <= todayKey;
}

export function isTaskUpcoming(task: Task, todayKey: string = getLocalDateKey()): boolean {
  if (task.completed) return false;
  return Boolean(task.dueDate && task.dueDate > todayKey);
}

export function computeTaskStats(
  tasks: Task[],
  todayKey: string = getLocalDateKey()
): TaskStats {
  const total = tasks.length;
  const completed = tasks.filter((t) => t.completed).length;
  const pending = total - completed;
  const todayTasks = tasks.filter((t) => isTaskForToday(t, todayKey));
  const todayTotal = todayTasks.length;
  const todayCompleted = todayTasks.filter((t) => t.completed).length;
  const todayCount = todayTotal - todayCompleted;
  const todayProgressRate =
    todayTotal === 0 ? 0 : Math.round((todayCompleted / todayTotal) * 100);
  const upcomingCount = tasks.filter((t) => isTaskUpcoming(t, todayKey)).length;
  const highPriorityPending = tasks.filter(
    (t) => !t.completed && PRIORITY_WEIGHT[t.priority] >= PRIORITY_WEIGHT.high
  ).length;
  const dailyRoutines = tasks.filter((t) => t.repeatDaily).length;
  const completionRate = total === 0 ? 0 : Math.round((completed / total) * 100);

  return {
    total,
    todayCount,
    todayTotal,
    todayCompleted,
    todayProgressRate,
    upcomingCount,
    pending,
    completed,
    highPriorityPending,
    dailyRoutines,
    completionRate,
  };
}

export function filterAndSortTasks(
  tasks: Task[],
  options: {
    view: ViewTab;
    priorityFilter: Priority | 'all';
    searchQuery: string;
    sortBy: SortOption;
    todayKey?: string;
  }
): Task[] {
  const query = options.searchQuery.trim().toLowerCase();
  const todayKey = options.todayKey ?? getLocalDateKey();

  const filtered = tasks.filter((task) => {
    if (options.view === 'today' && !isTaskForToday(task, todayKey)) return false;
    if (options.view === 'upcoming' && !isTaskUpcoming(task, todayKey)) return false;
    if (options.view === 'completed' && !task.completed) return false;

    if (options.priorityFilter !== 'all' && task.priority !== options.priorityFilter) {
      return false;
    }

    if (query) {
      const haystack = `${task.title} ${task.email} ${task.notes} ${task.priority}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }

    return true;
  });

  if (options.sortBy === 'custom') {
    if (options.view === 'completed') {
      return [...filtered];
    }
    const pending = filtered.filter((t) => !t.completed);
    const done = filtered.filter((t) => t.completed);
    return [...pending, ...done];
  }

  return [...filtered].sort((a, b) => {
    if (options.view !== 'completed' && a.completed !== b.completed) {
      return a.completed ? 1 : -1;
    }

    if (options.sortBy === 'priority') {
      const weightDiff = PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority];
      if (weightDiff !== 0) return weightDiff;
      if (a.dueDate !== b.dueDate) {
        return a.dueDate.localeCompare(b.dueDate);
      }
      if (a.reminderTime && b.reminderTime && a.reminderTime !== b.reminderTime) {
        return a.reminderTime.localeCompare(b.reminderTime);
      }
      if (a.reminderTime && !b.reminderTime) return -1;
      if (!a.reminderTime && b.reminderTime) return 1;
      return b.createdAt.localeCompare(a.createdAt);
    }

    if (options.sortBy === 'time') {
      if (a.dueDate !== b.dueDate) {
        return a.dueDate.localeCompare(b.dueDate);
      }
      if (a.reminderTime && b.reminderTime && a.reminderTime !== b.reminderTime) {
        return a.reminderTime.localeCompare(b.reminderTime);
      }
      if (a.reminderTime && !b.reminderTime) return -1;
      if (!a.reminderTime && b.reminderTime) return 1;
      return PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority];
    }

    return b.createdAt.localeCompare(a.createdAt);
  });
}

export function resetDailyTasksForNewDay(tasks: Task[], todayKey: string = getLocalDateKey()): Task[] {
  return tasks.map((task) => {
    if (!task.repeatDaily) return task;
    return {
      ...task,
      dueDate: todayKey,
      completed: false,
      completedAt: null,
      lastNotifiedDate: null,
      snoozedUntil: null,
    };
  });
}

export function findDueReminderTasks(tasks: Task[], now: Date = new Date()): Task[] {
  const todayKey = getLocalDateKey(now);
  const currentHHMM = getCurrentTimeHHMM(now);
  const nowMs = now.getTime();

  return tasks.filter((task) => {
    if (task.completed) return false;

    if (task.snoozedUntil) {
      const snoozeMs = Date.parse(task.snoozedUntil);
      if (!Number.isNaN(snoozeMs)) {
        return nowMs >= snoozeMs;
      }
    }

    if (!isTaskForToday(task, todayKey)) {
      return false;
    }

    if (!task.reminderTime || !TIME_PATTERN.test(task.reminderTime)) {
      return false;
    }

    if (task.lastNotifiedDate === todayKey) {
      return false;
    }

    return task.reminderTime <= currentHHMM;
  });
}

export function formatTimeDisplay(timeHHMM: string): string {
  if (!timeHHMM || !TIME_PATTERN.test(timeHHMM)) return 'Anytime';
  const [rawHours, rawMinutes] = timeHHMM.split(':');
  const hours = Number(rawHours);
  const suffix = hours >= 12 ? 'PM' : 'AM';
  const displayHour = hours % 12 === 0 ? 12 : hours % 12;
  return `${displayHour}:${rawMinutes} ${suffix}`;
}

export function formatDateShort(dateKey: string, todayKey: string = getLocalDateKey()): string {
  if (!dateKey || !DATE_PATTERN.test(dateKey)) return 'Today';
  if (dateKey === todayKey) return 'Today';

  const [y, m, d] = dateKey.split('-').map(Number);
  const target = new Date(y, m - 1, d);
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(target);
}

export function formatRelativeCountdown(
  task: Pick<Task, 'completed' | 'dueDate' | 'reminderTime' | 'repeatDaily'>,
  now: Date = new Date()
): { label: string; tone: 'soon' | 'overdue' | 'normal' } | null {
  if (task.completed || !task.reminderTime || !TIME_PATTERN.test(task.reminderTime)) {
    return null;
  }

  const todayKey = getLocalDateKey(now);
  // Only show live minute/hour countdown when the task applies today
  if (!task.repeatDaily && task.dueDate && task.dueDate > todayKey) {
    return null;
  }

  const [hh, mm] = task.reminderTime.split(':').map(Number);
  const target = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hh, mm, 0, 0);
  const diffMinutes = Math.round((target.getTime() - now.getTime()) / 60_000);

  if (diffMinutes === 0) {
    return { label: 'Due now', tone: 'soon' };
  }

  if (diffMinutes > 0) {
    if (diffMinutes < 60) {
      return {
        label: `in ${diffMinutes}m`,
        tone: diffMinutes <= 30 ? 'soon' : 'normal',
      };
    }
    const hours = Math.floor(diffMinutes / 60);
    const mins = diffMinutes % 60;
    return {
      label: mins === 0 ? `in ${hours}h` : `in ${hours}h ${mins}m`,
      tone: 'normal',
    };
  }

  const lateMinutes = Math.abs(diffMinutes);
  if (lateMinutes < 60) {
    return { label: `Overdue ${lateMinutes}m`, tone: 'overdue' };
  }
  const lateHours = Math.floor(lateMinutes / 60);
  const remMins = lateMinutes % 60;
  return {
    label: remMins === 0 ? `Overdue ${lateHours}h` : `Overdue ${lateHours}h ${remMins}m`,
    tone: 'overdue',
  };
}

export function buildDailyEmailDigest(
  tasks: Task[],
  recipientEmail: string,
  dateLabel: string
): { subject: string; body: string; mailtoHref: string } {
  const pending = tasks.filter((t) => !t.completed);
  const completed = tasks.filter((t) => t.completed);

  const sortedPending = [...pending].sort(
    (a, b) => PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority]
  );

  const lines: string[] = [
    `Daily Task Reminder — ${dateLabel}`,
    `Reminder Email: ${recipientEmail || 'Not specified'}`,
    '',
    `Pending Tasks (${sortedPending.length}):`,
  ];

  if (sortedPending.length === 0) {
    lines.push('  All tasks for today are completed.');
  } else {
    sortedPending.forEach((task, idx) => {
      const timeStr = task.reminderTime ? formatTimeDisplay(task.reminderTime) : 'Anytime';
      const repeatStr = task.repeatDaily ? ' · Daily' : '';
      const taskEmail = task.email && task.email !== recipientEmail ? ` · ${task.email}` : '';
      lines.push(
        `  ${idx + 1}. [${PRIORITY_LABEL[task.priority]}] ${task.title} (${timeStr}${repeatStr}${taskEmail})`
      );
      if (task.notes) {
        lines.push(`     Note: ${task.notes}`);
      }
    });
  }

  if (completed.length > 0) {
    lines.push('');
    lines.push(`Completed Today (${completed.length}):`);
    completed.forEach((task) => {
      lines.push(`  - ${task.title}`);
    });
  }

  const subject = `Daily Tasks (${sortedPending.length} pending) — ${dateLabel}`;
  const body = lines.join('\n');
  const mailtoHref = `mailto:${encodeURIComponent(recipientEmail.trim())}?subject=${encodeURIComponent(
    subject
  )}&body=${encodeURIComponent(body)}`;

  return { subject, body, mailtoHref };
}
