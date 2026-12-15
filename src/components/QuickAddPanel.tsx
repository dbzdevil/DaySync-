import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Bell, Calendar, Check, ChevronDown, Clock, Mail, Pencil, Repeat, X } from 'lucide-react';
import type {
  EmailTimeEntry,
  Priority,
  TaskAccent,
  TaskDraft,
  ValidationErrors,
} from '../types/task';
import {
  findExactEmailEntry,
  findMatchingEmailEntries,
} from '../utils/syncLogic';
import { TASK_COLOR_THEMES } from '../utils/taskColors';
import {
  EXTRA_PRIORITIES,
  formatTimeDisplay,
  getLocalDateKey,
  getTimeOffsetHHMM,
  hasValidationErrors,
  PRIMARY_PRIORITIES,
  PRIORITY_LABEL,
  PRIORITY_META,
  TASK_ACCENTS,
  validateTaskDraft,
} from '../utils/taskLogic';
import { matchTaskVisualTheme, TASK_VISUAL_THEMES } from '../utils/taskVisuals';

interface QuickAddPanelProps {
  emailDirectory: EmailTimeEntry[];
  forcedPriority?: Priority | null;
  onConsumeForcedPriority?: () => void;
  prefillDraft?: { id: number; draft: TaskDraft; sourceLabel?: string } | null;
  onConsumePrefillDraft?: () => void;
  onAddTask: (draft: TaskDraft) => void;
  inputRef?: React.RefObject<HTMLInputElement | null>;
}

function getTomorrowDateKey(): string {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  return getLocalDateKey(tomorrow);
}

export const QuickAddPanel: React.FC<QuickAddPanelProps> = ({
  emailDirectory,
  forcedPriority,
  onConsumeForcedPriority,
  prefillDraft,
  onConsumePrefillDraft,
  onAddTask,
  inputRef,
}) => {
  const [title, setTitle] = useState('');
  const [email, setEmail] = useState('');
  const [priority, setPriority] = useState<Priority>('medium');
  const [showMorePriorities, setShowMorePriorities] = useState(false);
  const [dueDate, setDueDate] = useState(() => getLocalDateKey());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [remindMe, setRemindMe] = useState(false);
  const [reminderTime, setReminderTime] = useState('');
  const [repeatDaily, setRepeatDaily] = useState(false);
  const [notes, setNotes] = useState('');
  const [prefillSourceLabel, setPrefillSourceLabel] = useState<string | null>(null);
  const [justLoaded, setJustLoaded] = useState(false);
  const [selectedAccent, setSelectedAccent] = useState<TaskAccent | 'auto'>('auto');
  const [timeAutoFilled, setTimeAutoFilled] = useState(false);
  const [emailMenuOpen, setEmailMenuOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const [errors, setErrors] = useState<ValidationErrors>({});

  const emailBoxRef = useRef<HTMLDivElement | null>(null);
  const highlightTimerRef = useRef<number | null>(null);

  const todayKey = getLocalDateKey();
  const tomorrowKey = getTomorrowDateKey();
  const dueMode: 'today' | 'tomorrow' | 'custom' =
    dueDate === todayKey ? 'today' : dueDate === tomorrowKey ? 'tomorrow' : 'custom';

  useEffect(() => {
    if (forcedPriority) {
      setPriority(forcedPriority);
      onConsumeForcedPriority?.();
    }
  }, [forcedPriority, onConsumeForcedPriority]);

  useEffect(() => {
    if (!prefillDraft) return;
    const { draft, sourceLabel } = prefillDraft;
    const currentToday = getLocalDateKey();
    const currentTomorrow = getTomorrowDateKey();
    const nextDueDate = draft.dueDate || currentToday;

    setTitle(draft.title);
    setEmail(draft.email);
    setPriority(draft.priority);
    setShowMorePriorities(!PRIMARY_PRIORITIES.includes(draft.priority));
    setDueDate(nextDueDate);
    setShowDatePicker(nextDueDate !== currentToday && nextDueDate !== currentTomorrow);
    setRemindMe(Boolean(draft.reminderTime));
    setReminderTime(draft.reminderTime);
    setTimeAutoFilled(Boolean(draft.reminderTime));
    setRepeatDaily(draft.repeatDaily);
    setNotes(draft.notes);
    setSelectedAccent(draft.accentColor ?? 'auto');
    setPrefillSourceLabel(sourceLabel ?? null);
    setErrors({});
    setEmailMenuOpen(false);
    setHighlightedIndex(-1);

    setJustLoaded(true);
    if (highlightTimerRef.current) {
      window.clearTimeout(highlightTimerRef.current);
    }
    highlightTimerRef.current = window.setTimeout(() => {
      setJustLoaded(false);
    }, 1800);

    onConsumePrefillDraft?.();
  }, [prefillDraft, onConsumePrefillDraft]);

  useEffect(() => {
    return () => {
      if (highlightTimerRef.current) {
        window.clearTimeout(highlightTimerRef.current);
      }
    };
  }, []);

  // Close email suggestions when clicking outside
  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (emailBoxRef.current && !emailBoxRef.current.contains(event.target as Node)) {
        setEmailMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const suggestions = useMemo(
    () => findMatchingEmailEntries(emailDirectory, email, 7),
    [emailDirectory, email]
  );

  const applyEmailEntry = (entry: EmailTimeEntry) => {
    setEmail(entry.email);
    if (!title.trim() && entry.taskName) {
      setTitle(entry.taskName);
    }
    if (entry.reminderTime) {
      setReminderTime(entry.reminderTime);
      setRemindMe(true);
      setTimeAutoFilled(true);
    }
    if (entry.dueDate) {
      setDueDate(entry.dueDate);
      if (entry.dueDate !== todayKey && entry.dueDate !== tomorrowKey) {
        setShowDatePicker(true);
      }
    }
    setEmailMenuOpen(false);
    setHighlightedIndex(-1);
    setErrors((prev) => ({ ...prev, title: undefined, email: undefined, reminderTime: undefined }));
  };

  const handleEmailChange = (nextValue: string) => {
    setEmail(nextValue);
    setHighlightedIndex(-1);
    if (emailDirectory.length > 0) {
      setEmailMenuOpen(true);
    }
    if (errors.email) {
      setErrors((prev) => ({ ...prev, email: undefined }));
    }

    // Auto-fill time immediately if the typed email matches a live Vault or synced entry
    const exactMatch = findExactEmailEntry(emailDirectory, nextValue);
    if (exactMatch) {
      if (exactMatch.reminderTime) {
        setReminderTime(exactMatch.reminderTime);
        setRemindMe(true);
        setTimeAutoFilled(true);
      }
      if (exactMatch.dueDate) {
        setDueDate(exactMatch.dueDate);
      }
    } else if (timeAutoFilled) {
      setTimeAutoFilled(false);
    }
  };

  const handleEmailKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!emailMenuOpen || suggestions.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
    } else if (e.key === 'Enter' && highlightedIndex >= 0) {
      e.preventDefault();
      applyEmailEntry(suggestions[highlightedIndex]);
    } else if (e.key === 'Escape') {
      setEmailMenuOpen(false);
      setHighlightedIndex(-1);
    }
  };

  const handleToggleRemindMe = () => {
    const next = !remindMe;
    setRemindMe(next);
    if (next && !reminderTime) {
      setReminderTime(getTimeOffsetHHMM(15));
    }
    if (!next) {
      setReminderTime('');
      setTimeAutoFilled(false);
    }
  };

  const resetForm = () => {
    setTitle('');
    setEmail('');
    setReminderTime('');
    setRemindMe(false);
    setRepeatDaily(false);
    setNotes('');
    setPrefillSourceLabel(null);
    setSelectedAccent('auto');
    setDueDate(getLocalDateKey());
    setShowDatePicker(false);
    setTimeAutoFilled(false);
    setEmailMenuOpen(false);
    setErrors({});
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const matchedThemeId = matchTaskVisualTheme(title);
    const matchedTheme = TASK_VISUAL_THEMES[matchedThemeId];
    const draft: TaskDraft = {
      title,
      email,
      priority,
      dueDate: dueDate || getLocalDateKey(),
      reminderTime: remindMe ? reminderTime : '',
      repeatDaily,
      notes,
      accentColor:
        selectedAccent !== 'auto'
          ? selectedAccent
          : matchedTheme.id !== 'default' && matchedTheme.id !== 'doodle'
            ? matchedTheme.recommendedAccent
            : undefined,
    };

    const validation = validateTaskDraft(draft);
    if (hasValidationErrors(validation)) {
      setErrors(validation);
      return;
    }

    onAddTask(draft);
    resetForm();
  };

  const handlePointerMove = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  const hasDraftInput = Boolean(title.trim() || email.trim() || prefillSourceLabel);

  return (
    <section
      data-testid="quick-add-panel"
      aria-labelledby="quick-add-heading"
      onMouseMove={handlePointerMove}
      className={`apple-glass-card apple-spotlight rounded-2xl p-6 transition-all duration-300 ${
        justLoaded
          ? 'ring-1 ring-[#8088FF]/80 shadow-[0_0_32px_-6px_rgba(124,131,255,0.55)]'
          : ''
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-3 mb-5">
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-8 h-8 rounded-lg apple-icon-tile flex items-center justify-center text-[#B4BCFF] shrink-0">
            <Pencil className="w-4 h-4" aria-hidden="true" />
          </span>
          <h2
            id="quick-add-heading"
            className="font-display text-xl font-bold bg-gradient-to-b from-white to-slate-200 bg-clip-text text-transparent"
          >
            Quick add
          </h2>
        </div>
        {hasDraftInput && (
          <button
            type="button"
            onClick={resetForm}
            className="text-xs font-medium text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            Clear
          </button>
        )}
      </div>

      {prefillSourceLabel && (
        <div
          data-testid="quick-add-prefill-notice"
          className="mb-4 px-3 py-2 rounded-xl border border-[#7C83FF]/30 bg-[#7C83FF]/[0.1] flex items-center justify-between gap-2 text-xs text-indigo-200"
        >
          <span className="truncate">
            Loaded from <strong className="font-semibold text-white">{prefillSourceLabel}</strong> — click Save task to add
          </span>
          <button
            type="button"
            onClick={() => setPrefillSourceLabel(null)}
            aria-label="Dismiss loaded notice"
            className="p-0.5 text-indigo-300/80 hover:text-white rounded cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {/* Task Name */}
        <div>
          <label
            htmlFor="quick-task-name"
            className="block text-[13px] font-medium text-slate-300 mb-2"
          >
            Task name
          </label>
          <input
            ref={inputRef}
            id="quick-task-name"
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (errors.title) setErrors((prev) => ({ ...prev, title: undefined }));
            }}
            placeholder="What needs to get done?"
            aria-invalid={Boolean(errors.title)}
            aria-describedby={errors.title ? 'quick-task-error' : undefined}
            className={`w-full px-3.5 py-2.5 text-sm apple-input border rounded-xl text-white placeholder:text-slate-500 focus:outline-none focus:border-[#7C83FF] ${
              errors.title ? 'border-rose-500/80' : 'border-white/[0.11]'
            }`}
          />
          {errors.title && (
            <p id="quick-task-error" role="alert" className="mt-1.5 text-xs text-rose-400">
              {errors.title}
            </p>
          )}
        </div>

        {/* Email Box with On-Demand Auto-Fill Suggestions from Email Vault */}
        <div ref={emailBoxRef} className="relative">
          <div className="flex items-center justify-between mb-2">
            <label
              htmlFor="quick-task-email"
              className="text-[13px] font-medium text-slate-300"
            >
              Email{' '}
              <span className="italic font-normal text-slate-500 ml-1">
                {emailDirectory.length > 0 ? 'live-synced from Vault' : 'optional'}
              </span>
            </label>
          </div>

          <div className="relative">
            <Mail
              className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="quick-task-email"
              type="email"
              autoComplete="off"
              role="combobox"
              aria-expanded={emailMenuOpen && suggestions.length > 0}
              aria-controls="synced-email-suggestions"
              aria-autocomplete="list"
              value={email}
              onFocus={() => {
                if (emailDirectory.length > 0) setEmailMenuOpen(true);
              }}
              onChange={(e) => handleEmailChange(e.target.value)}
              onKeyDown={handleEmailKeyDown}
              placeholder={
                emailDirectory.length > 0
                  ? 'Type or pick Vault email...'
                  : 'name@example.com'
              }
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'quick-email-error' : undefined}
              className={`w-full pl-10 pr-9 py-2.5 text-sm apple-input border rounded-xl text-white placeholder:text-slate-500 focus:outline-none focus:border-[#7C83FF] ${
                errors.email ? 'border-rose-500/80' : 'border-white/[0.11]'
              }`}
            />
            {email && (
              <button
                type="button"
                onClick={() => {
                  setEmail('');
                  setTimeAutoFilled(false);
                  if (emailDirectory.length > 0) setEmailMenuOpen(true);
                }}
                aria-label="Clear email"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-slate-200 rounded-md"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Suggestions Dropdown: ONLY shown while adding/typing in the email field */}
          {emailMenuOpen && suggestions.length > 0 && (
            <ul
              id="synced-email-suggestions"
              role="listbox"
              aria-label="Synced email suggestions"
              className="absolute left-0 right-0 mt-1.5 z-30 max-h-60 overflow-y-auto apple-glass-popover rounded-xl divide-y divide-white/[0.08]"
            >
              {suggestions.map((entry, idx) => {
                const isHighlighted = idx === highlightedIndex;
                return (
                  <li key={entry.email} role="option" aria-selected={isHighlighted}>
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        applyEmailEntry(entry);
                      }}
                      className={`w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-2 transition-colors ${
                        isHighlighted
                          ? 'bg-white/[0.11] text-white'
                          : 'text-slate-200 hover:bg-white/[0.06]'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-medium truncate">{entry.email}</p>
                        {(entry.masterName || entry.taskName) && (
                          <p className="text-[11px] text-slate-400 truncate mt-0.5">
                            {entry.masterName ?? 'Vault'}
                            {entry.taskName ? ` · ${entry.taskName}` : ''}
                          </p>
                        )}
                      </div>
                      {entry.reminderTime && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-mono tabular-nums text-sky-300 shrink-0">
                          <Clock className="w-3 h-3" aria-hidden="true" />
                          {formatTimeDisplay(entry.reminderTime)}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          {errors.email && (
            <p id="quick-email-error" role="alert" className="mt-1.5 text-xs text-rose-400">
              {errors.email}
            </p>
          )}
        </div>

        {/* Priority Segmented Control + Inline Scrollable "See more" Options */}
        <div>
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2 min-w-0">
              <span
                id="quick-priority-label"
                className="text-[13px] font-medium text-slate-300"
              >
                Priority
              </span>
              {!PRIMARY_PRIORITIES.includes(priority) && (
                <span
                  className={`inline-flex items-center gap-1.5 text-[11px] font-medium ${PRIORITY_META[priority].text}`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${PRIORITY_META[priority].dot}`}
                    aria-hidden="true"
                  />
                  <span>{PRIORITY_LABEL[priority]}</span>
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowMorePriorities((prev) => !prev)}
              aria-expanded={showMorePriorities}
              aria-controls="quick-more-priorities-list"
              className="inline-flex items-center gap-1 text-xs font-medium text-indigo-300 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>{showMorePriorities ? 'See less' : 'See more'}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-150 ${
                  showMorePriorities ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>
          </div>

          <div
            role="group"
            aria-labelledby="quick-priority-label"
            className="grid grid-cols-3 gap-1 p-1 apple-segment-track rounded-xl"
          >
            {PRIMARY_PRIORITIES.map((level) => {
              const selected = priority === level;
              const meta = PRIORITY_META[level];

              return (
                <button
                  key={level}
                  type="button"
                  onClick={() => setPriority(level)}
                  aria-pressed={selected}
                  className={`inline-flex items-center justify-center gap-2 py-2 px-2.5 text-[13px] font-medium rounded-lg transition-all duration-150 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-[#6D74FF] ${
                    selected
                      ? meta.selectedTone
                      : 'text-slate-400 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${meta.dot}`}
                    aria-hidden="true"
                  />
                  {PRIORITY_LABEL[level]}
                </button>
              );
            })}
          </div>

          {showMorePriorities && (
            <div
              id="quick-more-priorities-list"
              role="group"
              aria-label="More priority options"
              className="mt-2 max-h-[158px] overflow-y-auto overscroll-contain apple-input border border-white/[0.1] rounded-xl p-1.5 space-y-1"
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
                    className={`w-full flex items-center justify-between gap-2.5 px-3 py-2 text-left rounded-lg transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[#6D74FF] ${
                      selected
                        ? meta.selectedTone
                        : 'text-slate-200 hover:bg-white/[0.06] border border-transparent'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${meta.dot}`}
                        aria-hidden="true"
                      />
                      <span className="min-w-0">
                        <span className="block text-xs font-semibold leading-tight">
                          {PRIORITY_LABEL[level]}
                        </span>
                        <span className="block text-[10.5px] text-slate-400 truncate mt-0.5">
                          {meta.description}
                        </span>
                      </span>
                    </span>
                    {selected && (
                      <Check className="w-3.5 h-3.5 shrink-0 text-white" aria-hidden="true" />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Due Date Quick Buttons (matching Daymark) */}
        <div>
          <span
            id="quick-due-date-label"
            className="block text-[13px] font-medium text-slate-300 mb-2"
          >
            Due date
          </span>
          <div
            role="group"
            aria-labelledby="quick-due-date-label"
            className="flex flex-wrap items-center gap-2"
          >
            <button
              type="button"
              onClick={() => {
                setDueDate(todayKey);
                setShowDatePicker(false);
              }}
              aria-pressed={dueMode === 'today' && !showDatePicker}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all whitespace-nowrap ${
                dueMode === 'today' && !showDatePicker
                  ? 'apple-segment-active text-white'
                  : 'apple-input border border-white/[0.1] text-slate-400 hover:text-slate-200'
              }`}
            >
              Today
            </button>

            <button
              type="button"
              onClick={() => {
                setDueDate(tomorrowKey);
                setShowDatePicker(false);
              }}
              aria-pressed={dueMode === 'tomorrow' && !showDatePicker}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all whitespace-nowrap ${
                dueMode === 'tomorrow' && !showDatePicker
                  ? 'apple-segment-active text-white'
                  : 'apple-input border border-white/[0.1] text-slate-400 hover:text-slate-200'
              }`}
            >
              Tomorrow
            </button>

            <button
              type="button"
              onClick={() => setShowDatePicker((prev) => !prev)}
              aria-pressed={showDatePicker || dueMode === 'custom'}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-all whitespace-nowrap ${
                showDatePicker || dueMode === 'custom'
                  ? 'apple-segment-active text-white'
                  : 'apple-input border border-white/[0.1] text-slate-400 hover:text-slate-200'
              }`}
            >
              <Calendar className="w-3.5 h-3.5 text-slate-300" aria-hidden="true" />
              {dueMode === 'custom' ? dueDate : 'Pick date'}
            </button>
          </div>

          {(showDatePicker || dueMode === 'custom') && (
            <div className="mt-2.5">
              <label htmlFor="quick-task-date" className="sr-only">
                Date
              </label>
              <input
                id="quick-task-date"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-2 text-[13px] font-mono tabular-nums apple-input border border-white/[0.12] rounded-xl text-slate-100 focus:outline-none focus:border-[#7C83FF]"
              />
            </div>
          )}
        </div>

        {/* Luminous Glow Color Swatch Picker (12 Jewel Tones + Auto) */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span
              id="quick-color-label"
              className="text-[13px] font-medium text-slate-300"
            >
              Glow color
            </span>
            <span className="text-[11px] font-medium text-slate-400">
              {selectedAccent === 'auto' ? 'Auto' : TASK_COLOR_THEMES[selectedAccent].label}
            </span>
          </div>
          <div
            role="group"
            aria-labelledby="quick-color-label"
            className="flex flex-wrap items-center gap-1.5"
          >
            <button
              type="button"
              onClick={() => setSelectedAccent('auto')}
              aria-pressed={selectedAccent === 'auto'}
              className={`h-6 px-2 text-[11px] font-medium rounded-full transition-all ${
                selectedAccent === 'auto'
                  ? 'apple-segment-active text-white'
                  : 'apple-input border border-white/[0.1] text-slate-400 hover:text-slate-200'
              }`}
            >
              Auto
            </button>
            {TASK_ACCENTS.map((color) => {
              const selected = selectedAccent === color;
              const swatch = TASK_COLOR_THEMES[color];
              return (
                <button
                  key={color}
                  type="button"
                  onClick={() => setSelectedAccent(color)}
                  aria-label={`${swatch.label} glow color`}
                  title={swatch.label}
                  aria-pressed={selected}
                  className={`w-6 h-6 rounded-full flex items-center justify-center transition-transform ${
                    selected
                      ? 'ring-2 ring-white/90 scale-110 bg-white/[0.14]'
                      : 'hover:scale-110 bg-white/[0.04]'
                  }`}
                >
                  <span className={`w-2.5 h-2.5 rounded-full ${swatch.dot}`} />
                </button>
              );
            })}
          </div>
        </div>

        {/* Apple iOS Remind Me Row */}
        <div className="space-y-3 pt-0.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <Bell className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
              <span className="text-[13px] font-medium text-slate-200">Remind me</span>
              {timeAutoFilled && (
                <span
                  data-testid="time-autofilled-hint"
                  className="text-[11px] font-medium text-emerald-300 whitespace-nowrap"
                >
                  Auto-filled
                </span>
              )}
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={remindMe}
              aria-label="Remind me"
              onClick={handleToggleRemindMe}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7C83FF] ${
                remindMe
                  ? 'bg-gradient-to-r from-[#656CF6] to-[#868DFF] border-white/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_0_14px_-2px_rgba(105,112,255,0.75)]'
                  : 'bg-[#1D2030] border-white/[0.14] shadow-[inset_0_1px_3px_rgba(0,0,0,0.6)]'
              }`}
            >
              <span
                className={`inline-block h-4.5 w-4.5 transform rounded-full bg-gradient-to-b from-white to-slate-200 shadow-[0_2px_6px_rgba(0,0,0,0.45)] transition-transform duration-200 ${
                  remindMe ? 'translate-x-[22px]' : 'translate-x-[2px]'
                }`}
              />
            </button>
          </div>

          {remindMe && (
            <div className="space-y-3 pt-1">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="quick-task-time"
                    className="text-xs font-medium text-slate-300"
                  >
                    Reminder time
                  </label>
                  <div className="inline-flex items-center gap-2">
                    {[
                      { label: '+1m', offset: 1 },
                      { label: '+15m', offset: 15 },
                      { label: '+1h', offset: 60 },
                    ].map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => {
                          setReminderTime(getTimeOffsetHHMM(preset.offset));
                          setTimeAutoFilled(false);
                        }}
                        className="text-[11px] font-mono tabular-nums font-medium text-[#B4BCFF] hover:text-white transition-colors whitespace-nowrap"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>
                <input
                  id="quick-task-time"
                  type="time"
                  value={reminderTime}
                  onChange={(e) => {
                    setReminderTime(e.target.value);
                    setTimeAutoFilled(false);
                    if (errors.reminderTime) {
                      setErrors((prev) => ({ ...prev, reminderTime: undefined }));
                    }
                  }}
                  className={`w-full px-3 py-2 text-[13px] font-mono tabular-nums apple-input border rounded-xl text-slate-100 focus:outline-none focus:border-[#7C83FF] ${
                    timeAutoFilled ? 'border-emerald-400/55 shadow-[0_0_16px_-6px_rgba(52,211,153,0.45)]' : 'border-white/[0.12]'
                  }`}
                />
              </div>

              <div className="flex items-center justify-between">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-400 hover:text-slate-200 cursor-pointer select-none transition-colors">
                  <input
                    type="checkbox"
                    checked={repeatDaily}
                    onChange={(e) => setRepeatDaily(e.target.checked)}
                    className="w-4 h-4 rounded border-white/20 bg-[#0E1018] accent-[#656CF6]"
                  />
                  <Repeat className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                  <span>Repeat daily</span>
                </label>
                <span className="text-[11px] text-slate-500">Auto-saved locally</span>
              </div>
            </div>
          )}
        </div>

        {/* Submit CTA */}
        <button
          type="submit"
          className="w-full mt-1 inline-flex items-center justify-center gap-2 py-3 px-4 text-sm font-semibold text-white apple-btn-primary rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7279FF] whitespace-nowrap"
        >
          <Check className="w-4 h-4 stroke-[2.5]" aria-hidden="true" />
          Save task
        </button>
      </form>
    </section>
  );
};
