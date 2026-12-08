import type { TaskAccent } from '../types/task';

export interface TaskAccentTheme {
  label: string;
  dot: string;
  rowClass: string;
  checkboxBorder: string;
  checkboxChecked: string;
  timeText: string;
  iconAccent: string;
}

export const TASK_COLOR_THEMES: Record<TaskAccent, TaskAccentTheme> = {
  ruby: {
    label: 'Ruby',
    dot: 'bg-rose-400 shadow-[0_0_9px_rgba(251,113,133,0.95)]',
    rowClass: 'apple-task-ruby',
    checkboxBorder:
      'border-rose-400/65 hover:border-rose-300 shadow-[0_0_12px_-2px_rgba(251,113,133,0.55)]',
    checkboxChecked:
      'bg-gradient-to-b from-rose-400 to-rose-600 border-rose-300/60 shadow-[0_0_16px_-2px_rgba(251,113,133,0.8)]',
    timeText: 'text-rose-200',
    iconAccent: 'text-rose-300',
  },
  coral: {
    label: 'Coral',
    dot: 'bg-orange-400 shadow-[0_0_9px_rgba(251,146,60,0.95)]',
    rowClass: 'apple-task-coral',
    checkboxBorder:
      'border-orange-400/65 hover:border-orange-300 shadow-[0_0_12px_-2px_rgba(251,146,60,0.55)]',
    checkboxChecked:
      'bg-gradient-to-b from-orange-400 to-orange-600 border-orange-300/60 shadow-[0_0_16px_-2px_rgba(251,146,60,0.8)]',
    timeText: 'text-orange-200',
    iconAccent: 'text-orange-300',
  },
  amber: {
    label: 'Amber',
    dot: 'bg-amber-300 shadow-[0_0_9px_rgba(251,191,36,0.95)]',
    rowClass: 'apple-task-amber',
    checkboxBorder:
      'border-amber-300/65 hover:border-amber-200 shadow-[0_0_12px_-2px_rgba(251,191,36,0.55)]',
    checkboxChecked:
      'bg-gradient-to-b from-amber-300 to-amber-500 border-amber-200/60 shadow-[0_0_16px_-2px_rgba(251,191,36,0.8)]',
    timeText: 'text-amber-200',
    iconAccent: 'text-amber-300',
  },
  lime: {
    label: 'Lime',
    dot: 'bg-lime-400 shadow-[0_0_9px_rgba(163,230,53,0.95)]',
    rowClass: 'apple-task-lime',
    checkboxBorder:
      'border-lime-400/65 hover:border-lime-300 shadow-[0_0_12px_-2px_rgba(163,230,53,0.55)]',
    checkboxChecked:
      'bg-gradient-to-b from-lime-400 to-lime-600 border-lime-300/60 shadow-[0_0_16px_-2px_rgba(163,230,53,0.8)]',
    timeText: 'text-lime-200',
    iconAccent: 'text-lime-300',
  },
  emerald: {
    label: 'Emerald',
    dot: 'bg-emerald-400 shadow-[0_0_9px_rgba(52,211,153,0.95)]',
    rowClass: 'apple-task-emerald',
    checkboxBorder:
      'border-emerald-400/65 hover:border-emerald-300 shadow-[0_0_12px_-2px_rgba(52,211,153,0.55)]',
    checkboxChecked:
      'bg-gradient-to-b from-emerald-400 to-emerald-600 border-emerald-300/60 shadow-[0_0_16px_-2px_rgba(52,211,153,0.8)]',
    timeText: 'text-emerald-200',
    iconAccent: 'text-emerald-300',
  },
  teal: {
    label: 'Teal',
    dot: 'bg-teal-400 shadow-[0_0_9px_rgba(45,212,191,0.95)]',
    rowClass: 'apple-task-teal',
    checkboxBorder:
      'border-teal-400/65 hover:border-teal-300 shadow-[0_0_12px_-2px_rgba(45,212,191,0.55)]',
    checkboxChecked:
      'bg-gradient-to-b from-teal-400 to-teal-600 border-teal-300/60 shadow-[0_0_16px_-2px_rgba(45,212,191,0.8)]',
    timeText: 'text-teal-200',
    iconAccent: 'text-teal-300',
  },
  cyan: {
    label: 'Sky',
    dot: 'bg-sky-400 shadow-[0_0_9px_rgba(56,189,248,0.95)]',
    rowClass: 'apple-task-cyan',
    checkboxBorder:
      'border-sky-400/65 hover:border-sky-300 shadow-[0_0_12px_-2px_rgba(56,189,248,0.55)]',
    checkboxChecked:
      'bg-gradient-to-b from-sky-400 to-sky-600 border-sky-300/60 shadow-[0_0_16px_-2px_rgba(56,189,248,0.8)]',
    timeText: 'text-sky-200',
    iconAccent: 'text-sky-300',
  },
  sapphire: {
    label: 'Sapphire',
    dot: 'bg-blue-400 shadow-[0_0_9px_rgba(96,165,250,0.95)]',
    rowClass: 'apple-task-sapphire',
    checkboxBorder:
      'border-blue-400/65 hover:border-blue-300 shadow-[0_0_12px_-2px_rgba(96,165,250,0.55)]',
    checkboxChecked:
      'bg-gradient-to-b from-blue-400 to-blue-600 border-blue-300/60 shadow-[0_0_16px_-2px_rgba(96,165,250,0.8)]',
    timeText: 'text-blue-200',
    iconAccent: 'text-blue-300',
  },
  indigo: {
    label: 'Indigo',
    dot: 'bg-indigo-400 shadow-[0_0_9px_rgba(129,140,248,0.95)]',
    rowClass: 'apple-task-indigo',
    checkboxBorder:
      'border-indigo-400/65 hover:border-indigo-300 shadow-[0_0_12px_-2px_rgba(129,140,248,0.55)]',
    checkboxChecked:
      'bg-gradient-to-b from-indigo-400 to-indigo-600 border-indigo-300/60 shadow-[0_0_16px_-2px_rgba(129,140,248,0.8)]',
    timeText: 'text-indigo-200',
    iconAccent: 'text-indigo-300',
  },
  violet: {
    label: 'Violet',
    dot: 'bg-violet-400 shadow-[0_0_9px_rgba(167,139,250,0.95)]',
    rowClass: 'apple-task-violet',
    checkboxBorder:
      'border-violet-400/65 hover:border-violet-300 shadow-[0_0_12px_-2px_rgba(167,139,250,0.55)]',
    checkboxChecked:
      'bg-gradient-to-b from-violet-400 to-violet-600 border-violet-300/60 shadow-[0_0_16px_-2px_rgba(167,139,250,0.8)]',
    timeText: 'text-violet-200',
    iconAccent: 'text-violet-300',
  },
  fuchsia: {
    label: 'Orchid',
    dot: 'bg-fuchsia-400 shadow-[0_0_9px_rgba(232,121,249,0.95)]',
    rowClass: 'apple-task-fuchsia',
    checkboxBorder:
      'border-fuchsia-400/65 hover:border-fuchsia-300 shadow-[0_0_12px_-2px_rgba(232,121,249,0.55)]',
    checkboxChecked:
      'bg-gradient-to-b from-fuchsia-400 to-fuchsia-600 border-fuchsia-300/60 shadow-[0_0_16px_-2px_rgba(232,121,249,0.8)]',
    timeText: 'text-fuchsia-200',
    iconAccent: 'text-fuchsia-300',
  },
  pink: {
    label: 'Pink',
    dot: 'bg-pink-400 shadow-[0_0_9px_rgba(244,114,182,0.95)]',
    rowClass: 'apple-task-pink',
    checkboxBorder:
      'border-pink-400/65 hover:border-pink-300 shadow-[0_0_12px_-2px_rgba(244,114,182,0.55)]',
    checkboxChecked:
      'bg-gradient-to-b from-pink-400 to-pink-600 border-pink-300/60 shadow-[0_0_16px_-2px_rgba(244,114,182,0.8)]',
    timeText: 'text-pink-200',
    iconAccent: 'text-pink-300',
  },
};
