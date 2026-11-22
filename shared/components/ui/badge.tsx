import * as React from 'react';
import { cn } from '@/shared/lib/utils';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'success' | 'warning' | 'error' | 'info' | 'accent' | 'muted';
  size?: 'default' | 'sm';
}

export function Badge({
  className,
  variant = 'info',
  size = 'default',
  children,
  ...props
}: BadgeProps) {
  const variants = {
    success: 'bg-orca-status-success-bg text-orca-status-success border-orca-status-success/30',
    warning: 'bg-orca-status-warning-bg text-orca-status-warning border-orca-status-warning/30',
    error: 'bg-orca-status-error-bg text-orca-status-error border-orca-status-error/30',
    info: 'bg-orca-status-info-bg text-orca-status-info border-orca-status-info/30',
    accent: 'bg-orca-accent text-orca-primary font-bold border-orca-accent', // Badge B2B2C
    muted: 'bg-orca-surface-muted text-orca-ink-muted border-orca-border-subtle',
  };

  const sizes = {
    default: 'px-3 py-1 text-[12px]',
    sm: 'px-2 py-0.5 text-[11px]',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center justify-center rounded-orca-pill border font-medium uppercase tracking-wider',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}
