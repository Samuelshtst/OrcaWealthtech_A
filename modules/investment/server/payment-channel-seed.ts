import type { PrismaClient } from '@prisma/client';

export interface SeedPaymentChannelInput {
  code: string;
  name: string;
  channelCategory: 'VIRTUAL_ACCOUNT' | 'BANK_TRANSFER' | 'QRIS' | 'EWALLET';
  providerName: string;
  isActive: boolean;
  isSimulated: boolean;
  minAmountIdr: number;
  maxAmountIdr: number;
  expiryMinutes: number;
  feeInfoText: string;
  displayOrder: number;
}

export const SEED_PAYMENT_CHANNELS: readonly SeedPaymentChannelInput[] = [
  {
    code: 'VA_BCA_SIM',
    name: 'Virtual Account BCA',
    channelCategory: 'VIRTUAL_ACCOUNT',
    providerName: 'Mitra Pembayaran Simulasi (VA)',
    isActive: true,
    isSimulated: true,
    minAmountIdr: 10000,
    maxAmountIdr: 500000000,
    expiryMinutes: 1440,
    feeInfoText: 'Biaya layanan Rp 0 (mode simulasi)',
    displayOrder: 1,
  },
  {
    code: 'VA_MANDIRI_SIM',
    name: 'Virtual Account Mandiri',
    channelCategory: 'VIRTUAL_ACCOUNT',
    providerName: 'Mitra Pembayaran Simulasi (VA)',
    isActive: true,
    isSimulated: true,
    minAmountIdr: 10000,
    maxAmountIdr: 500000000,
    expiryMinutes: 1440,
    feeInfoText: 'Biaya layanan Rp 0 (mode simulasi)',
    displayOrder: 2,
  },
  {
    code: 'QRIS_SIM',
    name: 'QRIS Pembayaran Instan',
    channelCategory: 'QRIS',
    providerName: 'Mitra Pembayaran Simulasi (QRIS)',
    isActive: true,
    isSimulated: true,
    minAmountIdr: 10000,
    maxAmountIdr: 10000000,
    expiryMinutes: 60,
    feeInfoText: 'Sesuai ketentuan kanal QRIS (maks. Rp 10.000.000)',
    displayOrder: 3,
  },
  {
    code: 'EWALLET_SIM',
    name: 'E-Wallet Terhubung (Simulasi)',
    channelCategory: 'EWALLET',
    providerName: 'Mitra Pembayaran Simulasi (E-Wallet)',
    isActive: true,
    isSimulated: true,
    minAmountIdr: 10000,
    maxAmountIdr: 20000000,
    expiryMinutes: 60,
    feeInfoText: 'Sesuai ketentuan penyedia e-wallet (maks. Rp 20.000.000)',
    displayOrder: 4,
  },
] as const;

/**
 * Auto-seed idempoten kanal metode pembayaran PB-30 agar PB-29 dapat menampilkan
 * dan menautkan preferensi kanal pembayaran yang aktif secara konsisten.
 */
export async function ensurePaymentChannelsSeeded(db: PrismaClient): Promise<boolean> {
  const existingCount = await db.paymentChannel.count();
  if (existingCount > 0) {
    return false;
  }

  for (const channel of SEED_PAYMENT_CHANNELS) {
    await db.paymentChannel.upsert({
      where: { code: channel.code },
      update: {
        name: channel.name,
        channelCategory: channel.channelCategory,
        providerName: channel.providerName,
        isActive: channel.isActive,
        isSimulated: channel.isSimulated,
        minAmountIdr: channel.minAmountIdr,
        maxAmountIdr: channel.maxAmountIdr,
        expiryMinutes: channel.expiryMinutes,
        feeInfoText: channel.feeInfoText,
        displayOrder: channel.displayOrder,
      },
      create: {
        code: channel.code,
        name: channel.name,
        channelCategory: channel.channelCategory,
        providerName: channel.providerName,
        isActive: channel.isActive,
        isSimulated: channel.isSimulated,
        minAmountIdr: channel.minAmountIdr,
        maxAmountIdr: channel.maxAmountIdr,
        expiryMinutes: channel.expiryMinutes,
        feeInfoText: channel.feeInfoText,
        displayOrder: channel.displayOrder,
      },
    });
  }

  return true;
}
