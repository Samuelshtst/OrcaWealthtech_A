'use client';

import * as React from 'react';
import { Check, CheckCircle2, Copy } from 'lucide-react';
import { Button, Modal } from '@/shared/components/ui';
import { PARTICIPANT_COPY as C } from '../constants/participant-management';

interface InvitationCodeModalProps {
  rawInviteCode: string | null;
  inviteeEmail?: string | null;
  onClose: () => void;
}

/**
 * Dialog Kode Undangan sekali tampil PB-13 sesuai wf13 & mo13.
 */
export function InvitationCodeModal({
  rawInviteCode,
  inviteeEmail,
  onClose,
}: InvitationCodeModalProps) {
  const [copied, setCopied] = React.useState(false);

  React.useEffect(() => {
    setCopied(false);
  }, [rawInviteCode]);

  const handleCopy = async () => {
    if (!rawInviteCode) return;
    try {
      await navigator.clipboard.writeText(rawInviteCode);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <Modal
      isOpen={Boolean(rawInviteCode)}
      onClose={onClose}
      title={C.codeDialogTitle}
      description={C.codeDialogHelper}
      cancelText=""
      icon={
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-orca-status-success-bg text-orca-status-success">
          <CheckCircle2 className="h-6 w-6" strokeWidth={2} aria-hidden="true" />
        </div>
      }
    >
      <div className="space-y-4">
        <div
          className="select-all rounded-orca-input bg-orca-surface-muted p-4 text-center font-heading text-[20px] font-bold tracking-wider text-orca-ink-heading tabular-nums"
          data-testid="generated-invite-code"
        >
          {rawInviteCode}
        </div>

        {inviteeEmail && (
          <p className="text-xs text-orca-ink-muted">
            Ditujukan untuk: <strong className="text-orca-ink-heading">{inviteeEmail}</strong>
          </p>
        )}

        <div className="grid gap-3 pt-2">
          <Button
            type="button"
            variant="secondary"
            onClick={handleCopy}
            leftIcon={
              copied ? (
                <Check className="h-5 w-5 text-orca-status-success" strokeWidth={2} />
              ) : (
                <Copy className="h-5 w-5" strokeWidth={2} />
              )
            }
            className="w-full"
          >
            {copied ? C.copiedCodeButton : C.copyCodeButton}
          </Button>
          <Button type="button" variant="primary" onClick={onClose} className="w-full">
            {C.doneButton}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
