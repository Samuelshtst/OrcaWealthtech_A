import * as React from 'react';
import { cn } from '@/shared/lib/utils';

export function DisplayHero({
  className,
  ...props
}: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h1
      className={cn(
        'font-heading text-[28px] font-bold leading-[36px] tracking-[-0.02em] text-orca-ink-heading sm:text-[36px] sm:leading-[44px]',
        className
      )}
      {...props}
    />
  );
}

export function Heading1({
  className,
  ...props
}: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h1
      className={cn(
        'font-heading text-[24px] font-bold leading-[32px] tracking-[-0.015em] text-orca-ink-heading sm:text-[28px] sm:leading-[36px]',
        className
      )}
      {...props}
    />
  );
}

export function Heading2({
  className,
  ...props
}: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h2
      className={cn(
        'font-heading text-[20px] font-bold leading-[28px] tracking-[-0.01em] text-orca-ink-heading sm:text-[24px] sm:leading-[32px]',
        className
      )}
      {...props}
    />
  );
}

export function Heading3({
  className,
  ...props
}: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3
      className={cn(
        'font-heading text-[18px] font-semibold leading-[24px] text-orca-ink-heading',
        className
      )}
      {...props}
    />
  );
}

export function BodyLarge({
  className,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      className={cn('font-sans text-[16px] leading-[24px] text-orca-ink-body', className)}
      {...props}
    />
  );
}

export function BodyDefault({
  className,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      className={cn('font-sans text-[14px] leading-[20px] text-orca-ink-body', className)}
      {...props}
    />
  );
}

export function Caption({
  className,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      className={cn('font-sans text-[12px] leading-[16px] text-orca-ink-muted tracking-[0.01em]', className)}
      {...props}
    />
  );
}
