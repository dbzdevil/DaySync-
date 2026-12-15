import React from 'react';

interface DailyProgressRingProps {
  completed: number;
  total: number;
  percent: number;
}

export const DailyProgressRing: React.FC<DailyProgressRingProps> = ({
  completed,
  total,
  percent,
}) => {
  const size = 56;
  const strokeWidth = 5;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, percent));
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  return (
    <div
      data-testid="daily-progress-ring"
      aria-label={`Today's progress: ${completed} of ${total} tasks completed (${clamped}%)`}
      className="inline-flex items-center gap-2.5 sm:gap-3.5 px-2.5 py-1.5 sm:px-3.5 sm:py-2.5 rounded-2xl bg-black/40 border border-white/[0.16] backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.24),0_10px_24px_-10px_rgba(0,0,0,0.75)] shrink-0"
    >
      <div className="relative w-10 h-10 sm:w-14 sm:h-14 flex items-center justify-center shrink-0">
        <svg
          width="100%"
          height="100%"
          viewBox={`0 0 ${size} ${size}`}
          className="-rotate-90 drop-shadow-[0_0_8px_rgba(124,131,255,0.45)]"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="apple-ring-grad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#939BFF" />
              <stop offset="52%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor="#34D399" />
            </linearGradient>
          </defs>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="rgba(255,255,255,0.12)"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="url(#apple-ring-grad)"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            className="transition-[stroke-dashoffset] duration-500 ease-out"
          />
        </svg>
        <span className="absolute font-mono text-[10px] sm:text-xs font-semibold tabular-nums text-white">
          {clamped}%
        </span>
      </div>

      <div className="pr-0.5 sm:pr-1">
        <p className="text-[10px] sm:text-[11px] font-medium text-slate-300 whitespace-nowrap leading-tight">
          Today&apos;s ring
        </p>
        <p className="mt-0.5 font-mono text-[11px] sm:text-xs font-semibold tabular-nums text-white whitespace-nowrap">
          {total === 0 ? 'Ready' : `${completed}/${total} done`}
        </p>
      </div>
    </div>
  );
};
