import type {
  AccountStatus,
  AssignmentStatus,
  EmailAccount,
  LinkColorKey,
  MasterGroup,
  MasterSummary,
  ResetAlert,
  StatusFilter,
  UserPreferences,
} from '../types/account';

export const DUE_SOON_THRESHOLD_MS = 15 * 60 * 1000;
export const RECENT_RESET_WINDOW_MS = 60 * 60 * 1000; // 1 hour badge visibility after auto-loop
export const IST_OFFSET_MS = 330 * 60 * 1000; // UTC+05:30 (Asia/Kolkata, no DST)

export type Meridiem = 'AM' | 'PM';

export interface IstInputParts {
  dateStr: string;
  hour12: number;
  minute: number;
  period: Meridiem;
}

const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

function getShiftedIstDate(ms: number): Date {
  return new Date(ms + IST_OFFSET_MS);
}

function formatUtcDateStr(shiftedDate: Date): string {
  const y = shiftedDate.getUTCFullYear();
  const m = String(shiftedDate.getUTCMonth() + 1).padStart(2, '0');
  const d = String(shiftedDate.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getIstDateStr(ms: number = Date.now()): string {
  return formatUtcDateStr(getShiftedIstDate(ms));
}

export function getIstTodayAndTomorrow(nowMs: number = Date.now()): {
  todayStr: string;
  tomorrowStr: string;
} {
  return {
    todayStr: getIstDateStr(nowMs),
    tomorrowStr: getIstDateStr(nowMs + 86_400_000),
  };
}

export function formatIstTime12h(
  msOrIso: number | string,
  includeSeconds: boolean = false,
): string {
  const ms = typeof msOrIso === 'number' ? msOrIso : Date.parse(msOrIso);
  if (Number.isNaN(ms)) {
    return '--:-- IST';
  }
  const shifted = getShiftedIstDate(ms);
  const hour24 = shifted.getUTCHours();
  const minute = String(shifted.getUTCMinutes()).padStart(2, '0');
  const second = String(shifted.getUTCSeconds()).padStart(2, '0');
  const period: Meridiem = hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = String(hour24 % 12 === 0 ? 12 : hour24 % 12).padStart(2, '0');

  if (includeSeconds) {
    return `${hour12}:${minute}:${second} ${period} IST`;
  }
  return `${hour12}:${minute} ${period} IST`;
}

export function formatFixedDailyIstClock(isoString: string): string {
  const ms = Date.parse(isoString);
  if (Number.isNaN(ms)) {
    return '--:--';
  }
  const shiftedTarget = getShiftedIstDate(ms);
  const hour24 = shiftedTarget.getUTCHours();
  const minute = String(shiftedTarget.getUTCMinutes()).padStart(2, '0');
  const period: Meridiem = hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = String(hour24 % 12 === 0 ? 12 : hour24 % 12).padStart(2, '0');
  return `${hour12}:${minute} ${period}`;
}

export function formatIstClockDateTime(
  isoString: string,
  nowMs: number = Date.now(),
): string {
  const ms = Date.parse(isoString);
  if (Number.isNaN(ms)) {
    return 'Invalid time';
  }

  const shiftedTarget = getShiftedIstDate(ms);
  const targetDateStr = formatUtcDateStr(shiftedTarget);
  const { todayStr, tomorrowStr } = getIstTodayAndTomorrow(nowMs);
  const timePart = formatIstTime12h(ms, false);

  if (targetDateStr === todayStr) {
    return `Today, ${timePart}`;
  }
  if (targetDateStr === tomorrowStr) {
    return `Tomorrow, ${timePart}`;
  }
  const month = MONTH_NAMES[shiftedTarget.getUTCMonth()];
  const day = shiftedTarget.getUTCDate();
  return `${month} ${day}, ${timePart}`;
}

export function formatIstCompactClock(
  isoString: string,
  nowMs: number = Date.now(),
): string {
  const ms = Date.parse(isoString);
  if (Number.isNaN(ms)) {
    return '--:--';
  }

  const shiftedTarget = getShiftedIstDate(ms);
  const targetDateStr = formatUtcDateStr(shiftedTarget);
  const { todayStr, tomorrowStr } = getIstTodayAndTomorrow(nowMs);
  const hour24 = shiftedTarget.getUTCHours();
  const minute = String(shiftedTarget.getUTCMinutes()).padStart(2, '0');
  const period: Meridiem = hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = String(hour24 % 12 === 0 ? 12 : hour24 % 12).padStart(2, '0');
  const timeShort = `${hour12}:${minute} ${period}`;

  if (targetDateStr === todayStr) {
    return timeShort;
  }
  if (targetDateStr === tomorrowStr) {
    return `Tmrw, ${timeShort}`;
  }
  const month = MONTH_NAMES[shiftedTarget.getUTCMonth()];
  const day = shiftedTarget.getUTCDate();
  return `${month} ${day}, ${timeShort}`;
}

export function getIstInputParts(isoString: string): IstInputParts {
  const parsed = Date.parse(isoString);
  const ms = Number.isNaN(parsed) ? Date.now() : parsed;
  const shifted = getShiftedIstDate(ms);

  const hour24 = shifted.getUTCHours();
  const period: Meridiem = hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;

  return {
    dateStr: formatUtcDateStr(shifted),
    hour12,
    minute: shifted.getUTCMinutes(),
    period,
  };
}

export function buildIsoFromIstParts(parts: IstInputParts): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(parts.dateStr.trim());
  if (!match) {
    return null;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (
    !Number.isInteger(parts.hour12) ||
    parts.hour12 < 1 ||
    parts.hour12 > 12 ||
    !Number.isInteger(parts.minute) ||
    parts.minute < 0 ||
    parts.minute > 59
  ) {
    return null;
  }

  let hour24 = parts.hour12 % 12;
  if (parts.period === 'PM') {
    hour24 += 12;
  }

  const utcMs = Date.UTC(year, month - 1, day, hour24, parts.minute, 0, 0) - IST_OFFSET_MS;
  if (Number.isNaN(utcMs)) {
    return null;
  }
  return new Date(utcMs).toISOString();
}

/**
 * Given a fixed 12-hour IST clock time (e.g. 07:00 PM), computes the next upcoming
 * occurrence of that time in IST: today if still in the future, otherwise tomorrow.
 */
export function computeNextDailyIstOccurrence(
  hour12: number,
  minute: number,
  period: Meridiem,
  nowMs: number = Date.now(),
): string {
  const { todayStr, tomorrowStr } = getIstTodayAndTomorrow(nowMs);
  const todayIso = buildIsoFromIstParts({
    dateStr: todayStr,
    hour12,
    minute,
    period,
  });
  if (todayIso && Date.parse(todayIso) > nowMs) {
    return todayIso;
  }
  const tomorrowIso = buildIsoFromIstParts({
    dateStr: tomorrowStr,
    hour12,
    minute,
    period,
  });
  return tomorrowIso ?? new Date(nowMs + 86_400_000).toISOString();
}

/**
 * Automatically rolls a reached resetAt timestamp forward to the next daily occurrence
 * at the exact same fixed 12-hour IST clock time.
 */
export function advanceToNextDailyIstReset(
  resetAtIso: string,
  nowMs: number = Date.now(),
): string {
  const parts = getIstInputParts(resetAtIso);
  return computeNextDailyIstOccurrence(parts.hour12, parts.minute, parts.period, nowMs);
}

/**
 * Converts a YYYY-MM-DD IST calendar date into an ISO timestamp at 12:00 AM IST
 * on that date so limit renewal triggers automatically as soon as that date begins.
 */
export function buildRenewIsoFromIstDate(dateStr: string): string | null {
  const trimmed = dateStr.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return null;
  }
  return buildIsoFromIstParts({
    dateStr: trimmed,
    hour12: 12,
    minute: 0,
    period: 'AM',
  });
}

/**
 * Extracts the YYYY-MM-DD IST date string from a scheduled renewAt ISO string.
 */
export function getRenewIstDateStr(renewAt?: string | null): string {
  if (!renewAt) return '';
  const ms = Date.parse(renewAt);
  if (Number.isNaN(ms)) return '';
  return getIstDateStr(ms);
}

/**
 * Computes an IST calendar date string (YYYY-MM-DD) exactly 1 calendar month ahead
 * from the given anchor timestamp (clamping month-end days like Jan 31 -> Feb 28/29).
 */
export function addOneMonthIstDateStr(
  anchorMsOrIso: number | string = Date.now(),
): string {
  const parsed =
    typeof anchorMsOrIso === 'number' ? anchorMsOrIso : Date.parse(anchorMsOrIso);
  const ms = Number.isNaN(parsed) ? Date.now() : parsed;
  const shifted = getShiftedIstDate(ms);
  const year = shifted.getUTCFullYear();
  const month = shifted.getUTCMonth();
  const day = shifted.getUTCDate();

  const totalMonths = month + 1;
  const targetYear = year + Math.floor(totalMonths / 12);
  const targetMonth = totalMonths % 12;
  const daysInTargetMonth = new Date(
    Date.UTC(targetYear, targetMonth + 1, 0),
  ).getUTCDate();
  const targetDay = Math.min(day, daysInTargetMonth);

  return `${targetYear}-${String(targetMonth + 1).padStart(2, '0')}-${String(
    targetDay,
  ).padStart(2, '0')}`;
}

/**
 * Returns the default Renew Date (YYYY-MM-DD IST) when adding/editing a renew date:
 * 1 month after the email's added date (`createdAt`), falling back to 1 month from
 * today if that date has already passed.
 */
export function getDefaultRenewIstDateStr(
  createdAtIso?: string | null,
  nowMs: number = Date.now(),
): string {
  const todayStr = getIstDateStr(nowMs);
  if (createdAtIso && !Number.isNaN(Date.parse(createdAtIso))) {
    const candidate = addOneMonthIstDateStr(createdAtIso);
    if (candidate > todayStr) {
      return candidate;
    }
  }
  return addOneMonthIstDateStr(nowMs);
}

/**
 * Formats a scheduled renewAt date into a compact human-readable label (e.g. "Dec 20", "Tomorrow").
 */
export function formatRenewDateLabel(
  renewAt: string,
  nowMs: number = Date.now(),
): string {
  const ms = Date.parse(renewAt);
  if (Number.isNaN(ms)) {
    return '';
  }
  const shiftedTarget = getShiftedIstDate(ms);
  const targetDateStr = formatUtcDateStr(shiftedTarget);
  const { todayStr, tomorrowStr } = getIstTodayAndTomorrow(nowMs);
  if (targetDateStr === todayStr) {
    return 'Today';
  }
  if (targetDateStr === tomorrowStr) {
    return 'Tomorrow';
  }
  const shiftedNow = getShiftedIstDate(nowMs);
  const month = MONTH_NAMES[shiftedTarget.getUTCMonth()];
  const day = shiftedTarget.getUTCDate();
  if (shiftedTarget.getUTCFullYear() !== shiftedNow.getUTCFullYear()) {
    return `${month} ${day}, ${shiftedTarget.getUTCFullYear()}`;
  }
  return `${month} ${day}`;
}

/**
 * Sets or clears an account's scheduled limit renewal date (YYYY-MM-DD in IST).
 */
export function setAccountRenewDate(
  accounts: EmailAccount[],
  accountId: string,
  renewDateStr: string | null,
): EmailAccount[] {
  const nextRenewIso = renewDateStr ? buildRenewIsoFromIstDate(renewDateStr) : null;
  if (renewDateStr && !nextRenewIso) {
    return accounts;
  }
  return accounts.map((acc) =>
    acc.id === accountId ? { ...acc, renewAt: nextRenewIso } : acc,
  );
}

export function getAccountStatus(account: EmailAccount, nowMs: number): AccountStatus {
  const resetMs = Date.parse(account.resetAt);
  if (!Number.isNaN(resetMs) && resetMs - nowMs <= 0) {
    return 'reset_ready';
  }
  if (account.lastResetAt) {
    const lastMs = Date.parse(account.lastResetAt);
    if (!Number.isNaN(lastMs) && nowMs >= lastMs && nowMs - lastMs <= RECENT_RESET_WINDOW_MS) {
      return 'reset_ready';
    }
  }
  if (Number.isNaN(resetMs)) {
    return 'waiting';
  }
  const diff = resetMs - nowMs;
  if (diff <= DUE_SOON_THRESHOLD_MS) {
    return 'due_soon';
  }
  return 'waiting';
}

export function formatCountdown(resetAtIso: string, nowMs: number): string {
  const resetMs = Date.parse(resetAtIso);
  if (Number.isNaN(resetMs)) {
    return '--:--:--';
  }
  const diffMs = Math.max(0, resetMs - nowMs);
  if (diffMs === 0) {
    return '00:00:00';
  }

  const totalSeconds = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const pad = (n: number) => String(n).padStart(2, '0');

  if (days > 0) {
    return `${days}d ${pad(hours)}h ${pad(minutes)}m`;
  }
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
}

export function computeResetTimestampFromOffset(
  hours: number,
  minutes: number,
  nowMs: number = Date.now(),
): string {
  const offsetMs = Math.max(0, (hours * 60 + minutes) * 60 * 1000);
  return new Date(nowMs + offsetMs).toISOString();
}

export function detectNewlyTriggeredResets(
  accounts: EmailAccount[],
  nowMs: number,
): EmailAccount[] {
  return accounts.filter((account) => {
    const resetMs = Date.parse(account.resetAt);
    if (Number.isNaN(resetMs)) {
      return false;
    }
    return nowMs >= resetMs && !account.notifiedAt;
  });
}

export function isRenewDue(account: EmailAccount, nowMs: number): boolean {
  if (!account.renewAt) return false;
  const renewMs = Date.parse(account.renewAt);
  if (Number.isNaN(renewMs)) return false;
  return nowMs >= renewMs;
}

export function processDueResets(
  accounts: EmailAccount[],
  mastersById: Record<string, MasterGroup>,
  nowMs: number,
): {
  nextAccounts: EmailAccount[];
  newAlerts: ResetAlert[];
  didChange: boolean;
} {
  const triggeredIso = new Date(nowMs).toISOString();
  const newAlerts: ResetAlert[] = [];
  let didChange = false;

  const nextAccounts = accounts.map((acc) => {
    const renewDue = isRenewDue(acc, nowMs);
    const resetMs = Date.parse(acc.resetAt);
    const dailyResetDue =
      !Number.isNaN(resetMs) && nowMs >= resetMs && !acc.notifiedAt;

    if (!renewDue && !dailyResetDue) {
      return acc;
    }

    didChange = true;
    const alertsOn = acc.alertEnabled !== false;
    const nextResetAt =
      !Number.isNaN(resetMs) && nowMs >= resetMs
        ? advanceToNextDailyIstReset(acc.resetAt, nowMs)
        : acc.resetAt;

    if (renewDue) {
      // Scheduled Renew date arrived: clear Limit End (or Done) back to Assigned so the
      // account automatically returns to the active list and Project Time Reset!
      const restoredAssignment: AssignmentStatus =
        acc.assignment === 'limit_end' || acc.assignment === 'done'
          ? 'assigned'
          : (acc.assignment ?? 'assigned');

      if (alertsOn) {
        newAlerts.push({
          id: generateId('alert'),
          accountId: acc.id,
          masterName: mastersById[acc.masterId]?.name ?? 'Unassigned',
          taskName: acc.taskName,
          email: acc.email,
          triggeredAt: triggeredIso,
          read: false,
          reason: 'renew',
        });
      }

      return {
        ...acc,
        assignment: restoredAssignment,
        renewAt: null,
        lastResetAt: alertsOn ? triggeredIso : null,
        resetAt: nextResetAt,
        notifiedAt: null,
      };
    }

    // Daily IST reset arrived. If this account is in Limit End with a future Renew date,
    // roll the daily timer quietly without showing a premature Limit Reset alert.
    const hasFutureRenew =
      acc.assignment === 'limit_end' &&
      Boolean(acc.renewAt) &&
      !Number.isNaN(Date.parse(acc.renewAt!)) &&
      Date.parse(acc.renewAt!) > nowMs;

    if (hasFutureRenew) {
      return {
        ...acc,
        resetAt: nextResetAt,
        notifiedAt: null,
      };
    }

    if (alertsOn) {
      newAlerts.push({
        id: generateId('alert'),
        accountId: acc.id,
        masterName: mastersById[acc.masterId]?.name ?? 'Unassigned',
        taskName: acc.taskName,
        email: acc.email,
        triggeredAt: triggeredIso,
        read: false,
        reason: 'daily',
      });
    }

    return {
      ...acc,
      lastResetAt: alertsOn ? triggeredIso : null,
      resetAt: nextResetAt,
      notifiedAt: null,
    };
  });

  if (!didChange) {
    return { nextAccounts: accounts, newAlerts: [], didChange: false };
  }

  return {
    nextAccounts,
    newAlerts,
    didChange: true,
  };
}

export function dismissResetReady(
  accounts: EmailAccount[],
  accountId: string,
  nowMs: number = Date.now(),
): EmailAccount[] {
  const ackIso = new Date(nowMs).toISOString();
  return accounts.map((acc) => {
    if (acc.id !== accountId) {
      return acc;
    }
    const resetMs = Date.parse(acc.resetAt);
    const nextResetAt =
      !Number.isNaN(resetMs) && resetMs <= nowMs
        ? advanceToNextDailyIstReset(acc.resetAt, nowMs)
        : acc.resetAt;
    return {
      ...acc,
      resetAt: nextResetAt,
      lastResetAt: null,
      notifiedAt: null,
      acknowledgedAt: ackIso,
    };
  });
}

export function dismissAllResetReady(
  accounts: EmailAccount[],
  nowMs: number = Date.now(),
): EmailAccount[] {
  const ackIso = new Date(nowMs).toISOString();
  let changed = false;
  const next = accounts.map((acc) => {
    if (getAccountStatus(acc, nowMs) !== 'reset_ready') {
      return acc;
    }
    changed = true;
    const resetMs = Date.parse(acc.resetAt);
    const nextResetAt =
      !Number.isNaN(resetMs) && resetMs <= nowMs
        ? advanceToNextDailyIstReset(acc.resetAt, nowMs)
        : acc.resetAt;
    return {
      ...acc,
      resetAt: nextResetAt,
      lastResetAt: null,
      notifiedAt: null,
      acknowledgedAt: ackIso,
    };
  });
  return changed ? next : accounts;
}

export function reorderMasters(
  masters: MasterGroup[],
  sourceId: string,
  targetId: string,
): MasterGroup[] {
  if (sourceId === targetId) return masters;
  const fromIndex = masters.findIndex((m) => m.id === sourceId);
  const toIndex = masters.findIndex((m) => m.id === targetId);
  if (fromIndex === -1 || toIndex === -1) return masters;

  const next = [...masters];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

export function moveMasterStep(
  masters: MasterGroup[],
  masterId: string,
  direction: 'up' | 'down',
): MasterGroup[] {
  const index = masters.findIndex((m) => m.id === masterId);
  if (index === -1) return masters;
  const targetIndex = direction === 'up' ? index - 1 : index + 1;
  if (targetIndex < 0 || targetIndex >= masters.length) return masters;

  const next = [...masters];
  const [moved] = next.splice(index, 1);
  next.splice(targetIndex, 0, moved);
  return next;
}

export function reorderAccountInMaster(
  accounts: EmailAccount[],
  sourceId: string,
  targetId: string,
): EmailAccount[] {
  if (sourceId === targetId) return accounts;
  const fromIndex = accounts.findIndex((a) => a.id === sourceId);
  const toIndex = accounts.findIndex((a) => a.id === targetId);
  if (fromIndex === -1 || toIndex === -1) return accounts;

  const source = accounts[fromIndex];
  const target = accounts[toIndex];
  if (source.masterId !== target.masterId) {
    return accounts;
  }

  const next = [...accounts];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

export function moveAccountStepInMaster(
  accounts: EmailAccount[],
  accountId: string,
  direction: 'up' | 'down',
): EmailAccount[] {
  const current = accounts.find((a) => a.id === accountId);
  if (!current) return accounts;

  const isRed = Boolean(current.markedRed);
  const siblingIndices: number[] = [];
  accounts.forEach((acc, idx) => {
    if (acc.masterId === current.masterId && Boolean(acc.markedRed) === isRed) {
      siblingIndices.push(idx);
    }
  });

  const currentGlobalIndex = accounts.findIndex((a) => a.id === accountId);
  const posInGroup = siblingIndices.indexOf(currentGlobalIndex);
  if (posInGroup === -1) return accounts;

  const neighborPos = direction === 'up' ? posInGroup - 1 : posInGroup + 1;
  if (neighborPos < 0 || neighborPos >= siblingIndices.length) return accounts;

  const neighborGlobalIndex = siblingIndices[neighborPos];
  const next = [...accounts];
  const temp = next[currentGlobalIndex];
  next[currentGlobalIndex] = next[neighborGlobalIndex];
  next[neighborGlobalIndex] = temp;
  return next;
}

export function toggleAccountMarkedRed(
  accounts: EmailAccount[],
  accountId: string,
): EmailAccount[] {
  return accounts.map((acc) =>
    acc.id === accountId ? { ...acc, markedRed: !acc.markedRed } : acc,
  );
}

export function toggleAccountAlertEnabled(
  accounts: EmailAccount[],
  accountId: string,
): EmailAccount[] {
  return accounts.map((acc) =>
    acc.id === accountId
      ? { ...acc, alertEnabled: acc.alertEnabled === false }
      : acc,
  );
}

/**
 * Separates Email Vault accounts into active accounts (shown under their Master cards)
 * and 'limit_end' accounts (grouped together into one collapsible Limit End section).
 */
export function partitionLimitEndAccounts(accounts: EmailAccount[]): {
  activeAccounts: EmailAccount[];
  limitEndAccounts: EmailAccount[];
} {
  const activeAccounts: EmailAccount[] = [];
  const limitEndAccounts: EmailAccount[] = [];
  for (const acc of accounts) {
    if (acc.assignment === 'limit_end') {
      limitEndAccounts.push(acc);
    } else {
      activeAccounts.push(acc);
    }
  }
  return { activeAccounts, limitEndAccounts };
}

export const LINK_COLOR_KEYS: LinkColorKey[] = [
  'cyan',
  'violet',
  'amber',
  'teal',
  'fuchsia',
  'blue',
];

export function pickNextLinkColor(
  accounts: EmailAccount[],
  masterId: string,
): LinkColorKey {
  const usedColors = new Set<LinkColorKey>();
  for (const acc of accounts) {
    if (acc.masterId === masterId && acc.linkGroupId && acc.linkColor) {
      usedColors.add(acc.linkColor);
    }
  }
  const unused = LINK_COLOR_KEYS.find((color) => !usedColors.has(color));
  if (unused) {
    return unused;
  }
  return LINK_COLOR_KEYS[usedColors.size % LINK_COLOR_KEYS.length];
}

export function linkAccountsInMaster(
  accounts: EmailAccount[],
  sourceId: string,
  targetId: string,
): EmailAccount[] {
  if (sourceId === targetId) return accounts;
  const source = accounts.find((a) => a.id === sourceId);
  const target = accounts.find((a) => a.id === targetId);
  if (!source || !target || source.masterId !== target.masterId) {
    return accounts;
  }

  const groupId =
    source.linkGroupId || target.linkGroupId || generateId('link');
  const color: LinkColorKey =
    (source.linkGroupId ? source.linkColor : null) ||
    (target.linkGroupId ? target.linkColor : null) ||
    pickNextLinkColor(accounts, source.masterId);

  const updated = accounts.map((acc) =>
    acc.id === sourceId || acc.id === targetId
      ? { ...acc, linkGroupId: groupId, linkColor: color }
      : acc,
  );

  // Place target directly after source so the linked pair sits together cleanly
  const sourceIdx = updated.findIndex((a) => a.id === sourceId);
  const targetIdx = updated.findIndex((a) => a.id === targetId);
  if (sourceIdx !== -1 && targetIdx !== -1 && sourceIdx !== targetIdx) {
    const [movedTarget] = updated.splice(targetIdx, 1);
    const adjustedSourceIdx = updated.findIndex((a) => a.id === sourceId);
    updated.splice(adjustedSourceIdx + 1, 0, movedTarget);
  }

  return updated;
}

export function unlinkAccount(
  accounts: EmailAccount[],
  accountId: string,
): EmailAccount[] {
  const target = accounts.find((a) => a.id === accountId);
  if (!target || !target.linkGroupId) {
    return accounts;
  }

  const groupId = target.linkGroupId;
  const remainingInGroup = accounts.filter(
    (a) => a.id !== accountId && a.linkGroupId === groupId,
  );
  const clearWholeGroup = remainingInGroup.length <= 1;

  return accounts.map((acc) => {
    if (acc.id === accountId) {
      return { ...acc, linkGroupId: null, linkColor: null };
    }
    if (clearWholeGroup && acc.linkGroupId === groupId) {
      return { ...acc, linkGroupId: null, linkColor: null };
    }
    return acc;
  });
}

export function cycleLinkGroupColor(
  accounts: EmailAccount[],
  linkGroupId: string,
): EmailAccount[] {
  const firstInGroup = accounts.find((a) => a.linkGroupId === linkGroupId);
  if (!firstInGroup) return accounts;
  const currentIdx = firstInGroup.linkColor
    ? LINK_COLOR_KEYS.indexOf(firstInGroup.linkColor)
    : -1;
  const nextColor = LINK_COLOR_KEYS[(currentIdx + 1) % LINK_COLOR_KEYS.length];

  return accounts.map((acc) =>
    acc.linkGroupId === linkGroupId ? { ...acc, linkColor: nextColor } : acc,
  );
}

export function getMasterSummaries(
  masters: MasterGroup[],
  accounts: EmailAccount[],
  nowMs: number,
): MasterSummary[] {
  return masters.map((master) => {
    const groupAccounts = accounts.filter((a) => a.masterId === master.id);
    let readyCount = 0;
    let waitingCount = 0;
    for (const acc of groupAccounts) {
      if (getAccountStatus(acc, nowMs) === 'reset_ready') {
        readyCount += 1;
      } else {
        waitingCount += 1;
      }
    }
    return {
      master,
      totalCount: groupAccounts.length,
      readyCount,
      waitingCount,
    };
  });
}

export interface FilterCriteria {
  masterId: string | 'all';
  statusFilter: StatusFilter;
  searchQuery: string;
}

export function filterAccounts(
  accounts: EmailAccount[],
  mastersById: Record<string, MasterGroup>,
  criteria: FilterCriteria,
  nowMs: number,
): EmailAccount[] {
  const query = criteria.searchQuery.trim().toLowerCase();

  return accounts
    .filter((account) => {
      if (criteria.masterId !== 'all' && account.masterId !== criteria.masterId) {
        return false;
      }

      const status = getAccountStatus(account, nowMs);
      if (criteria.statusFilter === 'reset_ready' && status !== 'reset_ready') {
        return false;
      }
      if (criteria.statusFilter === 'waiting' && status === 'reset_ready') {
        return false;
      }

      if (query) {
        const masterName = (mastersById[account.masterId]?.name ?? '').toLowerCase();
        const matchesTask = account.taskName.toLowerCase().includes(query);
        const matchesEmail = account.email.toLowerCase().includes(query);
        const matchesMaster = masterName.includes(query);
        if (!matchesTask && !matchesEmail && !matchesMaster) {
          return false;
        }
      }

      return true;
    })
    .sort((a, b) => {
      // Keep red-marked items automatically at the bottom while preserving manual drag order
      const aRed = Boolean(a.markedRed);
      const bRed = Boolean(b.markedRed);
      if (aRed !== bRed) {
        return aRed ? 1 : -1;
      }
      return 0;
    });
}

export function generateId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export function createDefaultSeedData(nowMs: number = Date.now()): {
  masters: MasterGroup[];
  accounts: EmailAccount[];
} {
  const createdAt = new Date(nowMs).toISOString();
  const masterWorkspace: MasterGroup = {
    id: 'master_ai_pool',
    name: 'AI Workspace',
    createdAt,
  };
  const masterClient: MasterGroup = {
    id: 'master_client_ops',
    name: 'Client Outreach',
    createdAt,
  };

  const accounts: EmailAccount[] = [
    {
      id: 'acc_seed_1',
      masterId: masterWorkspace.id,
      email: 'research.lead@studio-ops.io',
      taskName: 'Deep Research Prompts',
      assignment: 'assigned',
      markedRed: false,
      alertEnabled: true,
      lastResetAt: new Date(nowMs - 17 * 60 * 1000).toISOString(),
      resetAt: new Date(nowMs + 86_400_000 - 17 * 60 * 1000).toISOString(),
      notifiedAt: null,
      acknowledgedAt: null,
      createdAt,
    },
    {
      id: 'acc_seed_2',
      masterId: masterWorkspace.id,
      email: 'dev.backup02@studio-ops.io',
      taskName: 'Code Review Batch',
      assignment: 'assigned',
      markedRed: false,
      alertEnabled: true,
      lastResetAt: new Date(nowMs - 3 * 60 * 1000).toISOString(),
      resetAt: new Date(nowMs + 86_400_000 - 3 * 60 * 1000).toISOString(),
      notifiedAt: null,
      acknowledgedAt: null,
      createdAt,
    },
    {
      id: 'acc_seed_3',
      masterId: masterWorkspace.id,
      email: 'runner.batch@studio-ops.io',
      taskName: 'Image Asset Generation',
      assignment: 'assigned',
      markedRed: false,
      alertEnabled: true,
      lastResetAt: null,
      resetAt: new Date(nowMs + 2 * 3600 * 1000 + 20 * 60 * 1000 + 38 * 1000).toISOString(),
      notifiedAt: null,
      acknowledgedAt: null,
      createdAt,
    },
    {
      id: 'acc_seed_4',
      masterId: masterWorkspace.id,
      email: 'batch.sync@studio-ops.io',
      taskName: 'Dataset Queue Indexing',
      assignment: 'none',
      markedRed: false,
      alertEnabled: true,
      lastResetAt: null,
      resetAt: new Date(nowMs + 2 * 3600 * 1000 + 54 * 60 * 1000 + 29 * 1000).toISOString(),
      notifiedAt: null,
      acknowledgedAt: null,
      createdAt,
    },
    {
      id: 'acc_seed_5',
      masterId: masterClient.id,
      email: 'outreach@northstar-mail.com',
      taskName: 'Cold Sequence Follow-up',
      assignment: 'assigned',
      markedRed: false,
      alertEnabled: true,
      lastResetAt: null,
      resetAt: new Date(nowMs + 4 * 3600 * 1000 + 38 * 1000).toISOString(),
      notifiedAt: null,
      acknowledgedAt: null,
      createdAt,
    },
    {
      id: 'acc_seed_6',
      masterId: masterClient.id,
      email: 'desk@northstar-mail.com',
      taskName: 'Support Ticket Sync',
      assignment: 'done',
      markedRed: false,
      alertEnabled: true,
      lastResetAt: null,
      resetAt: new Date(nowMs + 17 * 3600 * 1000 + 45 * 60 * 1000 + 38 * 1000).toISOString(),
      notifiedAt: null,
      acknowledgedAt: null,
      createdAt,
    },
  ];

  return {
    masters: [masterWorkspace, masterClient],
    accounts,
  };
}

export interface WorkspaceBackupPayload {
  app: string;
  version: number;
  exportedAt: string;
  masters: MasterGroup[];
  accounts: EmailAccount[];
  alerts: ResetAlert[];
  prefs: UserPreferences;
}

export type ParseBackupResult =
  | {
      ok: true;
      data: {
        masters: MasterGroup[];
        accounts: EmailAccount[];
        alerts: ResetAlert[];
        prefs: UserPreferences;
      };
    }
  | {
      ok: false;
      error: string;
    };

export function serializeWorkspaceBackup(
  state: {
    masters: MasterGroup[];
    accounts: EmailAccount[];
    alerts: ResetAlert[];
    prefs: UserPreferences;
  },
  nowMs: number = Date.now(),
): string {
  const payload: WorkspaceBackupPayload = {
    app: 'Daily Workspace',
    version: 1,
    exportedAt: new Date(nowMs).toISOString(),
    masters: state.masters,
    accounts: state.accounts,
    alerts: state.alerts,
    prefs: state.prefs,
  };
  return JSON.stringify(payload, null, 2);
}

const VALID_ASSIGNMENTS = new Set<AssignmentStatus>([
  'assigned',
  'none',
  'done',
  'limit_end',
]);

const VALID_LINK_COLORS = new Set<LinkColorKey>(LINK_COLOR_KEYS);

export function parseWorkspaceBackup(
  rawJson: string,
  nowMs: number = Date.now(),
): ParseBackupResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: 'Invalid JSON file format.' };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: 'Backup file must contain a JSON object.' };
  }

  const record = parsed as Record<string, unknown>;
  if (!Array.isArray(record.masters) || !Array.isArray(record.accounts)) {
    return {
      ok: false,
      error: 'Backup file is missing required masters or accounts lists.',
    };
  }

  const fallbackCreatedIso = new Date(nowMs).toISOString();
  const masters: MasterGroup[] = [];
  const masterIds = new Set<string>();

  for (const item of record.masters) {
    if (!item || typeof item !== 'object') {
      return { ok: false, error: 'Invalid Master entry in backup.' };
    }
    const m = item as Record<string, unknown>;
    const id = typeof m.id === 'string' ? m.id.trim() : '';
    const name = typeof m.name === 'string' ? m.name.trim() : '';
    if (!id || !name) {
      return { ok: false, error: 'Each Master must have a valid id and name.' };
    }
    if (!masterIds.has(id)) {
      masterIds.add(id);
      masters.push({
        id,
        name,
        createdAt:
          typeof m.createdAt === 'string' && !Number.isNaN(Date.parse(m.createdAt))
            ? m.createdAt
            : fallbackCreatedIso,
      });
    }
  }

  const accounts: EmailAccount[] = [];
  for (const item of record.accounts) {
    if (!item || typeof item !== 'object') {
      return { ok: false, error: 'Invalid email account entry in backup.' };
    }
    const a = item as Record<string, unknown>;
    const id = typeof a.id === 'string' && a.id.trim() ? a.id.trim() : generateId('acc');
    const masterId = typeof a.masterId === 'string' ? a.masterId.trim() : '';
    const email = typeof a.email === 'string' ? a.email.trim() : '';
    const taskName = typeof a.taskName === 'string' ? a.taskName.trim() : '';
    const rawResetAt = typeof a.resetAt === 'string' ? a.resetAt.trim() : '';

    if (!masterId || !email || !taskName || !rawResetAt || Number.isNaN(Date.parse(rawResetAt))) {
      return {
        ok: false,
        error: 'Each email account must have a valid masterId, email, taskName, and resetAt.',
      };
    }

    if (!masterIds.has(masterId)) {
      masterIds.add(masterId);
      masters.push({
        id: masterId,
        name: 'Imported Workspace',
        createdAt: fallbackCreatedIso,
      });
    }

    const assignment: AssignmentStatus =
      typeof a.assignment === 'string' && VALID_ASSIGNMENTS.has(a.assignment as AssignmentStatus)
        ? (a.assignment as AssignmentStatus)
        : 'assigned';

    const parsedResetMs = Date.parse(rawResetAt);
    const nextResetAt =
      parsedResetMs <= nowMs ? advanceToNextDailyIstReset(rawResetAt, nowMs) : rawResetAt;

    const linkGroupId =
      typeof a.linkGroupId === 'string' && a.linkGroupId.trim()
        ? a.linkGroupId.trim()
        : null;
    const linkColor =
      linkGroupId &&
      typeof a.linkColor === 'string' &&
      VALID_LINK_COLORS.has(a.linkColor as LinkColorKey)
        ? (a.linkColor as LinkColorKey)
        : linkGroupId
          ? 'cyan'
          : null;

    accounts.push({
      id,
      masterId,
      email,
      taskName,
      assignment,
      markedRed: Boolean(a.markedRed),
      alertEnabled: typeof a.alertEnabled === 'boolean' ? a.alertEnabled : true,
      linkGroupId,
      linkColor,
      resetAt: nextResetAt,
      renewAt:
        typeof a.renewAt === 'string' && !Number.isNaN(Date.parse(a.renewAt))
          ? a.renewAt
          : null,
      lastResetAt:
        typeof a.lastResetAt === 'string' && !Number.isNaN(Date.parse(a.lastResetAt))
          ? a.lastResetAt
          : null,
      notifiedAt: null,
      acknowledgedAt:
        typeof a.acknowledgedAt === 'string' && !Number.isNaN(Date.parse(a.acknowledgedAt))
          ? a.acknowledgedAt
          : null,
      createdAt:
        typeof a.createdAt === 'string' && !Number.isNaN(Date.parse(a.createdAt))
          ? a.createdAt
          : fallbackCreatedIso,
    });
  }

  const alerts: ResetAlert[] = [];
  if (Array.isArray(record.alerts)) {
    for (const item of record.alerts) {
      if (item && typeof item === 'object') {
        const al = item as Record<string, unknown>;
        if (
          typeof al.id === 'string' &&
          typeof al.accountId === 'string' &&
          typeof al.email === 'string' &&
          typeof al.triggeredAt === 'string'
        ) {
          alerts.push({
            id: al.id,
            accountId: al.accountId,
            masterName: typeof al.masterName === 'string' ? al.masterName : 'Workspace',
            taskName: typeof al.taskName === 'string' ? al.taskName : '',
            email: al.email,
            triggeredAt: al.triggeredAt,
            read: Boolean(al.read),
            reason: al.reason === 'renew' || al.reason === 'daily' ? al.reason : undefined,
          });
        }
      }
    }
  }

  const rawPrefs =
    record.prefs && typeof record.prefs === 'object'
      ? (record.prefs as Record<string, unknown>)
      : {};
  const prefs: UserPreferences = {
    soundEnabled: typeof rawPrefs.soundEnabled === 'boolean' ? rawPrefs.soundEnabled : true,
    desktopAlertsEnabled:
      typeof rawPrefs.desktopAlertsEnabled === 'boolean' ? rawPrefs.desktopAlertsEnabled : false,
  };

  return {
    ok: true,
    data: {
      masters,
      accounts,
      alerts: alerts.slice(0, 50),
      prefs,
    },
  };
}


