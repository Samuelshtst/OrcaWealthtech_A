'use client';

import * as React from 'react';
import { Card } from '@/shared/components/ui';
import { PARTICIPANT_COPY as C } from '../constants/participant-management';
import type { ParticipantSummaryMetrics } from '../types/participant-management';

interface ParticipantSummaryCardProps {
  summary: ParticipantSummaryMetrics;
}

/**
 * Kartu ringkasan PB-13 sesuai wf13 & mo13:
 * menampilkan jumlah Undangan aktif dan Total peserta dengan angka tabular-nums.
 */
export function ParticipantSummaryCard({ summary }: ParticipantSummaryCardProps) {
  return (
    <Card className="mt-4 grid grid-cols-2 gap-4" aria-label="Ringkasan undangan dan peserta">
      <div>
        <p className="text-xs font-medium text-orca-ink-muted">
          {C.summaryActiveInvitationsLabel}
        </p>
        <p className="mt-1 font-heading text-[24px] font-bold leading-8 text-orca-ink-heading tabular-nums">
          {summary.activeInvitationsCount}
        </p>
      </div>
      <div>
        <p className="text-xs font-medium text-orca-ink-muted">
          {C.summaryTotalParticipantsLabel}
        </p>
        <p className="mt-1 font-heading text-[24px] font-bold leading-8 text-orca-ink-heading tabular-nums">
          {summary.totalParticipantsCount}
        </p>
      </div>
    </Card>
  );
}
