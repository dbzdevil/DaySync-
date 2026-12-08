import React from 'react';
import { BellRing, Check, Clock, KeyRound, X } from 'lucide-react';
import type { PushAlertItem } from '../types/task';
import { PRIORITY_LABEL, PRIORITY_META } from '../utils/taskLogic';
import { CopyableEmail } from './CopyableEmail';

interface PushAlertStackProps {
  alerts: PushAlertItem[];
  onDismiss: (id: string) => void;
  onCompleteTask: (taskId: string, alertId: string) => void;
  onSnoozeTask: (taskId: string, alertId: string) => void;
  onOpenVaultEmail?: (email: string, alertId: string) => void;
  onEmailCopied?: (email: string) => void;
}

export const PushAlertStack: React.FC<PushAlertStackProps> = ({
  alerts,
  onDismiss,
  onCompleteTask,
  onSnoozeTask,
  onOpenVaultEmail,
  onEmailCopied,
}) => {
  if (alerts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-label="Workspace push notifications"
      className="fixed top-6 right-4 sm:right-6 z-50 w-[calc(100vw-2rem)] max-w-sm space-y-2.5 pointer-events-none"
    >
      {alerts.map((alert) => {
        const isVaultReset = alert.kind === 'vault_reset';
        const priorityColor = alert.priority
          ? (PRIORITY_META[alert.priority]?.text ?? 'text-amber-200')
          : 'text-amber-200';

        return (
          <div
            key={alert.id}
            role="status"
            data-testid="push-alert-toast"
            className={`pointer-events-auto apple-glass-popover rounded-2xl p-4 ${
              isVaultReset ? 'border-emerald-400/35' : ''
            }`}
          >
            <div className="flex items-start gap-3">
              <div
                className={`mt-0.5 p-2 rounded-xl shrink-0 ${
                  isVaultReset
                    ? 'bg-emerald-500/20 border border-emerald-400/40 text-emerald-300'
                    : 'apple-icon-tile text-[#B4BAFF]'
                }`}
              >
                {isVaultReset ? (
                  <KeyRound className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <BellRing className="w-4 h-4" aria-hidden="true" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-white truncate">{alert.title}</p>
                  <button
                    type="button"
                    onClick={() => onDismiss(alert.id)}
                    aria-label="Dismiss notification"
                    className="p-1 text-slate-400 hover:text-white rounded-md focus-visible:outline-2 focus-visible:outline-[#7279FF] shrink-0"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                <p className="mt-0.5 text-xs text-slate-300 leading-relaxed">{alert.body}</p>

                <div className="mt-1.5 flex flex-wrap items-center gap-x-2 text-xs text-slate-400">
                  {isVaultReset && alert.masterName ? (
                    <span className="font-medium text-emerald-300">{alert.masterName}</span>
                  ) : (
                    alert.priority && (
                      <span className={`font-medium ${priorityColor}`}>
                        {PRIORITY_LABEL[alert.priority]} priority
                      </span>
                    )
                  )}
                  {alert.email && (
                    <>
                      {(alert.priority || (isVaultReset && alert.masterName)) && (
                        <span aria-hidden="true">·</span>
                      )}
                      <CopyableEmail
                        email={alert.email}
                        onCopied={onEmailCopied}
                        className="text-slate-300"
                        maxWidthClass="max-w-[180px]"
                      />
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{alert.timestamp}</span>
                </div>

                {alert.taskId && (
                  <div className="mt-3 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onCompleteTask(alert.taskId!, alert.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white apple-btn-primary rounded-lg whitespace-nowrap"
                    >
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      Mark done
                    </button>
                    <button
                      type="button"
                      onClick={() => onSnoozeTask(alert.taskId!, alert.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-200 apple-btn-glass rounded-lg whitespace-nowrap"
                    >
                      <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                      Snooze 10m
                    </button>
                  </div>
                )}

                {isVaultReset && alert.email && onOpenVaultEmail && (
                  <div className="mt-3 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenVaultEmail(alert.email!, alert.id)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-emerald-100 bg-emerald-500/25 hover:bg-emerald-500/35 border border-emerald-400/45 rounded-lg whitespace-nowrap transition-colors"
                    >
                      <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
                      Open in Vault
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
