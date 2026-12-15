import test from 'node:test';
import assert from 'node:assert/strict';
import type { EmailAccount, MasterGroup } from '../types/account';
import type { AppSettings, EmailTimeEntry, Task } from '../types/task';
import {
  buildUnifiedEmailDirectory,
  createTaskDraftFromVaultAccount,
  deriveVaultEmailEntries,
  findVaultAccountByEmail,
  getVaultPulseAccounts,
  parseUnifiedBackup,
  searchUnifiedWorkspace,
  serializeUnifiedBackup,
  syncTasksWithVaultAccounts,
  syncVaultAssignmentFromTaskCompletion,
} from './unifiedSync';
import { extractTimeHHMM } from './syncLogic';

const sampleMasters: MasterGroup[] = [
  { id: 'm1', name: 'DD Script', createdAt: '2026-12-01T00:00:00.000Z' },
  { id: 'm2', name: 'Client Outreach', createdAt: '2026-12-01T00:00:00.000Z' },
];

const sampleMastersById = Object.fromEntries(sampleMasters.map((m) => [m.id, m]));

const sampleAccounts: EmailAccount[] = [
  {
    id: 'a1',
    masterId: 'm1',
    email: 'script.lead@studio.io',
    taskName: 'Daily Script Gen',
    assignment: 'assigned',
    markedRed: true,
    alertEnabled: true,
    resetAt: '2026-12-08T13:30:00.000Z',
    notifiedAt: null,
    acknowledgedAt: null,
    createdAt: '2026-12-01T00:00:00.000Z',
  },
  {
    id: 'a2',
    masterId: 'm2',
    email: 'outreach@northstar.io',
    taskName: 'Cold Sequence',
    assignment: 'done',
    markedRed: false,
    alertEnabled: true,
    resetAt: '2026-12-08T16:15:00.000Z',
    notifiedAt: null,
    acknowledgedAt: null,
    createdAt: '2026-12-01T00:00:00.000Z',
  },
];

const sampleSettings: AppSettings = {
  savedEmail: 'script.lead@studio.io',
  pushEnabled: true,
  soundEnabled: true,
  lastActiveDate: '2026-12-07',
  syncUrl: '',
  autoSyncMinutes: 0,
  lastSyncedAt: null,
};

test('deriveVaultEmailEntries maps Vault accounts to live EmailTimeEntry records with Master metadata', () => {
  const entries = deriveVaultEmailEntries(sampleAccounts, sampleMastersById, new Date('2026-12-07T10:00:00.000Z'));
  assert.equal(entries.length, 2);
  assert.equal(entries[0].email, 'script.lead@studio.io');
  assert.equal(entries[0].masterName, 'DD Script');
  assert.equal(entries[0].taskName, 'Daily Script Gen');
  assert.equal(entries[0].source, 'vault');
  assert.equal(entries[0].reminderTime, extractTimeHHMM(sampleAccounts[0].resetAt));
});

test('buildUnifiedEmailDirectory prioritizes live Vault accounts over external directory entries', () => {
  const external: EmailTimeEntry[] = [
    {
      email: 'script.lead@studio.io',
      reminderTime: '09:00',
      dueDate: '2026-12-07',
      resetAt: '',
    },
    {
      email: 'external.only@example.com',
      reminderTime: '11:30',
      dueDate: '2026-12-07',
      resetAt: '',
    },
  ];

  const unified = buildUnifiedEmailDirectory(
    sampleAccounts,
    sampleMastersById,
    external,
    new Date('2026-12-07T10:00:00.000Z')
  );

  assert.equal(unified.length, 3);
  const overridden = unified.find((e) => e.email === 'script.lead@studio.io');
  assert.equal(overridden?.source, 'vault');
  assert.equal(overridden?.masterName, 'DD Script');
  assert.equal(overridden?.reminderTime, extractTimeHHMM(sampleAccounts[0].resetAt));

  const keptExternal = unified.find((e) => e.email === 'external.only@example.com');
  assert.equal(keptExternal?.source, 'external');
  assert.equal(keptExternal?.reminderTime, '11:30');
});

test('syncTasksWithVaultAccounts updates matching task reminder times live', () => {
  const tasks: Task[] = [
    {
      id: 't1',
      title: 'Run daily script batch',
      email: 'SCRIPT.LEAD@STUDIO.IO',
      priority: 'high',
      dueDate: '2026-12-07',
      reminderTime: '08:00',
      repeatDaily: true,
      notes: '',
      completed: false,
      completedAt: null,
      createdAt: '2026-12-07T00:00:00.000Z',
      lastNotifiedDate: null,
      snoozedUntil: null,
    },
  ];

  const result = syncTasksWithVaultAccounts(
    tasks,
    sampleAccounts,
    sampleMastersById,
    new Date('2026-12-07T10:00:00.000Z')
  );

  assert.equal(result.updatedTaskCount, 1);
  assert.equal(result.tasks[0].reminderTime, extractTimeHHMM(sampleAccounts[0].resetAt));
});

test('createTaskDraftFromVaultAccount pre-fills high priority for markedRed accounts and master note', () => {
  const draft = createTaskDraftFromVaultAccount(
    sampleAccounts[0],
    'DD Script',
    new Date('2026-12-07T10:00:00.000Z')
  );
  assert.equal(draft.title, 'Daily Script Gen');
  assert.equal(draft.email, 'script.lead@studio.io');
  assert.equal(draft.priority, 'high');
  assert.equal(draft.repeatDaily, false);
  assert.equal(draft.notes, 'Master: DD Script');
  assert.equal(draft.reminderTime, extractTimeHHMM(sampleAccounts[0].resetAt));
});

test('findVaultAccountByEmail matches case-insensitively', () => {
  const found = findVaultAccountByEmail(sampleAccounts, '  OUTREACH@NORTHSTAR.IO ');
  assert.equal(found?.id, 'a2');
});

test('syncVaultAssignmentFromTaskCompletion updates assigned -> done and restores done -> assigned', () => {
  const completedRes = syncVaultAssignmentFromTaskCompletion(
    sampleAccounts,
    'script.lead@studio.io',
    true
  );
  assert.equal(completedRes.didSync, true);
  assert.equal(completedRes.accounts[0].assignment, 'done');

  const uncheckedRes = syncVaultAssignmentFromTaskCompletion(
    completedRes.accounts,
    'script.lead@studio.io',
    false
  );
  assert.equal(uncheckedRes.didSync, true);
  assert.equal(uncheckedRes.accounts[0].assignment, 'assigned');
});

test('getVaultPulseAccounts ranks reset_ready accounts first, excludes limit_end, then soonest upcoming countdown', () => {
  const nowMs = Date.parse('2026-12-08T10:00:00.000Z');
  const mixed: EmailAccount[] = [
    { ...sampleAccounts[1], id: 'late', resetAt: '2026-12-08T18:00:00.000Z', lastResetAt: null },
    { ...sampleAccounts[0], id: 'ready', resetAt: '2026-12-09T09:00:00.000Z', lastResetAt: '2026-12-08T09:00:00.000Z' },
    { ...sampleAccounts[0], id: 'soon', resetAt: '2026-12-08T10:10:00.000Z', lastResetAt: null },
    {
      ...sampleAccounts[0],
      id: 'ended',
      assignment: 'limit_end',
      resetAt: '2026-12-09T09:00:00.000Z',
      lastResetAt: '2026-12-08T09:00:00.000Z',
    },
  ];

  const pulse = getVaultPulseAccounts(mixed, sampleMastersById, nowMs, 4);
  assert.deepEqual(
    pulse.map((p) => p.account.id),
    ['ready', 'soon', 'late']
  );
  assert.equal(pulse[0].status, 'reset_ready');
  assert.equal(pulse[1].status, 'due_soon');
  assert.equal(pulse[2].status, 'waiting');
});

test('searchUnifiedWorkspace matches across tasks, vault accounts, and master groups', () => {
  const tasks: Task[] = [
    {
      id: 't1',
      title: 'Send outreach batch',
      email: 'outreach@northstar.io',
      priority: 'medium',
      dueDate: '2026-12-07',
      reminderTime: '14:00',
      repeatDaily: true,
      notes: '',
      completed: false,
      completedAt: null,
      createdAt: '2026-12-07T00:00:00.000Z',
      lastNotifiedDate: null,
      snoozedUntil: null,
    },
  ];

  const results = searchUnifiedWorkspace('outreach', tasks, sampleAccounts, sampleMastersById);
  assert.equal(results.tasks.length, 1);
  assert.equal(results.accounts.length, 1);
  assert.equal(results.masters.length, 1);
  assert.equal(results.masters[0].name, 'Client Outreach');
});

test('serializeUnifiedBackup and parseUnifiedBackup round-trip complete DayVault workspace losslessly', () => {
  const tasks: Task[] = [
    {
      id: 't1',
      title: 'Check outreach queue',
      email: 'outreach@northstar.io',
      priority: 'urgent',
      dueDate: '2026-12-07',
      reminderTime: '14:00',
      repeatDaily: false,
      notes: 'Follow up with leads',
      completed: false,
      completedAt: null,
      createdAt: '2026-12-07T00:00:00.000Z',
      lastNotifiedDate: null,
      snoozedUntil: null,
      accentColor: 'amber',
      visualTheme: 'work',
      customImageUrl: 'https://example.com/cover.jpg',
    },
    {
      id: 't2',
      title: 'Personal task without email',
      email: '',
      priority: 'high',
      dueDate: '2026-12-05',
      reminderTime: '',
      repeatDaily: false,
      notes: '',
      completed: true,
      completedAt: '2026-12-05T11:20:00.000Z',
      createdAt: '2026-12-05T08:00:00.000Z',
      lastNotifiedDate: null,
      snoozedUntil: null,
      accentColor: 'teal',
    },
  ];

  const accountsWithRenew: EmailAccount[] = [
    sampleAccounts[0],
    {
      ...sampleAccounts[1],
      assignment: 'limit_end',
      renewAt: '2026-12-24T18:30:00.000Z',
    },
  ];

  const alerts = [
    {
      id: 'al-1',
      accountId: 'a1',
      masterName: 'DD Script',
      taskName: 'Daily Script Gen',
      email: 'script.lead@studio.io',
      triggeredAt: '2026-12-07T09:00:00.000Z',
      read: false,
      reason: 'renew' as const,
    },
  ];

  const externalDir: EmailTimeEntry[] = [
    {
      email: 'external.backup@example.com',
      reminderTime: '16:45',
      dueDate: '2026-12-07',
      resetAt: '',
    },
  ];

  const fullSettings: AppSettings = {
    ...sampleSettings,
    syncUrl: 'https://backup.example.com/dayvault.json',
    autoSyncMinutes: 5,
  };

  const nowMs = Date.parse('2026-12-07T10:00:00.000Z');
  const raw = serializeUnifiedBackup(
    {
      masters: sampleMasters,
      accounts: accountsWithRenew,
      resetAlerts: alerts,
      tasks,
      externalEmailDirectory: externalDir,
      settings: fullSettings,
      sortBy: 'custom',
    },
    nowMs
  );

  const parsed = parseUnifiedBackup(raw, '', nowMs);
  assert.equal(parsed.ok, true);
  if (parsed.ok && parsed.kind === 'unified') {
    assert.equal(parsed.masters.length, 2);
    assert.equal(parsed.accounts.length, 2);
    assert.equal(parsed.accounts[1].assignment, 'limit_end');
    assert.equal(parsed.accounts[1].renewAt, '2026-12-24T18:30:00.000Z');
    assert.equal(parsed.resetAlerts.length, 1);
    assert.equal(parsed.resetAlerts[0].reason, 'renew');
    assert.equal(parsed.tasks.length, 2);
    assert.equal(parsed.tasks[0].accentColor, 'amber');
    assert.equal(parsed.tasks[0].visualTheme, 'work');
    assert.equal(parsed.tasks[0].customImageUrl, 'https://example.com/cover.jpg');
    assert.equal(parsed.tasks[0].repeatDaily, false);
    assert.equal(parsed.tasks[1].email, '');
    assert.equal(parsed.tasks[1].completed, true);
    assert.equal(parsed.tasks[1].completedAt, '2026-12-05T11:20:00.000Z');
    assert.equal(parsed.externalEmailDirectory.length, 1);
    assert.equal(parsed.externalEmailDirectory[0].email, 'external.backup@example.com');
    assert.equal(parsed.settings?.syncUrl, 'https://backup.example.com/dayvault.json');
    assert.equal(parsed.settings?.autoSyncMinutes, 5);
    assert.equal(parsed.sortBy, 'custom');
  }
});

test('parseUnifiedBackup cleanly imports legacy Daily Workspace backup', () => {
  const legacyVaultJson = JSON.stringify({
    app: 'Daily Workspace',
    version: 1,
    exportedAt: '2026-12-07T09:00:00.000Z',
    masters: sampleMasters,
    accounts: sampleAccounts,
    alerts: [],
    prefs: { soundEnabled: true, desktopAlertsEnabled: false },
  });

  const parsed = parseUnifiedBackup(legacyVaultJson, '', Date.parse('2026-12-07T10:00:00.000Z'));
  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    assert.equal(parsed.kind, 'vault_only');
    assert.equal(parsed.masters.length, 2);
    assert.equal(parsed.accounts.length, 2);
  }
});

test('parseUnifiedBackup cleanly imports legacy DayRecall backup', () => {
  const legacyTasksJson = JSON.stringify({
    app: 'DayRecall',
    version: 1,
    exportedAt: '2026-12-07T09:00:00.000Z',
    savedEmail: 'user@example.com',
    tasks: [
      {
        id: 'legacy-1',
        title: 'Legacy reminder',
        email: 'user@example.com',
        priority: 'high',
        dueDate: '2026-12-07',
        reminderTime: '18:00',
        repeatDaily: true,
        notes: '',
        completed: false,
        completedAt: null,
        createdAt: '2026-12-07T00:00:00.000Z',
        lastNotifiedDate: null,
        snoozedUntil: null,
      },
    ],
    emailDirectory: [],
  });

  const parsed = parseUnifiedBackup(legacyTasksJson, '', Date.parse('2026-12-07T10:00:00.000Z'));
  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    assert.equal(parsed.kind, 'tasks_and_directory');
    assert.equal(parsed.tasks.length, 1);
    assert.equal(parsed.tasks[0].title, 'Legacy reminder');
  }
});
