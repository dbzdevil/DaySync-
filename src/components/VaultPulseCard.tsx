import React, { useState } from 'react';
import {
  ArrowRight,
  CalendarCheck,
  CalendarPlus,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Copy,
  KeyRound,
  Timer,
} from 'lucide-react';
import type { EmailAccount } from '../types/account';
import { copyTextToClipboard } from '../utils/clipboard';
import { formatCountdown, formatFixedDailyIstClock } from '../utils/resetLogic';
import type { VaultPulseItem } from '../utils/unifiedSync';

interface VaultPulseCardProps {
  items: VaultPulseItem[];
  totalAccountCount: number;
  readyCount: number;
  liveIstClock: string;
  nowMs: number;
  linkedTaskEmails: Set<string>;
  onOpenVault: () => void;
  onJumpToVaultEmail: (email: string) => void;
  onDismissResetReady: (accountId: string) => void;
  onSendToTasks: (account: EmailAccount, masterName: string) => void;
  onFocusLinkedTaskByEmail: (email: string) => void;
  onEmailCopied?: (email: string) => void;
}

export const VaultPulseCard: React.FC<VaultPulseCardProps> = ({
  items,
  totalAccountCount,
  readyCount,
  liveIstClock,
  nowMs,
  linkedTaskEmails,
  onOpenVault,
  onJumpToVaultEmail,
  onDismissResetReady,
  onSendToTasks,
  onFocusLinkedTaskByEmail,
  onEmailCopied,
}) => {
  const [expanded, setExpanded] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const DEFAULT_VISIBLE = 4;
  const hasMore = items.length > DEFAULT_VISIBLE;
  const visibleItems = expanded ? items : items.slice(0, DEFAULT_VISIBLE);
  const hiddenCount = Math.max(0, items.length - DEFAULT_VISIBLE);

  const handleCopyEmail = async (account: EmailAccount) => {
    const ok = await copyTextToClipboard(account.email);
    if (ok) {
      setCopiedId(account.id);
      onEmailCopied?.(account.email);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === account.id ? null : prev));
      }, 1500);
    }
  };

  const handlePointerMove = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  return (
    <section
      aria-labelledby="vault-pulse-heading"
      onMouseMove={handlePointerMove}
      className="apple-glass-card apple-spotlight rounded-2xl overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2.5 px-4 sm:px-5 py-3.5 sm:py-4 border-b border-white/[0.07]">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-8 h-8 rounded-lg apple-icon-tile flex items-center justify-center text-emerald-300 shrink-0">
            <KeyRound className="w-4 h-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2
              id="vault-pulse-heading"
              className="font-display text-[15px] font-bold text-white leading-tight truncate"
            >
              Project Time Reset
            </h2>
            <p className="text-[11px] font-mono tabular-nums text-slate-400 mt-0.5 truncate">
              {readyCount > 0 ? (
                <span className="text-emerald-300 font-medium">{readyCount} ready</span>
              ) : (
                <span>All waiting</span>
              )}
              <span aria-hidden="true" className="text-slate-600 mx-1.5">
                ·
              </span>
              <span>{liveIstClock}</span>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenVault}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:text-white hover:bg-white/[0.06] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>Open Vault</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>

      {/* Live Accounts Queue */}
      {items.length === 0 ? (
        <div className="px-4 sm:px-5 py-8 text-center">
          <p className="text-xs font-medium text-slate-300">No project reset timers yet</p>
          <p className="mt-1 text-[11px] text-slate-500">
            Add emails in Email Vault to see live IST reset countdowns here.
          </p>
        </div>
      ) : (
        <ul
          className={`divide-y divide-white/[0.06] ${
            expanded ? 'max-h-[340px] overflow-y-auto overscroll-contain apple-scroll-area' : ''
          }`}
          aria-label="Project Time Reset schedule"
        >
          {visibleItems.map(({ account, masterName, status }) => {
            const countdown = formatCountdown(account.resetAt, nowMs);
            const dailyClock = formatFixedDailyIstClock(account.resetAt);
            const normalizedEmail = account.email.trim().toLowerCase();
            const isLinked = linkedTaskEmails.has(normalizedEmail);
            const isCopied = copiedId === account.id;

            return (
              <li
                key={account.id}
                className="px-4 sm:px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 hover:bg-white/[0.025] transition-colors"
              >
                <div className="min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => onJumpToVaultEmail(account.email)}
                    title={`Open ${account.taskName} in Email Vault`}
                    className="block max-w-full text-left group focus-visible:outline-2 focus-visible:outline-[#7279FF] rounded cursor-pointer"
                  >
                    <p className="text-[13.5px] sm:text-[13px] font-semibold text-white group-hover:text-[#C8CEFF] transition-colors truncate">
                      {account.taskName}
                    </p>
                  </button>
                  <div className="mt-0.5 text-[11px] text-slate-400 flex items-center gap-1.5 min-w-0">
                    <span className="text-slate-300/85 shrink-0">{masterName}</span>
                    <span aria-hidden="true" className="text-slate-600 shrink-0">
                      ·
                    </span>
                    <button
                      type="button"
                      data-testid="vault-pulse-copy-email"
                      onClick={() => handleCopyEmail(account)}
                      title={`Copy ${account.email}`}
                      aria-label={`Copy email ${account.email}`}
                      className={`inline-flex items-center gap-1 min-w-0 max-w-full font-mono text-[11px] sm:text-[10.5px] rounded transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#7279FF] ${
                        isCopied
                          ? 'text-emerald-300 font-medium'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      <span className="truncate">{account.email}</span>
                      {isCopied ? (
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-sans font-medium text-emerald-300 shrink-0">
                          <Check className="w-3 h-3 shrink-0" aria-hidden="true" />
                          <span>Copied</span>
                        </span>
                      ) : (
                        <Copy
                          className="w-3 h-3 text-slate-500 hover:text-slate-200 shrink-0"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0 pt-1 sm:pt-0 border-t border-white/[0.05] sm:border-t-0">
                  {status === 'reset_ready' ? (
                    <button
                      type="button"
                      onClick={() => onDismissResetReady(account.id)}
                      title={`Dismiss Limit Reset (daily ${dailyClock} IST)`}
                      aria-label={`Dismiss Limit Reset for '${account.email}'`}
                      className="inline-flex items-center gap-1 h-7.5 sm:h-7 px-2.5 rounded-lg bg-emerald-500/18 hover:bg-emerald-500/28 border border-emerald-400/40 text-[11px] font-semibold text-emerald-200 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <CheckCircle2 className="w-3 h-3 text-emerald-300 shrink-0" aria-hidden="true" />
                      <span>Reset Ready</span>
                    </button>
                  ) : (
                    <span
                      title={`Daily at ${dailyClock} IST`}
                      className={`inline-flex items-center gap-1 font-mono text-[11.5px] tabular-nums font-medium whitespace-nowrap ${
                        status === 'due_soon' ? 'text-amber-300' : 'text-slate-300'
                      }`}
                    >
                      {status === 'due_soon' ? (
                        <Clock className="w-3 h-3 text-amber-300 shrink-0" aria-hidden="true" />
                      ) : (
                        <Timer className="w-3 h-3 text-slate-500 shrink-0" aria-hidden="true" />
                      )}
                      <span>{countdown}</span>
                    </span>
                  )}

                  {isLinked ? (
                    <button
                      type="button"
                      onClick={() => onFocusLinkedTaskByEmail(account.email)}
                      title={`Spotlight linked task for ${account.email}`}
                      aria-label={`View linked task for '${account.email}'`}
                      className="inline-flex items-center gap-1 h-7.5 sm:h-7 px-2.5 sm:px-2 rounded-lg bg-emerald-500/12 hover:bg-emerald-500/22 border border-emerald-400/30 text-[11px] font-medium text-emerald-200 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <CalendarCheck className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span>Synced</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onSendToTasks(account, masterName)}
                      title={`Load '${account.taskName}' into Quick add`}
                      aria-label={`Load '${account.email}' into Quick add`}
                      className="inline-flex items-center gap-1 h-7.5 sm:h-7 px-2.5 sm:px-2 rounded-lg bg-indigo-500/15 hover:bg-indigo-500/28 border border-indigo-400/30 text-[11px] font-medium text-indigo-200 hover:text-white transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <CalendarPlus className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span>To Tasks</span>
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {(hasMore || totalAccountCount > DEFAULT_VISIBLE) && (
        <div className="px-5 py-2.5 border-t border-white/[0.06] flex items-center justify-between text-[11px] text-slate-400">
          <span className="font-mono tabular-nums">
            {expanded
              ? `Showing all ${items.length} timers`
              : `+${hiddenCount || totalAccountCount - visibleItems.length} more monitored`}
          </span>
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
            className="inline-flex items-center gap-1 text-indigo-300 hover:text-white font-medium transition-colors cursor-pointer"
          >
            <span>{expanded ? 'Show less' : 'See more'}</span>
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform duration-150 ${
                expanded ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </button>
        </div>
      )}
    </section>
  );
};
