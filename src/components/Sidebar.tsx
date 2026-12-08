import React from 'react';
import {
  Bell,
  Calendar,
  CalendarDays,
  Check,
  CheckCircle2,
  KeyRound,
  Layers,
  Lock,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import type { TaskStats, WorkspaceView } from '../types/task';
import { CopyableEmail } from './CopyableEmail';

interface SidebarProps {
  activeView: WorkspaceView;
  onSelectView: (view: WorkspaceView) => void;
  stats: TaskStats;
  vaultAccountCount: number;
  vaultReadyCount: number;
  nextResetLabel?: string | null;
  unreadResetAlerts: number;
  liveIstClock: string;
  savedEmail: string;
  pushEnabled: boolean;
  onOpenCommandPalette: () => void;
  onOpenNotifications: () => void;
  onOpenSyncBackup: () => void;
  onEmailCopied?: (email: string) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeView,
  onSelectView,
  stats,
  vaultAccountCount,
  vaultReadyCount,
  nextResetLabel,
  unreadResetAlerts,
  liveIstClock,
  savedEmail,
  pushEnabled,
  onOpenCommandPalette,
  onOpenNotifications,
  onOpenSyncBackup,
  onEmailCopied,
  mobileOpen,
  onCloseMobile,
}) => {
  const taskNavItems: Array<{
    id: WorkspaceView;
    label: string;
    count: number;
    icon: React.ReactNode;
  }> = [
    {
      id: 'today',
      label: 'Today',
      count: stats.todayCount,
      icon: <Calendar className="w-[17px] h-[17px] shrink-0" aria-hidden="true" />,
    },
    {
      id: 'upcoming',
      label: 'Upcoming',
      count: stats.upcomingCount,
      icon: <CalendarDays className="w-[17px] h-[17px] shrink-0" aria-hidden="true" />,
    },
    {
      id: 'all',
      label: 'All tasks',
      count: stats.total,
      icon: <Layers className="w-[17px] h-[17px] shrink-0" aria-hidden="true" />,
    },
    {
      id: 'completed',
      label: 'Completed',
      count: stats.completed,
      icon: <CheckCircle2 className="w-[17px] h-[17px] shrink-0" aria-hidden="true" />,
    },
  ];

  const userInitial = (savedEmail ? savedEmail[0] : 'D').toUpperCase();
  const isVaultActive = activeView === 'vault';

  const sidebarBody = (
    <div className="flex flex-col h-full w-[248px] apple-glass-sidebar border-r border-white/[0.08] shrink-0 select-none">
      {/* Brand Lockup */}
      <div className="flex items-center justify-between px-5 pt-6 pb-4">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onSelectView('today');
            onCloseMobile();
          }}
          className="flex items-center gap-3 focus-visible:outline-2 focus-visible:outline-[#6D74FF] rounded-lg"
        >
          <span className="w-8 h-8 rounded-[10px] apple-app-badge flex items-center justify-center shrink-0">
            <Check className="w-4 h-4 text-white stroke-[2.75] relative z-10" aria-hidden="true" />
          </span>
          <span className="font-display text-[18px] font-bold tracking-tight bg-gradient-to-b from-white to-slate-200 bg-clip-text text-transparent whitespace-nowrap">
            DayVault
          </span>
        </a>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden p-1.5 text-slate-400 hover:text-white hover:bg-white/[0.06] rounded-lg transition-colors"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      {/* Unified Command Search Trigger (⌘K) */}
      <div className="px-3 pb-5">
        <button
          type="button"
          onClick={() => {
            onOpenCommandPalette();
            onCloseMobile();
          }}
          aria-label="Open unified search (Command K)"
          className="w-full flex items-center justify-between gap-2 px-3 py-2 text-xs text-slate-400 hover:text-slate-100 apple-input border border-white/[0.09] hover:border-white/[0.16] rounded-xl transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#6D74FF]"
        >
          <span className="flex items-center gap-2 truncate">
            <Search className="w-3.5 h-3.5 text-slate-500 shrink-0" aria-hidden="true" />
            <span className="truncate">Search workspace...</span>
          </span>
          <kbd className="apple-kbd shrink-0" aria-hidden="true">
            ⌘K
          </kbd>
        </button>
      </div>

      {/* Workspace Navigation */}
      <div className="flex-1 px-3 overflow-y-auto space-y-6">
        <div>
          <p className="px-3 mb-2 text-[11px] font-semibold tracking-[0.06em] text-slate-500">
            Daily Tasks
          </p>
          <nav aria-label="Task views" className="space-y-1">
            {taskNavItems.map((item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelectView(item.id);
                    onCloseMobile();
                  }}
                  aria-current={isActive ? 'page' : undefined}
                  className={`w-full flex items-center justify-between px-3 py-2.5 text-[14px] font-medium rounded-xl transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#6D74FF] ${
                    isActive
                      ? 'apple-segment-active text-white'
                      : 'text-slate-400 hover:text-slate-100 hover:bg-white/[0.05] border border-transparent'
                  }`}
                >
                  <span className="flex items-center gap-3 truncate">
                    <span className={isActive ? 'text-[#A6ADFF]' : 'text-slate-500'}>
                      {item.icon}
                    </span>
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.count > 0 && (
                    <span
                      className={`font-mono text-xs tabular-nums ${
                        isActive ? 'text-slate-200' : 'text-slate-500'
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Email Vault Section (Merged ResetVault / Daily Workspace) */}
        <div>
          <p className="px-3 mb-2 text-[11px] font-semibold tracking-[0.06em] text-slate-500">
            Reset Tracker
          </p>
          <nav aria-label="Email Vault views" className="space-y-1">
            <button
              type="button"
              onClick={() => {
                onSelectView('vault');
                onCloseMobile();
              }}
              aria-current={isVaultActive ? 'page' : undefined}
              className={`w-full flex items-center justify-between px-3 py-2.5 text-[14px] font-medium rounded-xl transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#6D74FF] ${
                isVaultActive
                  ? 'apple-segment-active text-white'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-white/[0.05] border border-transparent'
              }`}
            >
              <span className="flex items-center gap-3 truncate">
                <span className={isVaultActive ? 'text-emerald-300' : 'text-slate-500'}>
                  <KeyRound className="w-[17px] h-[17px] shrink-0" aria-hidden="true" />
                </span>
                <span className="truncate">Email Vault</span>
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono text-xs tabular-nums shrink-0">
                {vaultReadyCount > 0 && (
                  <span
                    className="text-emerald-400 font-semibold"
                    title={`${vaultReadyCount} limit reset ready`}
                  >
                    {vaultReadyCount}
                  </span>
                )}
                <span className={isVaultActive ? 'text-slate-200' : 'text-slate-500'}>
                  {vaultReadyCount > 0 ? `/ ${vaultAccountCount}` : vaultAccountCount}
                </span>
              </span>
            </button>
          </nav>

          <div className="mt-2.5 px-3 space-y-1 font-mono text-[11px] tabular-nums">
            <p aria-label="Current IST clock" className="text-slate-400">
              {liveIstClock}
            </p>
            {nextResetLabel && (
              <p className="text-slate-500 truncate">{nextResetLabel}</p>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Controls: Sync & Backup, Alerts, Workspace Profile */}
      <div className="px-3 pb-4 pt-3 space-y-1.5">
        <button
          type="button"
          onClick={() => {
            onOpenSyncBackup();
            onCloseMobile();
          }}
          className="w-full flex items-center gap-3 px-3 py-2 text-[14px] font-medium text-slate-300 hover:text-white hover:bg-white/[0.05] rounded-xl transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#6D74FF]"
        >
          <RefreshCw className="w-[17px] h-[17px] text-slate-400 shrink-0" aria-hidden="true" />
          <span className="truncate">Sync &amp; Backup</span>
        </button>

        <button
          type="button"
          onClick={() => {
            onOpenNotifications();
            onCloseMobile();
          }}
          className="w-full flex items-center justify-between px-3 py-2 text-[14px] font-medium text-slate-300 hover:text-white hover:bg-white/[0.05] rounded-xl transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#6D74FF]"
        >
          <span className="flex items-center gap-3 truncate">
            <Bell className="w-[17px] h-[17px] text-slate-400 shrink-0" aria-hidden="true" />
            <span className="truncate">Alerts &amp; Settings</span>
          </span>
          {unreadResetAlerts > 0 ? (
            <span className="font-mono text-xs font-semibold text-emerald-400 tabular-nums">
              {unreadResetAlerts}
            </span>
          ) : (
            <span className="text-[11px] font-medium text-slate-500">
              {pushEnabled ? 'On' : 'Paused'}
            </span>
          )}
        </button>

        <div className="pt-3 border-t border-white/[0.07]">
          <div className="w-full flex items-center gap-3 px-2 py-2 rounded-xl hover:bg-white/[0.04] transition-colors">
            <button
              type="button"
              onClick={() => {
                onOpenNotifications();
                onCloseMobile();
              }}
              aria-label="Open personal workspace and reminder email settings"
              className="w-9 h-9 rounded-full bg-gradient-to-b from-[#A3AAFF] via-[#7A82FA] to-[#5C63EA] text-[#0E1018] font-display font-bold text-sm flex items-center justify-center shrink-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.55),0_4px_12px_-3px_rgba(101,108,246,0.6)] focus-visible:outline-2 focus-visible:outline-[#6D74FF]"
            >
              {userInitial}
            </button>
            <div className="flex-1 min-w-0">
              <button
                type="button"
                onClick={() => {
                  onOpenNotifications();
                  onCloseMobile();
                }}
                className="block w-full text-left text-sm font-semibold text-white truncate hover:text-[#C8CEFF] transition-colors focus-visible:outline-2 focus-visible:outline-[#6D74FF] rounded"
              >
                My Workspace
              </button>
              {savedEmail ? (
                <CopyableEmail
                  email={savedEmail}
                  onCopied={onEmailCopied}
                  className="text-xs text-slate-400"
                  maxWidthClass="max-w-full"
                />
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onOpenNotifications();
                    onCloseMobile();
                  }}
                  className="block text-left text-xs text-slate-400 hover:text-slate-200 truncate focus-visible:outline-2 focus-visible:outline-[#6D74FF] rounded"
                >
                  Set reminder email
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                onOpenNotifications();
                onCloseMobile();
              }}
              aria-label="Open workspace settings"
              className="p-1 text-slate-500 hover:text-slate-200 rounded-md shrink-0 focus-visible:outline-2 focus-visible:outline-[#6D74FF]"
            >
              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Static Sidebar */}
      <aside className="hidden lg:block sticky top-0 h-screen shrink-0">{sidebarBody}</aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/65 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full">{sidebarBody}</aside>
        </div>
      )}
    </>
  );
};
