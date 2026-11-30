'use client';

import * as React from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Info,
  MinusCircle,
  type LucideIcon,
} from 'lucide-react';
import { Badge } from '@/shared/components/ui';
import type { StatusTone } from '../types/transaction-history';

interface TransactionStatusBadgeProps {
  label: string;
  tone: StatusTone;
  size?: 'default' | 'sm';
  className?: string;
}

const TONE_ICON_MAP: Record<StatusTone, LucideIcon> = {
  success: CheckCircle2,
  warning: Clock,
  error: AlertCircle,
  info: Info,
  muted: MinusCircle,
};

/**
 * Badge status terstandardisasi untuk PB-19 menggunakan komponen shared/Badge
 * dan ikon lucide-react (strokeWidth 2px).
 * Menjamin aturan AC-5: ikon CheckCircle2 hanya muncul untuk tone "success" (terkonfirmasi).
 */
export function TransactionStatusBadge({
  label,
  tone,
  size = 'default',
  className,
}: TransactionStatusBadgeProps) {
  const Icon = TONE_ICON_MAP[tone];

  return (
    <Badge
      variant={tone}
      size={size}
      className={`gap-1.5 whitespace-nowrap normal-case tracking-normal font-semibold ${className ?? ''}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
      <span>{label}</span>
    </Badge>
  );
}
