import 'server-only';

export interface AdminInvitationDeliveryPayload {
  invitationId: string;
  companyId: string;
  companyName: string;
  inviteeName: string;
  inviteeEmail: string;
  inviterName: string;
  invitationPath: string;
  expiresAt: Date;
}

export interface AdminInvitationDeliveryResult {
  delivered: boolean;
  errorMessage?: string;
}

export type AdminInvitationDeliveryProvider = (
  payload: AdminInvitationDeliveryPayload
) => Promise<AdminInvitationDeliveryResult>;

/**
 * Adapter pengiriman undangan admin perusahaan (PB-12).
 * Terisolasi agar dapat dihubungkan ke penyedia email transaksional (Resend/SES/SMTP)
 * dan memungkinkan simulasi kegagalan pengiriman EF-02 secara deterministik.
 */
export async function sendCompanyAdminInvitationNotice(
  payload: AdminInvitationDeliveryPayload
): Promise<AdminInvitationDeliveryResult> {
  if (process.env.ORG_INVITATION_FORCE_DELIVERY_FAILURE === 'true') {
    return {
      delivered: false,
      errorMessage: 'Simulated delivery failure (ORG_INVITATION_FORCE_DELIVERY_FAILURE).',
    };
  }

  if (!payload.inviteeEmail || !payload.invitationPath) {
    return {
      delivered: false,
      errorMessage: 'Incomplete invitation delivery payload.',
    };
  }

  // TODO(integrasi-email): Hubungkan ke penyedia email produksi ketika SMTP/API aktif.
  return {
    delivered: true,
  };
}
