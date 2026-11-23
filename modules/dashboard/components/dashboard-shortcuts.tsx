'use client';

import * as React from 'react';
import {
  ArrowUpRight,
  Loader2,
  PieChart,
  Receipt,
  User,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import { EMPLOYEE_DASHBOARD_COPY as C } from '../constants/employee-dashboard';
import type {
  DashboardShortcutItem,
  DashboardShortcutKey,
} from '../types/employee-dashboard';

interface DashboardShortcutsProps {
  shortcuts: DashboardShortcutItem[];
  activeKey: DashboardShortcutKey | null;
  pendingKey: DashboardShortcutKey | null;
  firstShortcutRef?: React.RefObject<HTMLButtonElement>;
  onSelectShortcut: (shortcut: DashboardShortcutItem) => void;
}

const SHORTCUT_ICONS: Record<DashboardShortcutKey, LucideIcon> = {
  profil: User,
  riwayat: Receipt,
  portofolio: PieChart,
};

/**
 * Seksi Pintasan 3 kartu PB-10 sesuai wf10 & mo10:
 * Profil Saya, Riwayat Transaksi, Portofolio.
 */
export function DashboardShortcuts({
  shortcuts,
  activeKey,
  pendingKey,
  firstShortcutRef,
  onSelectShortcut,
}: DashboardShortcutsProps) {
  return (
    <section aria-labelledby="dashboard-shortcuts-heading" className="mt-6">
      <h2
        id="dashboard-shortcuts-heading"
        className="font-heading text-[18px] font-semibold leading-6 text-orca-ink-heading"
      >
        {C.shortcutsHeading}
      </h2>

      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        {shortcuts.map((item, index) => {
          const Icon = SHORTCUT_ICONS[item.key];
          const isSelected = activeKey === item.key;
          const isChecking = pendingKey === item.key;

          return (
            <button
              key={item.key}
              ref={index === 0 ? firstShortcutRef : undefined}
              type="button"
              disabled={pendingKey !== null}
              onClick={() => onSelectShortcut(item)}
              aria-label={item.label}
              className={cn(
                'flex min-h-[48px] items-center justify-between gap-3 rounded-orca-card border-2 bg-orca-surface-card p-4 text-left font-semibold text-orca-ink-heading transition-colors',
                'hover:border-orca-accent focus-visible:border-orca-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orca-accent/25 disabled:cursor-wait disabled:opacity-80',
                isSelected
                  ? 'border-orca-accent ring-4 ring-orca-accent/25'
                  : 'border-orca-border-subtle'
              )}
            >
              <span className="flex items-center gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-orca-btn bg-orca-surface-muted text-orca-secondary">
                  <Icon className="h-5 w-5" strokeWidth={2} aria-hidden />
                </span>
                <span className="text-sm font-semibold text-orca-ink-heading">{item.label}</span>
              </span>
              {isChecking ? (
                <Loader2
                  className="h-5 w-5 shrink-0 animate-spin text-orca-secondary"
                  strokeWidth={2}
                  aria-hidden="true"
                />
              ) : (
                <ArrowUpRight
                  className="h-5 w-5 shrink-0 text-orca-ink-muted"
                  strokeWidth={2}
                  aria-hidden="true"
                />
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}
