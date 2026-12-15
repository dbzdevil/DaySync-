import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Bell,
  BellRing,
  CalendarCheck,
  CalendarPlus,
  Check,
  CheckCheck,
  KeyRound,
  Settings,
  Trash2,
} from 'lucide-react';
import type { EmailAccount, MasterGroup, ResetAlert } from '../types/account';
import { formatFixedDailyIstClock, formatIstClockDateTime, getAccountStatus } from '../utils/resetLogic';

interface ResetAlertsPopoverProps {
  accounts: EmailAccount[];
  mastersById: Record<string, MasterGroup>;
  resetAlerts: ResetAlert[];
  liveAlertsCount: number;
  nowMs: number;
  linkedTaskEmails: Set<string>;
  variant?: 'header' | 'icon';
  externalOpen?: boolean;
  onExternalOpenChange?: (open: boolean) => void;
  onMarkAll: () => void;
  onMarkSingleAlertRead: (alertId: string) => void;
  onClearResetAlertsLog: () => void;
  onDismissSingleResetReady: (accountId: string) => void;
  onJumpToVaultEmail: (email: string) => void;
  onSendToTasks: (account: EmailAccount, masterName: string) => void;
  onFocusLinkedTaskByEmail: (email: string) => void;
  onOpenVault: () => void;
  onOpenAlertSettings: () => void;
}

export const ResetAlertsPopover: React.FC<ResetAlertsPopoverProps> = ({
  accounts,
  mastersById,
  resetAlerts,
  liveAlertsCount,
  nowMs,
  linkedTaskEmails,
  variant = 'header',
  externalOpen,
  onExternalOpenChange,
  onMarkAll,
  onMarkSingleAlertRead,
  onClearResetAlertsLog,
  onDismissSingleResetReady,
  onJumpToVaultEmail,
  onSendToTasks,
  onFocusLinkedTaskByEmail,
  onOpenVault,
  onOpenAlertSettings,
}) => {
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = typeof externalOpen === 'boolean';
  const open = isControlled ? externalOpen : internalOpen;

  const setOpen = (next: boolean) => {
    if (isControlled) {
      onExternalOpenChange?.(next);
    } else {
      setInternalOpen(next);
    }
  };

  const containerRef = useRef<HTMLDivElement | null>(null);

  const readyAccounts = useMemo(
    () => accounts.filter((acc) => getAccountStatus(acc, nowMs) === 'reset_ready'),
    [accounts, nowMs]
  );

  const unreadAlerts = useMemo(() => resetAlerts.filter((a) => !a.read), [resetAlerts]);

  // Unique count of actionable items (ready accounts union unread alerts) + live push toasts
  const activeCount = useMemo(() => {
    const keys = new Set<string>();
    for (const acc of readyAccounts) {
      keys.add(`acc:${acc.id}`);
    }
    for (const alert of unreadAlerts) {
      keys.add(alert.accountId ? `acc:${alert.accountId}` : `alert:${alert.id}`);
    }
    return keys.size + (keys.size === 0 ? liveAlertsCount : 0);
  }, [readyAccounts, unreadAlerts, liveAlertsCount]);

  const hasActionable =
    readyAccounts.length > 0 || unreadAlerts.length > 0 || liveAlertsCount > 0;

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      {variant === 'icon' ? (
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-haspopup="dialog"
          aria-label={
            activeCount > 0
              ? `Open reset alerts and notifications (${activeCount} active)`
              : 'Open reset alerts and notifications'
          }
          className={`relative w-9 h-9 inline-flex items-center justify-center rounded-xl active:scale-95 transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7279FF] ${
            activeCount > 0
              ? 'apple-btn-glass border-emerald-400/35 text-emerald-200'
              : 'apple-btn-glass text-slate-200'
          }`}
        >
          {activeCount > 0 ? (
            <BellRing className="w-4 h-4 text-emerald-300" aria-hidden="true" />
          ) : (
            <Bell className="w-4 h-4" aria-hidden="true" />
          )}
          {activeCount > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-emerald-400 text-[#08090E] font-mono text-[10px] font-bold flex items-center justify-center tabular-nums shadow-[0_2px_8px_rgba(52,211,153,0.45)]">
              {activeCount}
            </span>
          )}
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-haspopup="dialog"
          aria-label={
            activeCount > 0
              ? `Reset alerts and notifications (${activeCount} active)`
              : 'Reset alerts and notifications'
          }
          className={`relative inline-flex items-center gap-2 px-3.5 py-2.5 text-sm font-medium rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7279FF] ${
            activeCount > 0
              ? 'apple-btn-glass border-emerald-400/35 text-emerald-100 hover:border-emerald-400/55'
              : 'apple-btn-glass text-slate-200 hover:text-white'
          }`}
        >
          {activeCount > 0 ? (
            <BellRing className="w-4 h-4 text-emerald-300 shrink-0" aria-hidden="true" />
          ) : (
            <Bell className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
          )}
          <span>Alerts</span>
          {activeCount > 0 && (
            <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-md bg-emerald-500/20 border border-emerald-400/40 font-mono text-[11px] font-bold text-emerald-200 tabular-nums">
              {activeCount}
            </span>
          )}
        </button>
      )}

      {open && (
        <div
          role="dialog"
          aria-label="Reset alerts and notifications"
          className="fixed sm:absolute right-4 sm:right-0 top-[68px] sm:top-full sm:mt-2.5 z-50 w-[calc(100vw-2rem)] sm:w-[396px] max-w-[420px] apple-glass-popover rounded-2xl overflow-hidden"
        >
          {/* Popover Header with 1-click Mark All */}
          <div className="flex items-center justify-between gap-2 px-4 py-3.5 border-b border-white/[0.08]">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="font-display text-sm font-bold text-white">Notifications</h2>
                {activeCount > 0 && (
                  <span className="font-mono text-[11px] font-semibold text-emerald-300 tabular-nums">
                    {activeCount} active
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Project Time Reset alerts &amp; live notifications
              </p>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={onMarkAll}
                disabled={!hasActionable}
                title="Mark all notifications read & acknowledge all ready resets"
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  hasActionable
                    ? 'bg-emerald-500/18 hover:bg-emerald-500/28 border border-emerald-400/35 text-emerald-200 cursor-pointer'
                    : 'bg-white/[0.04] border border-white/[0.07] text-slate-500 cursor-not-allowed'
                }`}
              >
                <CheckCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Mark all</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onOpenAlertSettings();
                }}
                aria-label="Open alert settings"
                title="Alert settings"
                className="p-1.5 text-slate-400 hover:text-white hover:bg-white/[0.07] rounded-lg transition-colors cursor-pointer"
              >
                <Settings className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Scrollable Unified Notification Feed */}
          <div className="max-h-[380px] overflow-y-auto divide-y divide-white/[0.06]">
            {/* Section 1: Currently Ready Limit Resets */}
            {readyAccounts.length > 0 && (
              <div>
                <div className="px-4 py-2 bg-emerald-500/[0.06] flex items-center justify-between">
                  <span className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-emerald-300">
                    Limit Reset Ready ({readyAccounts.length})
                  </span>
                  <span className="text-[10.5px] text-slate-400">Ready to use now</span>
                </div>

                <ul className="divide-y divide-white/[0.05]">
                  {readyAccounts.map((acc) => {
                    const masterName = mastersById[acc.masterId]?.name ?? 'Email Vault';
                    const isLinked = linkedTaskEmails.has(acc.email.trim().toLowerCase());
                    const dailyClock = formatFixedDailyIstClock(acc.resetAt);

                    return (
                      <li
                        key={acc.id}
                        className="px-4 py-3 flex items-center justify-between gap-2.5 hover:bg-white/[0.03] transition-colors"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            onJumpToVaultEmail(acc.email);
                            setOpen(false);
                          }}
                          className="min-w-0 flex-1 text-left group cursor-pointer"
                        >
                          <p className="text-[13px] font-semibold text-white group-hover:text-[#C8CEFF] truncate">
                            {acc.taskName}
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-400 truncate">
                            <span className="text-emerald-300/90 font-medium">{masterName}</span>
                            <span className="mx-1 text-slate-600">·</span>
                            <span className="font-mono">{acc.email}</span>
                          </p>
                          <p className="mt-0.5 text-[10.5px] font-mono tabular-nums text-slate-500">
                            Daily {dailyClock} IST
                          </p>
                        </button>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {isLinked ? (
                            <button
                              type="button"
                              onClick={() => {
                                onFocusLinkedTaskByEmail(acc.email);
                                setOpen(false);
                              }}
                              title="View linked task in Today"
                              className="inline-flex items-center gap-1 h-7 px-2 rounded-lg bg-emerald-500/14 hover:bg-emerald-500/24 border border-emerald-400/30 text-[11px] font-medium text-emerald-200 transition-colors cursor-pointer whitespace-nowrap"
                            >
                              <CalendarCheck className="w-3 h-3" aria-hidden="true" />
                              <span>Synced</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onSendToTasks(acc, masterName)}
                              title="Load into Quick add"
                              className="inline-flex items-center gap-1 h-7 px-2 rounded-lg bg-indigo-500/16 hover:bg-indigo-500/28 border border-indigo-400/30 text-[11px] font-medium text-indigo-200 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                            >
                              <CalendarPlus className="w-3 h-3" aria-hidden="true" />
                              <span>To Tasks</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => onDismissSingleResetReady(acc.id)}
                            aria-label={`Acknowledge reset ready for ${acc.email}`}
                            title="Acknowledge & dismiss"
                            className="h-7 w-7 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-emerald-300 hover:bg-emerald-500/15 border border-transparent hover:border-emerald-400/30 transition-colors cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            {/* Section 2: Recent Reset Alert Log */}
            <div>
              <div className="px-4 py-2 bg-white/[0.02] flex items-center justify-between">
                <span className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-slate-400">
                  Recent Reset Log ({resetAlerts.length})
                </span>
                {resetAlerts.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearResetAlertsLog}
                    className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-rose-300 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" aria-hidden="true" />
                    <span>Clear log</span>
                  </button>
                )}
              </div>

              {resetAlerts.length === 0 ? (
                <div className="px-5 py-8 text-center">
                  <p className="text-xs font-medium text-slate-300">
                    {readyAccounts.length > 0
                      ? 'No additional alert history yet'
                      : 'All caught up'}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500 leading-relaxed">
                    Every Project Time Reset alert appears here automatically when its IST timer
                    completes.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-white/[0.05]">
                  {resetAlerts.map((alert) => (
                    <li
                      key={alert.id}
                      className={`px-4 py-3 transition-colors ${
                        alert.read
                          ? 'hover:bg-white/[0.025]'
                          : 'bg-emerald-500/[0.06] hover:bg-emerald-500/[0.1]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          if (!alert.read) {
                            onMarkSingleAlertRead(alert.id);
                          }
                          onJumpToVaultEmail(alert.email);
                          setOpen(false);
                        }}
                        className="block w-full text-left cursor-pointer group"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-300">
                            {!alert.read && (
                              <span
                                className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0"
                                aria-hidden="true"
                              />
                            )}
                            <KeyRound className="w-3 h-3 shrink-0" aria-hidden="true" />
                            <span>Limit Reset</span>
                          </span>
                          <span className="font-mono text-[10.5px] text-slate-400 tabular-nums shrink-0">
                            {formatIstClockDateTime(alert.triggeredAt)}
                          </span>
                        </div>
                        <p className="mt-1 text-[13px] font-medium text-white group-hover:text-[#C8CEFF] truncate">
                          {alert.taskName}
                        </p>
                        <p className="text-[11px] text-slate-400 truncate">
                          <span>{alert.masterName}</span>
                          <span className="mx-1 text-slate-600">·</span>
                          <span className="font-mono">{alert.email}</span>
                        </p>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {/* Footer */}
          <div className="px-4 py-2.5 border-t border-white/[0.07] bg-white/[0.015] flex items-center justify-between text-[11px]">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onOpenVault();
              }}
              className="inline-flex items-center gap-1 font-medium text-indigo-300 hover:text-white transition-colors cursor-pointer"
            >
              <span>Open Email Vault</span>
              <ArrowRight className="w-3 h-3" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onOpenAlertSettings();
              }}
              className="text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
            >
              Push &amp; Sound Settings
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
