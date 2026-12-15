import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDailyEmailDigest,
  computeTaskStats,
  createTask,
  filterAndSortTasks,
  findDueReminderTasks,
  formatDateShort,
  formatRelativeCountdown,
  formatTimeDisplay,
  hasValidationErrors,
  pickNextAccentColor,
  reorderVisibleTasks,
  resetDailyTasksForNewDay,
  TASK_ACCENTS,
  validateEmailInput,
  validateTaskDraft,
} from './taskLogic';

test('validateTaskDraft rejects empty title, malformed email, and bad time', () => {
  const emptyErrors = validateTaskDraft({
    title: '   ',
    email: 'not-an-email',
    priority: 'high',
    dueDate: '2026-12-02',
    reminderTime: '25:99',
    repeatDaily: true,
    notes: '',
  });
  assert.equal(hasValidationErrors(emptyErrors), true);
  assert.ok(emptyErrors.title);
  assert.ok(emptyErrors.email);
  assert.ok(emptyErrors.reminderTime);

  const validErrors = validateTaskDraft({
    title: 'Pay electricity bill',
    email: 'user@example.com',
    priority: 'high',
    dueDate: '2026-12-02',
    reminderTime: '18:30',
    repeatDaily: false,
    notes: 'Before 7 PM',
  });
  assert.equal(hasValidationErrors(validErrors), false);
});

test('validateEmailInput enforces required and syntax rules', () => {
  assert.ok(validateEmailInput('', true));
  assert.equal(validateEmailInput('', false), null);
  assert.ok(validateEmailInput('bad@domain', true));
  assert.equal(validateEmailInput('alex@dayrecall.app', true), null);
});

test('filterAndSortTasks handles today, upcoming, all, completed views and priority sort', () => {
  const t1 = createTask(
    {
      title: 'Low priority walk',
      email: 'a@b.com',
      priority: 'low',
      dueDate: '2026-12-02',
      reminderTime: '07:00',
      repeatDaily: true,
      notes: '',
    },
    '1',
    new Date('2026-12-02T08:00:00Z')
  );
  const t2 = createTask(
    {
      title: 'High priority invoice',
      email: 'a@b.com',
      priority: 'high',
      dueDate: '2026-12-02',
      reminderTime: '14:00',
      repeatDaily: false,
      notes: '',
    },
    '2',
    new Date('2026-12-02T09:00:00Z')
  );
  const t3 = createTask(
    {
      title: 'Upcoming flight check-in',
      email: 'a@b.com',
      priority: 'medium',
      dueDate: '2026-12-05',
      reminderTime: '10:00',
      repeatDaily: false,
      notes: '',
    },
    '3',
    new Date('2026-12-02T09:30:00Z')
  );
  const t4 = {
    ...createTask(
      {
        title: 'Completed high task',
        email: 'a@b.com',
        priority: 'high',
        dueDate: '2026-12-02',
        reminderTime: '08:00',
        repeatDaily: true,
        notes: '',
      },
      '4',
      new Date('2026-12-02T07:00:00Z')
    ),
    completed: true,
  };

  const todayList = filterAndSortTasks([t1, t2, t3, t4], {
    view: 'today',
    priorityFilter: 'all',
    searchQuery: '',
    sortBy: 'priority',
    todayKey: '2026-12-02',
  });
  assert.deepEqual(
    todayList.map((t) => t.id),
    ['2', '1', '4']
  );

  const upcomingList = filterAndSortTasks([t1, t2, t3, t4], {
    view: 'upcoming',
    priorityFilter: 'all',
    searchQuery: '',
    sortBy: 'priority',
    todayKey: '2026-12-02',
  });
  assert.deepEqual(
    upcomingList.map((t) => t.id),
    ['3']
  );

  const completedList = filterAndSortTasks([t1, t2, t3, t4], {
    view: 'completed',
    priorityFilter: 'all',
    searchQuery: '',
    sortBy: 'priority',
    todayKey: '2026-12-02',
  });
  assert.deepEqual(
    completedList.map((t) => t.id),
    ['4']
  );
});

test('resetDailyTasksForNewDay only resets tasks marked repeatDaily', () => {
  const dailyTask = {
    ...createTask(
      {
        title: 'Morning stretch',
        email: 'me@example.com',
        priority: 'medium',
        dueDate: '2026-12-01',
        reminderTime: '07:30',
        repeatDaily: true,
        notes: '',
      },
      'daily-1'
    ),
    completed: true,
    completedAt: '2026-12-01T08:00:00Z',
    lastNotifiedDate: '2026-12-01',
  };

  const oneOffTask = {
    ...createTask(
      {
        title: 'Renew passport',
        email: 'me@example.com',
        priority: 'high',
        dueDate: '2026-12-01',
        reminderTime: '11:00',
        repeatDaily: false,
        notes: '',
      },
      'once-1'
    ),
    completed: true,
    completedAt: '2026-12-01T11:15:00Z',
  };

  const reset = resetDailyTasksForNewDay([dailyTask, oneOffTask], '2026-12-02');
  assert.equal(reset[0].completed, false);
  assert.equal(reset[0].dueDate, '2026-12-02');
  assert.equal(reset[0].lastNotifiedDate, null);
  assert.equal(reset[1].completed, true);
});

test('findDueReminderTasks detects due tasks for today and ignores future dates', () => {
  const now = new Date(2026, 11, 2, 10, 30, 0);
  const dueTask = createTask(
    {
      title: 'Send report',
      email: 'me@example.com',
      priority: 'high',
      dueDate: '2026-12-02',
      reminderTime: '10:30',
      repeatDaily: true,
      notes: '',
    },
    'due-1'
  );
  const futureDateTask = createTask(
    {
      title: 'Next week call',
      email: 'me@example.com',
      priority: 'high',
      dueDate: '2026-12-09',
      reminderTime: '09:00',
      repeatDaily: false,
      notes: '',
    },
    'future-date'
  );
  const snoozedDue = {
    ...dueTask,
    id: 'snoozed-1',
    lastNotifiedDate: '2026-12-02',
    snoozedUntil: new Date(2026, 11, 2, 10, 25, 0).toISOString(),
  };

  const due = findDueReminderTasks([dueTask, futureDateTask, snoozedDue], now);
  assert.deepEqual(
    due.map((t) => t.id),
    ['due-1', 'snoozed-1']
  );
});

test('computeTaskStats, formatDateShort, and buildDailyEmailDigest work accurately', () => {
  const tasks = [
    createTask(
      {
        title: 'Submit tax form',
        email: 'work@example.com',
        priority: 'high',
        dueDate: '2026-12-02',
        reminderTime: '09:00',
        repeatDaily: false,
        notes: 'Check receipts',
      },
      'a'
    ),
    {
      ...createTask(
        {
          title: 'Drink 2L water',
          email: 'me@example.com',
          priority: 'low',
          dueDate: '2026-12-02',
          reminderTime: '13:00',
          repeatDaily: true,
          notes: '',
        },
        'b'
      ),
      completed: true,
    },
  ];

  const stats = computeTaskStats(tasks, '2026-12-02');
  assert.equal(stats.total, 2);
  assert.equal(stats.todayCount, 1);
  assert.equal(stats.todayTotal, 2);
  assert.equal(stats.todayCompleted, 1);
  assert.equal(stats.todayProgressRate, 50);
  assert.equal(stats.pending, 1);
  assert.equal(stats.completed, 1);
  assert.equal(stats.highPriorityPending, 1);

  const digest = buildDailyEmailDigest(tasks, 'me@example.com', 'Wednesday 2 December');
  assert.ok(digest.subject.includes('1 pending'));
  assert.ok(digest.body.includes('[High] Submit tax form'));
  assert.equal(formatTimeDisplay('09:00'), '9:00 AM');
  assert.equal(formatDateShort('2026-12-02', '2026-12-02'), 'Today');
});

test('formatRelativeCountdown reports upcoming, due now, overdue, and hides future or completed tasks', () => {
  const now = new Date(2026, 11, 2, 10, 0, 0);

  assert.deepEqual(
    formatRelativeCountdown(
      { completed: false, dueDate: '2026-12-02', reminderTime: '10:00', repeatDaily: false },
      now
    ),
    { label: 'Due now', tone: 'soon' }
  );

  assert.deepEqual(
    formatRelativeCountdown(
      { completed: false, dueDate: '2026-12-02', reminderTime: '10:25', repeatDaily: false },
      now
    ),
    { label: 'in 25m', tone: 'soon' }
  );

  assert.deepEqual(
    formatRelativeCountdown(
      { completed: false, dueDate: '2026-12-02', reminderTime: '12:30', repeatDaily: true },
      now
    ),
    { label: 'in 2h 30m', tone: 'normal' }
  );

  assert.deepEqual(
    formatRelativeCountdown(
      { completed: false, dueDate: '2026-12-02', reminderTime: '09:42', repeatDaily: false },
      now
    ),
    { label: 'Overdue 18m', tone: 'overdue' }
  );

  assert.equal(
    formatRelativeCountdown(
      { completed: false, dueDate: '2026-12-05', reminderTime: '10:15', repeatDaily: false },
      now
    ),
    null
  );

  assert.equal(
    formatRelativeCountdown(
      { completed: true, dueDate: '2026-12-02', reminderTime: '10:15', repeatDaily: false },
      now
    ),
    null
  );
});

test('pickNextAccentColor avoids repeating recent task accents and filterAndSortTasks supports search + time sort', () => {
  const first = createTask(
    {
      title: 'Morning standup',
      email: 'team@apple.com',
      priority: 'high',
      dueDate: '2026-12-02',
      reminderTime: '14:00',
      repeatDaily: true,
      notes: '',
      accentColor: 'ruby',
    },
    't1'
  );
  const nextAccent = pickNextAccentColor([first], 'high');
  assert.notEqual(nextAccent, 'ruby');

  const second = createTask(
    {
      title: 'Design review',
      email: 'paula@example.com',
      priority: 'low',
      dueDate: '2026-12-02',
      reminderTime: '09:15',
      repeatDaily: true,
      notes: '',
      accentColor: nextAccent,
    },
    't2'
  );

  const byTime = filterAndSortTasks([first, second], {
    view: 'today',
    priorityFilter: 'all',
    searchQuery: '',
    sortBy: 'time',
    todayKey: '2026-12-02',
  });
  assert.deepEqual(
    byTime.map((t) => t.id),
    ['t2', 't1']
  );

  const byEmailSearch = filterAndSortTasks([first, second], {
    view: 'today',
    priorityFilter: 'all',
    searchQuery: 'paula@',
    sortBy: 'priority',
    todayKey: '2026-12-02',
  });
  assert.deepEqual(
    byEmailSearch.map((t) => t.id),
    ['t2']
  );
});

test('reorderVisibleTasks preserves hidden tasks and custom sort keeps manual drag order', () => {
  const make = (id: string, title: string, dueDate: string, priority: 'high' | 'medium' | 'low') =>
    createTask(
      {
        title,
        email: 'a@b.com',
        priority,
        dueDate,
        reminderTime: '',
        repeatDaily: false,
        notes: '',
      },
      id
    );

  const a = make('a', 'Alpha', '2026-12-02', 'high');
  const hidden = make('hidden', 'Future task', '2026-12-10', 'medium');
  const b = make('b', 'Beta', '2026-12-02', 'medium');
  const c = make('c', 'Gamma', '2026-12-02', 'low');

  const reordered = reorderVisibleTasks([a, hidden, b, c], ['a', 'b', 'c'], 'c', 'a');
  assert.deepEqual(
    reordered.map((t) => t.id),
    ['c', 'hidden', 'a', 'b']
  );

  const visibleCustom = filterAndSortTasks(reordered, {
    view: 'today',
    priorityFilter: 'all',
    searchQuery: '',
    sortBy: 'custom',
    todayKey: '2026-12-02',
  });
  assert.deepEqual(
    visibleCustom.map((t) => t.id),
    ['c', 'a', 'b']
  );

  assert.equal(TASK_ACCENTS.length, 12);
});

test('extended priorities sort by weight and filter cleanly', () => {
  const make = (id: string, title: string, priority: 'critical' | 'urgent' | 'high' | 'medium' | 'normal' | 'low' | 'followup' | 'waiting' | 'someday') =>
    createTask(
      {
        title,
        email: '',
        priority,
        dueDate: '2026-12-02',
        reminderTime: '',
        repeatDaily: false,
        notes: '',
      },
      id
    );

  const tasks = [
    make('s', 'Someday idea', 'someday'),
    make('u', 'Urgent fix', 'urgent'),
    make('f', 'Follow-up client', 'followup'),
    make('c', 'Critical outage', 'critical'),
    make('w', 'Waiting review', 'waiting'),
  ];

  const sorted = filterAndSortTasks(tasks, {
    view: 'today',
    priorityFilter: 'all',
    searchQuery: '',
    sortBy: 'priority',
    todayKey: '2026-12-02',
  });
  assert.deepEqual(
    sorted.map((t) => t.priority),
    ['critical', 'urgent', 'followup', 'waiting', 'someday']
  );

  const urgentOnly = filterAndSortTasks(tasks, {
    view: 'today',
    priorityFilter: 'urgent',
    searchQuery: '',
    sortBy: 'priority',
    todayKey: '2026-12-02',
  });
  assert.deepEqual(
    urgentOnly.map((t) => t.id),
    ['u']
  );
});

test('tasks completed on previous days stay completed and do not reappear in Today view', () => {
  const completedYesterday = {
    ...createTask(
      {
        title: 'Already finished task',
        email: '',
        priority: 'high',
        dueDate: '2026-12-07',
        reminderTime: '10:00',
        repeatDaily: true,
        notes: '',
      },
      'done-old',
      new Date('2026-12-07T08:00:00Z')
    ),
    completed: true,
    completedAt: '2026-12-07T15:30:00.000Z',
  };
  const completedToday = {
    ...createTask(
      {
        title: 'Finished today task',
        email: '',
        priority: 'medium',
        dueDate: '2026-12-14',
        reminderTime: '',
        repeatDaily: false,
        notes: '',
      },
      'done-today',
      new Date('2026-12-14T08:00:00Z')
    ),
    completed: true,
    completedAt: '2026-12-14T10:00:00.000Z',
  };

  const todayVisible = filterAndSortTasks([completedYesterday, completedToday], {
    view: 'today',
    priorityFilter: 'all',
    searchQuery: '',
    sortBy: 'priority',
    todayKey: '2026-12-14',
  });
  assert.deepEqual(
    todayVisible.map((t) => t.id),
    ['done-today']
  );

  const completedTab = filterAndSortTasks([completedYesterday, completedToday], {
    view: 'completed',
    priorityFilter: 'all',
    searchQuery: '',
    sortBy: 'priority',
    todayKey: '2026-12-14',
  });
  assert.deepEqual(
    completedTab.map((t) => t.id).sort(),
    ['done-old', 'done-today']
  );
});


