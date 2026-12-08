import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractTimeHHMM,
  findExactEmailEntry,
  findMatchingEmailEntries,
  mergeEmailDirectory,
  mergeSyncedTasks,
  parseSyncedJson,
  serializeExportJson,
  syncExistingTasksWithDirectory,
  validateSyncUrl,
} from './syncLogic';
import { createTask } from './taskLogic';

test('parses Daily Workspace backup JSON extracting ONLY email + time and 0 tasks', () => {
  const sampleBackup = JSON.stringify({
    version: 4,
    masters: [{ id: 'm1', name: 'Sample Pool' }],
    accounts: [
      {
        id: 'a1',
        masterId: 'm1',
        email: 'alpha.user@example.com',
        taskName: 'Daily Queue',
        resetAt: '2026-12-03T11:40:00.000Z',
      },
      {
        id: 'a2',
        masterId: 'm1',
        email: 'beta.team@example.com',
        taskName: 'Review Batch',
        resetAt: '2026-12-03T13:15:00.000Z',
      },
    ],
  });

  const result = parseSyncedJson(sampleBackup);

  assert.equal(result.error, null);
  assert.equal(result.mode, 'directory_only');
  assert.equal(result.tasks.length, 0);
  assert.equal(result.directoryEntries.length, 2);

  const alpha = findExactEmailEntry(result.directoryEntries, 'alpha.user@example.com');
  assert.ok(alpha);
  assert.equal(alpha.reminderTime, extractTimeHHMM('2026-12-03T11:40:00.000Z'));
  assert.ok(alpha.dueDate.length === 10);

  const matches = findMatchingEmailEntries(result.directoryEntries, 'beta');
  assert.equal(matches.length, 1);
  assert.equal(matches[0].email, 'beta.team@example.com');
});

test('mergeEmailDirectory deduplicates and syncExistingTasksWithDirectory updates matching tasks only', () => {
  const first = mergeEmailDirectory([], [
    {
      email: 'alpha.user@example.com',
      reminderTime: '17:10',
      dueDate: '2026-12-03',
      resetAt: '2026-12-03T11:40:00.000Z',
    },
  ]);
  assert.equal(first.added, 1);
  assert.equal(first.directory.length, 1);

  // Re-syncing updated resetAt updates existing directory entry without duplicates
  const second = mergeEmailDirectory(first.directory, [
    {
      email: 'alpha.user@example.com',
      reminderTime: '18:00',
      dueDate: '2026-12-03',
      resetAt: '2026-12-03T12:30:00.000Z',
    },
  ]);
  assert.equal(second.added, 0);
  assert.equal(second.updated, 1);
  assert.equal(second.directory.length, 1);

  // Existing user task using that email gets updated time automatically
  const userTask = createTask(
    {
      title: 'Check daily batch',
      email: 'alpha.user@example.com',
      priority: 'high',
      dueDate: '2026-12-02',
      reminderTime: '17:10',
      repeatDaily: true,
      notes: '',
    },
    'u-1'
  );
  const synced = syncExistingTasksWithDirectory([userTask], second.directory);
  assert.equal(synced.updatedTaskCount, 1);
  assert.equal(synced.tasks[0].reminderTime, '18:00');
  assert.equal(synced.tasks[0].dueDate, '2026-12-03');
});

test('DayRecall export JSON round-trips tasks and hidden email directory cleanly', () => {
  const task = createTask(
    {
      title: 'Morning standup',
      email: 'team@example.com',
      priority: 'high',
      dueDate: '2026-12-02',
      reminderTime: '09:30',
      repeatDaily: true,
      notes: 'Share blockers',
    },
    'sample-1'
  );
  const dir = [
    {
      email: 'alpha.user@example.com',
      reminderTime: '17:10',
      dueDate: '2026-12-03',
      resetAt: '2026-12-03T11:40:00.000Z',
    },
  ];
  const raw = serializeExportJson(
    [task],
    {
      savedEmail: 'team@example.com',
      pushEnabled: true,
      soundEnabled: true,
      lastActiveDate: '2026-12-02',
      syncUrl: '',
      autoSyncMinutes: 0,
      lastSyncedAt: null,
    },
    dir
  );

  const reparsed = parseSyncedJson(raw);
  assert.equal(reparsed.error, null);
  assert.equal(reparsed.tasks.length, 1);
  assert.equal(reparsed.directoryEntries.length, 1);
  assert.equal(reparsed.directoryEntries[0].email, 'alpha.user@example.com');
});

test('mergeSyncedTasks deduplicates tasks and validateSyncUrl enforces http/https', () => {
  const t1 = createTask(
    {
      title: 'Pay bill',
      email: 'me@example.com',
      priority: 'high',
      dueDate: '2026-12-02',
      reminderTime: '14:00',
      repeatDaily: false,
      notes: '',
    },
    't-1'
  );
  const merge1 = mergeSyncedTasks([t1], [t1]);
  assert.equal(merge1.added, 0);
  assert.equal(merge1.unchanged, 1);

  assert.ok(validateSyncUrl('javascript:alert(1)'));
  assert.ok(validateSyncUrl('ftp://bad.test/a.json'));
  assert.equal(validateSyncUrl('https://my-app.example.com/backup.json'), null);
});
