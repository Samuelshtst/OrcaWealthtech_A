import * as React from 'react';
import { cn } from '@/shared/lib/utils';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'muted' | 'interactive';
  isSelected?: boolean;
}

export function Card({
  className,
  variant = 'default',
  isSelected = false,
  children,
  ...props
}: CardProps) {
  const variants = {
    default: 'bg-orca-surface-card border-orca-border-subtle shadow-orca-card',
    muted: 'bg-orca-surface-muted border-orca-border-subtle',
    interactive:
      'bg-orca-surface-card border-orca-border cursor-pointer transition-all duration-150 hover:border-orca-secondary hover:shadow-orca-card active:scale-[0.99]',
  };

  return (
    <div
      className={cn(
        'rounded-orca-card border p-6 text-left',
        variants[variant],
        isSelected && 'border-2 border-orca-accent ring-2 ring-orca-accent/25 shadow-orca-card',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('flex flex-col space-y-1.5 pb-4', className)} {...props} />;
}

export function CardTitle({
  className,
  ...props
}: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3
      className={cn(
        'font-heading text-[18px] font-semibold text-orca-ink-heading tracking-tight',
        className
      )}
      {...props}
    />
  );
}

export function CardDescription({
  className,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn('text-[14px] text-orca-ink-body', className)} {...props} />;
}

export function CardContent({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('pt-2', className)} {...props} />;
}

export function CardFooter({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('flex items-center pt-4', className)} {...props} />;
}
