import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addOneMonthIstDateStr,
  advanceToNextDailyIstReset,
  buildIsoFromIstParts,
  buildRenewIsoFromIstDate,
  computeNextDailyIstOccurrence,
  computeResetTimestampFromOffset,
  createDefaultSeedData,
  cycleLinkGroupColor,
  detectNewlyTriggeredResets,
  dismissAllResetReady,
  dismissResetReady,
  filterAccounts,
  formatCountdown,
  formatFixedDailyIstClock,
  formatIstClockDateTime,
  formatIstCompactClock,
  formatIstTime12h,
  formatRenewDateLabel,
  getAccountStatus,
  getDefaultRenewIstDateStr,
  getIstInputParts,
  getMasterSummaries,
  getRenewIstDateStr,
  linkAccountsInMaster,
  moveAccountStepInMaster,
  moveMasterStep,
  parseWorkspaceBackup,
  partitionLimitEndAccounts,
  processDueResets,
  reorderAccountInMaster,
  reorderMasters,
  serializeWorkspaceBackup,
  setAccountRenewDate,
  toggleAccountAlertEnabled,
  toggleAccountMarkedRed,
  unlinkAccount,
} from './resetLogic';
import type { EmailAccount, MasterGroup } from '../types/account';

// 2026-11-16T06:30:00.000Z === 2026-11-16 12:00:00 PM IST
const BASE_NOW = Date.parse('2026-11-16T06:30:00.000Z');

test('12-hour IST formatting and round-trip input conversions handle AM, PM, midnight, and noon', () => {
  assert.equal(formatIstTime12h(BASE_NOW), '12:00 PM IST');
  assert.equal(formatIstTime12h(BASE_NOW, true), '12:00:00 PM IST');

  const midnightIstIso = buildIsoFromIstParts({
    dateStr: '2026-11-17',
    hour12: 12,
    minute: 15,
    period: 'AM',
  });
  assert.ok(midnightIstIso);
  assert.equal(formatIstTime12h(midnightIstIso), '12:15 AM IST');
  assert.deepEqual(getIstInputParts(midnightIstIso), {
    dateStr: '2026-11-17',
    hour12: 12,
    minute: 15,
    period: 'AM',
  });

  const eveningIso = buildIsoFromIstParts({
    dateStr: '2026-11-16',
    hour12: 9,
    minute: 45,
    period: 'PM',
  });
  assert.ok(eveningIso);
  assert.equal(formatIstClockDateTime(eveningIso, BASE_NOW), 'Today, 09:45 PM IST');
  assert.equal(formatIstCompactClock(eveningIso, BASE_NOW), '09:45 PM');
  assert.equal(formatFixedDailyIstClock(eveningIso), '09:45 PM');

  const tomorrowIso = buildIsoFromIstParts({
    dateStr: '2026-11-17',
    hour12: 8,
    minute: 5,
    period: 'AM',
  });
  assert.ok(tomorrowIso);
  assert.equal(formatIstClockDateTime(tomorrowIso, BASE_NOW), 'Tomorrow, 08:05 AM IST');
  assert.equal(formatIstCompactClock(tomorrowIso, BASE_NOW), 'Tmrw, 08:05 AM');
});

test('computeNextDailyIstOccurrence and advanceToNextDailyIstReset loop fixed IST time to next day', () => {
  // BASE_NOW is 12:00 PM IST on 2026-11-16.
  // 07:00 PM IST is still ahead today -> Today, 07:00 PM IST
  const sevenPmToday = computeNextDailyIstOccurrence(7, 0, 'PM', BASE_NOW);
  assert.equal(formatIstClockDateTime(sevenPmToday, BASE_NOW), 'Today, 07:00 PM IST');

  // Once 07:00 PM IST is reached, advanceToNextDailyIstReset rolls it to Tomorrow, 07:00 PM IST
  const reachedMs = Date.parse(sevenPmToday);
  const nextLoop = advanceToNextDailyIstReset(sevenPmToday, reachedMs);
  assert.equal(formatIstClockDateTime(nextLoop, reachedMs), 'Tomorrow, 07:00 PM IST');
  assert.equal(formatFixedDailyIstClock(nextLoop), '07:00 PM');
});

test('formatCountdown formats sub-day, multi-day, and expired timestamps accurately', () => {
  const twoHoursFiveSec = new Date(BASE_NOW + (2 * 3600 + 5) * 1000).toISOString();
  assert.equal(formatCountdown(twoHoursFiveSec, BASE_NOW), '02:00:05');

  const twoDaysThreeHours = new Date(BASE_NOW + (51 * 3600 + 12 * 60) * 1000).toISOString();
  assert.equal(formatCountdown(twoDaysThreeHours, BASE_NOW), '2d 03h 12m');

  const past = new Date(BASE_NOW - 5000).toISOString();
  assert.equal(formatCountdown(past, BASE_NOW), '00:00:00');
});

test('getAccountStatus classifies reset_ready, due_soon, and waiting states', () => {
  const makeAccount = (offsetMs: number, lastResetAt: string | null = null): EmailAccount => ({
    id: 'a1',
    masterId: 'm1',
    email: 'a@example.com',
    taskName: 'Data Sync',
    lastResetAt,
    resetAt: new Date(BASE_NOW + offsetMs).toISOString(),
    createdAt: new Date(BASE_NOW).toISOString(),
  });

  assert.equal(getAccountStatus(makeAccount(0), BASE_NOW), 'reset_ready');
  assert.equal(getAccountStatus(makeAccount(-60_000), BASE_NOW), 'reset_ready');
  // Account that auto-looped to tomorrow (+23h) with a recent lastResetAt (-10m) stays reset_ready
  assert.equal(
    getAccountStatus(makeAccount(23 * 3600_000, new Date(BASE_NOW - 10 * 60_000).toISOString()), BASE_NOW),
    'reset_ready',
  );
  assert.equal(getAccountStatus(makeAccount(10 * 60_000), BASE_NOW), 'due_soon');
  assert.equal(getAccountStatus(makeAccount(30 * 60_000), BASE_NOW), 'waiting');
});

test('detectNewlyTriggeredResets returns only reached accounts without notifiedAt', () => {
  const accounts: EmailAccount[] = [
    {
      id: 'due_unnotified',
      masterId: 'm1',
      email: 'due1@example.com',
      taskName: 'Outreach Batch',
      resetAt: new Date(BASE_NOW - 1000).toISOString(),
      notifiedAt: null,
      createdAt: new Date(BASE_NOW).toISOString(),
    },
    {
      id: 'due_already_notified',
      masterId: 'm1',
      email: 'due2@example.com',
      taskName: 'Video Render',
      resetAt: new Date(BASE_NOW - 1000).toISOString(),
      notifiedAt: new Date(BASE_NOW - 500).toISOString(),
      createdAt: new Date(BASE_NOW).toISOString(),
    },
    {
      id: 'future',
      masterId: 'm1',
      email: 'future@example.com',
      taskName: 'Weekly Report',
      resetAt: new Date(BASE_NOW + 60_000).toISOString(),
      notifiedAt: null,
      createdAt: new Date(BASE_NOW).toISOString(),
    },
  ];

  const triggered = detectNewlyTriggeredResets(accounts, BASE_NOW);
  assert.deepEqual(
    triggered.map((a) => a.id),
    ['due_unnotified'],
  );
});

test('getMasterSummaries computes total, ready, and waiting counts per Master Name', () => {
  const { masters, accounts } = createDefaultSeedData(BASE_NOW);
  const summaries = getMasterSummaries(masters, accounts, BASE_NOW);

  assert.equal(summaries.length, 2);
  assert.equal(summaries[0].master.name, 'AI Workspace');
  assert.equal(summaries[0].totalCount, 4);
  assert.equal(summaries[0].readyCount, 2);
  assert.equal(summaries[0].waitingCount, 2);

  assert.equal(summaries[1].master.name, 'Client Outreach');
  assert.equal(summaries[1].totalCount, 2);
  assert.equal(summaries[1].readyCount, 0);
  assert.equal(summaries[1].waitingCount, 2);

  assert.equal(accounts[0].assignment, 'assigned');
  assert.equal(accounts[3].assignment, 'none');
  assert.equal(accounts[5].assignment, 'done');
});

test('filterAccounts filters by masterId, statusFilter, and searchQuery across email, taskName, and master', () => {
  const { masters, accounts } = createDefaultSeedData(BASE_NOW);
  const mastersById: Record<string, MasterGroup> = Object.fromEntries(
    masters.map((m) => [m.id, m]),
  );

  const onlyClient = filterAccounts(
    accounts,
    mastersById,
    { masterId: 'master_client_ops', statusFilter: 'all', searchQuery: '' },
    BASE_NOW,
  );
  assert.equal(onlyClient.length, 2);

  const onlyReady = filterAccounts(
    accounts,
    mastersById,
    { masterId: 'all', statusFilter: 'reset_ready', searchQuery: '' },
    BASE_NOW,
  );
  assert.equal(onlyReady.length, 2);
  assert.equal(onlyReady[0].email, 'research.lead@studio-ops.io');

  const searchTask = filterAccounts(
    accounts,
    mastersById,
    { masterId: 'all', statusFilter: 'all', searchQuery: 'code review' },
    BASE_NOW,
  );
  assert.equal(searchTask.length, 1);
  assert.equal(searchTask[0].email, 'dev.backup02@studio-ops.io');
});

test('computeResetTimestampFromOffset adds hours and minutes cleanly', () => {
  const iso = computeResetTimestampFromOffset(3, 15, BASE_NOW);
  assert.equal(Date.parse(iso) - BASE_NOW, (3 * 60 + 15) * 60 * 1000);
});

test('serializeWorkspaceBackup and parseWorkspaceBackup round-trip valid state and reject invalid JSON', () => {
  const seed = createDefaultSeedData(BASE_NOW);
  const flaggedAccounts = seed.accounts.map((acc, idx) =>
    idx === 0
      ? { ...acc, assignment: 'limit_end' as const, markedRed: true, alertEnabled: false }
      : acc,
  );
  const raw = serializeWorkspaceBackup(
    {
      masters: seed.masters,
      accounts: flaggedAccounts,
      alerts: [],
      prefs: { soundEnabled: false, desktopAlertsEnabled: true },
    },
    BASE_NOW,
  );

  const parsed = parseWorkspaceBackup(raw, BASE_NOW);
  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    assert.equal(parsed.data.masters.length, 2);
    assert.equal(parsed.data.accounts.length, 6);
    assert.equal(parsed.data.accounts[0].assignment, 'limit_end');
    assert.equal(parsed.data.accounts[0].markedRed, true);
    assert.equal(parsed.data.accounts[0].alertEnabled, false);
    assert.equal(parsed.data.accounts[1].markedRed, false);
    assert.equal(parsed.data.accounts[1].alertEnabled, true);
    assert.equal(parsed.data.prefs.soundEnabled, false);
    assert.equal(parsed.data.prefs.desktopAlertsEnabled, true);
  }

  // Also test that an expired resetAt in an imported backup automatically advances to the next daily IST loop
  const expiredSevenPmYesterday = new Date(BASE_NOW - 17 * 3600 * 1000).toISOString(); // 07:00 PM IST yesterday
  const backupWithPastReset = JSON.stringify({
    masters: [{ id: 'm_1', name: 'Ops Team', createdAt: new Date(BASE_NOW).toISOString() }],
    accounts: [
      {
        id: 'acc_1',
        masterId: 'm_1',
        email: 'ops@example.com',
        taskName: 'Evening Batch',
        assignment: 'assigned',
        resetAt: expiredSevenPmYesterday,
        createdAt: new Date(BASE_NOW).toISOString(),
      },
    ],
  });
  const restoredPast = parseWorkspaceBackup(backupWithPastReset, BASE_NOW);
  assert.equal(restoredPast.ok, true);
  if (restoredPast.ok) {
    assert.equal(
      formatIstClockDateTime(restoredPast.data.accounts[0].resetAt, BASE_NOW),
      'Today, 07:00 PM IST',
    );
  }

  assert.equal(parseWorkspaceBackup('not-json', BASE_NOW).ok, false);
  assert.equal(parseWorkspaceBackup('{"masters": "bad"}', BASE_NOW).ok, false);
});

test('reorderMasters, reorderAccountInMaster, and step moves preserve order within scope', () => {
  const { masters, accounts } = createDefaultSeedData(BASE_NOW);

  const swappedMasters = reorderMasters(masters, 'master_client_ops', 'master_ai_pool');
  assert.deepEqual(
    swappedMasters.map((m) => m.id),
    ['master_client_ops', 'master_ai_pool'],
  );

  const steppedMaster = moveMasterStep(swappedMasters, 'master_client_ops', 'down');
  assert.deepEqual(
    steppedMaster.map((m) => m.id),
    ['master_ai_pool', 'master_client_ops'],
  );

  // Move acc_seed_3 above acc_seed_1 inside master_ai_pool
  const reorderedAccounts = reorderAccountInMaster(accounts, 'acc_seed_3', 'acc_seed_1');
  const aiGroupIds = reorderedAccounts
    .filter((a) => a.masterId === 'master_ai_pool')
    .map((a) => a.id);
  assert.deepEqual(aiGroupIds, ['acc_seed_3', 'acc_seed_1', 'acc_seed_2', 'acc_seed_4']);

  // Cross-master reorder is ignored
  const crossIgnored = reorderAccountInMaster(accounts, 'acc_seed_5', 'acc_seed_1');
  assert.deepEqual(
    crossIgnored.map((a) => a.id),
    accounts.map((a) => a.id),
  );

  const stepDown = moveAccountStepInMaster(reorderedAccounts, 'acc_seed_3', 'down');
  assert.deepEqual(
    stepDown.filter((a) => a.masterId === 'master_ai_pool').map((a) => a.id),
    ['acc_seed_1', 'acc_seed_3', 'acc_seed_2', 'acc_seed_4'],
  );
});

test('toggleAccountMarkedRed moves red items to the bottom of their Master group while preserving manual order', () => {
  const { masters, accounts } = createDefaultSeedData(BASE_NOW);
  const mastersById: Record<string, MasterGroup> = Object.fromEntries(
    masters.map((m) => [m.id, m]),
  );

  const withRed = toggleAccountMarkedRed(accounts, 'acc_seed_1');
  const filtered = filterAccounts(
    withRed,
    mastersById,
    { masterId: 'master_ai_pool', statusFilter: 'all', searchQuery: '' },
    BASE_NOW,
  );

  assert.deepEqual(
    filtered.map((a) => a.id),
    ['acc_seed_2', 'acc_seed_3', 'acc_seed_4', 'acc_seed_1'],
  );
  assert.equal(filtered[3].markedRed, true);

  // Unticking returns it above the bottom partition
  const unred = toggleAccountMarkedRed(withRed, 'acc_seed_1');
  const filteredAgain = filterAccounts(
    unred,
    mastersById,
    { masterId: 'master_ai_pool', statusFilter: 'all', searchQuery: '' },
    BASE_NOW,
  );
  assert.deepEqual(
    filteredAgain.map((a) => a.id),
    ['acc_seed_1', 'acc_seed_2', 'acc_seed_3', 'acc_seed_4'],
  );
});

test('processDueResets skips alerts when alertEnabled is false and dismissResetReady clears Limit Reset badge', () => {
  const { masters } = createDefaultSeedData(BASE_NOW);
  const mastersById: Record<string, MasterGroup> = Object.fromEntries(
    masters.map((m) => [m.id, m]),
  );

  const dueSilent: EmailAccount = {
    id: 'silent_1',
    masterId: masters[0].id,
    email: 'silent@example.com',
    taskName: 'Silent Sync',
    alertEnabled: false,
    resetAt: new Date(BASE_NOW - 1000).toISOString(),
    lastResetAt: null,
    notifiedAt: null,
    createdAt: new Date(BASE_NOW).toISOString(),
  };

  const dueLoud: EmailAccount = {
    id: 'loud_1',
    masterId: masters[0].id,
    email: 'loud@example.com',
    taskName: 'Loud Sync',
    alertEnabled: true,
    resetAt: new Date(BASE_NOW - 1000).toISOString(),
    lastResetAt: null,
    notifiedAt: null,
    createdAt: new Date(BASE_NOW).toISOString(),
  };

  const processed = processDueResets([dueSilent, dueLoud], mastersById, BASE_NOW);
  assert.equal(processed.didChange, true);
  assert.equal(processed.newAlerts.length, 1);
  assert.equal(processed.newAlerts[0].accountId, 'loud_1');
  // Silent account rolled over to future without setting lastResetAt
  assert.equal(getAccountStatus(processed.nextAccounts[0], BASE_NOW), 'waiting');
  // Loud account shows reset_ready badge
  assert.equal(getAccountStatus(processed.nextAccounts[1], BASE_NOW), 'reset_ready');

  // Clicking Limit Reset dismisses the ready state immediately
  const toggledAlert = toggleAccountAlertEnabled([dueLoud], 'loud_1');
  assert.equal(toggledAlert[0].alertEnabled, false);

  const dismissed = dismissResetReady(processed.nextAccounts, 'loud_1', BASE_NOW);
  assert.equal(getAccountStatus(dismissed[1], BASE_NOW), 'waiting');
  assert.equal(dismissed[1].lastResetAt, null);
  assert.ok(dismissed[1].acknowledgedAt);
});

test('linkAccountsInMaster pairs emails with same color adjacent to each other, cycles colors, unlinks cleanly, and preserves in backup', () => {
  const { masters, accounts } = createDefaultSeedData(BASE_NOW);

  // Link acc_seed_1 and acc_seed_4 inside master_ai_pool
  const linked = linkAccountsInMaster(accounts, 'acc_seed_1', 'acc_seed_4');
  const first = linked.find((a) => a.id === 'acc_seed_1')!;
  const fourth = linked.find((a) => a.id === 'acc_seed_4')!;
  assert.ok(first.linkGroupId);
  assert.equal(first.linkGroupId, fourth.linkGroupId);
  assert.equal(first.linkColor, 'cyan');
  assert.equal(fourth.linkColor, 'cyan');
  // Target moved right after source
  assert.deepEqual(
    linked.filter((a) => a.masterId === 'master_ai_pool').map((a) => a.id),
    ['acc_seed_1', 'acc_seed_4', 'acc_seed_2', 'acc_seed_3'],
  );

  // Link a second pair in the same Master -> automatically gets next color ('violet')
  const linkedTwoPairs = linkAccountsInMaster(linked, 'acc_seed_2', 'acc_seed_3');
  const second = linkedTwoPairs.find((a) => a.id === 'acc_seed_2')!;
  const third = linkedTwoPairs.find((a) => a.id === 'acc_seed_3')!;
  assert.equal(second.linkColor, 'violet');
  assert.equal(third.linkColor, 'violet');
  assert.notEqual(first.linkGroupId, second.linkGroupId);

  // Cycle color on first link group
  const cycled = cycleLinkGroupColor(linkedTwoPairs, first.linkGroupId!);
  assert.equal(cycled.find((a) => a.id === 'acc_seed_1')!.linkColor, 'violet');
  assert.equal(cycled.find((a) => a.id === 'acc_seed_4')!.linkColor, 'violet');

  // Backup round-trip preserves linkGroupId and linkColor
  const backupJson = serializeWorkspaceBackup(
    {
      masters,
      accounts: cycled,
      alerts: [],
      prefs: { soundEnabled: true, desktopAlertsEnabled: false },
    },
    BASE_NOW,
  );
  const restored = parseWorkspaceBackup(backupJson, BASE_NOW);
  assert.equal(restored.ok, true);
  if (restored.ok) {
    const r1 = restored.data.accounts.find((a) => a.id === 'acc_seed_1')!;
    const r4 = restored.data.accounts.find((a) => a.id === 'acc_seed_4')!;
    assert.equal(r1.linkGroupId, first.linkGroupId);
    assert.equal(r4.linkColor, 'violet');
  }

  // Unlinking one email from a 2-email link automatically clears the orphan partner too
  const unlinked = unlinkAccount(cycled, 'acc_seed_1');
  assert.equal(unlinked.find((a) => a.id === 'acc_seed_1')!.linkGroupId, null);
  assert.equal(unlinked.find((a) => a.id === 'acc_seed_4')!.linkGroupId, null);
  // Second pair remains intact
  assert.equal(unlinked.find((a) => a.id === 'acc_seed_2')!.linkColor, 'violet');
});

test('dismissAllResetReady clears all reset_ready accounts in one click and leaves waiting accounts untouched', () => {
  const { accounts } = createDefaultSeedData(BASE_NOW);
  const readyBefore = accounts.filter((a) => getAccountStatus(a, BASE_NOW) === 'reset_ready');
  assert.equal(readyBefore.length, 2);

  const dismissed = dismissAllResetReady(accounts, BASE_NOW);
  const readyAfter = dismissed.filter((a) => getAccountStatus(a, BASE_NOW) === 'reset_ready');
  assert.equal(readyAfter.length, 0);

  // Waiting accounts remain unmodified
  const waitingBefore = accounts.find((a) => a.id === 'acc_seed_3')!;
  const waitingAfter = dismissed.find((a) => a.id === 'acc_seed_3')!;
  assert.equal(waitingAfter.resetAt, waitingBefore.resetAt);
  assert.equal(waitingAfter.acknowledgedAt, waitingBefore.acknowledgedAt);

  // Calling again when none are ready returns the same array reference
  assert.equal(dismissAllResetReady(dismissed, BASE_NOW), dismissed);
});

test('partitionLimitEndAccounts separates limit_end emails into one unified group while keeping active emails in order', () => {
  const { accounts } = createDefaultSeedData(BASE_NOW);
  const mutated = accounts.map((acc, idx) =>
    idx === 1 || idx === 4 ? { ...acc, assignment: 'limit_end' as const } : acc,
  );

  const { activeAccounts, limitEndAccounts } = partitionLimitEndAccounts(mutated);
  assert.equal(limitEndAccounts.length, 2);
  assert.deepEqual(
    limitEndAccounts.map((a) => a.id),
    [mutated[1].id, mutated[4].id],
  );
  assert.equal(activeAccounts.length, mutated.length - 2);
  assert.equal(activeAccounts.some((a) => a.assignment === 'limit_end'), false);
});

test('Renew date schedules limit renewal on any account and auto-restores Limit End accounts back to active when due', () => {
  const { masters, accounts } = createDefaultSeedData(BASE_NOW);
  const mastersById: Record<string, MasterGroup> = Object.fromEntries(
    masters.map((m) => [m.id, m]),
  );

  // BASE_NOW is 2026-11-16 12:00 PM IST
  const limitEndAcc: EmailAccount = {
    ...accounts[2],
    id: 'acc_limit_renew',
    assignment: 'limit_end',
    resetAt: new Date(BASE_NOW - 1000).toISOString(), // daily timer already passed
    lastResetAt: null,
    notifiedAt: null,
    alertEnabled: true,
  };
  const activeDoneAcc: EmailAccount = {
    ...accounts[5],
    id: 'acc_done_renew',
    assignment: 'done',
    resetAt: new Date(BASE_NOW + 6 * 3600_000).toISOString(),
    lastResetAt: null,
    notifiedAt: null,
    alertEnabled: true,
  };

  // Set future Renew date: 2026-11-20 IST
  const scheduled = setAccountRenewDate([limitEndAcc, activeDoneAcc], 'acc_limit_renew', '2026-11-20');
  const scheduledBoth = setAccountRenewDate(scheduled, 'acc_done_renew', '2026-11-20');

  assert.equal(getRenewIstDateStr(scheduledBoth[0].renewAt), '2026-11-20');
  assert.equal(formatRenewDateLabel(scheduledBoth[0].renewAt!, BASE_NOW), 'Nov 20');

  // Before 2026-11-20: daily timer rolls quietly, account stays in Limit End with no premature alert
  const beforeRenew = processDueResets(scheduledBoth, mastersById, BASE_NOW);
  assert.equal(beforeRenew.nextAccounts[0].assignment, 'limit_end');
  assert.equal(getRenewIstDateStr(beforeRenew.nextAccounts[0].renewAt), '2026-11-20');
  assert.equal(beforeRenew.newAlerts.length, 0);
  assert.equal(partitionLimitEndAccounts(beforeRenew.nextAccounts).limitEndAccounts.length, 1);

  // Backup round-trip preserves renewAt
  const backupJson = serializeWorkspaceBackup(
    {
      masters,
      accounts: beforeRenew.nextAccounts,
      alerts: [],
      prefs: { soundEnabled: false, desktopAlertsEnabled: false },
    },
    BASE_NOW,
  );
  const restored = parseWorkspaceBackup(backupJson, BASE_NOW);
  assert.equal(restored.ok, true);
  if (restored.ok) {
    assert.equal(getRenewIstDateStr(restored.data.accounts[0].renewAt), '2026-11-20');
  }

  // Once 2026-11-20 12:00 AM IST arrives, BOTH accounts renew automatically:
  // Limit End account exits Limit End back to 'assigned' and becomes visible in activeAccounts!
  const renewMomentMs = Date.parse(buildRenewIsoFromIstDate('2026-11-20')!);
  const afterRenew = processDueResets(beforeRenew.nextAccounts, mastersById, renewMomentMs);

  assert.equal(afterRenew.didChange, true);
  assert.equal(afterRenew.nextAccounts[0].assignment, 'assigned');
  assert.equal(afterRenew.nextAccounts[0].renewAt, null);
  assert.equal(getAccountStatus(afterRenew.nextAccounts[0], renewMomentMs), 'reset_ready');
  assert.equal(partitionLimitEndAccounts(afterRenew.nextAccounts).limitEndAccounts.length, 0);
  assert.equal(partitionLimitEndAccounts(afterRenew.nextAccounts).activeAccounts.length, 2);

  // Works on non-Limit End accounts too (done -> assigned + Limit Reset badge)
  assert.equal(afterRenew.nextAccounts[1].assignment, 'assigned');
  assert.equal(afterRenew.nextAccounts[1].renewAt, null);
  assert.equal(getAccountStatus(afterRenew.nextAccounts[1], renewMomentMs), 'reset_ready');
  assert.equal(afterRenew.newAlerts.length, 2);
  assert.equal(afterRenew.newAlerts[0].reason, 'renew');

  // Clearing renew date sets renewAt to null
  const cleared = setAccountRenewDate(scheduledBoth, 'acc_limit_renew', null);
  assert.equal(cleared[0].renewAt, null);
});

test('addOneMonthIstDateStr and getDefaultRenewIstDateStr default renew dates 1 month ahead with month-end clamping', () => {
  // Dec 17, 2026 12:00 PM IST -> Jan 17, 2027
  const dec17Ms = Date.parse('2026-12-17T06:30:00.000Z');
  assert.equal(addOneMonthIstDateStr(dec17Ms), '2027-01-17');
  assert.equal(
    getDefaultRenewIstDateStr(new Date(dec17Ms).toISOString(), dec17Ms),
    '2027-01-17',
  );

  // Added 3 days earlier (Dec 14) still anchors 1 month from added date (Jan 14, 2027)
  const dec14Iso = '2026-12-14T08:00:00.000Z';
  assert.equal(getDefaultRenewIstDateStr(dec14Iso, dec17Ms), '2027-01-14');

  // Added > 1 month ago falls back to 1 month from today so date is never in the past
  const oldAddedIso = '2026-09-10T08:00:00.000Z';
  assert.equal(getDefaultRenewIstDateStr(oldAddedIso, dec17Ms), '2027-01-17');

  // Jan 31 clamps cleanly to Feb 28 (non-leap) or Feb 29 (leap)
  const jan31NonLeapMs = Date.parse('2027-01-31T06:30:00.000Z');
  assert.equal(addOneMonthIstDateStr(jan31NonLeapMs), '2027-02-28');

  const jan31LeapMs = Date.parse('2028-01-31T06:30:00.000Z');
  assert.equal(addOneMonthIstDateStr(jan31LeapMs), '2028-02-29');
});






