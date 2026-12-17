import { useRef, useState, type DragEvent, type FormEvent, type KeyboardEvent } from 'react';
import {
  ArrowUpDown,
  Bell,
  BellOff,
  CalendarCheck,
  CalendarClock,
  CalendarPlus,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  GripVertical,
  Link2,
  Palette,
  Pencil,
  Plus,
  ShieldAlert,
  Timer,
  Trash2,
  Unlink2,
  X,
} from 'lucide-react';
import type {
  AssignmentStatus,
  EmailAccount,
  LinkColorKey,
  MasterGroup,
} from '../types/account';
import {
  buildRenewIsoFromIstDate,
  computeNextDailyIstOccurrence,
  formatCountdown,
  formatFixedDailyIstClock,
  formatIstClockDateTime,
  formatRenewDateLabel,
  getAccountStatus,
  getDefaultRenewIstDateStr,
  getRenewIstDateStr,
  partitionLimitEndAccounts,
} from '../utils/resetLogic';
import { IstTimePicker } from './IstTimePicker';

const LINK_COLOR_STYLES: Record<
  LinkColorKey,
  {
    label: string;
    row: string;
    rowHighlight: string;
    badge: string;
    dot: string;
  }
> = {
  cyan: {
    label: 'Cyan',
    row: 'bg-cyan-500/[0.08] hover:bg-cyan-500/[0.13] ring-1 ring-inset ring-cyan-400/25',
    rowHighlight: 'bg-cyan-500/[0.15] ring-1 ring-inset ring-cyan-300/60',
    badge: 'bg-cyan-500/18 hover:bg-cyan-500/28 border-cyan-400/40 text-cyan-200',
    dot: 'bg-cyan-400',
  },
  violet: {
    label: 'Violet',
    row: 'bg-violet-500/[0.09] hover:bg-violet-500/[0.14] ring-1 ring-inset ring-violet-400/25',
    rowHighlight: 'bg-violet-500/[0.16] ring-1 ring-inset ring-violet-300/60',
    badge: 'bg-violet-500/18 hover:bg-violet-500/28 border-violet-400/40 text-violet-200',
    dot: 'bg-violet-400',
  },
  amber: {
    label: 'Amber',
    row: 'bg-amber-500/[0.08] hover:bg-amber-500/[0.13] ring-1 ring-inset ring-amber-400/25',
    rowHighlight: 'bg-amber-500/[0.15] ring-1 ring-inset ring-amber-300/60',
    badge: 'bg-amber-500/18 hover:bg-amber-500/28 border-amber-400/40 text-amber-200',
    dot: 'bg-amber-400',
  },
  teal: {
    label: 'Teal',
    row: 'bg-teal-500/[0.08] hover:bg-teal-500/[0.13] ring-1 ring-inset ring-teal-400/25',
    rowHighlight: 'bg-teal-500/[0.15] ring-1 ring-inset ring-teal-300/60',
    badge: 'bg-teal-500/18 hover:bg-teal-500/28 border-teal-400/40 text-teal-200',
    dot: 'bg-teal-400',
  },
  fuchsia: {
    label: 'Fuchsia',
    row: 'bg-fuchsia-500/[0.08] hover:bg-fuchsia-500/[0.13] ring-1 ring-inset ring-fuchsia-400/25',
    rowHighlight: 'bg-fuchsia-500/[0.15] ring-1 ring-inset ring-fuchsia-300/60',
    badge: 'bg-fuchsia-500/18 hover:bg-fuchsia-500/28 border-fuchsia-400/40 text-fuchsia-200',
    dot: 'bg-fuchsia-400',
  },
  blue: {
    label: 'Blue',
    row: 'bg-blue-500/[0.09] hover:bg-blue-500/[0.14] ring-1 ring-inset ring-blue-400/25',
    rowHighlight: 'bg-blue-500/[0.16] ring-1 ring-inset ring-blue-300/60',
    badge: 'bg-blue-500/18 hover:bg-blue-500/28 border-blue-400/40 text-blue-200',
    dot: 'bg-blue-400',
  },
};

interface MasterGroupCardProps {
  master: MasterGroup;
  accounts: EmailAccount[];
  totalInMaster: number;
  forceExpandLimitEnd?: boolean;
  nowMs: number;
  isFiltered: boolean;
  canReorderMaster: boolean;
  draggedMasterId: string | null;
  dragOverMasterId: string | null;
  onDragMasterStart: (masterId: string) => void;
  onDragMasterOver: (masterId: string) => void;
  onDropMaster: (targetMasterId: string) => void;
  onDragMasterEnd: () => void;
  onMoveMasterStep: (masterId: string, direction: 'up' | 'down') => void;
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
  onRenameMaster: (master: MasterGroup) => void;
  onDeleteMaster: (masterId: string) => void;
  onEditAccount: (account: EmailAccount) => void;
  onDeleteAccount: (accountId: string) => void;
  linkedTaskEmails?: Set<string>;
  onSendToTasks?: (account: EmailAccount, masterName: string) => void;
  onFocusLinkedTaskByEmail?: (email: string) => void;
}

export function MasterGroupCard({
  master,
  accounts,
  totalInMaster,
  forceExpandLimitEnd = false,
  nowMs,
  isFiltered,
  canReorderMaster,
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
  onRenameMaster,
  onDeleteMaster,
  onEditAccount,
  onDeleteAccount,
  linkedTaskEmails,
  onSendToTasks,
  onFocusLinkedTaskByEmail,
}: MasterGroupCardProps) {
  const cardRef = useRef<HTMLElement>(null);
  const [addingOpen, setAddingOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [taskName, setTaskName] = useState('');
  const [assignment, setAssignment] = useState<AssignmentStatus>('assigned');
  const [resetIso, setResetIso] = useState(() =>
    computeNextDailyIstOccurrence(7, 0, 'PM', Date.now())
  );
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [draggedAccountId, setDraggedAccountId] = useState<string | null>(null);
  const [dragOverAccountId, setDragOverAccountId] = useState<string | null>(null);

  const [linkModeActive, setLinkModeActive] = useState(false);
  const [linkSourceId, setLinkSourceId] = useState<string | null>(null);
  const [hoveredLinkGroupId, setHoveredLinkGroupId] = useState<string | null>(null);
  const [limitEndOpen, setLimitEndOpen] = useState(false);
  const [scrollOverride, setScrollOverride] = useState<'scroll' | 'full' | null>(null);
  const [renewEditorAccountId, setRenewEditorAccountId] = useState<string | null>(null);
  const [renewDateInput, setRenewDateInput] = useState('');

  const { activeAccounts, limitEndAccounts } = partitionLimitEndAccounts(accounts);
  const isAutoScroll = activeAccounts.length > 5;
  const isScrollEnabled =
    activeAccounts.length >= 2 &&
    (scrollOverride !== null ? scrollOverride === 'scroll' : isAutoScroll);
  const limitEndExpanded = forceExpandLimitEnd || limitEndOpen;
  const limitEndReadyCount = limitEndAccounts.filter(
    (a) => getAccountStatus(a, nowMs) === 'reset_ready'
  ).length;

  const earliestLimitEndRenewIso = limitEndAccounts.reduce<string | null>((earliest, acc) => {
    if (!acc.renewAt) return earliest;
    const ms = Date.parse(acc.renewAt);
    if (Number.isNaN(ms)) return earliest;
    if (!earliest || ms < Date.parse(earliest)) {
      return acc.renewAt;
    }
    return earliest;
  }, null);

  const openRenewEditor = (account: EmailAccount) => {
    if (renewEditorAccountId === account.id) {
      setRenewEditorAccountId(null);
      setRenewDateInput('');
      return;
    }
    const existingDate = getRenewIstDateStr(account.renewAt);
    const defaultNextMonthStr = getDefaultRenewIstDateStr(account.createdAt, nowMs);
    setRenewEditorAccountId(account.id);
    setRenewDateInput(existingDate || defaultNextMonthStr);
  };

  const handleSaveRenewDate = (accountId: string, e: FormEvent) => {
    e.preventDefault();
    if (!renewDateInput.trim()) return;
    onSetRenewDate(accountId, renewDateInput.trim());
    setRenewEditorAccountId(null);
    setRenewDateInput('');
  };

  const handleClearRenewDate = (accountId: string) => {
    onSetRenewDate(accountId, null);
    setRenewEditorAccountId(null);
    setRenewDateInput('');
  };

  const readyCount = accounts.filter(
    (a) => getAccountStatus(a, nowMs) === 'reset_ready'
  ).length;

  const isDraggingThisMaster = draggedMasterId === master.id;
  const isDropTargetMaster =
    draggedMasterId !== null &&
    draggedMasterId !== master.id &&
    dragOverMasterId === master.id;

  const linkSourceAccount = linkSourceId
    ? accounts.find((a) => a.id === linkSourceId) ?? null
    : null;

  const openInlineAdd = () => {
    setResetIso(computeNextDailyIstOccurrence(7, 0, 'PM', Date.now()));
    setEmail('');
    setTaskName('');
    setAssignment('assigned');
    setError(null);
    setAddingOpen(true);
    setLinkModeActive(false);
    setLinkSourceId(null);
  };

  const startLinkingFromHeader = () => {
    if (linkModeActive) {
      setLinkModeActive(false);
      setLinkSourceId(null);
    } else {
      setAddingOpen(false);
      setLinkModeActive(true);
      setLinkSourceId(null);
    }
  };

  const startLinkingFromAccount = (accountId: string) => {
    setAddingOpen(false);
    setLinkModeActive(true);
    setLinkSourceId(accountId);
  };

  const handlePickLinkCandidate = (accountId: string) => {
    if (!linkModeActive) return;
    if (!linkSourceId) {
      setLinkSourceId(accountId);
      return;
    }
    if (linkSourceId === accountId) {
      setLinkSourceId(null);
      return;
    }
    onLinkAccounts(linkSourceId, accountId);
    setLinkModeActive(false);
    setLinkSourceId(null);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedEmail = email.trim();
    const trimmedTask = taskName.trim();

    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Enter a valid email address.');
      return;
    }
    if (!trimmedTask) {
      setError('Enter a task name.');
      return;
    }

    onAddEmailToMaster({
      masterId: master.id,
      email: trimmedEmail,
      taskName: trimmedTask,
      assignment,
      resetAt: resetIso,
    });

    setEmail('');
    setTaskName('');
    setAssignment('assigned');
    setError(null);
    setAddingOpen(false);
  };

  const handleCopy = async (account: EmailAccount) => {
    let copied = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(account.email);
        copied = true;
      }
    } catch {
      copied = false;
    }

    if (!copied) {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = account.email;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        copied = document.execCommand('copy');
        document.body.removeChild(textarea);
      } catch {
        copied = false;
      }
    }

    if (copied) {
      setCopiedId(account.id);
      setTimeout(() => {
        setCopiedId((prev) => (prev === account.id ? null : prev));
      }, 1500);
    }
  };

  const handleMasterDragStart = (e: DragEvent<HTMLDivElement>) => {
    if (!canReorderMaster || addingOpen) {
      e.preventDefault();
      return;
    }
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', `master:${master.id}`);
    if (cardRef.current && e.dataTransfer.setDragImage) {
      e.dataTransfer.setDragImage(cardRef.current, 24, 24);
    }
    onDragMasterStart(master.id);
  };

  const handleMasterDragOver = (e: DragEvent<HTMLElement>) => {
    if (!draggedMasterId || draggedMasterId === master.id) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverMasterId !== master.id) {
      onDragMasterOver(master.id);
    }
  };

  const handleMasterDrop = (e: DragEvent<HTMLElement>) => {
    if (!draggedMasterId || draggedMasterId === master.id) return;
    e.preventDefault();
    onDropMaster(master.id);
  };

  const handleMasterKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      onMoveMasterStep(master.id, 'up');
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      onMoveMasterStep(master.id, 'down');
    }
  };

  const handleAccountDragStart = (e: DragEvent<HTMLLIElement>, accountId: string) => {
    e.stopPropagation();
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', `account:${accountId}`);
    setDraggedAccountId(accountId);
  };

  const handleAccountDragOver = (e: DragEvent<HTMLLIElement>, targetAccountId: string) => {
    if (!draggedAccountId || draggedAccountId === targetAccountId) return;
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverAccountId !== targetAccountId) {
      setDragOverAccountId(targetAccountId);
    }
  };

  const handleAccountDrop = (e: DragEvent<HTMLLIElement>, targetAccountId: string) => {
    if (!draggedAccountId) return;
    e.preventDefault();
    e.stopPropagation();
    if (draggedAccountId !== targetAccountId) {
      onReorderAccount(draggedAccountId, targetAccountId);
    }
    setDraggedAccountId(null);
    setDragOverAccountId(null);
  };

  const handleAccountDragEnd = (e: DragEvent<HTMLLIElement>) => {
    e.stopPropagation();
    setDraggedAccountId(null);
    setDragOverAccountId(null);
  };

  const handleAccountKeyDown = (e: KeyboardEvent<HTMLButtonElement>, accountId: string) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      onMoveAccountStep(accountId, 'up');
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      onMoveAccountStep(accountId, 'down');
    }
  };

  const handlePointerMove = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  return (
    <section
      ref={cardRef}
      aria-label={`Master group ${master.name}`}
      data-master-id={master.id}
      onDragOver={handleMasterDragOver}
      onDrop={handleMasterDrop}
      onMouseMove={handlePointerMove}
      className={`apple-glass-card apple-spotlight rounded-2xl transition-all duration-150 ${
        isDropTargetMaster ? 'ring-2 ring-indigo-400/60 border-indigo-400/60' : ''
      } ${isDraggingThisMaster ? 'opacity-55 scale-[0.995]' : ''}`}
    >
      {/* Master Header */}
      <div
        draggable={canReorderMaster && !addingOpen}
        onDragStart={handleMasterDragStart}
        onDragEnd={onDragMasterEnd}
        className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-1 sm:flex sm:items-center sm:justify-between sm:gap-3 px-4 sm:px-6 py-3 sm:py-4 border-b border-white/[0.08]"
      >
        <div className="flex items-center gap-2 min-w-0 flex-1">
          {canReorderMaster && (
            <button
              type="button"
              onKeyDown={handleMasterKeyDown}
              aria-label={`Drag to reorder master '${master.name}'`}
              title="Drag or press Up/Down arrow keys to reorder Master"
              className="hidden lg:inline-flex p-1 -ml-1 rounded-lg text-slate-500 hover:text-slate-200 hover:bg-white/[0.07] cursor-grab active:cursor-grabbing transition-colors focus-visible:outline-2 focus-visible:outline-indigo-400 shrink-0"
            >
              <GripVertical className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
          <div className="flex items-center gap-2.5 min-w-0 flex-1 overflow-hidden">
            <h2 className="font-display text-[15.5px] sm:text-[17px] font-bold tracking-tight text-white truncate">
              {master.name}
            </h2>
            <div className="hidden sm:flex items-center gap-1.5 text-xs text-slate-400 font-mono tabular-nums min-w-0">
              <span className="whitespace-nowrap shrink-0">
                {totalInMaster} {totalInMaster === 1 ? 'email' : 'emails'}
              </span>
              {readyCount > 0 && (
                <>
                  <span aria-hidden="true" className="text-slate-600 shrink-0">
                    ·
                  </span>
                  <span className="text-emerald-300 font-semibold whitespace-nowrap shrink-0">
                    {readyCount} ready
                  </span>
                </>
              )}
              {limitEndAccounts.length > 0 && (
                <>
                  <span aria-hidden="true" className="text-slate-600 shrink-0">
                    ·
                  </span>
                  <button
                    type="button"
                    onClick={() => setLimitEndOpen((prev) => !prev)}
                    title="Show or hide Limit End emails in this Master"
                    className="text-rose-300 hover:text-rose-200 font-medium underline-offset-2 hover:underline cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {limitEndAccounts.length} limit end
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-0.5 sm:gap-1.5 shrink-0">
          {activeAccounts.length >= 2 && (
            <button
              type="button"
              onClick={() => setScrollOverride(isScrollEnabled ? 'full' : 'scroll')}
              aria-pressed={isScrollEnabled}
              aria-label={
                isScrollEnabled
                  ? `Expand full list for '${master.name}'`
                  : `Enable compact scroll inside '${master.name}'`
              }
              title={
                isScrollEnabled
                  ? 'Master Scroll ON — click to show all without scrolling'
                  : 'Scroll inside this Master card'
              }
              className={`hidden sm:inline-flex items-center justify-center gap-1.5 h-8 px-2.5 text-xs font-medium rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-indigo-400 ${
                isScrollEnabled
                  ? 'bg-indigo-500/20 border border-indigo-400/45 text-indigo-100 hover:bg-indigo-500/30'
                  : 'text-slate-300 hover:text-white bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.1]'
              }`}
            >
              <ArrowUpDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{isScrollEnabled ? 'Scroll On' : 'Scroll'}</span>
            </button>
          )}
          {activeAccounts.length >= 2 && (
            <button
              type="button"
              onClick={startLinkingFromHeader}
              aria-pressed={linkModeActive}
              aria-label={`Link emails in '${master.name}'`}
              title="Link 2 emails together in the same color"
              className={`inline-flex items-center justify-center gap-1.5 h-7 sm:h-8 text-xs font-medium rounded-lg sm:rounded-xl transition-all whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-cyan-400 cursor-pointer ${
                linkModeActive
                  ? 'px-2 sm:px-3 bg-cyan-500/20 border border-cyan-400/50 text-cyan-200'
                  : 'w-7 sm:w-auto sm:px-3 text-slate-400 sm:text-slate-300 hover:text-white hover:bg-white/[0.07] sm:bg-white/[0.04] sm:hover:bg-white/[0.09] sm:border sm:border-white/[0.1]'
              }`}
            >
              <Link2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className={linkModeActive ? 'inline' : 'hidden sm:inline'}>
                {linkModeActive ? 'Linking' : 'Link'}
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onRenameMaster(master)}
            aria-label={`Rename master '${master.name}'`}
            className="w-7 h-7 sm:w-8 sm:h-8 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.07] transition-colors focus-visible:outline-2 focus-visible:outline-indigo-400 cursor-pointer"
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onDeleteMaster(master.id)}
            aria-label={`Delete master '${master.name}'`}
            className="w-7 h-7 sm:w-8 sm:h-8 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors focus-visible:outline-2 focus-visible:outline-indigo-400 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => (addingOpen ? setAddingOpen(false) : openInlineAdd())}
            aria-label={`Add email to '${master.name}'`}
            className="ml-1 inline-flex items-center gap-1 sm:gap-1.5 h-8 px-2.5 sm:px-3.5 text-xs font-semibold text-white apple-btn-glass rounded-xl whitespace-nowrap shrink-0 active:scale-95 transition-transform focus-visible:outline-2 focus-visible:outline-indigo-400 cursor-pointer"
          >
            {addingOpen ? (
              <>
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Close</span>
              </>
            ) : (
              <>
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="sm:hidden">Add</span>
                <span className="hidden sm:inline">Add Email</span>
              </>
            )}
          </button>
        </div>

        {/* Full-width Mobile Meta + Scroll Toggle Row (zero text clipping!) */}
        <div className="sm:hidden col-span-2 flex items-center justify-between gap-2 pt-0.5 min-w-0">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-400 font-mono tabular-nums min-w-0 truncate">
            <span className="whitespace-nowrap shrink-0">
              {totalInMaster} {totalInMaster === 1 ? 'email' : 'emails'}
            </span>
            {readyCount > 0 && (
              <>
                <span aria-hidden="true" className="text-slate-600 shrink-0">
                  ·
                </span>
                <span className="text-emerald-300 font-semibold whitespace-nowrap shrink-0">
                  {readyCount} ready
                </span>
              </>
            )}
            {limitEndAccounts.length > 0 && (
              <>
                <span aria-hidden="true" className="text-slate-600 shrink-0">
                  ·
                </span>
                <button
                  type="button"
                  onClick={() => setLimitEndOpen((prev) => !prev)}
                  title="Show or hide Limit End emails in this Master"
                  className="text-rose-300 hover:text-rose-200 font-medium underline-offset-2 hover:underline cursor-pointer whitespace-nowrap shrink-0"
                >
                  {limitEndAccounts.length} limit end
                </button>
              </>
            )}
          </div>

          {activeAccounts.length >= 2 && (
            <button
              type="button"
              onClick={() => setScrollOverride(isScrollEnabled ? 'full' : 'scroll')}
              aria-pressed={isScrollEnabled}
              aria-label={
                isScrollEnabled
                  ? `Expand full list for '${master.name}'`
                  : `Scroll inside '${master.name}'`
              }
              className={`inline-flex items-center gap-1 h-6 px-2 rounded-lg text-[10.5px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isScrollEnabled
                  ? 'bg-indigo-500/22 border border-indigo-400/45 text-indigo-100'
                  : 'bg-white/[0.05] border border-white/[0.1] text-slate-300 hover:text-white'
              }`}
            >
              <ArrowUpDown className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>{isScrollEnabled ? 'Scroll On' : 'Scroll'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Inline Linking Guide Banner */}
      {linkModeActive && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-6 py-2.5 bg-cyan-500/[0.09] border-b border-cyan-400/20 text-xs text-cyan-100"
        >
          <div className="flex items-center gap-2 min-w-0">
            <Link2 className="h-3.5 w-3.5 text-cyan-300 shrink-0" aria-hidden="true" />
            <span className="truncate">
              {linkSourceAccount
                ? `Select a 2nd email below to link with ${linkSourceAccount.email} in the same color.`
                : 'Select any 1st email below, then pick a 2nd email to pair them with the same color.'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              setLinkModeActive(false);
              setLinkSourceId(null);
            }}
            className="px-2.5 py-1 rounded-lg text-xs font-medium text-cyan-100 hover:text-white bg-white/[0.08] hover:bg-white/[0.14] border border-white/[0.14] transition-colors shrink-0 cursor-pointer"
          >
            Cancel
          </button>
        </div>
      )}

      {/* Compact Inline Add inside this Master Name */}
      {addingOpen && (
        <form
          onSubmit={handleSubmit}
          noValidate
          className="px-5 sm:px-6 py-4 bg-black/25 border-b border-white/[0.08] space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <input
              id={`add-email-${master.id}`}
              aria-label="Email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setError(null);
              }}
              placeholder="Email (e.g. name@example.com)"
              autoFocus
              className="sm:col-span-5 w-full h-9 px-3 text-sm text-white placeholder:text-slate-500 apple-input border border-white/[0.12] rounded-xl focus:outline-none focus:border-[#7C83FF]"
            />

            <input
              id={`add-task-${master.id}`}
              aria-label="Task Name"
              type="text"
              value={taskName}
              onChange={(e) => {
                setTaskName(e.target.value);
                setError(null);
              }}
              placeholder="Task Name (e.g. Research Prompts)"
              className="sm:col-span-5 w-full h-9 px-3 text-sm text-white placeholder:text-slate-500 apple-input border border-white/[0.12] rounded-xl focus:outline-none focus:border-[#7C83FF]"
            />

            <select
              id={`add-assignment-${master.id}`}
              aria-label="Work assignment status"
              value={assignment}
              onChange={(e) => setAssignment(e.target.value as AssignmentStatus)}
              className="sm:col-span-2 w-full h-9 px-2.5 text-xs font-medium text-slate-100 apple-input border border-white/[0.12] rounded-xl focus:outline-none focus:border-[#7C83FF]"
            >
              <option value="assigned" className="bg-[#181B26] text-slate-100">
                Assigned
              </option>
              <option value="none" className="bg-[#181B26] text-slate-100">
                No
              </option>
              <option value="done" className="bg-[#181B26] text-slate-100">
                Done
              </option>
              <option value="limit_end" className="bg-[#181B26] text-rose-200">
                Limit End
              </option>
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <IstTimePicker
              valueIso={resetIso}
              onChangeIso={setResetIso}
              idPrefix={`inline-${master.id}`}
              compact
            />

            <div className="flex items-center gap-2 ml-auto shrink-0">
              <button
                type="button"
                onClick={() => setAddingOpen(false)}
                className="h-8 px-3 text-xs font-medium text-slate-300 hover:text-white hover:bg-white/[0.08] rounded-xl transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-8 px-4 text-xs font-semibold text-white apple-btn-primary rounded-xl whitespace-nowrap cursor-pointer"
              >
                Save Email
              </button>
            </div>
          </div>

          {error && (
            <p role="alert" className="text-xs font-medium text-rose-400">
              {error}
            </p>
          )}
        </form>
      )}

      {/* Clean 2-Line Identity + Spacious Action Email Rows */}
      {activeAccounts.length === 0 && limitEndAccounts.length === 0 ? (
        <div className="px-5 sm:px-6 py-6 flex flex-wrap items-center justify-between gap-2 text-sm text-slate-400">
          <span>
            {isFiltered
              ? 'No matching emails in this Master.'
              : `No emails added under ${master.name} yet.`}
          </span>
          {!isFiltered && !addingOpen && (
            <button
              type="button"
              onClick={openInlineAdd}
              className="text-xs font-semibold text-indigo-300 hover:text-white hover:underline cursor-pointer"
            >
              + Add first email
            </button>
          )}
        </div>
      ) : activeAccounts.length > 0 ? (
        <ul
          data-testid="master-accounts-list"
          data-scroll-enabled={isScrollEnabled ? 'true' : 'false'}
          className={`divide-y divide-white/[0.06] ${
            isScrollEnabled
              ? `${
                  activeAccounts.length > 5
                    ? 'max-h-[340px] sm:max-h-[420px]'
                    : 'max-h-[260px] sm:max-h-[320px]'
                } overflow-y-auto overscroll-contain apple-scroll-area`
              : ''
          }`}
        >
          {activeAccounts.map((account, idx) => {
            const status = getAccountStatus(account, nowMs);
            const countdown = formatCountdown(account.resetAt, nowMs);
            const fixedDailyClock = formatFixedDailyIstClock(account.resetAt);
            const fullClockTitle = `Daily at ${fixedDailyClock} IST · Next: ${formatIstClockDateTime(
              account.resetAt,
              nowMs
            )}`;
            const isCopied = copiedId === account.id;
            const currentAssignment = account.assignment ?? 'assigned';
            const isLimitEnd = currentAssignment === 'limit_end';
            const isMarkedRed = Boolean(account.markedRed);
            const isRowRed = isMarkedRed || isLimitEnd;
            const isAlertEnabled = account.alertEnabled !== false;
            const isDraggingRow = draggedAccountId === account.id;
            const isDropTargetRow =
              draggedAccountId !== null &&
              draggedAccountId !== account.id &&
              dragOverAccountId === account.id;

            const linkGroupId = account.linkGroupId ?? null;
            const linkColorKey: LinkColorKey = account.linkColor ?? 'cyan';
            const linkStyle = linkGroupId ? LINK_COLOR_STYLES[linkColorKey] : null;
            const linkedPartners = linkGroupId
              ? activeAccounts.filter(
                  (other) => other.id !== account.id && other.linkGroupId === linkGroupId
                )
              : [];
            const isPartnerHighlighted =
              Boolean(linkGroupId) && hoveredLinkGroupId === linkGroupId;
            const isSelectedAsLinkSource = linkModeActive && linkSourceId === account.id;
            const isLastRow = idx === activeAccounts.length - 1 && limitEndAccounts.length === 0;
            const isLinkedToTask = linkedTaskEmails?.has(account.email.trim().toLowerCase());

            let rowSurfaceClass = 'hover:bg-white/[0.025]';
            if (isDropTargetRow) {
              rowSurfaceClass = 'bg-indigo-500/[0.12] ring-1 ring-inset ring-indigo-400/50';
            } else if (isSelectedAsLinkSource) {
              rowSurfaceClass = 'bg-cyan-500/[0.16] ring-1 ring-inset ring-cyan-300/70';
            } else if (isLimitEnd) {
              rowSurfaceClass =
                'bg-rose-600/[0.18] hover:bg-rose-600/[0.24] ring-1 ring-inset ring-rose-500/45';
            } else if (isMarkedRed) {
              rowSurfaceClass =
                'bg-rose-500/[0.12] hover:bg-rose-500/[0.17] ring-1 ring-inset ring-rose-500/30';
            } else if (linkStyle) {
              rowSurfaceClass = isPartnerHighlighted ? linkStyle.rowHighlight : linkStyle.row;
            }

            return (
              <li
                key={account.id}
                data-account-id={account.id}
                data-assignment={currentAssignment}
                data-marked-red={isMarkedRed ? 'true' : 'false'}
                data-row-red={isRowRed ? 'true' : 'false'}
                data-link-group={linkGroupId ?? ''}
                data-link-color={linkGroupId ? linkColorKey : ''}
                draggable={true}
                onDragStart={(e) => handleAccountDragStart(e, account.id)}
                onDragOver={(e) => handleAccountDragOver(e, account.id)}
                onDrop={(e) => handleAccountDrop(e, account.id)}
                onDragEnd={handleAccountDragEnd}
                onMouseEnter={() => {
                  if (linkGroupId) setHoveredLinkGroupId(linkGroupId);
                }}
                onMouseLeave={() => {
                  if (hoveredLinkGroupId === linkGroupId) {
                    setHoveredLinkGroupId(null);
                  }
                }}
                className={`px-4 sm:px-6 py-3.5 transition-colors ${
                  isLastRow ? 'rounded-b-2xl' : ''
                } ${rowSurfaceClass} ${isDraggingRow ? 'opacity-45' : ''}`}
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 lg:gap-3">
                  {/* Left: Grip (Desktop) + Red Mark + Clean 2-Line Identity Stack + Mobile Top-Right Timer */}
                  <div className="flex items-start lg:items-center gap-2.5 min-w-0 flex-1">
                    <button
                      type="button"
                      onKeyDown={(e) => handleAccountKeyDown(e, account.id)}
                      aria-label={`Drag to reorder '${account.email}'`}
                      title="Drag or press Up/Down arrow keys to reorder"
                      className="hidden lg:inline-flex p-1 -ml-1 rounded-md text-slate-600 hover:text-slate-200 hover:bg-white/[0.07] cursor-grab active:cursor-grabbing transition-colors focus-visible:outline-2 focus-visible:outline-indigo-400 shrink-0"
                    >
                      <GripVertical className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={isMarkedRed}
                      onClick={() => onToggleMarkedRed(account.id)}
                      title={
                        isMarkedRed
                          ? 'Marked red (moved to bottom) — click to unmark'
                          : 'Tick to mark red & move to bottom'
                      }
                      aria-label={`Mark '${account.email}' red and move to bottom`}
                      className="mt-0.5 lg:mt-0 h-5 w-5 flex items-center justify-center rounded-md hover:bg-white/[0.06] transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-rose-400 cursor-pointer"
                    >
                      <span
                        className={`h-4 w-4 rounded-[5px] border flex items-center justify-center transition-all ${
                          isMarkedRed
                            ? 'bg-rose-500 border-rose-400 text-white'
                            : 'bg-white/[0.03] border-white/20 hover:border-rose-400/70'
                        }`}
                      >
                        {isMarkedRed && (
                          <Check className="h-3 w-3 stroke-[3]" aria-hidden="true" />
                        )}
                      </span>
                    </button>

                    <div className="min-w-0 flex-1">
                      {/* Row 1: Task Name + Mobile Live Countdown / Limit Reset */}
                      <div className="flex items-center justify-between gap-2 min-w-0">
                        <div className="flex items-center gap-2 min-w-0">
                          {linkStyle && (
                            <span
                              aria-hidden="true"
                              className={`h-2 w-2 rounded-full shrink-0 ${linkStyle.dot}`}
                            />
                          )}
                          <p
                            className={`text-[14px] sm:text-[14.5px] font-semibold leading-snug truncate ${
                              isRowRed ? 'text-rose-50' : 'text-white'
                            }`}
                          >
                            {account.taskName}
                          </p>
                        </div>

                        {/* Mobile-only Live Countdown / Limit Reset right beside Task Name */}
                        <div className="lg:hidden flex items-center shrink-0">
                          {status === 'reset_ready' ? (
                            <button
                              type="button"
                              onClick={() => onDismissResetReady(account.id)}
                              title={`Click to dismiss Limit Reset · Next reset in ${countdown}`}
                              aria-label={`Dismiss Limit Reset for '${account.email}'`}
                              className="inline-flex items-center gap-1 h-6 px-2 rounded-md bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/45 text-[11px] font-semibold text-emerald-200 active:scale-95 transition-all whitespace-nowrap cursor-pointer"
                            >
                              <CheckCircle2 className="h-3 w-3 text-emerald-300 shrink-0" aria-hidden="true" />
                              <span>Limit Reset</span>
                            </button>
                          ) : status === 'due_soon' ? (
                            <span
                              title={fullClockTitle}
                              className="inline-flex items-center gap-1 font-mono text-[12px] font-semibold text-amber-300 tabular-nums whitespace-nowrap"
                            >
                              <Clock className="h-3 w-3 text-amber-300 shrink-0" aria-hidden="true" />
                              <span>{countdown}</span>
                            </span>
                          ) : (
                            <span
                              title={fullClockTitle}
                              className="inline-flex items-center gap-1 font-mono text-[12px] font-medium text-emerald-300/90 tabular-nums whitespace-nowrap"
                            >
                              <Timer className="h-3 w-3 text-emerald-400/80 shrink-0" aria-hidden="true" />
                              <span>{countdown}</span>
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Row 2: Click-to-Copy Email + Clean IST Clock (No dangling dot!) */}
                      <div className="mt-0.5 flex items-center justify-between lg:justify-start gap-2 text-xs">
                        <button
                          type="button"
                          onClick={() => handleCopy(account)}
                          title="Click to copy email"
                          aria-label={`Copy email '${account.email}'`}
                          className={`inline-flex items-center gap-1.5 text-left font-mono text-[11.5px] sm:text-[12px] transition-colors min-w-0 rounded focus-visible:outline-2 focus-visible:outline-indigo-400 cursor-pointer ${
                            isRowRed
                              ? 'text-rose-200/90 hover:text-white'
                              : 'text-slate-400 hover:text-slate-100'
                          }`}
                        >
                          <span className="truncate underline-offset-4 hover:underline">
                            {account.email}
                          </span>
                          {isCopied && (
                            <span className="inline-flex items-center gap-0.5 font-sans text-[11px] font-semibold text-emerald-300 shrink-0">
                              <Check className="h-3 w-3" aria-hidden="true" />
                              <span>Copied</span>
                            </span>
                          )}
                        </button>

                        <span aria-hidden="true" className="hidden lg:inline text-slate-600">
                          ·
                        </span>

                        <span
                          title={fullClockTitle}
                          className="font-mono text-[11px] sm:text-[11.5px] text-slate-500 tabular-nums whitespace-nowrap shrink-0"
                        >
                          <span className="hidden lg:inline">Daily </span>
                          {fixedDailyClock}
                          <span className="hidden sm:inline"> IST</span>
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Row 3 (Mobile) / Right (Desktop): Single Balanced Action Strip — Zero Orphan Rows */}
                  <div className="flex items-center justify-between lg:justify-end gap-1.5 sm:gap-2.5 shrink-0 pt-2.5 border-t border-white/[0.06] lg:border-t-0 lg:pt-0">
                    <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                      {linkModeActive && (
                        <button
                          type="button"
                          onClick={() => handlePickLinkCandidate(account.id)}
                          aria-label={
                            isSelectedAsLinkSource
                              ? `Selected '${account.email}' for linking`
                              : linkSourceId
                                ? `Link '${account.email}' with selected email`
                                : `Select '${account.email}' as first email to link`
                          }
                          className={`inline-flex items-center gap-1 h-7 px-2 sm:px-2.5 rounded-lg border text-[11.5px] sm:text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                            isSelectedAsLinkSource
                              ? 'bg-cyan-500/30 border-cyan-300 text-white'
                              : 'bg-white/[0.08] hover:bg-cyan-500/20 border-cyan-400/45 text-cyan-200 hover:text-white'
                          }`}
                        >
                          <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>
                            {isSelectedAsLinkSource
                              ? 'Selected'
                              : linkSourceId
                                ? 'Link here'
                                : 'Select'}
                          </span>
                        </button>
                      )}

                      {/* Assignment Status Dropdown */}
                      <select
                        aria-label={`Assignment status for '${account.email}'`}
                        value={currentAssignment}
                        onChange={(e) =>
                          onChangeAssignment(account.id, e.target.value as AssignmentStatus)
                        }
                        className={`h-7 px-2 sm:px-2.5 text-[11.5px] sm:text-xs font-medium rounded-lg border focus:outline-none focus:ring-2 focus:ring-indigo-400 cursor-pointer transition-colors ${
                          currentAssignment === 'assigned'
                            ? 'bg-indigo-500/12 text-indigo-200 border-indigo-400/30'
                            : currentAssignment === 'done'
                              ? 'bg-emerald-500/12 text-emerald-200 border-emerald-400/30'
                              : currentAssignment === 'limit_end'
                                ? 'bg-rose-500/25 text-rose-100 border-rose-400/55'
                                : 'bg-white/[0.05] text-slate-300 border-white/[0.12]'
                        }`}
                      >
                        <option value="assigned" className="bg-[#181B26] text-slate-100">
                          Assigned
                        </option>
                        <option value="none" className="bg-[#181B26] text-slate-100">
                          No
                        </option>
                        <option value="done" className="bg-[#181B26] text-slate-100">
                          Done
                        </option>
                        <option value="limit_end" className="bg-[#181B26] text-rose-200">
                          Limit End
                        </option>
                      </select>

                      {/* Desktop-only Live Countdown / Clickable Limit Reset */}
                      <div className="hidden lg:flex items-center gap-2 min-w-[110px] justify-end">
                        {status === 'reset_ready' ? (
                          <>
                            <button
                              type="button"
                              onClick={() => onDismissResetReady(account.id)}
                              title={`Click to dismiss Limit Reset · Next reset in ${countdown}`}
                              aria-label={`Dismiss Limit Reset for '${account.email}'`}
                              className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/45 text-xs font-semibold text-emerald-200 active:scale-95 transition-all whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-emerald-300"
                            >
                              <CheckCircle2
                                className="h-3.5 w-3.5 text-emerald-300 shrink-0"
                                aria-hidden="true"
                              />
                              <span>Limit Reset</span>
                            </button>
                            <span
                              title={`Next daily reset in ${countdown}`}
                              className="inline-flex items-center gap-1 font-mono text-[11.5px] text-slate-400 tabular-nums whitespace-nowrap"
                            >
                              <Timer className="h-3 w-3 text-slate-500 shrink-0" aria-hidden="true" />
                              <span>{countdown}</span>
                            </span>
                          </>
                        ) : status === 'due_soon' ? (
                          <span
                            title={fullClockTitle}
                            className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-amber-300 tabular-nums whitespace-nowrap"
                          >
                            <Clock className="h-3.5 w-3.5 text-amber-300 shrink-0" aria-hidden="true" />
                            <span>{countdown}</span>
                          </span>
                        ) : (
                          <span
                            title={fullClockTitle}
                            className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-emerald-300/90 tabular-nums whitespace-nowrap"
                          >
                            <Timer className="h-3.5 w-3.5 text-emerald-400/80 shrink-0" aria-hidden="true" />
                            <span>{countdown}</span>
                          </span>
                        )}
                      </div>

                      {/* Bi-Directional Task Sync Button */}
                      {onSendToTasks && (
                        <button
                          type="button"
                          onClick={() => {
                            if (isLinkedToTask && onFocusLinkedTaskByEmail) {
                              onFocusLinkedTaskByEmail(account.email);
                            } else {
                              onSendToTasks(account, master.name);
                            }
                          }}
                          title={
                            isLinkedToTask
                              ? `Synced in Daily Tasks — click to jump to task for ${account.email}`
                              : `Load '${account.email}' into Quick add with auto-filled reset time`
                          }
                          aria-label={
                            isLinkedToTask
                              ? `Synced in Tasks — view task for '${account.email}'`
                              : `Load '${account.email}' into Quick add`
                          }
                          className={`inline-flex items-center gap-1 sm:gap-1.5 h-7 px-2 sm:px-2.5 rounded-lg border text-[11.5px] sm:text-xs font-medium transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-indigo-400 ${
                            isLinkedToTask
                              ? 'bg-emerald-500/12 border-emerald-400/30 text-emerald-200 hover:bg-emerald-500/22'
                              : 'bg-indigo-500/12 border-indigo-400/30 text-indigo-200 hover:bg-indigo-500/25 hover:text-white'
                          }`}
                        >
                          {isLinkedToTask ? (
                            <CalendarCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          ) : (
                            <CalendarPlus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          )}
                          <span className="sm:hidden">{isLinkedToTask ? 'Synced' : 'Tasks'}</span>
                          <span className="hidden sm:inline">
                            {isLinkedToTask ? 'In Tasks' : 'To Tasks'}
                          </span>
                        </button>
                      )}
                    </div>

                    {/* Compact Secondary Row Tools — Right-Aligned on Single Footer Row */}
                    <div className="flex items-center gap-0.5 shrink-0 lg:pl-1 lg:border-l lg:border-white/[0.08]">
                      {(() => {
                        const renewLabel = account.renewAt
                          ? formatRenewDateLabel(account.renewAt, nowMs)
                          : '';
                        const isRenewEditorOpen = renewEditorAccountId === account.id;
                        return (
                          <button
                            type="button"
                            onClick={() => openRenewEditor(account)}
                            aria-expanded={isRenewEditorOpen}
                            aria-label={
                              renewLabel
                                ? `Edit renew date (${renewLabel}) for '${account.email}'`
                                : `Set renew date for '${account.email}'`
                            }
                            title={
                              renewLabel
                                ? `Renews ${renewLabel} (IST) — click to edit or clear`
                                : 'Renew date — set when limit resets again'
                            }
                            className={`inline-flex items-center gap-1 rounded-lg transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-amber-400 ${
                              renewLabel
                                ? 'h-6 px-1.5 border bg-amber-500/16 border-amber-400/40 text-amber-200 hover:bg-amber-500/25 text-[10.5px] font-mono tabular-nums'
                                : isRenewEditorOpen
                                  ? 'p-1.5 text-amber-200 bg-amber-500/18'
                                  : 'p-1.5 text-slate-400 hover:text-amber-300 hover:bg-amber-500/10'
                            }`}
                          >
                            <CalendarClock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            {renewLabel && <span>{renewLabel}</span>}
                          </button>
                        );
                      })()}

                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={isAlertEnabled}
                        onClick={() => onToggleAlertEnabled(account.id)}
                        aria-label={`Alert notifications for '${account.email}'`}
                        title={
                          isAlertEnabled
                            ? 'Alert ON — click to mute'
                            : 'Alert OFF — click to enable'
                        }
                        className={`p-1.5 rounded-lg transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-indigo-400 ${
                          isAlertEnabled
                            ? 'text-indigo-300 hover:bg-indigo-500/15'
                            : 'text-slate-500 hover:text-slate-300 hover:bg-white/[0.06]'
                        }`}
                      >
                        {isAlertEnabled ? (
                          <Bell className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <BellOff className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </button>

                      {linkStyle && linkGroupId ? (
                        <>
                          <button
                            type="button"
                            onClick={() => onCycleLinkColor(linkGroupId)}
                            title={`Linked with ${
                              linkedPartners.map((p) => p.email).join(', ') || 'partner'
                            } · Click to change color (${linkStyle.label})`}
                            aria-label={`Change link color for '${account.email}'`}
                            className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${linkStyle.badge}`}
                          >
                            <Palette className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>

                          <button
                            type="button"
                            onClick={() => onUnlinkAccount(account.id)}
                            title={`Unlink '${account.email}'`}
                            aria-label={`Unlink '${account.email}'`}
                            className="p-1.5 rounded-lg text-rose-300 hover:text-white hover:bg-rose-500/20 transition-colors cursor-pointer"
                          >
                            <Unlink2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </>
                      ) : (
                        activeAccounts.length >= 2 && (
                          <button
                            type="button"
                            onClick={() => startLinkingFromAccount(account.id)}
                            title="Link this email with another email in this Master"
                            aria-label={`Link '${account.email}' with another email`}
                            className="hidden lg:inline-flex p-1.5 rounded-lg text-slate-500 hover:text-cyan-300 hover:bg-cyan-500/10 transition-colors cursor-pointer"
                          >
                            <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        )
                      )}

                      <button
                        type="button"
                        onClick={() => onEditAccount(account)}
                        aria-label={`Edit '${account.email}'`}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.07] transition-colors cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onDeleteAccount(account.id)}
                        aria-label={`Delete '${account.email}'`}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Inline Renew Date Picker Strip */}
                {renewEditorAccountId === account.id && (
                  <form
                    onSubmit={(e) => handleSaveRenewDate(account.id, e)}
                    className="mt-3 pt-3 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-2.5"
                  >
                    <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                      <label
                        htmlFor={`renew-date-${account.id}`}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-200 whitespace-nowrap"
                      >
                        <CalendarClock className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                        <span>Limit renew date</span>
                      </label>
                      <input
                        id={`renew-date-${account.id}`}
                        type="date"
                        required
                        value={renewDateInput}
                        onChange={(e) => setRenewDateInput(e.target.value)}
                        aria-label={`Renew date for '${account.email}'`}
                        className="h-8 px-2.5 text-xs font-mono text-white apple-input border border-amber-400/35 rounded-lg focus:outline-none focus:border-amber-300 [color-scheme:dark]"
                      />
                      {renewDateInput && (
                        <span className="text-[11px] font-mono font-medium text-amber-200 bg-amber-500/15 border border-amber-400/30 px-2 py-0.5 rounded-md whitespace-nowrap">
                          {formatRenewDateLabel(
                            buildRenewIsoFromIstDate(renewDateInput) ?? '',
                            nowMs,
                          )}
                        </span>
                      )}
                      <span className="text-[11px] text-slate-400">
                        Auto-resets limit on this date (IST)
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {account.renewAt && (
                        <button
                          type="button"
                          onClick={() => handleClearRenewDate(account.id)}
                          className="h-7 px-2.5 text-xs font-medium text-rose-200 hover:text-white bg-rose-500/12 hover:bg-rose-500/22 border border-rose-400/30 rounded-lg transition-colors cursor-pointer"
                        >
                          Clear
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setRenewEditorAccountId(null)}
                        className="h-7 px-2.5 text-xs font-medium text-slate-300 hover:text-white hover:bg-white/[0.08] rounded-lg transition-colors cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="h-7 px-3 text-xs font-semibold text-white apple-btn-primary rounded-lg transition-colors cursor-pointer"
                      >
                        Save Date
                      </button>
                    </div>
                  </form>
                )}
              </li>
            );
          })}
        </ul>
      ) : null}

      {/* Per-Master Collapsible Limit End Group — Always stays at the very bottom INSIDE this Master */}
      {limitEndAccounts.length > 0 && (
        <div
          data-testid="master-limit-end-drawer"
          className={`${
            activeAccounts.length > 0 ? 'border-t border-rose-500/25' : ''
          } rounded-b-2xl overflow-hidden bg-rose-500/[0.04]`}
        >
          <button
            type="button"
            data-testid="master-limit-end-toggle"
            onClick={() => setLimitEndOpen((prev) => !prev)}
            aria-expanded={limitEndExpanded}
            aria-controls={`master-limit-end-list-${master.id}`}
            className="w-full flex items-center justify-between gap-2 px-4 sm:px-6 py-3 text-left bg-rose-500/[0.08] hover:bg-rose-500/[0.13] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-rose-400"
          >
            <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
              <span className="w-6 h-6 rounded-lg bg-rose-500/20 border border-rose-400/35 text-rose-300 flex items-center justify-center shrink-0">
                <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
              </span>
              <span className="text-[13px] font-semibold text-rose-100 whitespace-nowrap shrink-0">
                Limit End
              </span>
              <span className="text-xs font-mono tabular-nums text-rose-200/85 whitespace-nowrap shrink-0">
                {limitEndAccounts.length}{' '}
                {limitEndAccounts.length === 1 ? 'email' : 'emails'}
              </span>
              {limitEndReadyCount > 0 && (
                <span className="text-xs font-mono tabular-nums text-emerald-300 font-semibold whitespace-nowrap shrink-0">
                  · {limitEndReadyCount} ready
                </span>
              )}
              {earliestLimitEndRenewIso && (
                <span className="text-xs font-mono tabular-nums text-amber-200/90 font-medium truncate">
                  · <span className="hidden sm:inline">Next renew </span>
                  {formatRenewDateLabel(earliestLimitEndRenewIso, nowMs)}
                </span>
              )}
            </div>

            <span className="inline-flex items-center gap-1 text-xs font-medium text-rose-200/90 whitespace-nowrap shrink-0">
              <span className="sm:hidden">{limitEndExpanded ? 'Hide' : 'View'}</span>
              <span className="hidden sm:inline">
                {limitEndExpanded ? 'Hide' : 'Click to view'}
              </span>
              <ChevronDown
                className={`w-4 h-4 transition-transform duration-150 ${
                  limitEndExpanded ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </span>
          </button>

          {limitEndExpanded && (
            <ul
              id={`master-limit-end-list-${master.id}`}
              data-testid="master-limit-end-list"
              className="divide-y divide-rose-500/[0.14] border-t border-rose-500/20 max-h-[360px] overflow-y-auto overscroll-contain"
            >
              {limitEndAccounts.map((account) => {
                const status = getAccountStatus(account, nowMs);
                const countdown = formatCountdown(account.resetAt, nowMs);
                const fixedDailyClock = formatFixedDailyIstClock(account.resetAt);
                const fullClockTitle = `Daily at ${fixedDailyClock} IST · Next: ${formatIstClockDateTime(
                  account.resetAt,
                  nowMs
                )}`;
                const isCopied = copiedId === account.id;
                const isAlertEnabled = account.alertEnabled !== false;
                const isLinkedToTask = linkedTaskEmails?.has(
                  account.email.trim().toLowerCase()
                );

                return (
                  <li
                    key={account.id}
                    data-account-id={account.id}
                    data-assignment="limit_end"
                    className="group/row relative bg-rose-600/[0.11] hover:bg-rose-600/[0.17] transition-colors"
                  >
                    <div className="px-4 sm:px-6 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 lg:gap-3">
                      {/* Left: Task Name + Mobile Top-Right Timer + Click-to-Copy Email & IST Clock */}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2 min-w-0">
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className="w-1.5 h-1.5 rounded-full bg-rose-400 shrink-0"
                              aria-hidden="true"
                            />
                            <p className="text-[14px] font-semibold text-rose-100 truncate leading-snug">
                              {account.taskName}
                            </p>
                          </div>

                          {/* Mobile-only Countdown / Limit Reset */}
                          <div className="lg:hidden flex items-center shrink-0">
                            {status === 'reset_ready' ? (
                              <button
                                type="button"
                                onClick={() => onDismissResetReady(account.id)}
                                title="Click to mark as used / clear Limit Reset"
                                className="inline-flex items-center gap-1 h-6 px-2 rounded-md bg-emerald-500/18 hover:bg-emerald-500/28 border border-emerald-400/40 text-emerald-200 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                              >
                                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                                <span>Limit Reset</span>
                              </button>
                            ) : (
                              <span
                                title={`Next daily reset: ${formatIstClockDateTime(
                                  account.resetAt,
                                  nowMs
                                )}`}
                                className="inline-flex items-center gap-1 font-mono text-[12px] font-medium tabular-nums text-emerald-300 whitespace-nowrap"
                              >
                                <Timer
                                  className="h-3 w-3 text-emerald-400/80"
                                  aria-hidden="true"
                                />
                                <span>{countdown}</span>
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="mt-1 pl-3.5 flex items-center justify-between lg:justify-start gap-2 text-xs">
                          <button
                            type="button"
                            onClick={() => handleCopy(account)}
                            title="Click to copy email"
                            className={`inline-flex items-center gap-1.5 font-mono text-[11.5px] sm:text-xs truncate min-w-0 transition-colors cursor-pointer ${
                              isCopied
                                ? 'text-emerald-300 font-medium'
                                : 'text-rose-200/80 hover:text-white'
                            }`}
                          >
                            <span className="truncate">{account.email}</span>
                            {isCopied && (
                              <span className="inline-flex items-center gap-0.5 text-[11px] font-sans font-medium text-emerald-300 shrink-0">
                                <Check className="h-3 w-3" aria-hidden="true" />
                                Copied
                              </span>
                            )}
                          </button>

                          <span aria-hidden="true" className="hidden lg:inline text-rose-300/35">
                            ·
                          </span>

                          <span
                            title={fullClockTitle}
                            className="inline-flex items-center gap-1 font-mono text-[11px] tabular-nums text-rose-200/65 whitespace-nowrap shrink-0"
                          >
                            <Clock className="hidden lg:inline h-3 w-3 opacity-70" aria-hidden="true" />
                            <span>
                              <span className="hidden lg:inline">Daily </span>
                              {fixedDailyClock}
                              <span className="hidden sm:inline"> IST</span>
                            </span>
                          </span>
                        </div>
                      </div>

                      {/* Row 3 (Mobile) / Right (Desktop): Single Balanced Footer Action Strip */}
                      <div className="flex items-center justify-between lg:justify-end gap-1.5 sm:gap-2.5 shrink-0 pt-2.5 border-t border-rose-400/15 lg:border-t-0 lg:pt-0">
                        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                          <select
                            aria-label={`Work assignment status for '${account.email}'`}
                            title="Change status to move back out of Limit End"
                            value="limit_end"
                            onChange={(e) =>
                              onChangeAssignment(account.id, e.target.value as AssignmentStatus)
                            }
                            className="h-7 px-2 sm:px-2.5 text-[11.5px] sm:text-xs font-semibold rounded-lg border border-rose-400/55 bg-rose-500/20 text-rose-100 transition-colors cursor-pointer focus:outline-none focus:border-rose-300"
                          >
                            <option value="assigned" className="bg-[#181B26] text-slate-100">
                              Assigned
                            </option>
                            <option value="none" className="bg-[#181B26] text-slate-100">
                              No
                            </option>
                            <option value="done" className="bg-[#181B26] text-slate-100">
                              Done
                            </option>
                            <option value="limit_end" className="bg-[#181B26] text-rose-200">
                              Limit End
                            </option>
                          </select>

                          {/* Desktop-only Countdown / Limit Reset */}
                          <div className="hidden lg:flex items-center gap-2">
                            {status === 'reset_ready' ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => onDismissResetReady(account.id)}
                                  title="Click to mark as used / clear Limit Reset"
                                  className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-lg bg-emerald-500/18 hover:bg-emerald-500/28 border border-emerald-400/40 text-emerald-200 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>Limit Reset</span>
                                </button>
                                <span
                                  title={`Next daily reset: ${formatIstClockDateTime(
                                    account.resetAt,
                                    nowMs
                                  )}`}
                                  className="inline-flex items-center gap-1 font-mono text-[11px] tabular-nums text-rose-200/70 whitespace-nowrap"
                                >
                                  <Timer className="h-3 w-3 opacity-75" aria-hidden="true" />
                                  <span>{countdown}</span>
                                </span>
                              </>
                            ) : (
                              <span
                                title={`Next daily reset: ${formatIstClockDateTime(
                                  account.resetAt,
                                  nowMs
                                )}`}
                                className="inline-flex items-center gap-1.5 h-7 px-2 font-mono text-xs font-medium tabular-nums text-emerald-300 whitespace-nowrap"
                              >
                                <Timer
                                  className="h-3.5 w-3.5 text-emerald-400/80"
                                  aria-hidden="true"
                                />
                                <span>{countdown}</span>
                              </span>
                            )}
                          </div>

                          {onSendToTasks && (
                            <button
                              type="button"
                              onClick={() => {
                                if (isLinkedToTask && onFocusLinkedTaskByEmail) {
                                  onFocusLinkedTaskByEmail(account.email);
                                } else {
                                  onSendToTasks(account, master.name);
                                }
                              }}
                              title={
                                isLinkedToTask
                                  ? `Synced in Daily Tasks — click to jump to task for ${account.email}`
                                  : `Load '${account.email}' into Quick add with auto-filled reset time`
                              }
                              className={`inline-flex items-center gap-1 sm:gap-1.5 h-7 px-2 sm:px-2.5 rounded-lg border text-[11.5px] sm:text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                                isLinkedToTask
                                  ? 'bg-emerald-500/12 border-emerald-400/30 text-emerald-200 hover:bg-emerald-500/22'
                                  : 'bg-indigo-500/12 border-indigo-400/30 text-indigo-200 hover:bg-indigo-500/25 hover:text-white'
                              }`}
                            >
                              {isLinkedToTask ? (
                                <CalendarCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              ) : (
                                <CalendarPlus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              )}
                              <span className="sm:hidden">{isLinkedToTask ? 'Synced' : 'Tasks'}</span>
                              <span className="hidden sm:inline">
                                {isLinkedToTask ? 'In Tasks' : 'To Tasks'}
                              </span>
                            </button>
                          )}
                        </div>

                        <div className="flex items-center gap-0.5 shrink-0 lg:pl-1 lg:border-l lg:border-rose-400/20">
                          {(() => {
                            const renewLabel = account.renewAt
                              ? formatRenewDateLabel(account.renewAt, nowMs)
                              : '';
                            const isRenewEditorOpen = renewEditorAccountId === account.id;
                            return (
                              <button
                                type="button"
                                onClick={() => openRenewEditor(account)}
                                aria-expanded={isRenewEditorOpen}
                                aria-label={
                                  renewLabel
                                    ? `Edit renew date (${renewLabel}) for '${account.email}'`
                                    : `Set renew date for '${account.email}'`
                                }
                                title={
                                  renewLabel
                                    ? `Auto-restores from Limit End on ${renewLabel} (IST) — click to edit`
                                    : 'Renew date — auto-restores from Limit End when date arrives'
                                }
                                className={`inline-flex items-center gap-1 rounded-lg transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-amber-400 ${
                                  renewLabel
                                    ? 'h-6 px-1.5 border bg-amber-500/20 border-amber-400/45 text-amber-100 hover:bg-amber-500/30 text-[10.5px] font-mono tabular-nums'
                                    : isRenewEditorOpen
                                      ? 'p-1.5 text-amber-200 bg-amber-500/20'
                                      : 'p-1.5 text-rose-200/75 hover:text-amber-200 hover:bg-amber-500/15'
                                }`}
                              >
                                <CalendarClock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                {renewLabel && <span>{renewLabel}</span>}
                              </button>
                            );
                          })()}

                          <button
                            type="button"
                            onClick={() => onToggleAlertEnabled(account.id)}
                            aria-label={
                              isAlertEnabled
                                ? `Mute alert for '${account.email}'`
                                : `Enable alert for '${account.email}'`
                            }
                            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                              isAlertEnabled
                                ? 'text-rose-200/80 hover:text-white hover:bg-white/[0.08]'
                                : 'text-rose-300/45 hover:text-rose-100 hover:bg-white/[0.06]'
                            }`}
                          >
                            {isAlertEnabled ? (
                              <Bell className="h-3.5 w-3.5" aria-hidden="true" />
                            ) : (
                              <BellOff className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => onEditAccount(account)}
                            aria-label={`Edit '${account.email}'`}
                            className="p-1.5 rounded-lg text-rose-200/75 hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>

                          <button
                            type="button"
                            onClick={() => onDeleteAccount(account.id)}
                            aria-label={`Delete '${account.email}'`}
                            className="p-1.5 rounded-lg text-rose-200/75 hover:text-rose-300 hover:bg-rose-500/20 transition-colors cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Inline Renew Date Picker Strip inside Limit End drawer */}
                    {renewEditorAccountId === account.id && (
                      <form
                        onSubmit={(e) => handleSaveRenewDate(account.id, e)}
                        className="px-4 sm:px-6 pb-3.5 pt-2.5 border-t border-rose-400/20 bg-black/20 flex flex-wrap items-center justify-between gap-2.5"
                      >
                        <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                          <label
                            htmlFor={`renew-date-${account.id}`}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-200 whitespace-nowrap"
                          >
                            <CalendarClock className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                            <span>Limit renew date</span>
                          </label>
                          <input
                            id={`renew-date-${account.id}`}
                            type="date"
                            required
                            value={renewDateInput}
                            onChange={(e) => setRenewDateInput(e.target.value)}
                            aria-label={`Renew date for '${account.email}'`}
                            className="h-8 px-2.5 text-xs font-mono text-white apple-input border border-amber-400/40 rounded-lg focus:outline-none focus:border-amber-300 [color-scheme:dark]"
                          />
                          {renewDateInput && (
                            <span className="text-[11px] font-mono font-medium text-amber-100 bg-amber-500/20 border border-amber-400/35 px-2 py-0.5 rounded-md whitespace-nowrap">
                              {formatRenewDateLabel(
                                buildRenewIsoFromIstDate(renewDateInput) ?? '',
                                nowMs,
                              )}
                            </span>
                          )}
                          <span className="text-[11px] text-rose-100/75">
                            Limit End clears automatically on this date &amp; account becomes visible again
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {account.renewAt && (
                            <button
                              type="button"
                              onClick={() => handleClearRenewDate(account.id)}
                              className="h-7 px-2.5 text-xs font-medium text-rose-200 hover:text-white bg-rose-500/15 hover:bg-rose-500/28 border border-rose-400/35 rounded-lg transition-colors cursor-pointer"
                            >
                              Clear
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setRenewEditorAccountId(null)}
                            className="h-7 px-2.5 text-xs font-medium text-rose-100/80 hover:text-white hover:bg-white/[0.08] rounded-lg transition-colors cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            className="h-7 px-3 text-xs font-semibold text-white apple-btn-primary rounded-lg transition-colors cursor-pointer"
                          >
                            Save Date
                          </button>
                        </div>
                      </form>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
