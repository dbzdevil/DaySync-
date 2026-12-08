import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  Calendar,
  CheckCircle2,
  FolderPlus,
  KeyRound,
  Plus,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import type { EmailAccount, MasterGroup } from '../types/account';
import type { Task, WorkspaceView } from '../types/task';
import { formatCountdown, getAccountStatus } from '../utils/resetLogic';
import { formatTimeDisplay } from '../utils/taskLogic';
import { searchUnifiedWorkspace } from '../utils/unifiedSync';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  tasks: Task[];
  accounts: EmailAccount[];
  mastersById: Record<string, MasterGroup>;
  nowMs: number;
  onSelectTask: (task: Task) => void;
  onSelectVaultAccount: (account: EmailAccount) => void;
  onSelectMaster: (master: MasterGroup) => void;
  onSelectView: (view: WorkspaceView) => void;
  onQuickAddTask: () => void;
  onOpenNewMaster: () => void;
  onOpenSyncBackup: () => void;
  onOpenNotifications: () => void;
}

interface CommandItem {
  id: string;
  section: 'Tasks' | 'Email Vault' | 'Master Groups' | 'Actions';
  title: string;
  subtitle?: string;
  meta?: string;
  metaTone?: 'emerald' | 'amber' | 'slate';
  icon: React.ReactNode;
  onRun: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  onClose,
  tasks,
  accounts,
  mastersById,
  nowMs,
  onSelectTask,
  onSelectVaultAccount,
  onSelectMaster,
  onSelectView,
  onQuickAddTask,
  onOpenNewMaster,
  onOpenSyncBackup,
  onOpenNotifications,
}) => {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const results = useMemo(
    () => searchUnifiedWorkspace(query, tasks, accounts, mastersById, 5),
    [query, tasks, accounts, mastersById]
  );

  const items = useMemo<CommandItem[]>(() => {
    const list: CommandItem[] = [];
    const q = query.trim().toLowerCase();

    for (const task of results.tasks) {
      list.push({
        id: `task-${task.id}`,
        section: 'Tasks',
        title: task.title,
        subtitle: task.email || task.notes || undefined,
        meta: task.completed
          ? 'Done'
          : task.reminderTime
            ? formatTimeDisplay(task.reminderTime)
            : 'Pending',
        metaTone: task.completed ? 'emerald' : 'slate',
        icon: task.completed ? (
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
        ) : (
          <Calendar className="w-4 h-4 text-[#A6ADFF] shrink-0" aria-hidden="true" />
        ),
        onRun: () => {
          onSelectTask(task);
          onClose();
        },
      });
    }

    for (const { account, masterName } of results.accounts) {
      const status = getAccountStatus(account, nowMs);
      list.push({
        id: `acc-${account.id}`,
        section: 'Email Vault',
        title: account.taskName,
        subtitle: `${masterName} · ${account.email}`,
        meta:
          status === 'reset_ready' ? 'Limit Reset' : formatCountdown(account.resetAt, nowMs),
        metaTone:
          status === 'reset_ready' ? 'emerald' : status === 'due_soon' ? 'amber' : 'slate',
        icon: <KeyRound className="w-4 h-4 text-emerald-300 shrink-0" aria-hidden="true" />,
        onRun: () => {
          onSelectVaultAccount(account);
          onClose();
        },
      });
    }

    for (const master of results.masters) {
      list.push({
        id: `master-${master.id}`,
        section: 'Master Groups',
        title: master.name,
        subtitle: 'Filter Email Vault by Master Group',
        icon: <KeyRound className="w-4 h-4 text-sky-300 shrink-0" aria-hidden="true" />,
        onRun: () => {
          onSelectMaster(master);
          onClose();
        },
      });
    }

    const actions: Array<{
      id: string;
      title: string;
      subtitle: string;
      keywords: string;
      icon: React.ReactNode;
      onRun: () => void;
    }> = [
      {
        id: 'act-add-task',
        title: 'Add new daily task',
        subtitle: 'Focus Quick Add panel',
        keywords: 'add new task reminder create',
        icon: <Plus className="w-4 h-4 text-[#A6ADFF] shrink-0" aria-hidden="true" />,
        onRun: () => {
          onClose();
          onQuickAddTask();
        },
      },
      {
        id: 'act-new-master',
        title: 'Create new Master Group',
        subtitle: 'Add a workspace group in Email Vault',
        keywords: 'new master group vault folder create',
        icon: <FolderPlus className="w-4 h-4 text-emerald-300 shrink-0" aria-hidden="true" />,
        onRun: () => {
          onClose();
          onOpenNewMaster();
        },
      },
      {
        id: 'act-open-vault',
        title: 'Go to Email Vault',
        subtitle: 'View IST reset timers & linked pairs',
        keywords: 'vault email reset timer open go',
        icon: <KeyRound className="w-4 h-4 text-emerald-300 shrink-0" aria-hidden="true" />,
        onRun: () => {
          onSelectView('vault');
          onClose();
        },
      },
      {
        id: 'act-sync',
        title: 'Open Sync & Backup',
        subtitle: 'Export, import, or live URL sync JSON',
        keywords: 'sync backup json export import url',
        icon: <RefreshCw className="w-4 h-4 text-sky-300 shrink-0" aria-hidden="true" />,
        onRun: () => {
          onClose();
          onOpenSyncBackup();
        },
      },
      {
        id: 'act-alerts',
        title: 'Open Alerts & Settings',
        subtitle: 'Push notifications, digest & reset alert history',
        keywords: 'alerts settings notifications digest sound',
        icon: <Bell className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />,
        onRun: () => {
          onClose();
          onOpenNotifications();
        },
      },
    ];

    for (const act of actions) {
      if (!q || act.title.toLowerCase().includes(q) || act.keywords.includes(q)) {
        list.push({
          id: act.id,
          section: 'Actions',
          title: act.title,
          subtitle: act.subtitle,
          icon: act.icon,
          onRun: act.onRun,
        });
      }
    }

    return list;
  }, [
    query,
    results,
    nowMs,
    onSelectTask,
    onSelectVaultAccount,
    onSelectMaster,
    onSelectView,
    onQuickAddTask,
    onOpenNewMaster,
    onOpenSyncBackup,
    onOpenNotifications,
    onClose,
  ]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  if (!open) return null;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (items.length === 0 ? 0 : (prev + 1) % items.length));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) =>
        items.length === 0 ? 0 : (prev - 1 + items.length) % items.length
      );
    } else if (e.key === 'Enter' && items[activeIndex]) {
      e.preventDefault();
      items[activeIndex].onRun();
    }
  };

  let lastSection: string | null = null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4"
      onKeyDown={handleKeyDown}
    >
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-[580px] apple-glass-popover rounded-2xl overflow-hidden">
        {/* Search Input Row */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-white/[0.09]">
          <Search className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tasks, Vault emails, Masters, or actions..."
            aria-label="Search DayVault"
            className="flex-1 bg-transparent text-sm text-white placeholder:text-slate-500 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear command search"
              className="p-1 text-slate-400 hover:text-white rounded-md"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
          <kbd className="hidden sm:inline-flex apple-kbd" aria-hidden="true">
            ESC
          </kbd>
        </div>

        {/* Unified Results */}
        <div className="max-h-[56vh] overflow-y-auto py-2">
          {items.length === 0 ? (
            <div className="px-5 py-10 text-center">
              <p className="text-sm font-medium text-slate-200">No matches found</p>
              <p className="mt-1 text-xs text-slate-500">
                Try another keyword, email address, or Master name.
              </p>
            </div>
          ) : (
            <ul role="listbox" aria-label="Search results" className="px-2 space-y-0.5">
              {items.map((item, idx) => {
                const showSection = item.section !== lastSection;
                lastSection = item.section;
                const isActive = idx === activeIndex;

                return (
                  <React.Fragment key={item.id}>
                    {showSection && (
                      <li
                        role="presentation"
                        className="px-3 pt-2.5 pb-1 text-[11px] font-semibold tracking-[0.05em] text-slate-500"
                      >
                        {item.section}
                      </li>
                    )}
                    <li role="option" aria-selected={isActive}>
                      <button
                        type="button"
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={item.onRun}
                        className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-left transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-white/[0.1] text-white'
                            : 'text-slate-300 hover:bg-white/[0.05]'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {item.icon}
                          <div className="min-w-0">
                            <p className="text-[13.5px] font-medium truncate text-white">
                              {item.title}
                            </p>
                            {item.subtitle && (
                              <p className="text-[11.5px] text-slate-400 truncate">
                                {item.subtitle}
                              </p>
                            )}
                          </div>
                        </div>

                        {item.meta && (
                          <span
                            className={`font-mono text-[11px] tabular-nums shrink-0 ${
                              item.metaTone === 'emerald'
                                ? 'text-emerald-300 font-semibold'
                                : item.metaTone === 'amber'
                                  ? 'text-amber-300'
                                  : 'text-slate-400'
                            }`}
                          >
                            {item.meta}
                          </span>
                        )}
                      </button>
                    </li>
                  </React.Fragment>
                );
              })}
            </ul>
          )}
        </div>

        {/* Quiet Footer Shortcut Guide */}
        <div className="px-4 py-2.5 border-t border-white/[0.08] flex items-center justify-between text-[11px] text-slate-500">
          <span>Tasks &amp; Email Vault unified search</span>
          <div className="hidden sm:flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <kbd className="apple-kbd">↑</kbd>
              <kbd className="apple-kbd">↓</kbd>
              <span>Navigate</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd className="apple-kbd">↵</kbd>
              <span>Open</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
