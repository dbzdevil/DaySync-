import { useMemo } from 'react';
import {
  computeNextDailyIstOccurrence,
  computeResetTimestampFromOffset,
  formatIstClockDateTime,
  getIstInputParts,
  type Meridiem,
} from '../utils/resetLogic';

interface IstTimePickerProps {
  valueIso: string;
  onChangeIso: (nextIso: string) => void;
  idPrefix: string;
  compact?: boolean;
}

const FIXED_TIME_PRESETS: Array<{ label: string; hour12: number; minute: number; period: Meridiem }> = [
  { label: '07:00 PM', hour12: 7, minute: 0, period: 'PM' },
  { label: '12:00 PM', hour12: 12, minute: 0, period: 'PM' },
  { label: '12:00 AM', hour12: 12, minute: 0, period: 'AM' },
];

const OFFSET_PRESETS = [
  { label: '+1h', hours: 1, minutes: 0 },
  { label: '+3h', hours: 3, minutes: 0 },
];

const HOURS_12 = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const MINUTES_60 = Array.from({ length: 60 }, (_, i) => i);

export function IstTimePicker({
  valueIso,
  onChangeIso,
  idPrefix,
  compact = false,
}: IstTimePickerProps) {
  const parts = useMemo(() => getIstInputParts(valueIso), [valueIso]);

  const updateDailyTime = (patch: Partial<{ hour12: number; minute: number; period: Meridiem }>) => {
    const nextHour = patch.hour12 ?? parts.hour12;
    const nextMinute = patch.minute ?? parts.minute;
    const nextPeriod = patch.period ?? parts.period;
    const nextIso = computeNextDailyIstOccurrence(
      nextHour,
      nextMinute,
      nextPeriod,
      Date.now(),
    );
    onChangeIso(nextIso);
  };

  const handleOffsetPreset = (hours: number, minutes: number) => {
    onChangeIso(computeResetTimestampFromOffset(hours, minutes, Date.now()));
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="inline-flex items-center h-9 px-2 bg-white/[0.06] border border-white/[0.14] rounded-xl gap-0.5">
        <span className="text-[11px] font-medium text-slate-400 pr-1.5 select-none">
          Daily
        </span>

        <select
          id={`${idPrefix}-hour`}
          aria-label="Daily reset hour (12-hour IST)"
          value={parts.hour12}
          onChange={(e) => updateDailyTime({ hour12: Number(e.target.value) })}
          className="h-7 px-1 font-mono text-xs font-semibold text-white bg-transparent focus:outline-none cursor-pointer"
        >
          {HOURS_12.map((h) => (
            <option key={h} value={h} className="bg-[#181B26] text-slate-100">
              {String(h).padStart(2, '0')}
            </option>
          ))}
        </select>

        <span className="text-xs font-mono text-slate-500" aria-hidden="true">
          :
        </span>

        <select
          id={`${idPrefix}-minute`}
          aria-label="Daily reset minute (IST)"
          value={parts.minute}
          onChange={(e) => updateDailyTime({ minute: Number(e.target.value) })}
          className="h-7 px-1 font-mono text-xs font-semibold text-white bg-transparent focus:outline-none cursor-pointer"
        >
          {MINUTES_60.map((m) => (
            <option key={m} value={m} className="bg-[#181B26] text-slate-100">
              {String(m).padStart(2, '0')}
            </option>
          ))}
        </select>

        <button
          type="button"
          aria-label={`Toggle AM or PM (currently ${parts.period})`}
          onClick={() =>
            updateDailyTime({ period: (parts.period === 'AM' ? 'PM' : 'AM') as Meridiem })
          }
          className="ml-1 px-2 h-6 text-[11px] font-mono font-semibold text-white bg-indigo-500/80 hover:bg-indigo-500 rounded-md transition-colors"
        >
          {parts.period}
        </button>

        <span className="ml-1.5 text-[11px] font-mono font-medium text-slate-400 select-none">
          IST
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-1">
        {FIXED_TIME_PRESETS.slice(0, compact ? 2 : 3).map((preset) => (
          <button
            key={preset.label}
            type="button"
            onClick={() =>
              updateDailyTime({
                hour12: preset.hour12,
                minute: preset.minute,
                period: preset.period,
              })
            }
            className="px-2 h-7 text-[11px] font-mono font-medium text-slate-300 bg-white/[0.06] border border-white/[0.1] hover:bg-white/[0.12] hover:text-white rounded-lg transition-colors"
          >
            {preset.label}
          </button>
        ))}
        {OFFSET_PRESETS.map((preset) => (
          <button
            key={preset.label}
            type="button"
            onClick={() => handleOffsetPreset(preset.hours, preset.minutes)}
            className="px-2 h-7 text-[11px] font-mono font-medium text-slate-300 bg-white/[0.06] border border-white/[0.1] hover:bg-white/[0.12] hover:text-white rounded-lg transition-colors"
          >
            {preset.label}
          </button>
        ))}
      </div>

      {!compact && (
        <span className="w-full text-[11px] font-mono text-slate-400 pt-0.5">
          Auto-loops daily · Next reset: {formatIstClockDateTime(valueIso)}
        </span>
      )}
    </div>
  );
}

