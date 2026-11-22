import React from 'react';
import Link from 'next/link';
import { cn } from '@/shared/lib/utils';
import { Badge } from '@/shared/components/ui/badge';

interface OrcaLogoProps {
  variant?: 'light' | 'dark';
  showBadge?: boolean;
  className?: string;
  href?: string;
}

export function OrcaLogo({
  variant = 'light',
  showBadge = true,
  className,
  href = '#tentang',
}: OrcaLogoProps) {
  const isDark = variant === 'dark';

  return (
    <Link
      href={href}
      className={cn(
        'group inline-flex min-h-[48px] items-center gap-3 transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orca-accent focus-visible:ring-offset-2 rounded-lg',
        className
      )}
      aria-label="Orca Wealthtech"
    >
      {/* SVG Logomark Paus + 3 Gelombang */}
      <svg
        viewBox="0 0 44 46"
        className={cn(
          'h-10 w-10 shrink-0 transition-transform group-hover:scale-105',
          isDark ? 'text-white' : 'text-orca-primary'
        )}
        aria-hidden="true"
      >
        {/* Paus Orca */}
        <path
          fill="currentColor"
          d="M4 27C7 15 17 8 27 11c2-3 5-5 9-5-1 4-2 6-4 8 3 2 5 5 6 9-4-3-8-3-11-1-5 3-11 3-16 1-3-1-5-2-7 0z"
        />
        {/* Aksen Mata Teal */}
        <circle cx="27" cy="16" r="1.4" fill="#48CFCB" />
        {/* 3 Garis Gelombang Air */}
        <path
          d="M3 34q4-3 8 0t8 0 8 0 8 0"
          fill="none"
          stroke="#1A5F7A"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <path
          d="M3 39q4-3 8 0t8 0 8 0 8 0"
          fill="none"
          stroke="#48CFCB"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <path
          d="M3 44q4-3 8 0t8 0 8 0 8 0"
          fill="none"
          stroke="#48CFCB"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </svg>

      {/* Logotype */}
      <div className="flex flex-col leading-none">
        <span
          className={cn(
            'font-heading text-[24px] font-extrabold tracking-tight',
            isDark ? 'text-white' : 'text-orca-primary'
          )}
        >
          orca
        </span>
        <span
          className={cn(
            'text-[9px] font-bold tracking-[0.28em]',
            isDark ? 'text-orca-border' : 'text-orca-ink-muted'
          )}
        >
          WEALTHTECH
        </span>
      </div>

      {/* Pill Badge B2B2C */}
      {showBadge && (
        <Badge
          variant="accent"
          size="sm"
          className="ml-1 hidden font-bold sm:inline-flex"
        >
          B2B2C
        </Badge>
      )}
    </Link>
  );
}
