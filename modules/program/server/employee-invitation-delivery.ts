import 'server-only';

export interface EmployeeInvitationDeliveryPayload {
  invitationId: string;
  companyId: string;
  companyName: string;
  inviteeEmail: string;
  inviteeName: string;
  rawInviteCode: string;
  expiresAt: Date;
}

export type EmployeeInvitationDeliveryResult =
  | {
      ok: true;
      deliveredAt: Date;
    }
  | {
      ok: false;
      errorCode: string;
    };

export type EmployeeInvitationDeliveryProvider = (
  payload: EmployeeInvitationDeliveryPayload
) => Promise<EmployeeInvitationDeliveryResult>;

/**
 * Adapter pengiriman undangan karyawan terisolasi (PB-13 AF-03).
 * Pada lingkungan MVP lokal, pengiriman dianggap berhasil kecuali jika mode simulasi
 * kegagalan diaktifkan atau provider pengujian mengembalikan kegagalan.
 * Kode undangan mentah tidak pernah dicatat ke database maupun log.
 */
export const sendEmployeeInvitationNotice: EmployeeInvitationDeliveryProvider = async (
  payload
) => {
  if (
    process.env.ORCA_SIMULATE_INVITATION_DELIVERY_FAILURE === 'true' ||
    payload.inviteeEmail.endsWith('.fail.invalid')
  ) {
    return {
      ok: false,
      errorCode: 'DELIVERY_CHANNEL_UNAVAILABLE',
    };
  }

  return {
    ok: true,
    deliveredAt: new Date(),
  };
};
