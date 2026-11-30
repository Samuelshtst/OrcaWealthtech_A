'use client';

import * as React from 'react';
import { formatGoalProgressPercent } from '../constants/orca-goals';

interface OrcaGoalsProgressBarProps {
  percent: number;
  label: string;
  size?: 'sm' | 'md';
  showLabel?: boolean;
}

export function OrcaGoalsProgressBar({
  percent,
  label,
  size = 'md',
  showLabel = true,
}: OrcaGoalsProgressBarProps) {
  const clamped = Math.min(100, Math.max(0, Number.isFinite(percent) ? percent : 0));
  const isComplete = clamped >= 100;

  return (
    <div className="w-full">
      {showLabel && (
        <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
          <span className="font-medium text-orca-ink-muted">{label}</span>
          <span
            className={`font-semibold tabular-nums ${
              isComplete ? 'text-orca-status-success' : 'text-orca-ink-heading'
            }`}
          >
            {formatGoalProgressPercent(clamped)}
          </span>
        </div>
      )}
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(clamped)}
        className={`w-full overflow-hidden rounded-orca-pill bg-orca-surface-muted ${
          size === 'sm' ? 'h-2' : 'h-2.5'
        }`}
      >
        <div
          className={`h-full rounded-orca-pill transition-all duration-300 ${
            isComplete
              ? 'bg-orca-status-success'
              : clamped >= 50
                ? 'bg-orca-secondary'
                : 'bg-orca-accent'
          }`}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}
