import * as React from 'react';
import { AlertCircle } from 'lucide-react';
import { cn } from '@/shared/lib/utils';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helperText?: string;
  errorMessage?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  isRequired?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      className,
      type = 'text',
      label,
      helperText,
      errorMessage,
      leftIcon,
      rightIcon,
      isRequired,
      disabled,
      id,
      ...props
    },
    ref
  ) => {
    const inputId = id || React.useId();
    const hasError = Boolean(errorMessage);

    return (
      <div className="w-full space-y-1.5 text-left">
        {label && (
          <label
            htmlFor={inputId}
            className="block text-[14px] font-semibold text-orca-ink-heading"
          >
            {label}
            {isRequired && <span className="ml-1 text-orca-status-error">*</span>}
          </label>
        )}

        <div className="relative flex items-center">
          {leftIcon && (
            <div className="pointer-events-none absolute left-3.5 flex items-center text-orca-ink-muted">
              {leftIcon}
            </div>
          )}

          <input
            id={inputId}
            type={type}
            ref={ref}
            disabled={disabled}
            className={cn(
              // Standar min-height 48px, radius 8px, border 1.5px
              'min-h-[48px] w-full rounded-orca-input bg-orca-surface-card px-4 py-2.5 text-[14px] text-orca-ink-heading placeholder:text-orca-ink-muted border-[1.5px] transition-all duration-150 focus:outline-none',
              // Border & Focus state
              hasError
                ? 'border-orca-status-error focus:ring-2 focus:ring-orca-status-error/20'
                : 'border-orca-border hover:border-orca-secondary focus:border-orca-accent focus:ring-2 focus:ring-orca-accent/25',
              // Disabled state
              disabled && 'cursor-not-allowed bg-orca-surface-muted text-orca-ink-muted opacity-75',
              // Icon padding adjustments
              leftIcon && 'pl-11',
              rightIcon && 'pr-11',
              className
            )}
            {...props}
          />

          {rightIcon && (
            <div className="absolute right-3.5 flex items-center text-orca-ink-muted">
              {rightIcon}
            </div>
          )}
        </div>

        {hasError ? (
          <p className="flex items-center text-[12px] font-medium text-orca-status-error">
            <AlertCircle className="mr-1.5 h-3.5 w-3.5 flex-shrink-0" />
            {errorMessage}
          </p>
        ) : helperText ? (
          <p className="text-[12px] text-orca-ink-muted">{helperText}</p>
        ) : null}
      </div>
    );
  }
);

Input.displayName = 'Input';
