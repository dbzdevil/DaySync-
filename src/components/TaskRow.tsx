import React, { useState } from 'react';
import {
  BellRing,
  Calendar,
  Check,
  ChevronDown,
  Clock,
  GripVertical,
  KeyRound,
  Pencil,
  Repeat,
  Trash2,
  X,
} from 'lucide-react';
import type { EmailAccount } from '../types/account';
import { formatCountdown, getAccountStatus } from '../utils/resetLogic';
import type {
  EmailTimeEntry,
  Priority,
  Task,
  TaskAccent,
  TaskDraft,
  ValidationErrors,
} from '../types/task';
import { findExactEmailEntry } from '../utils/syncLogic';
import { TASK_COLOR_THEMES } from '../utils/taskColors';
import {
  EXTRA_PRIORITIES,
  formatDateShort,
  formatRelativeCountdown,
  formatTimeDisplay,
  getLocalDateKey,
  hasValidationErrors,
  PRIMARY_PRIORITIES,
  PRIORITY_LABEL,
  PRIORITY_META,
  PRIORITY_WEIGHT,
  TASK_ACCENTS,
  validateTaskDraft,
} from '../utils/taskLogic';
import { resolveTaskVisual } from '../utils/taskVisuals';
import { CopyableEmail } from './CopyableEmail';

interface TaskRowProps {
  task: Task;
  rowIndex?: number;
  now?: Date;
  isSpotlit?: boolean;
  isDragging?: boolean;
  dragOffsetY?: number;
  canReorder?: boolean;
  registerRowRef?: (taskId: string, el: HTMLLIElement | null) => void;
  emailDirectory?: EmailTimeEntry[];
  vaultAccount?: EmailAccount | null;
  vaultMasterName?: string;
  nowMs?: number;
  onJumpToVaultEmail?: (email: string) => void;
  onToggleComplete: (id: string) => void;
  onUpdateTask: (id: string, draft: TaskDraft) => void;
  onDeleteTask: (id: string) => void;
  onRemindNow: (task: Task) => void;
  onSpotlightTask?: (task: Task) => void;
  onEmailCopied?: (email: string) => void;
  onDragStartPointer?: (taskId: string, e: React.PointerEvent<HTMLButtonElement>) => void;
  onMoveTaskStep?: (taskId: string, direction: 'up' | 'down') => void;
}

function resolveTaskAccentName(task: Task, rowIndex: number): TaskAccent {
  if (task.accentColor && TASK_COLOR_THEMES[task.accentColor]) {
    return task.accentColor;
  }
  const visual = resolveTaskVisual(task);
  if (visual.theme.id !== 'default' && visual.theme.id !== 'doodle') {
    return visual.theme.recommendedAccent;
  }
  if (PRIORITY_WEIGHT[task.priority] >= PRIORITY_WEIGHT.high) {
    const highPool: TaskAccent[] = ['ruby', 'fuchsia', 'coral', 'pink', 'violet'];
    return highPool[rowIndex % highPool.length];
  }
  if (PRIORITY_WEIGHT[task.priority] <= PRIORITY_WEIGHT.low) {
    const lowPool: TaskAccent[] = ['emerald', 'teal', 'cyan', 'lime'];
    return lowPool[rowIndex % lowPool.length];
  }
  const medPool: TaskAccent[] = ['sapphire', 'indigo', 'amber', 'coral', 'violet', 'teal', 'pink', 'cyan'];
  let hash = rowIndex;
  for (let i = 0; i < task.title.length; i++) {
    hash = (hash * 31 + task.title.charCodeAt(i)) >>> 0;
  }
  return medPool[hash % medPool.length];
}

export const TaskRow: React.FC<TaskRowProps> = ({
  task,
  rowIndex = 0,
  now = new Date(),
  isSpotlit = false,
  isDragging = false,
  dragOffsetY = 0,
  canReorder = true,
  registerRowRef,
  emailDirectory = [],
  vaultAccount = null,
  vaultMasterName,
  nowMs = Date.now(),
  onJumpToVaultEmail,
  onToggleComplete,
  onUpdateTask,
  onDeleteTask,
  onRemindNow,
  onSpotlightTask,
  onEmailCopied,
  onDragStartPointer,
  onMoveTaskStep,
}) => {
  const resolvedAccent = resolveTaskAccentName(task, rowIndex);
  const [isEditing, setIsEditing] = useState(false);
  const [title, setTitle] = useState(task.title);
  const [email, setEmail] = useState(task.email);
  const [priority, setPriority] = useState<Priority>(task.priority);
  const [showMoreEditPriorities, setShowMoreEditPriorities] = useState(false);
  const [dueDate, setDueDate] = useState(task.dueDate || getLocalDateKey());
  const [reminderTime, setReminderTime] = useState(task.reminderTime);
  const [repeatDaily, setRepeatDaily] = useState(task.repeatDaily);
  const [notes, setNotes] = useState(task.notes);
  const [accentColor, setAccentColor] = useState<TaskAccent>(resolvedAccent);
  const [errors, setErrors] = useState<ValidationErrors>({});

  const startEditing = () => {
    setTitle(task.title);
    setEmail(task.email);
    setPriority(task.priority);
    setShowMoreEditPriorities(!PRIMARY_PRIORITIES.includes(task.priority));
    setDueDate(task.dueDate || getLocalDateKey());
    setReminderTime(task.reminderTime);
    setRepeatDaily(task.repeatDaily);
    setNotes(task.notes);
    setAccentColor(resolveTaskAccentName(task, rowIndex));
    setErrors({});
    setIsEditing(true);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    const draft: TaskDraft = {
      title,
      email,
      priority,
      dueDate: dueDate || getLocalDateKey(),
      reminderTime,
      repeatDaily,
      notes,
      accentColor,
      visualTheme: task.visualTheme,
      customImageUrl: task.customImageUrl,
    };
    const validation = validateTaskDraft(draft);
    if (hasValidationErrors(validation)) {
      setErrors(validation);
      return;
    }
    onUpdateTask(task.id, draft);
    setIsEditing(false);
    setErrors({});
  };

  const priorityMeta = PRIORITY_META[task.priority] ?? PRIORITY_META.medium;

  const taskTheme = TASK_COLOR_THEMES[resolvedAccent];
  const todayKey = getLocalDateKey(now);
  const dateLabel = formatDateShort(task.dueDate, todayKey);
  const countdown = formatRelativeCountdown(task, now);

  if (isEditing) {
    return (
      <li className="px-5 py-4 bg-[#141620]">
        <form onSubmit={handleSaveEdit} className="space-y-3" noValidate>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor={`edit-title-${task.id}`}
                className="block text-xs font-medium text-slate-400 mb-1"
              >
                Task name
              </label>
              <input
                id={`edit-title-${task.id}`}
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#191B24] border border-white/[0.12] rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-[#6D74FF]/35 focus:border-[#6D74FF]"
              />
              {errors.title && (
                <p role="alert" className="mt-1 text-xs text-rose-400">
                  {errors.title}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor={`edit-email-${task.id}`}
                className="block text-xs font-medium text-slate-400 mb-1"
              >
                Email
              </label>
              <input
                id={`edit-email-${task.id}`}
                type="email"
                value={email}
                onChange={(e) => {
                  const val = e.target.value;
                  setEmail(val);
                  const match = findExactEmailEntry(emailDirectory, val);
                  if (match?.reminderTime) {
                    setReminderTime(match.reminderTime);
                  }
                  if (match?.dueDate) {
                    setDueDate(match.dueDate);
                  }
                }}
                className="w-full px-3 py-2 text-sm bg-[#191B24] border border-white/[0.12] rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-[#6D74FF]/35 focus:border-[#6D74FF]"
              />
              {errors.email && (
                <p role="alert" className="mt-1 text-xs text-rose-400">
                  {errors.email}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="inline-flex items-center p-1 bg-[#191B24] border border-white/[0.08] rounded-xl gap-1">
                {PRIMARY_PRIORITIES.map((level) => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setPriority(level)}
                    aria-pressed={priority === level}
                    className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                      priority === level
                        ? PRIORITY_META[level].selectedTone
                        : 'text-slate-400 hover:text-slate-200 border border-transparent'
                    }`}
                  >
                    {PRIORITY_LABEL[level]}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setShowMoreEditPriorities((prev) => !prev)}
                  aria-expanded={showMoreEditPriorities}
                  className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-indigo-300 hover:text-white rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  <span>{showMoreEditPriorities ? 'Less' : 'See more'}</span>
                  <ChevronDown
                    className={`w-3 h-3 transition-transform ${
                      showMoreEditPriorities ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
              </div>

              <input
                aria-label="Edit date"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="px-2.5 py-1.5 text-xs font-mono tabular-nums bg-[#191B24] border border-white/[0.1] rounded-lg text-slate-200"
              />

              <input
                aria-label="Edit reminder time"
                type="time"
                value={reminderTime}
                onChange={(e) => setReminderTime(e.target.value)}
                className="px-2.5 py-1.5 text-xs font-mono tabular-nums bg-[#191B24] border border-white/[0.1] rounded-lg text-slate-200"
              />

              <label className="inline-flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={repeatDaily}
                  onChange={(e) => setRepeatDaily(e.target.checked)}
                  className="w-3.5 h-3.5 rounded accent-[#656CF6]"
                />
                Daily
              </label>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-400 hover:text-white hover:bg-white/[0.06] rounded-lg transition-colors whitespace-nowrap"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-[#656CF6] hover:bg-[#5B62EE] rounded-lg transition-colors whitespace-nowrap"
              >
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                Save changes
              </button>
            </div>
          </div>

          {showMoreEditPriorities && (
            <div
              role="group"
              aria-label="More priority options"
              className="max-h-[136px] overflow-y-auto overscroll-contain bg-[#191B24] border border-white/[0.1] rounded-xl p-1.5 grid grid-cols-1 sm:grid-cols-2 gap-1"
            >
              {EXTRA_PRIORITIES.map((level) => {
                const selected = priority === level;
                const meta = PRIORITY_META[level];
                return (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setPriority(level)}
                    aria-pressed={selected}
                    className={`flex items-center justify-between gap-2 px-2.5 py-1.5 text-left rounded-lg transition-colors cursor-pointer ${
                      selected
                        ? meta.selectedTone
                        : 'text-slate-200 hover:bg-white/[0.06] border border-transparent'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${meta.dot}`}
                        aria-hidden="true"
                      />
                      <span className="text-xs font-medium truncate">{PRIORITY_LABEL[level]}</span>
                    </span>
                    {selected && <Check className="w-3 h-3 shrink-0" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex-1 min-w-[200px]">
              <label htmlFor={`edit-notes-${task.id}`} className="sr-only">
                Task note
              </label>
              <input
                id={`edit-notes-${task.id}`}
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional note..."
                className="w-full px-3 py-1.5 text-xs apple-input border border-white/[0.11] rounded-lg text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-[#7C83FF]"
              />
            </div>

            {/* Luminous 12-Color Task Glow Picker */}
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Task shine color">
              {TASK_ACCENTS.map((color) => {
                const selected = accentColor === color;
                const swatch = TASK_COLOR_THEMES[color];
                return (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setAccentColor(color)}
                    aria-label={`${swatch.label} shine`}
                    title={swatch.label}
                    aria-pressed={selected}
                    className={`w-6 h-6 rounded-full flex items-center justify-center transition-transform ${
                      selected
                        ? 'ring-2 ring-white/85 scale-110 bg-white/[0.14]'
                        : 'hover:scale-105 bg-white/[0.04]'
                    }`}
                  >
                    <span className={`w-2.5 h-2.5 rounded-full ${swatch.dot}`} />
                  </button>
                );
              })}
            </div>
          </div>
        </form>
      </li>
    );
  }

  return (
    <li
      ref={(el) => registerRowRef?.(task.id, el)}
      data-testid="task-row"
      data-task-id={task.id}
      data-accent={resolvedAccent}
      data-dragging={isDragging ? 'true' : 'false'}
      style={
        isDragging
          ? {
              transform: `translate3d(0, ${dragOffsetY}px, 0) scale(1.015)`,
            }
          : undefined
      }
      className={`group apple-task-row ${
        task.completed ? 'opacity-65' : taskTheme.rowClass
      } ${isSpotlit ? 'bg-white/[0.04]' : ''} ${
        isDragging ? 'apple-task-dragging select-none' : ''
      } px-3.5 sm:pl-4 sm:pr-5 py-3.5 sm:py-4 flex items-start gap-2.5 sm:gap-3`}
    >
      {/* Slide / Drag Reorder Grip Handle (Desktop/Tablet) */}
      {canReorder && !task.completed && (
        <button
          type="button"
          onPointerDown={(e) => onDragStartPointer?.(task.id, e)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowUp') {
              e.preventDefault();
              onMoveTaskStep?.(task.id, 'up');
            } else if (e.key === 'ArrowDown') {
              e.preventDefault();
              onMoveTaskStep?.(task.id, 'down');
            }
          }}
          aria-label={`Drag to reorder '${task.title}' (or press Up/Down arrows)`}
          title="Drag up or down to reorder"
          data-testid="drag-handle"
          className={`hidden lg:inline-flex mt-0.5 p-1 -ml-1 rounded-lg touch-none cursor-grab active:cursor-grabbing transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-[#7279FF] ${
            isDragging
              ? 'text-white bg-white/[0.14]'
              : 'text-slate-500 hover:text-slate-200 hover:bg-white/[0.07]'
          }`}
        >
          <GripVertical className="w-4 h-4" aria-hidden="true" />
        </button>
      )}

      {/* Completion Checkbox */}
      <button
        type="button"
        role="checkbox"
        aria-checked={task.completed}
        aria-label={
          task.completed
            ? `Mark '${task.title}' as pending`
            : `Mark '${task.title}' as completed`
        }
        onClick={() => onToggleComplete(task.id)}
        className={`mt-0.5 w-5 h-5 rounded-full border flex items-center justify-center shrink-0 transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7279FF] ${
          task.completed
            ? `${taskTheme.checkboxChecked} text-white`
            : `bg-white/[0.03] ${taskTheme.checkboxBorder} text-transparent`
        }`}
      >
        <Check className="w-3 h-3 stroke-[2.75]" aria-hidden="true" />
      </button>

      {/* Main Content — clicking the task title previews its artwork/doodle in the top banner */}
      <div className="flex-1 min-w-0">
        {onSpotlightTask && !task.completed ? (
          <button
            type="button"
            onClick={() => onSpotlightTask(task)}
            title="Show this task's artwork in the top banner"
            className="text-left text-[14px] sm:text-[14.5px] leading-snug break-words text-white font-medium hover:text-[#C7CCFF] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7279FF] rounded"
          >
            {task.title}
          </button>
        ) : (
          <p
            className={`text-[14px] sm:text-[14.5px] leading-snug break-words ${
              task.completed ? 'line-through text-slate-500' : 'text-white font-medium'
            }`}
          >
            {task.title}
          </p>
        )}

        {task.notes && (
          <p className="mt-0.5 sm:mt-1 text-xs text-slate-400 leading-relaxed break-words">
            {task.notes}
          </p>
        )}

        {/* Primary Unboxed Metadata Line (No dangling dots) */}
        <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11.5px] sm:text-xs text-slate-400">
          <span className={`inline-flex items-center gap-1.5 font-medium ${priorityMeta.text}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${priorityMeta.dot}`} aria-hidden="true" />
            {PRIORITY_LABEL[task.priority]}
          </span>

          {task.reminderTime && (
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span
                className={`inline-flex items-center gap-1 font-mono tabular-nums ${
                  task.completed ? 'text-slate-500' : taskTheme.timeText
                }`}
              >
                <Clock
                  className={`w-3 h-3 shrink-0 ${
                    task.completed ? 'text-slate-500' : taskTheme.iconAccent
                  }`}
                  aria-hidden="true"
                />
                {formatTimeDisplay(task.reminderTime)}
              </span>
              {countdown && (
                <span
                  data-testid="task-countdown"
                  className={`font-mono text-[11px] tabular-nums font-medium ${
                    countdown.tone === 'overdue'
                      ? 'text-rose-300'
                      : countdown.tone === 'soon'
                        ? 'text-sky-300'
                        : 'text-slate-400'
                  }`}
                >
                  ({countdown.label})
                </span>
              )}
            </span>
          )}

          {dateLabel !== 'Today' && (
            <span className="inline-flex items-center gap-1 text-slate-300 whitespace-nowrap">
              <Calendar className="w-3 h-3 text-slate-400 shrink-0" aria-hidden="true" />
              {dateLabel}
            </span>
          )}

          {task.repeatDaily && (
            <span className="inline-flex items-center gap-1 text-slate-500 whitespace-nowrap">
              <Repeat className="w-3 h-3 shrink-0" aria-hidden="true" />
              Daily
            </span>
          )}
        </div>

        {/* Secondary Email + Live Vault Link Line */}
        {(task.email || vaultAccount) && (
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] sm:text-xs">
            {task.email && (
              <CopyableEmail
                email={task.email}
                showMailIcon
                onCopied={onEmailCopied}
                className="text-slate-400"
                maxWidthClass="max-w-[230px]"
              />
            )}

            {vaultAccount && (() => {
              const vaultStatus = getAccountStatus(vaultAccount, nowMs);
              const vaultCountdown = formatCountdown(vaultAccount.resetAt, nowMs);
              const statusText =
                vaultStatus === 'reset_ready' ? 'Limit Reset' : `Resets ${vaultCountdown}`;
              const toneClass =
                vaultStatus === 'reset_ready'
                  ? 'text-emerald-300 hover:text-emerald-200'
                  : vaultStatus === 'due_soon'
                    ? 'text-amber-300 hover:text-amber-200'
                    : 'text-indigo-300/90 hover:text-indigo-200';
              return (
                <button
                  type="button"
                  onClick={() => onJumpToVaultEmail?.(vaultAccount.email)}
                  title={`Open ${vaultAccount.email} in Email Vault`}
                  aria-label={`Open ${vaultMasterName ?? 'Email Vault'} reset status for '${vaultAccount.email}'`}
                  className={`inline-flex items-center gap-1 font-mono text-[11px] tabular-nums transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#7279FF] rounded ${toneClass}`}
                >
                  <KeyRound className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span>{vaultMasterName ?? 'Vault'}</span>
                  <span aria-hidden="true">/</span>
                  <span>{statusText}</span>
                </button>
              );
            })()}
          </div>
        )}
      </div>

      {/* Row Actions */}
      <div className="flex items-center gap-0.5 shrink-0 opacity-80 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
        {!task.completed && (
          <button
            type="button"
            onClick={() => onRemindNow(task)}
            aria-label={`Send reminder notification for '${task.title}'`}
            title="Send push notification now"
            className="p-1.5 sm:p-2 text-slate-400 hover:text-[#9EA6FF] hover:bg-white/[0.06] rounded-lg transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#7279FF]"
          >
            <BellRing className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
          </button>
        )}
        <button
          type="button"
          onClick={startEditing}
          aria-label={`Edit '${task.title}'`}
          title="Edit task"
          className="p-1.5 sm:p-2 text-slate-400 hover:text-white hover:bg-white/[0.06] rounded-lg transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#7279FF]"
        >
          <Pencil className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => onDeleteTask(task.id)}
          aria-label={`Delete '${task.title}'`}
          title="Delete task"
          className="p-1.5 sm:p-2 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#7279FF]"
        >
          <Trash2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
        </button>
      </div>
    </li>
  );
};
