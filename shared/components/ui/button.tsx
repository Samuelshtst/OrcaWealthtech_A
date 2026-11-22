import * as React from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/shared/lib/utils';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'destructive' | 'outline' | 'ghost';
  size?: 'default' | 'sm' | 'lg' | 'icon';
  isLoading?: boolean;
  loadingText?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      children,
      variant = 'primary',
      size = 'default',
      isLoading = false,
      loadingText,
      disabled,
      leftIcon,
      rightIcon,
      ...props
    },
    ref
  ) => {
    const baseStyles =
      'inline-flex items-center justify-center font-sans font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orca-accent focus-visible:ring-offset-2 disabled:cursor-not-allowed select-none active:scale-[0.99]';

    const variants = {
      primary:
        'bg-orca-primary text-white hover:bg-orca-primary-hover active:bg-orca-primary disabled:bg-orca-border disabled:text-orca-ink-muted shadow-sm',
      secondary:
        'bg-white text-orca-primary border-[1.5px] border-orca-border hover:bg-orca-surface-muted hover:border-orca-secondary active:bg-orca-surface-muted disabled:bg-orca-surface-muted disabled:text-orca-ink-muted',
      destructive:
        'bg-orca-status-error text-white hover:bg-red-600 active:bg-red-700 disabled:bg-orca-border disabled:text-orca-ink-muted shadow-sm',
      outline:
        'bg-transparent text-orca-secondary border-[1.5px] border-orca-secondary hover:bg-orca-surface-muted active:bg-transparent disabled:border-orca-border disabled:text-orca-ink-muted',
      ghost:
        'bg-transparent text-orca-ink-body hover:bg-orca-surface-muted hover:text-orca-ink-heading active:bg-orca-surface-muted disabled:text-orca-ink-muted',
    };

    // Standard touch ergonomics: min-height 48px by default
    const sizes = {
      default: 'min-h-[48px] px-5 py-3 text-[16px] rounded-orca-btn',
      sm: 'min-h-[38px] px-3.5 py-1.5 text-[14px] rounded-orca-input',
      lg: 'min-h-[52px] px-6 py-3.5 text-[18px] rounded-orca-btn',
      icon: 'min-h-[48px] min-w-[48px] p-2.5 rounded-orca-btn',
    };

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={cn(baseStyles, variants[variant], sizes[size], className)}
        {...props}
      >
        {isLoading ? (
          <>
            <Loader2 className="mr-2 h-5 w-5 animate-spin text-current" />
            <span>{loadingText || children}</span>
          </>
        ) : (
          <>
            {leftIcon && <span className="mr-2 inline-flex items-center">{leftIcon}</span>}
            {children}
            {rightIcon && <span className="ml-2 inline-flex items-center">{rightIcon}</span>}
          </>
        )}
      </button>
    );
  }
);

Button.displayName = 'Button';
