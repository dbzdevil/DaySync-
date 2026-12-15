import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpDown,
  Bell,
  Calendar,
  CalendarDays,
  Check,
  CheckCircle2,
  Image as ImageIcon,
  KeyRound,
  Layers,
  PenTool,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Target,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import { AccountModal } from './components/AccountModal';
import { CommandPalette } from './components/CommandPalette';
import { CopyableEmail } from './components/CopyableEmail';
import { DailyProgressRing } from './components/DailyProgressRing';
import { EmailVaultView } from './components/EmailVaultView';
import { MasterModal } from './components/MasterModal';
import { NotificationsModal } from './components/NotificationsModal';
import { QuickAddPanel } from './components/QuickAddPanel';
import { ResetAlertsPopover } from './components/ResetAlertsPopover';
import { Sidebar } from './components/Sidebar';
import { SyncBackupModal } from './components/SyncBackupModal';
import { TaskArtwork } from './components/TaskArtwork';
import { TaskRow } from './components/TaskRow';
import { TaskVisualModal } from './components/TaskVisualModal';
import { VaultPulseCard } from './components/VaultPulseCard';
import type {
  AssignmentStatus,
  EmailAccount,
  MasterGroup,
  ResetAlert,
  StatusFilter,
} from './types/account';
import type {
  AppSettings,
  EmailTimeEntry,
  Priority,
  SortOption,
  Task,
  TaskDraft,
  TaskVisualThemeId,
  ViewTab,
  WorkspaceView,
} from './types/task';
import {
  applyAppUpdateCleanly,
  canAutoReloadSafely,
  fetchLatestVersionManifest,
  getCurrentAppVersion,
  hasNewBuildVersion,
  isUserActivelyEditing,
  readLastReloadAttempt,
} from './utils/autoUpdate';
import {
  getBrowserNotificationPermission,
  requestBrowserNotificationPermission,
  type BrowserNotificationPermission,
} from './utils/notifications';
import {
  cycleLinkGroupColor,
  dismissAllResetReady,
  dismissResetReady,
  filterAccounts,
  formatCountdown,
  formatIstTime12h,
  formatRenewDateLabel,
  generateId,
  getAccountStatus,
  getIstDateStr,
  linkAccountsInMaster,
  moveAccountStepInMaster,
  moveMasterStep,
  processDueResets,
  reorderAccountInMaster,
  reorderMasters,
  setAccountRenewDate,
  toggleAccountAlertEnabled,
  toggleAccountMarkedRed,
  unlinkAccount,
} from './utils/resetLogic';
import {
  mergeEmailDirectory,
  mergeSyncedTasks,
  syncExistingTasksWithDirectory,
} from './utils/syncLogic';
import {
  ALL_PRIORITIES,
  buildDailyEmailDigest,
  computeTaskStats,
  createTask,
  filterAndSortTasks,
  formatRelativeCountdown,
  formatTimeDisplay,
  getLocalDateKey,
  isTaskForToday,
  pickNextAccentColor,
  PRIORITY_LABEL,
  PRIORITY_WEIGHT,
  reorderVisibleTasks,
  resetDailyTasksForNewDay,
} from './utils/taskLogic';
import { resolveTaskVisual } from './utils/taskVisuals';
import {
  clearAllUnifiedWorkspaceData,
  createEmptySettings,
  loadUnifiedInitialState,
  persistAccounts,
  persistExternalEmailDirectory,
  persistMasters,
  persistResetAlerts,
  persistSettings,
  persistTasks,
} from './utils/unifiedStorage';
import {
  buildUnifiedEmailDirectory,
  createTaskDraftFromVaultAccount,
  findVaultAccountByEmail,
  getVaultPulseAccounts,
  parseUnifiedBackup,
  serializeUnifiedBackup,
  syncTasksWithVaultAccounts,
  syncVaultAssignmentFromTaskCompletion,
} from './utils/unifiedSync';

const VIEW_HEADINGS: Record<ViewTab, string> = {
  today: 'Today',
  upcoming: 'Upcoming',
  all: 'All tasks',
  completed: 'Completed',
};

const EMPTY_VIEW_COPY: Record<ViewTab, { title: string; subtitle: string }> = {
  today: {
    title: 'No tasks for today',
    subtitle: 'Add a task in Quick add or send an email from Email Vault.',
  },
  upcoming: {
    title: 'No upcoming tasks',
    subtitle: 'Pick a future date in Quick add to schedule ahead.',
  },
  all: {
    title: 'No tasks saved yet',
    subtitle: 'Add a task in Quick add to get started.',
  },
  completed: {
    title: 'No completed tasks yet',
    subtitle: 'Check off tasks as you finish them throughout the day.',
  },
};

export default function App() {
  const initial = useMemo(() => loadUnifiedInitialState(), []);

  // Unified Task Reminder State
  const [tasks, setTasks] = useState<Task[]>(initial.tasks);
  const [settings, setSettings] = useState<AppSettings>(initial.settings);
  const [externalEmailDirectory, setExternalEmailDirectory] = useState<EmailTimeEntry[]>(
    initial.externalEmailDirectory
  );

  // Unified Email Vault State
  const [masters, setMasters] = useState<MasterGroup[]>(initial.masters);
  const [accounts, setAccounts] = useState<EmailAccount[]>(initial.accounts);
  const [resetAlerts, setResetAlerts] = useState<ResetAlert[]>(initial.resetAlerts);

  // Navigation & Filters
  const [activeView, setActiveView] = useState<WorkspaceView>('today');
  const [priorityFilter, setPriorityFilter] = useState<Priority | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [vaultSearchQuery, setVaultSearchQuery] = useState('');
  const [vaultStatusFilter, setVaultStatusFilter] = useState<StatusFilter>('all');
  const [vaultMasterFilter, setVaultMasterFilter] = useState<string>('all');

  const [sortBy, setSortBy] = useState<SortOption>(() => {
    try {
      const saved = window.localStorage.getItem('dayvault_sort_v1');
      if (saved === 'custom' || saved === 'priority' || saved === 'time') {
        return saved;
      }
    } catch {
      // Ignore storage errors
    }
    return 'priority';
  });

  // Modals & Interactive UI States
  const [spotlitTaskId, setSpotlitTaskId] = useState<string | null>(null);
  const [visualStudioTaskId, setVisualStudioTaskId] = useState<string | null>(null);
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<EmailAccount | null>(null);
  const [masterModalOpen, setMasterModalOpen] = useState(false);
  const [editingMaster, setEditingMaster] = useState<MasterGroup | null>(null);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [headerAlertsOpen, setHeaderAlertsOpen] = useState(false);
  const [syncModalOpen, setSyncModalOpen] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Drag & Drop States
  const [draggingTaskId, setDraggingTaskId] = useState<string | null>(null);
  const [dragOffsetY, setDragOffsetY] = useState(0);
  const [draggedMasterId, setDraggedMasterId] = useState<string | null>(null);
  const [dragOverMasterId, setDragOverMasterId] = useState<string | null>(null);

  // Clock & Live UI Feedback
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [deletedUndo, setDeletedUndo] = useState<Task | null>(null);
  const [forcedPriority, setForcedPriority] = useState<Priority | null>(null);
  const [pendingQuickAddDraft, setPendingQuickAddDraft] = useState<{
    id: number;
    draft: TaskDraft;
    sourceLabel?: string;
  } | null>(null);
  const [digestCopied, setDigestCopied] = useState(false);
  const [jsonCopied, setJsonCopied] = useState(false);
  const [copiedEmailNotice, setCopiedEmailNotice] = useState<string | null>(null);
  const [isSyncingUrl, setIsSyncingUrl] = useState(false);
  const [vaultBackupFeedback, setVaultBackupFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [bannerMessage, setBannerMessage] = useState<string | null>(null);
  const [pendingUpdateVersion, setPendingUpdateVersion] = useState<string | null>(null);
  const [isAutoApplyingUpdate, setIsAutoApplyingUpdate] = useState(false);
  const [isCheckingAppUpdate, setIsCheckingAppUpdate] = useState(false);
  const [updateStatusMessage, setUpdateStatusMessage] = useState<string | null>(null);
  const [notificationPermission, setNotificationPermission] =
    useState<BrowserNotificationPermission>(() => getBrowserNotificationPermission());

  // Refs
  const quickAddInputRef = useRef<HTMLInputElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const undoTimerRef = useRef<number | null>(null);
  const copyToastTimerRef = useRef<number | null>(null);
  const bannerTimerRef = useRef<number | null>(null);
  const autoReloadTimerRef = useRef<number | null>(null);
  const updateStatusTimerRef = useRef<number | null>(null);
  const isCheckingUpdateRef = useRef(false);
  const hasBlockingModalRef = useRef(false);
  const rowElementsRef = useRef<Map<string, HTMLLIElement>>(new Map());
  const visibleTasksRef = useRef<Task[]>([]);
  const tasksRef = useRef(tasks);
  const settingsRef = useRef(settings);
  const externalDirRef = useRef(externalEmailDirectory);
  const mastersRef = useRef(masters);
  const accountsRef = useRef(accounts);
  const resetAlertsRef = useRef(resetAlerts);

  // Persist all unified state to localStorage
  useEffect(() => {
    tasksRef.current = tasks;
    persistTasks(tasks);
  }, [tasks]);

  useEffect(() => {
    settingsRef.current = settings;
    persistSettings(settings);
  }, [settings]);

  useEffect(() => {
    externalDirRef.current = externalEmailDirectory;
    persistExternalEmailDirectory(externalEmailDirectory);
  }, [externalEmailDirectory]);

  useEffect(() => {
    mastersRef.current = masters;
    persistMasters(masters);
  }, [masters]);

  useEffect(() => {
    accountsRef.current = accounts;
    persistAccounts(accounts);
  }, [accounts]);

  useEffect(() => {
    resetAlertsRef.current = resetAlerts;
    persistResetAlerts(resetAlerts);
  }, [resetAlerts]);

  useEffect(() => {
    try {
      window.localStorage.setItem('dayvault_sort_v1', sortBy);
    } catch {
      // Ignore storage errors
    }
  }, [sortBy]);

  useEffect(() => {
    return () => {
      if (copyToastTimerRef.current) {
        window.clearTimeout(copyToastTimerRef.current);
      }
      if (undoTimerRef.current) {
        window.clearTimeout(undoTimerRef.current);
      }
      if (autoReloadTimerRef.current) {
        window.clearTimeout(autoReloadTimerRef.current);
      }
      if (updateStatusTimerRef.current) {
        window.clearTimeout(updateStatusTimerRef.current);
      }
    };
  }, []);

  const hasBlockingModalOpen =
    notificationsOpen ||
    accountModalOpen ||
    masterModalOpen ||
    syncModalOpen ||
    commandPaletteOpen ||
    visualStudioTaskId !== null;

  useEffect(() => {
    hasBlockingModalRef.current = hasBlockingModalOpen;
  }, [hasBlockingModalOpen]);

  const scheduleCleanAppReload = useCallback((targetVersion: string, delayMs = 1800) => {
    if (autoReloadTimerRef.current) return;
    setIsAutoApplyingUpdate(true);
    autoReloadTimerRef.current = window.setTimeout(() => {
      autoReloadTimerRef.current = null;
      void applyAppUpdateCleanly(targetVersion);
    }, delayMs);
  }, []);

  const checkForAppUpdate = useCallback(
    async (options?: { manual?: boolean }) => {
      if (isCheckingUpdateRef.current) return;
      isCheckingUpdateRef.current = true;
      if (options?.manual) {
        setIsCheckingAppUpdate(true);
      }

      try {
        const remote = await fetchLatestVersionManifest();
        if (!remote) {
          if (options?.manual) {
            setUpdateStatusMessage('Could not reach server to check updates.');
          }
          return;
        }

        const currentVersion = getCurrentAppVersion();
        if (hasNewBuildVersion(currentVersion, remote)) {
          setPendingUpdateVersion(remote.version);
          setUpdateStatusMessage('New version detected — ready to apply.');

          const canReload = canAutoReloadSafely(
            remote.version,
            readLastReloadAttempt(),
            Date.now()
          );
          const activelyEditing = isUserActivelyEditing(
            document.activeElement,
            hasBlockingModalRef.current
          );

          if (canReload && !activelyEditing) {
            scheduleCleanAppReload(remote.version, 1800);
          } else {
            setIsAutoApplyingUpdate(false);
          }
        } else if (options?.manual) {
          setUpdateStatusMessage("You're on the latest version.");
          if (updateStatusTimerRef.current) {
            window.clearTimeout(updateStatusTimerRef.current);
          }
          updateStatusTimerRef.current = window.setTimeout(() => {
            setUpdateStatusMessage(null);
          }, 5000);
        }
      } finally {
        isCheckingUpdateRef.current = false;
        if (options?.manual) {
          setIsCheckingAppUpdate(false);
        }
      }
    },
    [scheduleCleanAppReload]
  );

  // Automatic push-to-update polling on load, tab return, reconnect, and every 60s
  useEffect(() => {
    const initialTimer = window.setTimeout(() => {
      void checkForAppUpdate();
    }, 4000);

    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void checkForAppUpdate();
      }
    }, 60_000);

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void checkForAppUpdate();
      }
    };
    const handleWindowFocus = () => {
      void checkForAppUpdate();
    };
    const handleOnline = () => {
      void checkForAppUpdate();
    };
    const handleVitePreloadError = (event: Event) => {
      event.preventDefault();
      void applyAppUpdateCleanly(`preload-${Date.now()}`);
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleWindowFocus);
    window.addEventListener('online', handleOnline);
    window.addEventListener('vite:preloadError', handleVitePreloadError);

    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleWindowFocus);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('vite:preloadError', handleVitePreloadError);
    };
  }, [checkForAppUpdate]);

  // If a pushed update waited politely while a modal was open, auto-apply once closed & idle
  useEffect(() => {
    if (!pendingUpdateVersion || hasBlockingModalOpen || isAutoApplyingUpdate) return;
    if (!canAutoReloadSafely(pendingUpdateVersion, readLastReloadAttempt(), Date.now())) {
      return;
    }

    const deferTimer = window.setTimeout(() => {
      if (!isUserActivelyEditing(document.activeElement, hasBlockingModalRef.current)) {
        scheduleCleanAppReload(pendingUpdateVersion, 1200);
      }
    }, 1000);

    return () => window.clearTimeout(deferTimer);
  }, [pendingUpdateVersion, hasBlockingModalOpen, isAutoApplyingUpdate, scheduleCleanAppReload]);

  // 1-second unified live clock for IST countdowns, auto-resets, and task timers
  useEffect(() => {
    const interval = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  const nowDate = useMemo(() => new Date(nowMs), [nowMs]);
  const todayKey = getLocalDateKey(nowDate);
  const liveIstClock = formatIstTime12h(nowMs, true);

  const mastersById = useMemo(
    () => Object.fromEntries(masters.map((m) => [m.id, m])),
    [masters]
  );

  // LIVE AUTO-SYNCED EMAIL DIRECTORY: Email Vault accounts automatically power QuickAdd & TaskRow!
  const unifiedEmailDirectory = useMemo(
    () => buildUnifiedEmailDirectory(accounts, mastersById, externalEmailDirectory, nowDate),
    [accounts, mastersById, externalEmailDirectory, nowDate]
  );

  // Emails currently active in Tasks (used to show "In Tasks" badge inside Email Vault!)
  const linkedTaskEmails = useMemo(() => {
    const set = new Set<string>();
    for (const task of tasks) {
      if (!task.completed && task.email.trim()) {
        set.add(task.email.trim().toLowerCase());
      }
    }
    return set;
  }, [tasks]);

  const handleEmailCopied = useCallback((email: string) => {
    setCopiedEmailNotice(email);
    if (copyToastTimerRef.current) {
      window.clearTimeout(copyToastTimerRef.current);
    }
    copyToastTimerRef.current = window.setTimeout(() => {
      setCopiedEmailNotice(null);
    }, 2200);
  }, []);

  const todayFormatted = useMemo(() => {
    const weekday = new Intl.DateTimeFormat('en-GB', { weekday: 'long' }).format(nowDate);
    const day = nowDate.getDate();
    const month = new Intl.DateTimeFormat('en-GB', { month: 'long' }).format(nowDate);
    return `${weekday} ${day} ${month}`;
  }, [nowDate]);

  // Unified Vault Reset Detector: updates in-app Limit Reset badges & Alerts log silently
  // (No floating popups or OS push notifications when waking/reopening the laptop)
  useEffect(() => {
    const { nextAccounts, newAlerts, didChange } = processDueResets(
      accounts,
      mastersById,
      nowMs
    );
    if (!didChange) return;

    setAccounts(nextAccounts);

    // Keep linked tasks automatically synced to updated daily reset schedule
    const synced = syncTasksWithVaultAccounts(
      tasksRef.current,
      nextAccounts,
      mastersById,
      new Date(nowMs)
    );
    if (synced.updatedTaskCount > 0) {
      setTasks(synced.tasks);
    }

    if (newAlerts.length === 0) return;

    setResetAlerts((prev) => [...newAlerts, ...prev].slice(0, 50));
  }, [accounts, nowMs, mastersById]);

  // Global keyboard shortcuts: ⌘K / Ctrl+K -> Command Palette, N -> Quick add, / -> Search
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) {
        return;
      }
      if (e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        if (activeView === 'vault') {
          setActiveView('today');
          window.setTimeout(() => {
            quickAddInputRef.current?.focus();
            quickAddInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }, 50);
        } else {
          quickAddInputRef.current?.focus();
          quickAddInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      } else if (e.key === '/') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [activeView]);

  // Derived Task Stats & Filtered Task List
  const stats = useMemo(() => computeTaskStats(tasks, todayKey), [tasks, todayKey]);
  const taskViewTab: ViewTab = activeView === 'vault' ? 'today' : activeView;

  const visibleTasks = useMemo(
    () =>
      filterAndSortTasks(tasks, {
        view: taskViewTab,
        priorityFilter,
        searchQuery,
        sortBy,
        todayKey,
      }),
    [tasks, taskViewTab, priorityFilter, searchQuery, sortBy, todayKey]
  );
  visibleTasksRef.current = visibleTasks;

  // Derived Email Vault Filtered Lists & Counts
  const activeVaultMasterFilter = useMemo(
    () =>
      vaultMasterFilter === 'all' || masters.some((m) => m.id === vaultMasterFilter)
        ? vaultMasterFilter
        : 'all',
    [vaultMasterFilter, masters]
  );

  const isVaultFiltered =
    vaultStatusFilter !== 'all' ||
    vaultSearchQuery.trim().length > 0 ||
    activeVaultMasterFilter !== 'all';

  const visibleVaultAccounts = useMemo(
    () =>
      filterAccounts(
        accounts,
        mastersById,
        {
          masterId: activeVaultMasterFilter,
          statusFilter: vaultStatusFilter,
          searchQuery: vaultSearchQuery,
        },
        nowMs
      ),
    [accounts, mastersById, activeVaultMasterFilter, vaultStatusFilter, vaultSearchQuery, nowMs]
  );

  const visibleMasters = useMemo(() => {
    const scopedMasters =
      activeVaultMasterFilter === 'all'
        ? masters
        : masters.filter((m) => m.id === activeVaultMasterFilter);
    if (vaultStatusFilter === 'all' && !vaultSearchQuery.trim()) {
      return scopedMasters;
    }
    const query = vaultSearchQuery.trim().toLowerCase();
    return scopedMasters.filter((m) => {
      const hasMatchingAccounts = visibleVaultAccounts.some((a) => a.masterId === m.id);
      const matchesMasterName = query ? m.name.toLowerCase().includes(query) : false;
      return hasMatchingAccounts || (vaultStatusFilter === 'all' && matchesMasterName);
    });
  }, [masters, activeVaultMasterFilter, visibleVaultAccounts, vaultSearchQuery, vaultStatusFilter]);

  const totalReadyCount = useMemo(
    () => accounts.filter((a) => getAccountStatus(a, nowMs) === 'reset_ready').length,
    [accounts, nowMs]
  );

  const vaultPulseItems = useMemo(
    () => getVaultPulseAccounts(accounts, mastersById, nowMs, Math.max(accounts.length, 4)),
    [accounts, mastersById, nowMs]
  );

  const sidebarNextResetLabel = useMemo(() => {
    if (totalReadyCount > 0) {
      return `${totalReadyCount} ${totalReadyCount === 1 ? 'limit' : 'limits'} reset ready`;
    }
    const firstWaiting = vaultPulseItems.find((item) => item.status !== 'reset_ready');
    if (!firstWaiting) return null;
    return `Next reset ${formatCountdown(firstWaiting.account.resetAt, nowMs)}`;
  }, [totalReadyCount, vaultPulseItems, nowMs]);

  const unreadResetAlertsCount = useMemo(
    () => resetAlerts.filter((a) => !a.read).length,
    [resetAlerts]
  );

  // Task Reordering Handlers
  const registerRowRef = useCallback((taskId: string, el: HTMLLIElement | null) => {
    if (el) {
      rowElementsRef.current.set(taskId, el);
    } else {
      rowElementsRef.current.delete(taskId);
    }
  }, []);

  const handleMoveTaskStep = useCallback((taskId: string, direction: 'up' | 'down') => {
    const pendingIds = visibleTasksRef.current.filter((t) => !t.completed).map((t) => t.id);
    const idx = pendingIds.indexOf(taskId);
    if (idx === -1) return;
    const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= pendingIds.length) return;
    const targetId = pendingIds[targetIdx];
    setSortBy('custom');
    setTasks((prev) => reorderVisibleTasks(prev, pendingIds, taskId, targetId));
  }, []);

  const handleDragStartPointer = useCallback(
    (taskId: string, e: React.PointerEvent<HTMLButtonElement>) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      e.preventDefault();
      e.stopPropagation();

      let anchorY = e.clientY;
      setDraggingTaskId(taskId);
      setDragOffsetY(0);

      const handlePointerMove = (moveEvent: PointerEvent) => {
        const pendingIds = visibleTasksRef.current.filter((t) => !t.completed).map((t) => t.id);
        const currentIndex = pendingIds.indexOf(taskId);
        if (currentIndex === -1) return;

        const dy = moveEvent.clientY - anchorY;

        if (dy > 0 && currentIndex < pendingIds.length - 1) {
          const nextId = pendingIds[currentIndex + 1];
          const nextEl = rowElementsRef.current.get(nextId);
          if (nextEl) {
            const rect = nextEl.getBoundingClientRect();
            if (moveEvent.clientY > rect.top + rect.height * 0.45) {
              setSortBy('custom');
              setTasks((prev) => reorderVisibleTasks(prev, pendingIds, taskId, nextId));
              anchorY += rect.height;
              setDragOffsetY(moveEvent.clientY - anchorY);
              return;
            }
          }
        } else if (dy < 0 && currentIndex > 0) {
          const prevId = pendingIds[currentIndex - 1];
          const prevEl = rowElementsRef.current.get(prevId);
          if (prevEl) {
            const rect = prevEl.getBoundingClientRect();
            if (moveEvent.clientY < rect.top + rect.height * 0.55) {
              setSortBy('custom');
              setTasks((prev) => reorderVisibleTasks(prev, pendingIds, taskId, prevId));
              anchorY -= rect.height;
              setDragOffsetY(moveEvent.clientY - anchorY);
              return;
            }
          }
        }

        setDragOffsetY(dy);
      };

      const finishDrag = () => {
        window.removeEventListener('pointermove', handlePointerMove);
        window.removeEventListener('pointerup', finishDrag);
        window.removeEventListener('pointercancel', finishDrag);
        setDraggingTaskId(null);
        setDragOffsetY(0);
      };

      window.addEventListener('pointermove', handlePointerMove);
      window.addEventListener('pointerup', finishDrag);
      window.addEventListener('pointercancel', finishDrag);
    },
    []
  );

  // Daily Focus Hero Data
  const dailyFocusTask = useMemo(() => {
    if (spotlitTaskId) {
      const explicit = tasks.find((t) => t.id === spotlitTaskId && !t.completed);
      if (explicit) return explicit;
    }
    const todayHighPending = tasks
      .filter(
        (t) =>
          !t.completed &&
          PRIORITY_WEIGHT[t.priority] >= PRIORITY_WEIGHT.high &&
          isTaskForToday(t, todayKey)
      )
      .sort((a, b) => PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority]);
    if (todayHighPending[0]) return todayHighPending[0];
    const todayAnyPending = tasks.filter((t) => !t.completed && isTaskForToday(t, todayKey));
    return todayAnyPending[0] ?? null;
  }, [tasks, todayKey, spotlitTaskId]);

  const dailyFocusVisual = useMemo(
    () =>
      dailyFocusTask
        ? resolveTaskVisual(dailyFocusTask)
        : resolveTaskVisual({ title: '', notes: '', visualTheme: 'default' }),
    [dailyFocusTask]
  );

  const dailyFocusVaultAccount = useMemo(
    () => (dailyFocusTask?.email ? findVaultAccountByEmail(accounts, dailyFocusTask.email) : null),
    [dailyFocusTask, accounts]
  );

  const visualStudioTask = useMemo(
    () => (visualStudioTaskId ? tasks.find((t) => t.id === visualStudioTaskId) ?? null : null),
    [tasks, visualStudioTaskId]
  );

  const dailyFocusCountdown = useMemo(
    () => (dailyFocusTask ? formatRelativeCountdown(dailyFocusTask, nowDate) : null),
    [dailyFocusTask, nowDate]
  );

  const emailDigest = useMemo(
    () => buildDailyEmailDigest(tasks, settings.savedEmail, todayFormatted),
    [tasks, settings.savedEmail, todayFormatted]
  );

  const focusQuickAdd = useCallback((withPriority?: Priority) => {
    if (withPriority) {
      setForcedPriority(withPriority);
    }
    if (activeView === 'vault') {
      setActiveView('today');
      window.setTimeout(() => {
        quickAddInputRef.current?.focus();
        quickAddInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 60);
      return;
    }
    quickAddInputRef.current?.focus();
    quickAddInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [activeView]);

  // Task CRUD Handlers
  const handleAddTask = useCallback(
    (draft: TaskDraft) => {
      const accentColor =
        draft.accentColor ?? pickNextAccentColor(tasksRef.current, draft.priority);
      const newTask = createTask({ ...draft, accentColor });
      setTasks((prev) => [newTask, ...prev]);
      setSpotlitTaskId(newTask.id);
      if (draft.email.trim()) {
        setSettings((prev) =>
          prev.savedEmail ? prev : { ...prev, savedEmail: draft.email.trim() }
        );
      }
      if (activeView === 'completed') {
        setActiveView('today');
      }
    },
    [activeView]
  );

  const handleSaveTaskVisual = useCallback(
    (taskId: string, update: { visualTheme?: TaskVisualThemeId; customImageUrl?: string }) => {
      setTasks((prev) =>
        prev.map((task) =>
          task.id === taskId
            ? {
                ...task,
                visualTheme: update.visualTheme,
                customImageUrl: update.customImageUrl,
              }
            : task
        )
      );
    },
    []
  );

  const handleToggleComplete = useCallback((id: string) => {
    const target = tasksRef.current.find((t) => t.id === id);
    const nextCompleted = target ? !target.completed : false;

    setTasks((prev) =>
      prev.map((task) => {
        if (task.id !== id) return task;
        return {
          ...task,
          completed: nextCompleted,
          completedAt: nextCompleted ? new Date().toISOString() : null,
          snoozedUntil: null,
        };
      })
    );

    // Bi-directional status sync: completing a Vault-linked task updates its Email Vault status
    if (target?.email.trim()) {
      const syncedVault = syncVaultAssignmentFromTaskCompletion(
        accountsRef.current,
        target.email,
        nextCompleted
      );
      if (syncedVault.didSync) {
        setAccounts(syncedVault.accounts);
        setBannerMessage(
          `Synced with Email Vault: ${target.email} marked ${nextCompleted ? 'Done' : 'Assigned'}.`
        );
        window.setTimeout(() => {
          setBannerMessage((prev) => (prev?.includes(target.email) ? null : prev));
        }, 3800);
      }
    }
  }, []);

  const handleUpdateTask = useCallback((id: string, draft: TaskDraft) => {
    setTasks((prev) =>
      prev.map((task) =>
        task.id === id
          ? {
              ...task,
              title: draft.title.trim(),
              email: draft.email.trim(),
              priority: draft.priority,
              dueDate: draft.dueDate || task.dueDate,
              reminderTime: draft.reminderTime.trim(),
              repeatDaily: draft.repeatDaily,
              notes: draft.notes.trim(),
              accentColor: draft.accentColor ?? task.accentColor,
              snoozedUntil: null,
            }
          : task
      )
    );
  }, []);

  const handleDeleteTask = useCallback((id: string) => {
    const target = tasksRef.current.find((task) => task.id === id) ?? null;
    setTasks((prev) => prev.filter((task) => task.id !== id));
    if (target) {
      if (undoTimerRef.current) {
        window.clearTimeout(undoTimerRef.current);
      }
      setDeletedUndo(target);
      undoTimerRef.current = window.setTimeout(() => {
        setDeletedUndo(null);
      }, 6000);
    }
  }, []);

  const handleUndoDelete = useCallback(() => {
    if (!deletedUndo) return;
    const restored = deletedUndo;
    setTasks((prev) => (prev.some((t) => t.id === restored.id) ? prev : [restored, ...prev]));
    setDeletedUndo(null);
    if (undoTimerRef.current) {
      window.clearTimeout(undoTimerRef.current);
      undoTimerRef.current = null;
    }
  }, [deletedUndo]);

  // Cross-App Sync Actions (Vault <-> Tasks)
  const handleJumpToVaultEmail = useCallback((email: string) => {
    setVaultMasterFilter('all');
    setVaultSearchQuery(email);
    setVaultStatusFilter('all');
    setActiveView('vault');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleFocusLinkedTaskByEmail = useCallback((email: string) => {
    const normalized = email.trim().toLowerCase();
    const matched =
      tasksRef.current.find(
        (t) => !t.completed && t.email.trim().toLowerCase() === normalized
      ) ?? tasksRef.current.find((t) => t.email.trim().toLowerCase() === normalized);

    if (matched) {
      setSpotlitTaskId(matched.id);
      setSearchQuery('');
      setPriorityFilter('all');
      setActiveView(
        matched.completed ? 'completed' : isTaskForToday(matched, getLocalDateKey()) ? 'today' : 'all'
      );
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      setActiveView('today');
    }
  }, []);

  const handleSelectTaskFromPalette = useCallback((task: Task) => {
    setSpotlitTaskId(task.id);
    setSearchQuery('');
    setPriorityFilter('all');
    setActiveView(
      task.completed ? 'completed' : isTaskForToday(task, getLocalDateKey()) ? 'today' : 'all'
    );
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleSendVaultAccountToTasks = useCallback(
    (account: EmailAccount, masterName: string) => {
      const draft = createTaskDraftFromVaultAccount(account, masterName, new Date());
      setPendingQuickAddDraft({
        id: Date.now(),
        draft,
        sourceLabel: masterName,
      });
      setHeaderAlertsOpen(false);
      if (activeView === 'vault' || activeView === 'completed') {
        setActiveView('today');
      }
      window.setTimeout(() => {
        quickAddInputRef.current?.focus();
        quickAddInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 80);

      if (bannerTimerRef.current) {
        window.clearTimeout(bannerTimerRef.current);
      }
      setBannerMessage(`Loaded "${draft.title}" into Quick add — review & click Save task.`);
      bannerTimerRef.current = window.setTimeout(() => {
        setBannerMessage(null);
      }, 4200);
    },
    [activeView]
  );

  // Email Vault CRUD & Live-Sync Handlers
  const applyVaultAccountsUpdate = useCallback(
    (nextAccounts: EmailAccount[], currentMasters: MasterGroup[] = mastersRef.current) => {
      setAccounts(nextAccounts);
      const map = Object.fromEntries(currentMasters.map((m) => [m.id, m]));
      const synced = syncTasksWithVaultAccounts(tasksRef.current, nextAccounts, map, new Date());
      if (synced.updatedTaskCount > 0) {
        setTasks(synced.tasks);
      }
    },
    []
  );

  const ensureMasterByName = useCallback((name: string): MasterGroup => {
    const normalized = name.trim().toLowerCase();
    const existing = mastersRef.current.find((m) => m.name.trim().toLowerCase() === normalized);
    if (existing) {
      return existing;
    }
    const created: MasterGroup = {
      id: generateId('master'),
      name: name.trim(),
      createdAt: new Date().toISOString(),
    };
    setMasters((prev) => [...prev, created]);
    return created;
  }, []);

  const handleAddEmailToMaster = useCallback(
    (payload: {
      masterId: string;
      email: string;
      taskName: string;
      assignment: AssignmentStatus;
      alertEnabled?: boolean;
      resetAt: string;
    }) => {
      const created: EmailAccount = {
        id: generateId('acc'),
        masterId: payload.masterId,
        email: payload.email,
        taskName: payload.taskName,
        assignment: payload.assignment,
        markedRed: false,
        alertEnabled: payload.alertEnabled ?? true,
        resetAt: payload.resetAt,
        notifiedAt: null,
        acknowledgedAt: null,
        createdAt: new Date().toISOString(),
      };
      applyVaultAccountsUpdate([created, ...accountsRef.current]);
    },
    [applyVaultAccountsUpdate]
  );

  const handleSaveAccountModal = useCallback(
    (payload: {
      id?: string;
      masterName: string;
      email: string;
      taskName: string;
      assignment: AssignmentStatus;
      alertEnabled: boolean;
      resetAt: string;
      renewAt: string | null;
    }) => {
      const master = ensureMasterByName(payload.masterName);
      const isFuture = Date.parse(payload.resetAt) > Date.now();
      let nextAccounts: EmailAccount[];

      if (payload.id) {
        nextAccounts = accountsRef.current.map((acc) =>
          acc.id === payload.id
            ? {
                ...acc,
                masterId: master.id,
                email: payload.email,
                taskName: payload.taskName,
                assignment: payload.assignment,
                alertEnabled: payload.alertEnabled,
                resetAt: payload.resetAt,
                renewAt: payload.renewAt,
                lastResetAt: isFuture ? null : acc.lastResetAt,
                notifiedAt: isFuture ? null : acc.notifiedAt,
              }
            : acc
        );
      } else {
        const created: EmailAccount = {
          id: generateId('acc'),
          masterId: master.id,
          email: payload.email,
          taskName: payload.taskName,
          assignment: payload.assignment,
          markedRed: false,
          alertEnabled: payload.alertEnabled,
          resetAt: payload.resetAt,
          renewAt: payload.renewAt,
          notifiedAt: null,
          acknowledgedAt: null,
          createdAt: new Date().toISOString(),
        };
        nextAccounts = [created, ...accountsRef.current];
      }

      applyVaultAccountsUpdate(nextAccounts);
      setAccountModalOpen(false);
      setEditingAccount(null);
    },
    [ensureMasterByName, applyVaultAccountsUpdate]
  );

  const handleSetAccountRenewDate = useCallback(
    (accountId: string, renewDateStr: string | null) => {
      const nextAccounts = setAccountRenewDate(accountsRef.current, accountId, renewDateStr);
      const updatedAcc = nextAccounts.find((a) => a.id === accountId);
      setAccounts(nextAccounts);

      if (bannerTimerRef.current) {
        window.clearTimeout(bannerTimerRef.current);
      }
      if (renewDateStr && updatedAcc?.renewAt) {
        const label = formatRenewDateLabel(updatedAcc.renewAt, Date.now());
        setBannerMessage(`Renew date set for ${updatedAcc.email} (${label}).`);
      } else if (updatedAcc) {
        setBannerMessage(`Renew date cleared for ${updatedAcc.email}.`);
      }
      bannerTimerRef.current = window.setTimeout(() => {
        setBannerMessage(null);
      }, 3200);
    },
    []
  );

  const handleSaveMaster = useCallback(
    (name: string, editingId?: string) => {
      if (editingId) {
        setMasters((prev) => prev.map((m) => (m.id === editingId ? { ...m, name } : m)));
      } else {
        ensureMasterByName(name);
      }
      setMasterModalOpen(false);
      setEditingMaster(null);
    },
    [ensureMasterByName]
  );

  const handleDeleteMaster = useCallback((masterId: string) => {
    setMasters((prev) => prev.filter((m) => m.id !== masterId));
    setAccounts((prev) => prev.filter((a) => a.masterId !== masterId));
  }, []);

  const handleDeleteAccount = useCallback((accountId: string) => {
    setAccounts((prev) => {
      const cleaned = unlinkAccount(prev, accountId);
      return cleaned.filter((a) => a.id !== accountId);
    });
  }, []);

  // Notifications, Settings & Digest Handlers
  const handleSaveEmail = useCallback((email: string) => {
    setSettings((prev) => ({ ...prev, savedEmail: email }));
  }, []);

  const handleRequestPushPermission = useCallback(async () => {
    const result = await requestBrowserNotificationPermission();
    setNotificationPermission(result);
    if (result === 'granted') {
      setSettings((prev) => ({ ...prev, pushEnabled: true }));
      setBannerMessage('Browser notification permission saved (popups stay quiet in-app).');
    } else if (result === 'denied') {
      setBannerMessage('Browser notifications are off. Alerts remain visible inside the app.');
    }
    if (bannerTimerRef.current) {
      window.clearTimeout(bannerTimerRef.current);
    }
    bannerTimerRef.current = window.setTimeout(() => {
      setBannerMessage(null);
    }, 3600);
  }, []);

  const handleTogglePushEnabled = useCallback(() => {
    setSettings((prev) => ({ ...prev, pushEnabled: !prev.pushEnabled }));
  }, []);

  const handleToggleSound = useCallback(() => {
    setSettings((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }));
  }, []);

  const handleSendTestNotification = useCallback(() => {
    const pendingCount = stats.pending;
    if (bannerTimerRef.current) {
      window.clearTimeout(bannerTimerRef.current);
    }
    setBannerMessage(
      pendingCount > 0
        ? `In-app status: ${pendingCount} pending ${pendingCount === 1 ? 'task' : 'tasks'} · ${
            accounts.length
          } Vault ${accounts.length === 1 ? 'email' : 'emails'} tracked.`
        : `In-app status: All tasks done · ${accounts.length} Vault emails tracked.`
    );
    bannerTimerRef.current = window.setTimeout(() => {
      setBannerMessage(null);
    }, 3600);
  }, [stats.pending, accounts.length]);

  const handleRemindTaskNow = useCallback((task: Task) => {
    setSpotlitTaskId(task.id);
    if (bannerTimerRef.current) {
      window.clearTimeout(bannerTimerRef.current);
    }
    setBannerMessage(
      `Focused "${task.title}"${
        task.reminderTime ? ` · ${formatTimeDisplay(task.reminderTime)}` : ''
      }`
    );
    bannerTimerRef.current = window.setTimeout(() => {
      setBannerMessage(null);
    }, 3200);
  }, []);

  const handleCopyDigest = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(emailDigest.body);
      setDigestCopied(true);
      window.setTimeout(() => setDigestCopied(false), 2500);
    } catch {
      setBannerMessage(
        'Unable to access clipboard directly. Use "Email Digest" to open your mail app.'
      );
    }
  }, [emailDigest.body]);

  const handleResetDailyTasks = useCallback(() => {
    setTasks((prev) => resetDailyTasksForNewDay(prev, getLocalDateKey()));
    setNotificationsOpen(false);
    setBannerMessage('Daily routine tasks have been reset to pending.');
    window.setTimeout(() => setBannerMessage(null), 4000);
  }, []);

  // Unified Export & Multi-Format Import (DayVault + Legacy Daily Workspace + Legacy DayRecall)
  const handleExportUnifiedJson = useCallback(() => {
    const content = serializeUnifiedBackup(
      {
        masters: mastersRef.current,
        accounts: accountsRef.current,
        resetAlerts: resetAlertsRef.current,
        tasks: tasksRef.current,
        externalEmailDirectory: externalDirRef.current,
        settings: settingsRef.current,
        sortBy,
      },
      Date.now()
    );
    const filename = `dayvault-full-backup-${getIstDateStr(Date.now())}.json`;
    const blob = new Blob([content], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    const msg = `Exported everything (${filename}) · ${tasksRef.current.length} tasks, ${mastersRef.current.length} masters, ${accountsRef.current.length} emails, ${resetAlertsRef.current.length} alerts & settings.`;
    setBannerMessage(msg);
    setVaultBackupFeedback({ type: 'success', message: msg });
    window.setTimeout(() => setBannerMessage(null), 4500);
  }, [sortBy]);

  const handleCopyUnifiedJson = useCallback(async () => {
    const content = serializeUnifiedBackup(
      {
        masters: mastersRef.current,
        accounts: accountsRef.current,
        resetAlerts: resetAlertsRef.current,
        tasks: tasksRef.current,
        externalEmailDirectory: externalDirRef.current,
        settings: settingsRef.current,
        sortBy,
      },
      Date.now()
    );
    try {
      await navigator.clipboard.writeText(content);
      setJsonCopied(true);
      window.setTimeout(() => setJsonCopied(false), 2500);
    } catch {
      setBannerMessage('Clipboard unavailable — use Export JSON to save the file.');
    }
  }, [sortBy]);

  const handleSyncRawJson = useCallback(
    (rawJson: string, sourceLabel: string): { ok: boolean; message: string } => {
      const parsed = parseUnifiedBackup(rawJson, settingsRef.current.savedEmail, Date.now());
      if (!parsed.ok) {
        return { ok: false, message: parsed.error };
      }

      if (parsed.kind === 'unified') {
        setMasters(parsed.masters);
        setAccounts(parsed.accounts);
        setResetAlerts(parsed.resetAlerts);

        const mergedTasks = mergeSyncedTasks(
          tasksRef.current,
          parsed.tasks,
          parsed.discoveredEmail
        );
        const mastersMap = Object.fromEntries(parsed.masters.map((m) => [m.id, m]));
        const syncedTasks = syncTasksWithVaultAccounts(
          mergedTasks.tasks,
          parsed.accounts,
          mastersMap,
          new Date()
        );
        setTasks(syncedTasks.tasks);

        if (parsed.externalEmailDirectory.length > 0) {
          const mergedDir = mergeEmailDirectory(
            externalDirRef.current,
            parsed.externalEmailDirectory
          );
          setExternalEmailDirectory(mergedDir.directory);
        }

        if (parsed.sortBy) {
          setSortBy(parsed.sortBy);
        }

        setSettings((prev) => ({
          ...prev,
          savedEmail:
            parsed.settings?.savedEmail !== undefined
              ? parsed.settings.savedEmail
              : prev.savedEmail || mergedTasks.discoveredEmail || '',
          syncUrl: parsed.settings?.syncUrl ?? prev.syncUrl,
          autoSyncMinutes: parsed.settings?.autoSyncMinutes ?? prev.autoSyncMinutes,
          soundEnabled:
            parsed.settings?.soundEnabled ?? parsed.prefs?.soundEnabled ?? prev.soundEnabled,
          pushEnabled:
            parsed.settings?.pushEnabled ?? parsed.prefs?.desktopAlertsEnabled ?? prev.pushEnabled,
          lastSyncedAt: new Date().toISOString(),
        }));

        return {
          ok: true,
          message: `Restored full DayVault backup from ${sourceLabel}: ${parsed.masters.length} masters, ${parsed.accounts.length} emails, ${syncedTasks.tasks.length} tasks, ${parsed.resetAlerts.length} alerts & settings.`,
        };
      }

      if (parsed.kind === 'vault_only') {
        setMasters(parsed.masters);
        setAccounts(parsed.accounts);
        setResetAlerts(parsed.resetAlerts);

        const mastersMap = Object.fromEntries(parsed.masters.map((m) => [m.id, m]));
        const synced = syncTasksWithVaultAccounts(
          tasksRef.current,
          parsed.accounts,
          mastersMap,
          new Date()
        );
        if (synced.updatedTaskCount > 0) {
          setTasks(synced.tasks);
        }

        setSettings((prev) => ({
          ...prev,
          lastSyncedAt: new Date().toISOString(),
        }));

        const taskNote =
          synced.updatedTaskCount > 0
            ? ` Auto-updated time on ${synced.updatedTaskCount} linked ${
                synced.updatedTaskCount === 1 ? 'task' : 'tasks'
              }.`
            : '';

        return {
          ok: true,
          message: `Imported Email Vault backup from ${sourceLabel}: ${parsed.masters.length} masters, ${parsed.accounts.length} emails live-synced.${taskNote}`,
        };
      }

      // Legacy DayRecall or external directory/task JSON
      let nextDir = externalDirRef.current;
      let dirAdded = 0;
      let dirUpdated = 0;
      if (parsed.directoryEntries.length > 0) {
        const mergedDir = mergeEmailDirectory(externalDirRef.current, parsed.directoryEntries);
        nextDir = mergedDir.directory;
        dirAdded = mergedDir.added;
        dirUpdated = mergedDir.updated;
        setExternalEmailDirectory(nextDir);
      }

      if (parsed.kind === 'directory_only') {
        const { tasks: refreshedTasks, updatedTaskCount } = syncExistingTasksWithDirectory(
          tasksRef.current,
          nextDir
        );
        if (updatedTaskCount > 0) {
          setTasks(refreshedTasks);
        }
        setSettings((prev) => ({ ...prev, lastSyncedAt: new Date().toISOString() }));
        return {
          ok: true,
          message: `Synced ${parsed.directoryEntries.length} external email times from ${sourceLabel} (${dirAdded} new, ${dirUpdated} updated).`,
        };
      }

      const mergedTasks = mergeSyncedTasks(
        tasksRef.current,
        parsed.tasks,
        parsed.discoveredEmail
      );
      setTasks(mergedTasks.tasks);
      setSettings((prev) => ({
        ...prev,
        savedEmail: prev.savedEmail || mergedTasks.discoveredEmail || '',
        lastSyncedAt: new Date().toISOString(),
      }));

      return {
        ok: true,
        message: `Synced from ${sourceLabel}: ${mergedTasks.added} tasks added, ${mergedTasks.updated} updated, ${mergedTasks.unchanged} unchanged.`,
      };
    },
    []
  );

  const handleVaultImportFile = useCallback(
    async (file: File) => {
      try {
        const rawText = await file.text();
        const result = handleSyncRawJson(rawText, file.name);
        setVaultBackupFeedback({
          type: result.ok ? 'success' : 'error',
          message: result.message,
        });
      } catch {
        setVaultBackupFeedback({
          type: 'error',
          message: 'Could not read the selected JSON backup file.',
        });
      }
    },
    [handleSyncRawJson]
  );

  const handleClearExternalDirectory = useCallback(() => {
    setExternalEmailDirectory([]);
  }, []);

  const handleClearAllWorkspaceData = useCallback(() => {
    clearAllUnifiedWorkspaceData();
    setTasks([]);
    setMasters([]);
    setAccounts([]);
    setResetAlerts([]);
    setExternalEmailDirectory([]);
    setDeletedUndo(null);
    setPendingQuickAddDraft(null);
    setSearchQuery('');
    setPriorityFilter('all');
    setVaultSearchQuery('');
    setVaultStatusFilter('all');
    setVaultMasterFilter('all');
    setSettings(createEmptySettings(getLocalDateKey()));
    setSyncModalOpen(false);
    if (bannerTimerRef.current) {
      window.clearTimeout(bannerTimerRef.current);
    }
    setBannerMessage('Workspace cleared — starting fresh with zero data.');
    bannerTimerRef.current = window.setTimeout(() => {
      setBannerMessage(null);
    }, 3600);
  }, []);

  const handleSaveSyncConfig = useCallback((syncUrl: string, autoSyncMinutes: number) => {
    setSettings((prev) => ({
      ...prev,
      syncUrl,
      autoSyncMinutes,
    }));
  }, []);

  const handleTriggerUrlSync = useCallback(
    async (urlOverride?: string): Promise<{ ok: boolean; message: string }> => {
      const targetUrl = (urlOverride ?? settingsRef.current.syncUrl).trim();
      if (!targetUrl) {
        return { ok: false, message: 'Enter a valid JSON sync URL first.' };
      }
      setIsSyncingUrl(true);
      try {
        const res = await fetch(targetUrl, {
          headers: { Accept: 'application/json' },
        });
        if (!res.ok) {
          return {
            ok: false,
            message: `Sync endpoint returned HTTP ${res.status}. Verify the URL allows public/CORS JSON reads.`,
          };
        }
        const text = await res.text();
        return handleSyncRawJson(text, 'live URL');
      } catch {
        return {
          ok: false,
          message:
            'Could not reach the sync URL (network or CORS blocked). You can still import/paste JSON directly.',
        };
      } finally {
        setIsSyncingUrl(false);
      }
    },
    [handleSyncRawJson]
  );

  useEffect(() => {
    if (!settings.syncUrl || settings.autoSyncMinutes <= 0) return;
    const ms = settings.autoSyncMinutes * 60_000;
    const timer = window.setInterval(() => {
      handleTriggerUrlSync();
    }, ms);
    return () => window.clearInterval(timer);
  }, [settings.syncUrl, settings.autoSyncMinutes, handleTriggerUrlSync]);

  const openSyncBackupModal = useCallback(() => {
    setSyncModalOpen(true);
  }, []);

  const showStatusToast = useCallback((message: string, durationMs = 3200) => {
    setBannerMessage(message);
    if (bannerTimerRef.current) {
      window.clearTimeout(bannerTimerRef.current);
    }
    bannerTimerRef.current = window.setTimeout(() => {
      setBannerMessage((prev) => (prev === message ? null : prev));
      bannerTimerRef.current = null;
    }, durationMs);
  }, []);

  const handleMarkAllNotifications = useCallback(() => {
    setResetAlerts((prev) => prev.map((a) => ({ ...a, read: true })));
    setAccounts((prev) => dismissAllResetReady(prev, Date.now()));
    showStatusToast('All reset alerts marked read.');
  }, [showStatusToast]);

  const handleMarkSingleAlertRead = useCallback((alertId: string) => {
    setResetAlerts((prev) =>
      prev.map((a) => (a.id === alertId ? { ...a, read: true } : a))
    );
  }, []);

  const handleCardPointerMove = useCallback((e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
  }, []);

  const emptyCopy = searchQuery.trim()
    ? {
        title: `No matches for "${searchQuery.trim()}"`,
        subtitle: 'Try a different task keyword or email address, or clear the search box.',
      }
    : priorityFilter !== 'all'
      ? {
          title: `No ${PRIORITY_LABEL[priorityFilter].toLowerCase()} priority tasks`,
          subtitle: 'Switch the priority filter or add a new task in Quick add.',
        }
      : EMPTY_VIEW_COPY[taskViewTab];

  return (
    <div id="top" className="min-h-screen apple-canvas text-slate-100 flex">
      {/* Left Unified Navigation Sidebar */}
      <Sidebar
        activeView={activeView}
        onSelectView={setActiveView}
        stats={stats}
        vaultAccountCount={accounts.length}
        vaultReadyCount={totalReadyCount}
        nextResetLabel={sidebarNextResetLabel}
        unreadResetAlerts={unreadResetAlertsCount}
        liveIstClock={liveIstClock}
        savedEmail={settings.savedEmail}
        pushEnabled={settings.pushEnabled}
        onOpenCommandPalette={() => setCommandPaletteOpen(true)}
        onOpenNotifications={() => setNotificationsOpen(true)}
        onOpenSyncBackup={openSyncBackupModal}
        onEmailCopied={handleEmailCopied}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      {/* Main Content Workspace */}
      <main className="flex-1 min-w-0">
        <div className="max-w-[1180px] mx-auto px-4 sm:px-8 lg:px-10 pt-0 sm:pt-0 lg:pt-8 pb-24 lg:pb-16 space-y-4 sm:space-y-6">
          {/* Sleek Sticky Mobile Frosted Top Bar */}
          <div
            data-testid="mobile-top-bar"
            className="flex lg:hidden items-center justify-between -mx-4 sm:-mx-8 px-4 sm:px-8 h-[52px] sticky top-0 z-30 apple-mobile-topbar"
          >
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-[9px] apple-app-badge flex items-center justify-center">
                <Check className="w-3.5 h-3.5 text-white stroke-[2.75] relative z-10" aria-hidden="true" />
              </span>
              <span className="font-display text-[17px] font-bold tracking-tight bg-gradient-to-b from-white to-slate-200 bg-clip-text text-transparent">
                DayVault
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setCommandPaletteOpen(true)}
                aria-label="Open unified search"
                className="w-9 h-9 inline-flex items-center justify-center text-slate-200 apple-btn-glass rounded-xl active:scale-95 transition-transform"
              >
                <Search className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={openSyncBackupModal}
                aria-label="Open Sync and Backup"
                className="w-9 h-9 inline-flex items-center justify-center text-slate-200 apple-btn-glass rounded-xl active:scale-95 transition-transform"
              >
                <RefreshCw className="w-4 h-4" aria-hidden="true" />
              </button>
              <ResetAlertsPopover
                variant="icon"
                accounts={accounts}
                mastersById={mastersById}
                resetAlerts={resetAlerts}
                liveAlertsCount={0}
                nowMs={nowMs}
                linkedTaskEmails={linkedTaskEmails}
                onMarkAll={handleMarkAllNotifications}
                onMarkSingleAlertRead={handleMarkSingleAlertRead}
                onClearResetAlertsLog={() => setResetAlerts([])}
                onDismissSingleResetReady={(id) =>
                  setAccounts((prev) => dismissResetReady(prev, id))
                }
                onJumpToVaultEmail={handleJumpToVaultEmail}
                onSendToTasks={handleSendVaultAccountToTasks}
                onFocusLinkedTaskByEmail={handleFocusLinkedTaskByEmail}
                onOpenVault={() => setActiveView('vault')}
                onOpenAlertSettings={() => setNotificationsOpen(true)}
              />
            </div>
          </div>

          {activeView === 'vault' ? (
            /* EMAIL VAULT VIEW (Merged Daily Workspace / ResetVault) */
            <motion.div
              key="vault-view"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            >
              <EmailVaultView
                masters={masters}
                visibleMasters={visibleMasters}
                accounts={accounts}
                visibleAccounts={visibleVaultAccounts}
                nowMs={nowMs}
                liveIstClock={liveIstClock}
                totalReadyCount={totalReadyCount}
                linkedTaskEmails={linkedTaskEmails}
                selectedMasterFilter={activeVaultMasterFilter}
                onSelectMasterFilter={setVaultMasterFilter}
                searchQuery={vaultSearchQuery}
                onSearchChange={setVaultSearchQuery}
                statusFilter={vaultStatusFilter}
                onStatusFilterChange={setVaultStatusFilter}
                isFiltered={isVaultFiltered}
                draggedMasterId={draggedMasterId}
                dragOverMasterId={dragOverMasterId}
                onDragMasterStart={(id) => {
                  setDraggedMasterId(id);
                  setDragOverMasterId(null);
                }}
                onDragMasterOver={(id) => setDragOverMasterId(id)}
                onDropMaster={(targetId) => {
                  if (draggedMasterId && draggedMasterId !== targetId) {
                    setMasters((prev) => reorderMasters(prev, draggedMasterId, targetId));
                  }
                  setDraggedMasterId(null);
                  setDragOverMasterId(null);
                }}
                onDragMasterEnd={() => {
                  setDraggedMasterId(null);
                  setDragOverMasterId(null);
                }}
                onMoveMasterStep={(id, dir) => setMasters((prev) => moveMasterStep(prev, id, dir))}
                onReorderAccount={(src, tgt) =>
                  setAccounts((prev) => reorderAccountInMaster(prev, src, tgt))
                }
                onMoveAccountStep={(id, dir) =>
                  setAccounts((prev) => moveAccountStepInMaster(prev, id, dir))
                }
                onToggleMarkedRed={(id) => setAccounts((prev) => toggleAccountMarkedRed(prev, id))}
                onToggleAlertEnabled={(id) =>
                  setAccounts((prev) => toggleAccountAlertEnabled(prev, id))
                }
                onDismissResetReady={(id) => setAccounts((prev) => dismissResetReady(prev, id))}
                onLinkAccounts={(src, tgt) =>
                  setAccounts((prev) => linkAccountsInMaster(prev, src, tgt))
                }
                onUnlinkAccount={(id) => setAccounts((prev) => unlinkAccount(prev, id))}
                onCycleLinkColor={(groupId) =>
                  setAccounts((prev) => cycleLinkGroupColor(prev, groupId))
                }
                onAddEmailToMaster={handleAddEmailToMaster}
                onChangeAssignment={(accountId, assignment) =>
                  setAccounts((prev) =>
                    prev.map((acc) => (acc.id === accountId ? { ...acc, assignment } : acc))
                  )
                }
                onSetRenewDate={handleSetAccountRenewDate}
                onOpenNewMaster={() => {
                  setEditingMaster(null);
                  setMasterModalOpen(true);
                }}
                onRenameMaster={(m) => {
                  setEditingMaster(m);
                  setMasterModalOpen(true);
                }}
                onDeleteMaster={handleDeleteMaster}
                onEditAccount={(acc) => {
                  setEditingAccount(acc);
                  setAccountModalOpen(true);
                }}
                onDeleteAccount={handleDeleteAccount}
                onSendToTasks={handleSendVaultAccountToTasks}
                onFocusLinkedTaskByEmail={handleFocusLinkedTaskByEmail}
                onExportUnifiedBackup={handleExportUnifiedJson}
                onImportBackupFile={handleVaultImportFile}
                backupFeedback={vaultBackupFeedback}
                onDismissBackupFeedback={() => setVaultBackupFeedback(null)}
                headerActions={
                  <div className="hidden sm:block">
                    <ResetAlertsPopover
                      variant="header"
                      accounts={accounts}
                      mastersById={mastersById}
                      resetAlerts={resetAlerts}
                      liveAlertsCount={0}
                      nowMs={nowMs}
                      linkedTaskEmails={linkedTaskEmails}
                      onMarkAll={handleMarkAllNotifications}
                      onMarkSingleAlertRead={handleMarkSingleAlertRead}
                      onClearResetAlertsLog={() => setResetAlerts([])}
                      onDismissSingleResetReady={(id) =>
                        setAccounts((prev) => dismissResetReady(prev, id))
                      }
                      onJumpToVaultEmail={handleJumpToVaultEmail}
                      onSendToTasks={handleSendVaultAccountToTasks}
                      onFocusLinkedTaskByEmail={handleFocusLinkedTaskByEmail}
                      onOpenVault={() => setActiveView('vault')}
                      onOpenAlertSettings={() => setNotificationsOpen(true)}
                    />
                  </div>
                }
              />
            </motion.div>
          ) : (
            /* DAILY TASKS WORKSPACE VIEW (Merged DayRecall + Live Vault Sync) */
            <motion.div
              key="tasks-view"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-4 sm:space-y-6"
            >
              {/* Page Title Header */}
              <header className="flex items-end justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[12.5px] sm:text-sm text-slate-400 font-normal flex items-center gap-1.5 sm:gap-2 min-h-[18px] whitespace-nowrap overflow-hidden">
                    <span className="truncate">{todayFormatted}</span>
                    {totalReadyCount > 0 && (
                      <>
                        <span aria-hidden="true" className="text-slate-600 shrink-0">
                          ·
                        </span>
                        <button
                          type="button"
                          onClick={() => setHeaderAlertsOpen(true)}
                          className="inline-flex items-center gap-1 text-[11.5px] sm:text-xs font-mono font-medium text-emerald-300 hover:text-emerald-200 transition-colors cursor-pointer shrink-0"
                        >
                          <KeyRound className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" aria-hidden="true" />
                          <span className="hidden sm:inline">
                            {totalReadyCount} Vault {totalReadyCount === 1 ? 'limit' : 'limits'} reset
                          </span>
                          <span className="sm:hidden">{totalReadyCount} ready</span>
                        </button>
                      </>
                    )}
                  </p>
                  <h1 className="mt-0.5 sm:mt-1 font-display text-[28px] sm:text-[42px] font-bold tracking-tight bg-gradient-to-b from-white via-white to-slate-300 bg-clip-text text-transparent leading-tight">
                    {VIEW_HEADINGS[taskViewTab]}
                  </h1>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  <div className="hidden sm:block">
                    <ResetAlertsPopover
                      variant="header"
                      externalOpen={headerAlertsOpen}
                      onExternalOpenChange={setHeaderAlertsOpen}
                      accounts={accounts}
                      mastersById={mastersById}
                      resetAlerts={resetAlerts}
                      liveAlertsCount={0}
                      nowMs={nowMs}
                      linkedTaskEmails={linkedTaskEmails}
                      onMarkAll={handleMarkAllNotifications}
                      onMarkSingleAlertRead={handleMarkSingleAlertRead}
                      onClearResetAlertsLog={() => setResetAlerts([])}
                      onDismissSingleResetReady={(id) =>
                        setAccounts((prev) => dismissResetReady(prev, id))
                      }
                      onJumpToVaultEmail={handleJumpToVaultEmail}
                      onSendToTasks={handleSendVaultAccountToTasks}
                      onFocusLinkedTaskByEmail={handleFocusLinkedTaskByEmail}
                      onOpenVault={() => setActiveView('vault')}
                      onOpenAlertSettings={() => setNotificationsOpen(true)}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => focusQuickAdd()}
                    className="inline-flex items-center gap-1.5 sm:gap-2 px-3.5 sm:px-4 py-2 sm:py-2.5 text-[13px] sm:text-sm font-semibold text-white apple-btn-primary rounded-xl whitespace-nowrap shrink-0 active:scale-[0.98] transition-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7279FF] cursor-pointer"
                  >
                    <Plus className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
                    <span className="sm:hidden">Add</span>
                    <span className="hidden sm:inline">Add task</span>
                    <kbd className="hidden sm:inline-flex apple-kbd ml-0.5" aria-hidden="true">
                      N
                    </kbd>
                  </button>
                </div>
              </header>

              {/* Daily Focus Hero Banner with Smart Artwork + Daily Completion Ring */}
              <section
                aria-label="Daily focus"
                data-testid="daily-focus-hero"
                className="relative overflow-hidden rounded-[20px] sm:rounded-[22px] apple-glass-hero min-h-[164px] sm:min-h-[228px] flex items-end"
              >
                <TaskArtwork
                  themeId={dailyFocusVisual.theme.id}
                  customImageUrl={dailyFocusVisual.customImageUrl}
                  taskTitle={dailyFocusTask?.title ?? ''}
                  alt={
                    dailyFocusTask?.title
                      ? `${dailyFocusTask.title} cover visual`
                      : dailyFocusVisual.theme.label
                  }
                  className="absolute inset-0 w-full h-full"
                />

                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-r from-[#090B13]/92 via-[#090B13]/72 to-[#090B13]/34 z-10 pointer-events-none"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#090B13]/88 via-transparent to-transparent z-10 pointer-events-none"
                />

                <div className="relative z-20 w-full p-4 sm:p-7 flex flex-col sm:flex-row sm:items-end justify-between gap-3.5 sm:gap-6">
                  <div className="max-w-xl min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="inline-flex items-center gap-1.5 sm:gap-2 text-[11.5px] sm:text-xs font-medium text-indigo-200/90">
                          <Target className="w-3.5 h-3.5 text-[#A7AEFF] shrink-0" aria-hidden="true" />
                          <span>Daily focus</span>
                          {dailyFocusTask && dailyFocusVisual.theme.id !== 'default' && (
                            <>
                              <span aria-hidden="true" className="text-slate-500">
                                ·
                              </span>
                              <span className="text-slate-300/90 truncate">
                                {dailyFocusVisual.theme.label}
                              </span>
                            </>
                          )}
                        </p>

                        {dailyFocusTask ? (
                          <h2 className="mt-1 sm:mt-2 font-display text-[21px] sm:text-[31px] font-bold tracking-tight bg-gradient-to-b from-white to-slate-200 bg-clip-text text-transparent leading-tight break-words">
                            {dailyFocusTask.title}
                          </h2>
                        ) : (
                          <h2 className="mt-1 sm:mt-2 font-display text-[21px] sm:text-[31px] font-bold tracking-tight bg-gradient-to-b from-white to-slate-200 bg-clip-text text-transparent leading-tight">
                            {stats.todayTotal > 0 && stats.todayCount === 0
                              ? 'All caught up for today'
                              : "What's first today?"}
                          </h2>
                        )}
                      </div>

                      {/* Compact Daily Ring inline on mobile to save vertical height */}
                      <div className="sm:hidden shrink-0">
                        <DailyProgressRing
                          completed={stats.todayCompleted}
                          total={stats.todayTotal}
                          percent={stats.todayProgressRate}
                        />
                      </div>
                    </div>

                    {dailyFocusTask ? (
                      <>
                        <p className="mt-1.5 sm:mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px] sm:text-xs text-slate-200/90">
                          <span className="font-medium text-white">
                            {PRIORITY_LABEL[dailyFocusTask.priority]} priority
                          </span>
                          {dailyFocusTask.reminderTime && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums text-sky-200">
                                {formatTimeDisplay(dailyFocusTask.reminderTime)}
                              </span>
                            </>
                          )}
                          {dailyFocusCountdown && (
                            <span
                              className={`font-mono text-[11px] tabular-nums font-medium ${
                                dailyFocusCountdown.tone === 'overdue'
                                  ? 'text-rose-300'
                                  : 'text-emerald-300'
                              }`}
                            >
                              ({dailyFocusCountdown.label})
                            </span>
                          )}
                          {dailyFocusTask.email && (
                            <>
                              <span aria-hidden="true" className="hidden sm:inline">
                                ·
                              </span>
                              <CopyableEmail
                                email={dailyFocusTask.email}
                                onCopied={handleEmailCopied}
                                className="text-slate-200"
                                maxWidthClass="max-w-[200px] sm:max-w-[230px]"
                              />
                            </>
                          )}
                          {dailyFocusVaultAccount && (
                            <button
                              type="button"
                              onClick={() =>
                                handleJumpToVaultEmail(dailyFocusVaultAccount.email)
                              }
                              className="inline-flex items-center gap-1 font-mono text-[11px] text-emerald-300 hover:text-emerald-200 transition-colors cursor-pointer whitespace-nowrap"
                            >
                              <KeyRound className="w-3 h-3 shrink-0" aria-hidden="true" />
                              <span>
                                {mastersById[dailyFocusVaultAccount.masterId]?.name ?? 'Vault'} ·{' '}
                                {getAccountStatus(dailyFocusVaultAccount, nowMs) === 'reset_ready'
                                  ? 'Limit Reset'
                                  : formatCountdown(dailyFocusVaultAccount.resetAt, nowMs)}
                              </span>
                            </button>
                          )}
                        </p>
                        <div className="mt-3 sm:mt-4 flex items-center gap-2 sm:gap-2.5 overflow-x-auto no-scrollbar">
                          <button
                            type="button"
                            onClick={() => handleToggleComplete(dailyFocusTask.id)}
                            className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1.5 sm:py-2 text-xs font-medium text-white apple-btn-glass rounded-xl whitespace-nowrap shrink-0 active:scale-[0.98] transition-transform cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            <span className="sm:hidden">Complete</span>
                            <span className="hidden sm:inline">Mark focus complete</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const isDoodle =
                                !dailyFocusVisual.customImageUrl &&
                                dailyFocusVisual.theme.id === 'doodle';
                              handleSaveTaskVisual(dailyFocusTask.id, {
                                visualTheme: isDoodle ? undefined : 'doodle',
                                customImageUrl: undefined,
                              });
                            }}
                            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 sm:py-2 text-xs font-medium text-slate-200 hover:text-white bg-black/35 hover:bg-black/50 border border-white/[0.16] backdrop-blur-md rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <PenTool className="w-3.5 h-3.5 text-sky-300" aria-hidden="true" />
                            <span className="sm:hidden">
                              {!dailyFocusVisual.customImageUrl &&
                              dailyFocusVisual.theme.id === 'doodle'
                                ? 'Scene'
                                : 'Art'}
                            </span>
                            <span className="hidden sm:inline">
                              {!dailyFocusVisual.customImageUrl &&
                              dailyFocusVisual.theme.id === 'doodle'
                                ? 'Scene image'
                                : 'Text art'}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setVisualStudioTaskId(dailyFocusTask.id)}
                            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 sm:py-2 text-xs font-medium text-slate-200 hover:text-white bg-black/35 hover:bg-black/50 border border-white/[0.16] backdrop-blur-md rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <ImageIcon className="w-3.5 h-3.5 text-[#B4BCFF]" aria-hidden="true" />
                            <span className="sm:hidden">Cover</span>
                            <span className="hidden sm:inline">Change image</span>
                          </button>
                        </div>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => focusQuickAdd('high')}
                        className="mt-3 sm:mt-4 inline-flex items-center gap-2 px-3.5 sm:px-4 py-1.5 sm:py-2 text-xs font-medium text-white apple-btn-glass rounded-xl whitespace-nowrap cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        Set a priority task
                      </button>
                    )}
                  </div>

                  {/* Desktop/Tablet Apple Watch-Style Daily Completion Ring */}
                  <div className="hidden sm:block self-end">
                    <DailyProgressRing
                      completed={stats.todayCompleted}
                      total={stats.todayTotal}
                      percent={stats.todayProgressRate}
                    />
                  </div>
                </div>
              </section>

              {/* 2-Column Main Workspace: My tasks (Left) + Quick add & Unified Sync (Right) */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
                {/* Left Column: My tasks */}
                <section aria-labelledby="my-tasks-heading" className="lg:col-span-7 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div className="flex items-center justify-between sm:justify-start gap-2.5">
                      <div className="flex items-center gap-2">
                        <h2
                          id="my-tasks-heading"
                          className="font-display text-[18px] sm:text-xl font-bold text-white"
                        >
                          My tasks
                        </h2>
                        <span
                          data-testid="tasks-count"
                          className="inline-flex items-center justify-center min-w-[24px] h-[22px] sm:min-w-[26px] sm:h-[24px] px-1.5 sm:px-2 font-mono text-xs font-medium tabular-nums text-slate-200 apple-icon-tile rounded-lg"
                        >
                          {visibleTasks.length}
                        </span>
                      </div>
                    </div>

                    {/* Balanced Frosted Search + Sort + Priority Filter */}
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2 w-full sm:w-auto">
                      <div className="relative w-full sm:w-44">
                        <Search
                          className="w-3.5 h-3.5 text-slate-500 absolute left-3 sm:left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                          aria-hidden="true"
                        />
                        <label htmlFor="task-search-input" className="sr-only">
                          Search tasks or email
                        </label>
                        <input
                          ref={searchInputRef}
                          id="task-search-input"
                          type="search"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Search tasks or email..."
                          className="w-full pl-8.5 sm:pl-8 pr-7 py-2 sm:py-1.5 text-xs apple-input border border-white/[0.11] rounded-xl sm:rounded-lg text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#7C83FF]"
                        />
                        {searchQuery && (
                          <button
                            type="button"
                            onClick={() => setSearchQuery('')}
                            aria-label="Clear search"
                            className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-white rounded"
                          >
                            <X className="w-3 h-3" aria-hidden="true" />
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-2 sm:flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setSortBy((prev) =>
                              prev === 'priority' ? 'time' : prev === 'time' ? 'custom' : 'priority'
                            )
                          }
                          aria-label={`Sort tasks (currently ${sortBy})`}
                          title="Cycle sort: Priority, Time, or Custom drag order"
                          className={`inline-flex items-center justify-center sm:justify-start gap-1.5 px-2.5 py-2 sm:py-1.5 text-xs font-medium apple-input border rounded-xl sm:rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                            sortBy === 'custom'
                              ? 'text-sky-200 border-sky-400/40'
                              : 'text-slate-300 hover:text-white border-white/[0.11]'
                          }`}
                        >
                          <ArrowUpDown className="w-3 h-3 text-[#B4BCFF] shrink-0" aria-hidden="true" />
                          <span>
                            {sortBy === 'priority'
                              ? 'Priority'
                              : sortBy === 'time'
                                ? 'Time'
                                : 'Custom'}
                          </span>
                        </button>

                        <div className="relative flex items-center">
                          <SlidersHorizontal
                            className="w-3 h-3 text-slate-400 absolute left-2.5 pointer-events-none"
                            aria-hidden="true"
                          />
                          <label htmlFor="priority-filter-select" className="sr-only">
                            Filter by priority
                          </label>
                          <select
                            id="priority-filter-select"
                            value={priorityFilter}
                            onChange={(e) => setPriorityFilter(e.target.value as Priority | 'all')}
                            className="w-full sm:w-auto pl-7 pr-2.5 py-2 sm:py-1.5 text-xs font-medium text-slate-200 apple-input border border-white/[0.11] rounded-xl sm:rounded-lg focus:outline-none focus:border-[#7C83FF] cursor-pointer"
                          >
                            <option value="all" className="bg-[#191B24] text-slate-100">
                              All priorities
                            </option>
                            {ALL_PRIORITIES.map((level) => (
                              <option
                                key={level}
                                value={level}
                                className="bg-[#191B24] text-slate-100"
                              >
                                {PRIORITY_LABEL[level]}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Luminous Multi-Color Apple Glass Tasks Card */}
                  <div
                    onMouseMove={handleCardPointerMove}
                    className={`apple-glass-card apple-spotlight rounded-2xl ${
                      draggingTaskId ? 'overflow-visible' : 'overflow-hidden'
                    }`}
                  >
                    {visibleTasks.length === 0 ? (
                      <div className="px-6 py-16 text-center flex flex-col items-center justify-center">
                        <span className="w-12 h-12 rounded-xl apple-icon-tile flex items-center justify-center text-[#B4BCFF] mb-4">
                          <Layers className="w-5 h-5" aria-hidden="true" />
                        </span>
                        <strong className="font-display text-[15px] font-semibold text-white">
                          {emptyCopy.title}
                        </strong>
                        <p className="mt-1.5 text-xs text-slate-400 max-w-xs">
                          {emptyCopy.subtitle}
                        </p>
                      </div>
                    ) : (
                      <ul
                        data-testid="task-list-scroll"
                        className="divide-y divide-white/[0.08] max-h-[520px] lg:max-h-[620px] overflow-y-auto overscroll-contain apple-scroll-area"
                        aria-label="Task list"
                      >
                        {visibleTasks.map((task, index) => {
                          const matchedVaultAccount = task.email
                            ? findVaultAccountByEmail(accounts, task.email)
                            : null;
                          const matchedMasterName = matchedVaultAccount
                            ? mastersById[matchedVaultAccount.masterId]?.name
                            : undefined;

                          return (
                            <TaskRow
                              key={task.id}
                              task={task}
                              rowIndex={index}
                              now={nowDate}
                              nowMs={nowMs}
                              isSpotlit={dailyFocusTask?.id === task.id}
                              isDragging={draggingTaskId === task.id}
                              dragOffsetY={draggingTaskId === task.id ? dragOffsetY : 0}
                              canReorder={taskViewTab !== 'completed'}
                              registerRowRef={registerRowRef}
                              emailDirectory={unifiedEmailDirectory}
                              vaultAccount={matchedVaultAccount}
                              vaultMasterName={matchedMasterName}
                              onJumpToVaultEmail={handleJumpToVaultEmail}
                              onToggleComplete={handleToggleComplete}
                              onUpdateTask={handleUpdateTask}
                              onDeleteTask={handleDeleteTask}
                              onRemindNow={handleRemindTaskNow}
                              onSpotlightTask={(t) => setSpotlitTaskId(t.id)}
                              onEmailCopied={handleEmailCopied}
                              onDragStartPointer={handleDragStartPointer}
                              onMoveTaskStep={handleMoveTaskStep}
                            />
                          );
                        })}
                      </ul>
                    )}
                  </div>
                </section>

                {/* Right Column: Quick add + Live Vault Pulse */}
                <div className="lg:col-span-5 space-y-6">
                  <VaultPulseCard
                    items={vaultPulseItems}
                    totalAccountCount={vaultPulseItems.length}
                    readyCount={vaultPulseItems.filter((item) => item.status === 'reset_ready').length}
                    liveIstClock={liveIstClock}
                    nowMs={nowMs}
                    linkedTaskEmails={linkedTaskEmails}
                    onOpenVault={() => setActiveView('vault')}
                    onJumpToVaultEmail={handleJumpToVaultEmail}
                    onDismissResetReady={(id) =>
                      setAccounts((prev) => dismissResetReady(prev, id))
                    }
                    onSendToTasks={handleSendVaultAccountToTasks}
                    onFocusLinkedTaskByEmail={handleFocusLinkedTaskByEmail}
                    onEmailCopied={handleEmailCopied}
                  />

                  <QuickAddPanel
                    emailDirectory={unifiedEmailDirectory}
                    forcedPriority={forcedPriority}
                    onConsumeForcedPriority={() => setForcedPriority(null)}
                    prefillDraft={pendingQuickAddDraft}
                    onConsumePrefillDraft={() => setPendingQuickAddDraft(null)}
                    onAddTask={handleAddTask}
                    inputRef={quickAddInputRef}
                  />
                </div>
              </div>
            </motion.div>
          )}
        </div>
      </main>

      {/* Unified Alerts & Settings Modal (Task Reminders + Vault Reset History) */}
      <NotificationsModal
        open={notificationsOpen}
        onClose={() => setNotificationsOpen(false)}
        settings={settings}
        notificationPermission={notificationPermission}
        resetAlerts={resetAlerts}
        onMarkAllResetAlertsRead={() =>
          setResetAlerts((prev) => prev.map((a) => ({ ...a, read: true })))
        }
        onClearAllResetAlerts={() => setResetAlerts([])}
        onJumpToVaultEmail={handleJumpToVaultEmail}
        onSaveEmail={handleSaveEmail}
        onRequestPushPermission={handleRequestPushPermission}
        onTogglePushEnabled={handleTogglePushEnabled}
        onToggleSound={handleToggleSound}
        onSendTestNotification={handleSendTestNotification}
        onCopyDigest={handleCopyDigest}
        digestCopied={digestCopied}
        mailtoHref={emailDigest.mailtoHref}
        onResetDailyTasks={handleResetDailyTasks}
      />

      {/* Email Vault Modals */}
      <AccountModal
        open={accountModalOpen}
        editingAccount={editingAccount}
        masters={masters}
        onClose={() => {
          setAccountModalOpen(false);
          setEditingAccount(null);
        }}
        onSave={handleSaveAccountModal}
      />

      <MasterModal
        open={masterModalOpen}
        editingMaster={editingMaster}
        onClose={() => {
          setMasterModalOpen(false);
          setEditingMaster(null);
        }}
        onSave={handleSaveMaster}
      />

      {/* Task Visual Cover Studio Modal */}
      <TaskVisualModal
        task={visualStudioTask}
        onClose={() => setVisualStudioTaskId(null)}
        onSaveVisual={handleSaveTaskVisual}
      />

      {/* Unified Sync & Backup Modal */}
      <SyncBackupModal
        open={syncModalOpen}
        onClose={() => setSyncModalOpen(false)}
        settings={settings}
        liveVaultCount={accounts.length}
        syncedEmailCount={unifiedEmailDirectory.length}
        onOpenVault={() => setActiveView('vault')}
        onClearEmailDirectory={handleClearExternalDirectory}
        onExportJson={handleExportUnifiedJson}
        onCopyJson={handleCopyUnifiedJson}
        jsonCopied={jsonCopied}
        onSyncRawJson={handleSyncRawJson}
        onSaveSyncConfig={handleSaveSyncConfig}
        onTriggerUrlSync={handleTriggerUrlSync}
        isSyncingUrl={isSyncingUrl}
        onClearAllWorkspaceData={handleClearAllWorkspaceData}
        appBuildVersion={getCurrentAppVersion()}
        isCheckingAppUpdate={isCheckingAppUpdate}
        updateStatusMessage={updateStatusMessage}
        onCheckAppUpdate={() => checkForAppUpdate({ manual: true })}
      />

      {/* Unified Command Palette (⌘K) */}
      <CommandPalette
        open={commandPaletteOpen}
        onClose={() => setCommandPaletteOpen(false)}
        tasks={tasks}
        accounts={accounts}
        mastersById={mastersById}
        nowMs={nowMs}
        onSelectTask={handleSelectTaskFromPalette}
        onSelectVaultAccount={(acc) => handleJumpToVaultEmail(acc.email)}
        onSelectMaster={(master) => {
          setVaultMasterFilter(master.id);
          setVaultSearchQuery('');
          setVaultStatusFilter('all');
          setActiveView('vault');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onSelectView={setActiveView}
        onQuickAddTask={() => focusQuickAdd()}
        onOpenNewMaster={() => {
          setEditingMaster(null);
          setMasterModalOpen(true);
        }}
        onOpenSyncBackup={() => setSyncModalOpen(true)}
        onOpenNotifications={() => setNotificationsOpen(true)}
      />

      {/* Sleek Mobile iOS Frosted Bottom Tab Bar (5 unified tabs including Email Vault) */}
      <nav
        data-testid="mobile-bottom-tabbar"
        aria-label="Mobile workspace views"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 apple-mobile-tabbar px-2 pt-1.5"
      >
        <div className="grid grid-cols-5 gap-1 max-w-md mx-auto">
          {(
            [
              { id: 'today', label: 'Today', icon: Calendar },
              { id: 'upcoming', label: 'Soon', icon: CalendarDays },
              { id: 'all', label: 'All', icon: Layers },
              { id: 'completed', label: 'Done', icon: CheckCircle2 },
              { id: 'vault', label: 'Vault', icon: KeyRound },
            ] as Array<{
              id: WorkspaceView;
              label: string;
              icon: React.ComponentType<{ className?: string }>;
            }>
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeView === tab.id;
            const showVaultDot = tab.id === 'vault' && totalReadyCount > 0;
            const showTodayDot = tab.id === 'today' && stats.todayCount > 0 && !active;

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveView(tab.id)}
                aria-current={active ? 'page' : undefined}
                className={`relative flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-xl text-[10.5px] font-medium transition-all active:scale-95 whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-white/[0.08] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className={`absolute top-0 left-1/2 -translate-x-1/2 w-5 h-[2px] rounded-full ${
                      tab.id === 'vault' ? 'bg-emerald-400' : 'bg-[#949CFF]'
                    }`}
                  />
                )}
                <span className="relative">
                  <Icon
                    className={`w-[18px] h-[18px] ${
                      active
                        ? tab.id === 'vault'
                          ? 'text-emerald-300'
                          : 'text-[#B4BCFF]'
                        : 'text-slate-400'
                    }`}
                  />
                  {showVaultDot && (
                    <span
                      aria-hidden="true"
                      className="absolute -top-0.5 -right-1 w-2 h-2 rounded-full bg-emerald-400 ring-2 ring-[#0C0E16]"
                    />
                  )}
                  {showTodayDot && (
                    <span
                      aria-hidden="true"
                      className="absolute -top-0.5 -right-1 w-1.5 h-1.5 rounded-full bg-indigo-400/90"
                    />
                  )}
                </span>
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Floating Auto-Update Banner (Push-to-Update) */}
      {pendingUpdateVersion && (
        <div
          role="status"
          data-testid="auto-update-banner"
          className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2.5 px-4 py-2.5 apple-glass-popover border border-emerald-400/35 rounded-2xl text-xs text-slate-100 max-w-[calc(100vw-2rem)] shadow-2xl"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 text-emerald-300 shrink-0 ${
              isAutoApplyingUpdate ? 'animate-spin' : ''
            }`}
            aria-hidden="true"
          />
          <span className="truncate max-w-[210px] sm:max-w-[320px]">
            {isAutoApplyingUpdate
              ? 'New update pushed — refreshing...'
              : 'New update ready — saved data stays safe'}
          </span>
          {!isAutoApplyingUpdate && (
            <button
              type="button"
              onClick={() => void applyAppUpdateCleanly(pendingUpdateVersion)}
              className="px-2.5 py-1 text-xs font-semibold text-white apple-btn-primary rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
            >
              Update now
            </button>
          )}
        </div>
      )}

      {/* Floating Apple Glass Undo Delete Toast */}
      {deletedUndo && (
        <div
          role="status"
          data-testid="undo-delete-toast"
          className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 px-4 py-2.5 apple-glass-popover rounded-2xl text-xs text-slate-100 max-w-[calc(100vw-2rem)]"
        >
          <span className="truncate max-w-[220px] sm:max-w-[300px]">
            Deleted <strong className="text-white">{deletedUndo.title}</strong>
          </span>
          <button
            type="button"
            onClick={handleUndoDelete}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-white apple-btn-primary rounded-lg whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3 h-3" aria-hidden="true" />
            Undo
          </button>
          <button
            type="button"
            onClick={() => setDeletedUndo(null)}
            aria-label="Dismiss undo notice"
            className="p-1 text-slate-400 hover:text-white rounded-md shrink-0"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Floating Apple Glass Email Copied Toast */}
      {copiedEmailNotice && !deletedUndo && (
        <div
          role="status"
          data-testid="copied-email-toast"
          className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 px-4 py-2 apple-glass-popover rounded-2xl text-xs text-slate-100 max-w-[calc(100vw-2rem)]"
        >
          <Check className="w-3.5 h-3.5 text-emerald-300 shrink-0" aria-hidden="true" />
          <span className="truncate max-w-[260px] sm:max-w-[340px]">
            Copied <strong className="text-white">{copiedEmailNotice}</strong>
          </span>
        </div>
      )}

      {/* Floating Apple Glass Unified Status Toast (Zero Layout Shift) */}
      {bannerMessage && !deletedUndo && !copiedEmailNotice && (
        <div
          role="status"
          data-testid="status-toast"
          className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2.5 px-4 py-2.5 apple-glass-popover rounded-2xl text-xs text-slate-100 max-w-[calc(100vw-2rem)]"
        >
          <Check className="w-3.5 h-3.5 text-emerald-300 shrink-0" aria-hidden="true" />
          <span className="truncate max-w-[240px] sm:max-w-[380px]">{bannerMessage}</span>
          {activeView === 'vault' && bannerMessage.includes('Today tasks') && (
            <button
              type="button"
              onClick={() => {
                setActiveView('today');
                setBannerMessage(null);
              }}
              className="px-2.5 py-1 text-xs font-semibold text-white apple-btn-primary rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
            >
              View Today
            </button>
          )}
          <button
            type="button"
            onClick={() => setBannerMessage(null)}
            aria-label="Dismiss notice"
            className="p-0.5 text-slate-400 hover:text-white rounded-md shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
