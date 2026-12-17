import React, {
  type ChangeEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  KeyRound,
  Plus,
  Search,
  Upload,
  X,
} from 'lucide-react';
import type {
  AssignmentStatus,
  EmailAccount,
  MasterGroup,
  StatusFilter,
} from '../types/account';
import {
  formatCountdown,
  formatFixedDailyIstClock,
  getAccountStatus,
} from '../utils/resetLogic';
import { MasterGroupCard } from './MasterGroupCard';

interface EmailVaultViewProps {
  masters: MasterGroup[];
  visibleMasters: MasterGroup[];
  accounts: EmailAccount[];
  visibleAccounts: EmailAccount[];
  nowMs: number;
  liveIstClock: string;
  totalReadyCount: number;
  linkedTaskEmails: Set<string>;
  selectedMasterFilter: string;
  onSelectMasterFilter: (masterId: string) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  statusFilter: StatusFilter;
  onStatusFilterChange: (filter: StatusFilter) => void;
  isFiltered: boolean;
  draggedMasterId: string | null;
  dragOverMasterId: string | null;
  onDragMasterStart: (id: string) => void;
  onDragMasterOver: (id: string) => void;
  onDropMaster: (targetId: string) => void;
  onDragMasterEnd: () => void;
  onMoveMasterStep: (id: string, direction: 'up' | 'down') => void;
  onReorderAccount: (sourceId: string, targetId: string) => void;
  onMoveAccountStep: (accountId: string, direction: 'up' | 'down') => void;
  onToggleMarkedRed: (accountId: string) => void;
  onToggleAlertEnabled: (accountId: string) => void;
  onDismissResetReady: (accountId: string) => void;
  onLinkAccounts: (sourceId: string, targetId: string) => void;
  onUnlinkAccount: (accountId: string) => void;
  onCycleLinkColor: (linkGroupId: string) => void;
  onAddEmailToMaster: (payload: {
    masterId: string;
    email: string;
    taskName: string;
    assignment: AssignmentStatus;
    resetAt: string;
  }) => void;
  onChangeAssignment: (accountId: string, assignment: AssignmentStatus) => void;
  onSetRenewDate: (accountId: string, renewDateStr: string | null) => void;
  onOpenNewMaster: () => void;
  onRenameMaster: (master: MasterGroup) => void;
  onDeleteMaster: (masterId: string) => void;
  onEditAccount: (account: EmailAccount) => void;
  onDeleteAccount: (accountId: string) => void;
  onSendToTasks: (account: EmailAccount, masterName: string) => void;
  onFocusLinkedTaskByEmail: (email: string) => void;
  onExportUnifiedBackup: () => void;
  onImportBackupFile: (file: File) => void;
  backupFeedback: { type: 'success' | 'error'; message: string } | null;
  onDismissBackupFeedback: () => void;
  headerActions?: React.ReactNode;
}

export const EmailVaultView: React.FC<EmailVaultViewProps> = ({
  masters,
  visibleMasters,
  accounts,
  visibleAccounts,
  nowMs,
  liveIstClock,
  totalReadyCount,
  linkedTaskEmails,
  selectedMasterFilter,
  onSelectMasterFilter,
  searchQuery,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  isFiltered,
  draggedMasterId,
  dragOverMasterId,
  onDragMasterStart,
  onDragMasterOver,
  onDropMaster,
  onDragMasterEnd,
  onMoveMasterStep,
  onReorderAccount,
  onMoveAccountStep,
  onToggleMarkedRed,
  onToggleAlertEnabled,
  onDismissResetReady,
  onLinkAccounts,
  onUnlinkAccount,
  onCycleLinkColor,
  onAddEmailToMaster,
  onChangeAssignment,
  onSetRenewDate,
  onOpenNewMaster,
  onRenameMaster,
  onDeleteMaster,
  onEditAccount,
  onDeleteAccount,
  onSendToTasks,
  onFocusLinkedTaskByEmail,
  onExportUnifiedBackup,
  onImportBackupFile,
  backupFeedback,
  onDismissBackupFeedback,
  headerActions,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const masterTabsRef = useRef<HTMLDivElement>(null);
  const [canScrollMasterLeft, setCanScrollMasterLeft] = useState(false);
  const [canScrollMasterRight, setCanScrollMasterRight] = useState(false);

  const updateMasterTabScroll = useCallback(() => {
    const el = masterTabsRef.current;
    if (!el) {
      setCanScrollMasterLeft(false);
      setCanScrollMasterRight(false);
      return;
    }
    setCanScrollMasterLeft(el.scrollLeft > 4);
    setCanScrollMasterRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    updateMasterTabScroll();
    const handleResize = () => updateMasterTabScroll();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [updateMasterTabScroll, masters.length, accounts.length]);

  const scrollMasterTabsBy = (delta: number) => {
    const el = masterTabsRef.current;
    if (!el) return;
    el.scrollBy({ left: delta, behavior: 'smooth' });
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) {
      onImportBackupFile(file);
    }
  };

  // Compute live Vault metrics for the clean 4-column summary strip
  const vaultMetrics = useMemo(() => {
    let linkedCount = 0;
    let nextWaitingAccount: EmailAccount | null = null;
    let shortestWaitMs = Number.MAX_SAFE_INTEGER;

    for (const acc of accounts) {
      if (linkedTaskEmails.has(acc.email.trim().toLowerCase())) {
        linkedCount += 1;
      }
      const status = getAccountStatus(acc, nowMs);
      if (status !== 'reset_ready') {
        const diff = Date.parse(acc.resetAt) - nowMs;
        if (!Number.isNaN(diff) && diff > 0 && diff < shortestWaitMs) {
          shortestWaitMs = diff;
          nextWaitingAccount = acc;
        }
      }
    }

    return {
      linkedCount,
      nextWaitingAccount,
    };
  }, [accounts, linkedTaskEmails, nowMs]);

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Page Title Header */}
      <header className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[12px] sm:text-sm text-slate-400 font-normal flex items-center gap-1.5 sm:gap-2 whitespace-nowrap overflow-hidden">
            <span className="font-mono tabular-nums text-slate-300 shrink-0">{liveIstClock}</span>
            <span aria-hidden="true" className="text-slate-600 shrink-0">
              ·
            </span>
            <span className="truncate hidden sm:inline">
              Bi-directionally synced with Daily Tasks
            </span>
            <span className="truncate sm:hidden font-mono tabular-nums text-slate-400">
              {accounts.length} {accounts.length === 1 ? 'email' : 'emails'}
            </span>
          </p>
          <h1 className="mt-0.5 sm:mt-1 font-display text-[26px] sm:text-[42px] font-bold tracking-tight bg-gradient-to-b from-white via-white to-slate-300 bg-clip-text text-transparent leading-tight">
            Email Vault
          </h1>
        </div>

        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          {headerActions}
          <button
            type="button"
            onClick={onOpenNewMaster}
            className="inline-flex items-center gap-1.5 sm:gap-2 h-9 sm:h-auto px-3.5 sm:px-4 sm:py-2.5 text-xs sm:text-sm font-semibold text-white apple-btn-primary rounded-xl whitespace-nowrap shrink-0 active:scale-[0.98] transition-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7279FF] cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
            <span className="hidden sm:inline">New Master</span>
            <span className="sm:hidden">Master</span>
          </button>
        </div>
      </header>

      {/* Compact 3-Column Mobile Strip -> Flagship 4-Column Desktop Live Vault Overview */}
      <section
        aria-label="Email Vault live overview"
        className="apple-glass-card rounded-2xl grid grid-cols-3 lg:grid-cols-4 divide-x divide-white/[0.07]"
      >
        <div className="px-3 py-2.5 sm:px-5 sm:py-4 min-w-0">
          <p className="text-[10.5px] sm:text-[11px] font-medium text-slate-400 truncate">
            <span className="sm:hidden">Ready</span>
            <span className="hidden sm:inline">Limit reset ready</span>
          </p>
          <p
            className={`mt-1 sm:mt-1.5 font-mono text-lg sm:text-2xl font-bold tabular-nums leading-none ${
              totalReadyCount > 0 ? 'text-emerald-300' : 'text-white'
            }`}
          >
            {totalReadyCount}
          </p>
          <p className="hidden sm:block mt-1.5 text-[11px] text-slate-500 truncate">
            {totalReadyCount > 0 ? 'Ready to use now' : 'All timers running'}
          </p>
        </div>

        <div className="px-3 py-2.5 sm:px-5 sm:py-4 min-w-0">
          <p className="text-[10.5px] sm:text-[11px] font-medium text-slate-400 truncate">
            <span className="sm:hidden">Next reset</span>
            <span className="hidden sm:inline">Next reset in</span>
          </p>
          <p className="mt-1 sm:mt-1.5 font-mono text-[15px] sm:text-2xl font-bold tabular-nums leading-none text-white truncate">
            {vaultMetrics.nextWaitingAccount
              ? formatCountdown(vaultMetrics.nextWaitingAccount.resetAt, nowMs)
              : '--:--:--'}
          </p>
          <p className="hidden sm:block mt-1.5 text-[11px] text-slate-500 truncate">
            {vaultMetrics.nextWaitingAccount
              ? `${vaultMetrics.nextWaitingAccount.taskName} · ${formatFixedDailyIstClock(
                  vaultMetrics.nextWaitingAccount.resetAt
                )}`
              : 'No waiting resets'}
          </p>
        </div>

        <div className="px-3 py-2.5 sm:px-5 sm:py-4 min-w-0">
          <p className="text-[10.5px] sm:text-[11px] font-medium text-slate-400 truncate">
            <span className="sm:hidden">Synced</span>
            <span className="hidden sm:inline">Synced to tasks</span>
          </p>
          <p className="mt-1 sm:mt-1.5 font-mono text-lg sm:text-2xl font-bold tabular-nums leading-none text-[#B4BCFF]">
            {vaultMetrics.linkedCount}
            <span className="text-[11px] sm:text-sm font-normal text-slate-500">
              /{accounts.length}
            </span>
          </p>
          <p className="hidden sm:block mt-1.5 text-[11px] text-slate-500 truncate">
            Auto-syncs live
          </p>
        </div>

        <div className="hidden lg:block px-5 py-4 min-w-0">
          <p className="text-[11px] font-medium text-slate-400">Workspace scope</p>
          <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums leading-none text-white">
            {masters.length}
            <span className="text-sm font-normal text-slate-400 ml-1.5">
              {masters.length === 1 ? 'master' : 'masters'}
            </span>
          </p>
          <p className="mt-1.5 text-[11px] font-mono tabular-nums text-slate-500 truncate">
            {accounts.length} tracked {accounts.length === 1 ? 'email' : 'emails'}
          </p>
        </div>
      </section>

      {/* Master Filter Row + Compact Search, Backup Icons & Status Filter */}
      <div className="space-y-2.5 sm:space-y-3">
        {masters.length > 1 && (
          <div className="flex items-center gap-1 min-w-0">
            {canScrollMasterLeft && (
              <button
                type="button"
                onClick={() => scrollMasterTabsBy(-180)}
                aria-label="Scroll Masters left"
                className="w-7 h-7 inline-flex items-center justify-center rounded-lg text-slate-300 hover:text-white apple-btn-glass shrink-0 cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
            <div
              ref={masterTabsRef}
              onScroll={updateMasterTabScroll}
              role="tablist"
              aria-label="Filter by Master Group"
              className="flex-1 flex items-center gap-1.5 overflow-x-auto no-scrollbar scroll-smooth pb-0.5 min-w-0"
            >
              <button
                type="button"
                role="tab"
                aria-selected={selectedMasterFilter === 'all'}
                onClick={() => onSelectMasterFilter('all')}
                className={`px-3 py-1.5 text-xs font-medium rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedMasterFilter === 'all'
                    ? 'apple-segment-active text-white'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-white/[0.05] border border-transparent'
                }`}
              >
                All
                <span className="hidden sm:inline"> Masters</span>
                <span className="ml-1.5 font-mono text-[11px] text-slate-400 tabular-nums">
                  {accounts.length}
                </span>
              </button>

              {masters.map((master) => {
                const count = accounts.filter((a) => a.masterId === master.id).length;
                const active = selectedMasterFilter === master.id;
                return (
                  <button
                    key={master.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={(e) => {
                      onSelectMasterFilter(master.id);
                      e.currentTarget.scrollIntoView({
                        behavior: 'smooth',
                        inline: 'nearest',
                        block: 'nearest',
                      });
                    }}
                    className={`px-3 py-1.5 text-xs font-medium rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'apple-segment-active text-white'
                        : 'text-slate-400 hover:text-slate-100 hover:bg-white/[0.05] border border-transparent'
                    }`}
                  >
                    {master.name}
                    <span className="ml-1.5 font-mono text-[11px] text-slate-400 tabular-nums">
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
            {canScrollMasterRight && (
              <button
                type="button"
                onClick={() => scrollMasterTabsBy(180)}
                aria-label="Scroll Masters right"
                className="w-7 h-7 inline-flex items-center justify-center rounded-lg text-slate-300 hover:text-white apple-btn-glass shrink-0 cursor-pointer"
              >
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        )}

        <input
          ref={fileInputRef}
          id="vault-backup-file-input"
          type="file"
          accept=".json,application/json"
          aria-label="Upload JSON backup file"
          onChange={handleFileChange}
          className="sr-only"
        />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 sm:gap-3">
          {/* Search + Mobile inline Export/Import icon actions on ONE row */}
          <div className="flex items-center gap-1.5 sm:gap-2 flex-1 md:max-w-[360px]">
            <div className="relative flex-1 min-w-0">
              <Search
                className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-slate-400 absolute left-3 sm:left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                aria-label="Search email, task, or master"
                placeholder="Search email, task, or master..."
                className="w-full h-9 sm:h-10 pl-8.5 sm:pl-9 pr-8 text-[13px] sm:text-sm text-white placeholder:text-slate-500 apple-input border border-white/[0.11] rounded-xl focus:outline-none focus:border-[#7C83FF]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="Clear vault search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-white rounded cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            {/* Mobile-only compact Export / Import icon buttons (saves an entire row!) */}
            <button
              type="button"
              onClick={onExportUnifiedBackup}
              title="Export everything: all tasks, masters, emails, renew dates, alerts & settings"
              aria-label="Export everything (tasks, emails, masters, alerts, and settings)"
              className="sm:hidden w-9 h-9 inline-flex items-center justify-center text-slate-200 hover:text-white apple-btn-glass rounded-xl shrink-0 active:scale-95 transition-transform cursor-pointer"
            >
              <Download className="h-4 w-4 text-slate-300" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Import JSON backup"
              aria-label="Import JSON backup"
              className="sm:hidden w-9 h-9 inline-flex items-center justify-center text-slate-200 hover:text-white apple-btn-glass rounded-xl shrink-0 active:scale-95 transition-transform cursor-pointer"
            >
              <Upload className="h-4 w-4 text-slate-300" aria-hidden="true" />
            </button>
          </div>

          <div className="flex items-center gap-2 w-full md:w-auto">
            {/* Desktop/Tablet labeled Export All & Import buttons */}
            <div className="hidden sm:inline-flex items-center gap-1.5">
              <button
                type="button"
                onClick={onExportUnifiedBackup}
                title="Export everything: all tasks, masters, emails, renew dates, alerts & settings"
                aria-label="Export everything (tasks, emails, masters, alerts, and settings)"
                className="inline-flex items-center justify-center gap-1.5 h-9 px-3 text-xs font-medium text-slate-200 hover:text-white apple-btn-glass rounded-xl whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#7279FF] cursor-pointer"
              >
                <Download className="h-3.5 w-3.5 text-slate-300" aria-hidden="true" />
                <span>Export All</span>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                aria-label="Import JSON backup"
                className="inline-flex items-center justify-center gap-1.5 h-9 px-3 text-xs font-medium text-slate-200 hover:text-white apple-btn-glass rounded-xl whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#7279FF] cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5 text-slate-300" aria-hidden="true" />
                <span>Import</span>
              </button>
            </div>

            <div
              role="group"
              aria-label="Filter by reset status"
              className="grid grid-cols-3 sm:inline-flex items-center p-1 apple-segment-track rounded-xl w-full sm:w-auto"
            >
              {(
                [
                  { value: 'all', label: 'All' },
                  { value: 'waiting', label: 'Waiting' },
                  { value: 'reset_ready', label: 'Limit Reset' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => onStatusFilterChange(tab.value)}
                  className={`px-2.5 sm:px-3.5 py-1.5 text-xs font-medium rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    statusFilter === tab.value
                      ? 'apple-segment-active text-white'
                      : 'text-slate-400 hover:text-white border border-transparent'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {backupFeedback && (
        <div
          role={backupFeedback.type === 'error' ? 'alert' : 'status'}
          className={`flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl border text-xs font-medium backdrop-blur-xl ${
            backupFeedback.type === 'success'
              ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200'
              : 'bg-rose-500/15 border-rose-400/35 text-rose-200'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            {backupFeedback.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-300 shrink-0" aria-hidden="true" />
            ) : (
              <AlertCircle className="h-4 w-4 text-rose-300 shrink-0" aria-hidden="true" />
            )}
            <span className="truncate">{backupFeedback.message}</span>
          </div>
          <button
            type="button"
            onClick={onDismissBackupFeedback}
            aria-label="Dismiss backup notification"
            className="p-1 rounded-md text-slate-300 hover:text-white hover:bg-white/[0.08] shrink-0 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Master Name Cards */}
      {masters.length === 0 ? (
        <div className="apple-glass-card rounded-2xl px-6 py-16 text-center flex flex-col items-center justify-center">
          <span className="w-12 h-12 rounded-xl apple-icon-tile flex items-center justify-center text-emerald-300 mb-4">
            <KeyRound className="w-5 h-5" aria-hidden="true" />
          </span>
          <h2 className="text-base font-semibold text-white">Create your first Master Name</h2>
          <p className="mt-1.5 text-sm text-slate-400 max-w-md mx-auto">
            Group your email accounts under a Master Name, set their daily 12-hour IST reset
            time, and sync them live with your Daily Tasks.
          </p>
          <button
            type="button"
            onClick={onOpenNewMaster}
            className="mt-5 inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white apple-btn-primary rounded-xl cursor-pointer"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>New Master</span>
          </button>
        </div>
      ) : visibleMasters.length === 0 ? (
        <div className="apple-glass-card rounded-2xl px-6 py-12 text-center">
          <p className="text-sm font-medium text-white">No matching Master Names or emails found</p>
          <p className="mt-1 text-xs text-slate-400">
            Clear your search or switch the filter back to All.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {visibleMasters.map((master) => {
            const masterAccounts = visibleAccounts.filter((a) => a.masterId === master.id);
            const totalInMaster = accounts.filter((a) => a.masterId === master.id).length;

            return (
              <MasterGroupCard
                key={master.id}
                master={master}
                accounts={masterAccounts}
                totalInMaster={totalInMaster}
                forceExpandLimitEnd={searchQuery.trim().length > 0}
                nowMs={nowMs}
                isFiltered={isFiltered}
                linkedTaskEmails={linkedTaskEmails}
                canReorderMaster={visibleMasters.length > 1}
                draggedMasterId={draggedMasterId}
                dragOverMasterId={dragOverMasterId}
                onDragMasterStart={onDragMasterStart}
                onDragMasterOver={onDragMasterOver}
                onDropMaster={onDropMaster}
                onDragMasterEnd={onDragMasterEnd}
                onMoveMasterStep={onMoveMasterStep}
                onReorderAccount={onReorderAccount}
                onMoveAccountStep={onMoveAccountStep}
                onToggleMarkedRed={onToggleMarkedRed}
                onToggleAlertEnabled={onToggleAlertEnabled}
                onDismissResetReady={onDismissResetReady}
                onLinkAccounts={onLinkAccounts}
                onUnlinkAccount={onUnlinkAccount}
                onCycleLinkColor={onCycleLinkColor}
                onAddEmailToMaster={onAddEmailToMaster}
                onChangeAssignment={onChangeAssignment}
                onSetRenewDate={onSetRenewDate}
                onRenameMaster={onRenameMaster}
                onDeleteMaster={onDeleteMaster}
                onEditAccount={onEditAccount}
                onDeleteAccount={onDeleteAccount}
                onSendToTasks={onSendToTasks}
                onFocusLinkedTaskByEmail={onFocusLinkedTaskByEmail}
              />
            );
          })}
        </div>
      )}
    </div>
  );
};
