import * as React from 'react';
import { NOTIFICATION_COPY as C } from '../constants/notification';

/**
 * Tampilan skeleton loading tingkat rute untuk /notifikasi sesuai wf24 & mo24.
 */
export function NotificationCenterLoading() {
  return (
    <div className="min-h-screen bg-orca-surface-canvas px-4 py-8 lg:pl-68 lg:pr-8">
      <div className="mx-auto max-w-[1200px] space-y-5">
        <div className="space-y-2">
          <div className="h-8 w-56 animate-pulse rounded-lg bg-orca-border-subtle" />
          <div className="h-4 w-72 animate-pulse rounded-lg bg-orca-border-subtle" />
        </div>

        <p aria-live="polite" className="text-sm text-orca-ink-muted">
          {C.loadingMessage}
        </p>

        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <div className="space-y-4">
            <div className="h-14 w-full max-w-sm animate-pulse rounded-orca-input bg-orca-border-subtle" />
            <div className="flex flex-wrap gap-2">
              {[1, 2, 3, 4].map((pill) => (
                <div
                  key={pill}
                  className="h-12 w-24 animate-pulse rounded-orca-btn bg-orca-border-subtle"
                />
              ))}
            </div>
            {[1, 2, 3].map((card) => (
              <div
                key={card}
                className="h-24 animate-pulse rounded-orca-card bg-orca-border-subtle"
              />
            ))}
          </div>

          <div className="order-first h-56 animate-pulse rounded-orca-card bg-orca-border-subtle lg:order-none" />
        </div>
      </div>
    </div>
  );
}
