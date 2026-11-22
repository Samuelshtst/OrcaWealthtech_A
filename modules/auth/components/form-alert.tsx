import * as React from 'react';
import { AlertCircle, CheckCircle2, Clock, Info } from 'lucide-react';
import { cn } from '@/shared/lib/utils';

export type AlertTone = 'error' | 'warning' | 'info' | 'success';

interface FormAlertProps {
  tone: AlertTone;
  title: string;
  pill?: string;
  progressBar?: boolean;
  children?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}

const TONE_STYLES: Record<AlertTone, { box: string; icon: string; Icon: typeof Info }> = {
  error: {
    box: 'border-orca-status-error bg-orca-status-error-bg',
    icon: 'text-orca-status-error',
    Icon: AlertCircle,
  },
  warning: {
    box: 'border-orca-status-warning bg-orca-status-warning-bg',
    icon: 'text-orca-status-warning',
    Icon: Clock,
  },
  info: {
    box: 'border-orca-status-info bg-orca-status-info-bg',
    icon: 'text-orca-status-info',
    Icon: Info,
  },
  success: {
    box: 'border-orca-status-success bg-orca-status-success-bg',
    icon: 'text-orca-status-success',
    Icon: CheckCircle2,
  },
};

/** Banner info/peringatan/galat/sukses pada formulir & dialog auth. */
export const FormAlert = React.forwardRef<HTMLDivElement, FormAlertProps>(
  ({ tone, title, pill, progressBar, children, action, className }, ref) => {
    const { box, icon, Icon } = TONE_STYLES[tone];
    return (
      <div
        ref={ref}
        role={tone === 'error' || tone === 'warning' ? 'alert' : 'status'}
        aria-live={tone === 'error' || tone === 'warning' ? 'assertive' : 'polite'}
        className={cn('flex gap-3 rounded-xl border p-4', box, className)}
      >
        <Icon className={cn('mt-0.5 h-5 w-5 shrink-0', icon)} strokeWidth={2} aria-hidden="true" />
        <div className="min-w-0 flex-1 text-sm leading-5 text-orca-ink-body">
          {pill && (
            <span className="mb-2 inline-flex rounded-orca-pill bg-orca-status-warning px-3 py-1 text-xs font-semibold text-orca-primary">
              {pill}
            </span>
          )}
          <p className="font-semibold text-orca-ink-heading">{title}</p>
          {children && <div className="mt-1">{children}</div>}
          {progressBar && (
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white" aria-hidden="true">
              <div className="h-full w-full origin-left animate-pulse bg-orca-status-success" />
            </div>
          )}
          {action}
        </div>
      </div>
    );
  }
);

FormAlert.displayName = 'FormAlert';
