import 'server-only';
import { Prisma } from '@prisma/client';
import { prisma } from '@/shared/lib/prisma';

export interface SandboxSeedSummary {
  createdCount: number;
  skippedCount: number;
  instructionId: string;
  instructionReferenceCode: string;
}

function addDays(base: Date, days: number): Date {
  return new Date(base.getTime() + days * 24 * 60 * 60 * 1000);
}

function addHours(base: Date, hours: number): Date {
  return new Date(base.getTime() + hours * 60 * 60 * 1000);
}

function formatPeriodYearMonth(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

function computeInstructionNominalIdr(instruction: {
  contributionType: string;
  contributionAmountIdr: number | null;
  contributionPercentageBps: number | null;
}, baseSalaryIdr: number | null): number | null {
  if (instruction.contributionType === 'NOMINAL') {
    return instruction.contributionAmountIdr ?? null;
  }
  if (
    instruction.contributionType === 'PERSENTASE' &&
    instruction.contributionPercentageBps != null &&
    baseSalaryIdr != null &&
    baseSalaryIdr > 0
  ) {
    return Math.round((baseSalaryIdr * instruction.contributionPercentageBps) / 10000);
  }
  return null;
}

/**
 * Fungsi seed/simulasi transaksi dummy mode sandbox (PB-19) berbasis instruksi berkala aktif
 * milik peserta program. Bersifat idempoten (menggunakan idempotencyKey & externalEventId)
 * sehingga aman dijalankan berulang kali untuk menguji seluruh status:
 * - Menunggu Payroll (PENDING_PAYROLL)
 * - Diproses (PROCESSING)
 * - Belum Terkonfirmasi + AF-03 nominal/produk tidak tersedia (UNCONFIRMED)
 * - Tertunda + AF-05 penjelasan & tindak lanjut (DELAYED)
 * - Terkonfirmasi oleh Partner Sandbox + AC-2/AC-5 (CONFIRMED)
 * - Gagal + AF-06 penjelasan aman & tindak lanjut (FAILED)
 */
export async function seedSandboxTransactionsForUser(
  userId: string,
  now: Date = new Date()
): Promise<SandboxSeedSummary | null> {
  const activeInstruction = await prisma.investmentInstruction.findFirst({
    where: {
      userId,
      status: 'ACTIVE',
    },
    orderBy: [{ updatedAt: 'desc' }, { createdAt: 'desc' }],
    include: {
      employeeProfile: {
        select: {
          id: true,
          baseSalaryIdr: true,
        },
      },
      product: {
        select: {
          id: true,
          name: true,
          partnerId: true,
          partner: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      },
    },
  });

  if (!activeInstruction) {
    return null;
  }

  const nominalIdr = computeInstructionNominalIdr(
    activeInstruction,
    activeInstruction.employeeProfile?.baseSalaryIdr ?? null
  );
  const partnerId = activeInstruction.product?.partnerId ?? null;
  const partnerName =
    activeInstruction.product?.partner?.name ??
    activeInstruction.investmentProcessorSnapshot ??
    'Partner Sandbox';
  const productName =
    activeInstruction.product?.name ?? activeInstruction.productNameSnapshot;

  const shortKey = activeInstruction.id.replace(/[^a-zA-Z0-9]/g, '').slice(0, 8).toUpperCase();
  const baseYear = now.getUTCFullYear();

  const dPending = addDays(now, -2);
  const dProcessing = addDays(now, -12);
  const dDelayed = addDays(now, -28);
  const dUnconfirmed = addDays(now, -58);
  const dConfirmed = addDays(now, -88);
  const dFailed = addDays(now, -118);

  const scenarios = [
    {
      key: 'pending_payroll',
      referenceCode: `ORT-${baseYear}-${shortKey}-01`,
      externalTransactionRef: `SBX-TX-${shortKey}-01`,
      transactionSource: 'ORCA_STREAM_PAYROLL',
      instructionStatusSnapshot: activeInstruction.status,
      payrollStatus: 'PENDING_PAYROLL',
      partnerTransactionStatus: 'UNCONFIRMED',
      isPartnerConfirmed: false,
      productId: activeInstruction.productId,
      productNameSnapshot: productName,
      requestedAmount: nominalIdr != null ? new Prisma.Decimal(nominalIdr) : null,
      confirmedAmount: null,
      unitCount: null,
      navPerUnit: null,
      periodYearMonth: formatPeriodYearMonth(dPending),
      scheduledDate: dPending,
      payrollProcessedAt: null,
      transactionDate: null,
      settledAt: null,
      rawPartnerStatus: null,
      rawResponseCode: 'SBX-PENDING-PAYROLL',
      statusSource: 'INTERNAL_ORCA',
      sourceUpdatedAt: addHours(dPending, 2),
      lastReceivedAt: addHours(dPending, 2),
      statusSummary:
        'Instruksi berkala Anda telah dijadwalkan untuk siklus payroll periode ini dan menunggu pemrosesan payroll perusahaan.',
      followUpGuidance:
        'Tidak diperlukan tindakan saat ini. Pantau pembaruan setelah tanggal pemrosesan payroll perusahaan.',
      events: [
        {
          suffix: 'ev1',
          eventSource: 'INTERNAL_ORCA',
          stageType: 'INSTRUCTION',
          rawStatus: 'INSTRUCTION_SCHEDULED',
          normalizedStatus: 'PENDING',
          responseCode: 'ORC-200',
          safeMessage: 'Instruksi berkala masuk antrean siklus payroll sandbox',
          followUpGuidance: null,
          sourceUpdatedAt: dPending,
          receivedAt: dPending,
        },
        {
          suffix: 'ev2',
          eventSource: 'INTERNAL_ORCA',
          stageType: 'PAYROLL',
          rawStatus: 'WAITING_PAYROLL_CYCLE',
          normalizedStatus: 'PENDING',
          responseCode: 'SBX-PENDING-PAYROLL',
          safeMessage: 'Menunggu pemrosesan payroll perusahaan (Mode Sandbox)',
          followUpGuidance: 'Status akan diperbarui setelah payroll sandbox memproses siklus ini.',
          sourceUpdatedAt: addHours(dPending, 2),
          receivedAt: addHours(dPending, 2),
        },
      ],
    },
    {
      key: 'processing_partner',
      referenceCode: `ORT-${baseYear}-${shortKey}-02`,
      externalTransactionRef: `SBX-TX-${shortKey}-02`,
      transactionSource: 'ORCA_STREAM_PAYROLL',
      instructionStatusSnapshot: activeInstruction.status,
      payrollStatus: 'SUBMITTED_SANDBOX',
      partnerTransactionStatus: 'PROCESSING',
      isPartnerConfirmed: false,
      productId: activeInstruction.productId,
      productNameSnapshot: productName,
      requestedAmount: nominalIdr != null ? new Prisma.Decimal(nominalIdr) : null,
      confirmedAmount: null,
      unitCount: null,
      navPerUnit: null,
      periodYearMonth: formatPeriodYearMonth(dProcessing),
      scheduledDate: dProcessing,
      payrollProcessedAt: addHours(dProcessing, 4),
      transactionDate: addHours(dProcessing, 6),
      settledAt: null,
      rawPartnerStatus: 'SUBSCRIPTION_PROCESSING',
      rawResponseCode: 'PRT-202',
      statusSource: 'PARTNER_API',
      sourceUpdatedAt: addHours(dProcessing, 6),
      lastReceivedAt: addHours(dProcessing, 6),
      statusSummary: `Instruksi sedang diproses oleh ${partnerName}. Kami belum menerima konfirmasi akhir transaksi.`,
      followUpGuidance:
        'Tunggu pembaruan konfirmasi dari partner investasi berizin. Transaksi belum dianggap selesai sebelum dikonfirmasi partner.',
      events: [
        {
          suffix: 'ev1',
          eventSource: 'INTERNAL_ORCA',
          stageType: 'INSTRUCTION',
          rawStatus: 'INSTRUCTION_CREATED',
          normalizedStatus: 'PENDING',
          responseCode: 'ORC-200',
          safeMessage: 'Instruksi dijadwalkan untuk siklus payroll',
          followUpGuidance: null,
          sourceUpdatedAt: dProcessing,
          receivedAt: dProcessing,
        },
        {
          suffix: 'ev2',
          eventSource: 'HRIS_SANDBOX',
          stageType: 'PAYROLL',
          rawStatus: 'PAYROLL_SUBMITTED_SANDBOX',
          normalizedStatus: 'PROCESSING',
          responseCode: 'HRIS-202',
          safeMessage: 'Data simulasi payroll dikirim ke partner investasi (Sandbox)',
          followUpGuidance: null,
          sourceUpdatedAt: addHours(dProcessing, 4),
          receivedAt: addHours(dProcessing, 4),
        },
        {
          suffix: 'ev3',
          eventSource: 'PARTNER_API',
          stageType: 'PARTNER_TRANSACTION',
          rawStatus: 'SUBSCRIPTION_PROCESSING',
          normalizedStatus: 'PROCESSING',
          responseCode: 'PRT-202',
          safeMessage: `Sedang diproses oleh ${partnerName}`,
          followUpGuidance: 'Menunggu konfirmasi penyelesaian unit dari partner.',
          sourceUpdatedAt: addHours(dProcessing, 6),
          receivedAt: addHours(dProcessing, 6),
        },
      ],
    },
    {
      key: 'delayed_af05',
      referenceCode: `ORT-${baseYear}-${shortKey}-03`,
      externalTransactionRef: `SBX-TX-${shortKey}-03`,
      transactionSource: 'ORCA_STREAM_PAYROLL',
      instructionStatusSnapshot: activeInstruction.status,
      payrollStatus: 'PAYROLL_DELAYED',
      partnerTransactionStatus: 'UNCONFIRMED',
      isPartnerConfirmed: false,
      productId: activeInstruction.productId,
      productNameSnapshot: productName,
      requestedAmount: nominalIdr != null ? new Prisma.Decimal(nominalIdr) : null,
      confirmedAmount: null,
      unitCount: null,
      navPerUnit: null,
      periodYearMonth: formatPeriodYearMonth(dDelayed),
      scheduledDate: dDelayed,
      payrollProcessedAt: null,
      transactionDate: null,
      settledAt: null,
      rawPartnerStatus: 'AWAITING_PAYROLL_CONFIRMATION',
      rawResponseCode: 'HRIS-DELAY-01',
      statusSource: 'HRIS_SANDBOX',
      sourceUpdatedAt: addHours(dDelayed, 8),
      lastReceivedAt: addHours(dDelayed, 9),
      statusSummary:
        'Pemotongan payroll periode ini belum diselesaikan oleh sistem payroll perusahaan (Mode Sandbox).',
      followUpGuidance:
        'Tunggu pembaruan berikutnya dari sistem payroll perusahaan atau hubungi tim HR perusahaan Anda.',
      events: [
        {
          suffix: 'ev1',
          eventSource: 'INTERNAL_ORCA',
          stageType: 'INSTRUCTION',
          rawStatus: 'INSTRUCTION_CREATED',
          normalizedStatus: 'PENDING',
          responseCode: 'ORC-200',
          safeMessage: 'Instruksi dibuat untuk periode payroll',
          followUpGuidance: null,
          sourceUpdatedAt: dDelayed,
          receivedAt: dDelayed,
        },
        {
          suffix: 'ev2',
          eventSource: 'HRIS_SANDBOX',
          stageType: 'PAYROLL',
          rawStatus: 'PAYROLL_BATCH_DELAYED',
          normalizedStatus: 'DELAYED',
          responseCode: 'HRIS-DELAY-01',
          safeMessage: 'Pemrosesan payroll tertunda pada siklus sandbox perusahaan',
          followUpGuidance:
            'Tunggu pembaruan berikutnya atau hubungi tim HR perusahaan Anda.',
          sourceUpdatedAt: addHours(dDelayed, 8),
          receivedAt: addHours(dDelayed, 9),
        },
      ],
    },
    {
      key: 'unconfirmed_af03',
      referenceCode: `ORT-${baseYear}-${shortKey}-04`,
      externalTransactionRef: `SBX-TX-${shortKey}-04`,
      transactionSource: 'ORCA_STREAM_PAYROLL',
      instructionStatusSnapshot: activeInstruction.status,
      payrollStatus: 'PAYROLL_CONFIRMED',
      partnerTransactionStatus: 'UNCONFIRMED',
      isPartnerConfirmed: false,
      // Sengaja null untuk menguji AF-03 ("Tidak tersedia") dan AC-5 (Belum Terkonfirmasi)
      productId: null,
      productNameSnapshot: null,
      requestedAmount: null,
      confirmedAmount: null,
      unitCount: null,
      navPerUnit: null,
      periodYearMonth: formatPeriodYearMonth(dUnconfirmed),
      scheduledDate: dUnconfirmed,
      payrollProcessedAt: addHours(dUnconfirmed, 3),
      transactionDate: addHours(dUnconfirmed, 5),
      settledAt: null,
      rawPartnerStatus: 'PENDING_PARTNER_ACK',
      rawResponseCode: 'PRT-PENDING',
      statusSource: 'PARTNER_WEBHOOK',
      sourceUpdatedAt: addHours(dUnconfirmed, 5),
      lastReceivedAt: addHours(dUnconfirmed, 5),
      statusSummary:
        'Kami belum menerima konfirmasi akhir dan rincian nominal dari partner investasi.',
      followUpGuidance:
        'Gunakan tombol Muat Ulang secara berkala untuk memeriksa pembaruan resmi dari partner.',
      events: [
        {
          suffix: 'ev1',
          eventSource: 'HRIS_SANDBOX',
          stageType: 'PAYROLL',
          rawStatus: 'PAYROLL_CONFIRMED_SANDBOX',
          normalizedStatus: 'CONFIRMED',
          responseCode: 'HRIS-200',
          safeMessage: 'Payroll sandbox terkonfirmasi dan diteruskan ke partner',
          followUpGuidance: null,
          sourceUpdatedAt: addHours(dUnconfirmed, 3),
          receivedAt: addHours(dUnconfirmed, 3),
        },
        {
          suffix: 'ev2',
          eventSource: 'PARTNER_WEBHOOK',
          stageType: 'PARTNER_TRANSACTION',
          rawStatus: 'PENDING_PARTNER_ACK',
          normalizedStatus: 'UNCONFIRMED',
          responseCode: 'PRT-PENDING',
          safeMessage: 'Menunggu konfirmasi akhir dari partner investasi',
          followUpGuidance: 'Status belum dapat dinyatakan berhasil sebelum dikonfirmasi partner.',
          sourceUpdatedAt: addHours(dUnconfirmed, 5),
          receivedAt: addHours(dUnconfirmed, 5),
        },
      ],
    },
    {
      key: 'confirmed_ac2',
      referenceCode: `ORT-${baseYear}-${shortKey}-05`,
      externalTransactionRef: `SBX-TX-${shortKey}-05`,
      transactionSource: 'ORCA_STREAM_PAYROLL',
      instructionStatusSnapshot: activeInstruction.status,
      payrollStatus: 'PAYROLL_CONFIRMED',
      partnerTransactionStatus: 'CONFIRMED',
      isPartnerConfirmed: true,
      productId: activeInstruction.productId,
      productNameSnapshot: productName,
      requestedAmount: nominalIdr != null ? new Prisma.Decimal(nominalIdr) : new Prisma.Decimal(500000),
      confirmedAmount: nominalIdr != null ? new Prisma.Decimal(nominalIdr) : new Prisma.Decimal(500000),
      unitCount: new Prisma.Decimal(
        (((nominalIdr ?? 500000) / 1525.4).toFixed(4))
      ),
      navPerUnit: new Prisma.Decimal('1525.40'),
      periodYearMonth: formatPeriodYearMonth(dConfirmed),
      scheduledDate: dConfirmed,
      payrollProcessedAt: addHours(dConfirmed, 3),
      transactionDate: addHours(dConfirmed, 6),
      settledAt: addHours(dConfirmed, 14),
      rawPartnerStatus: 'SUBSCRIPTION_SETTLED',
      rawResponseCode: 'PRT-200',
      statusSource: 'PARTNER_WEBHOOK',
      sourceUpdatedAt: addHours(dConfirmed, 14),
      lastReceivedAt: addHours(dConfirmed, 14),
      statusSummary: `Transaksi telah dikonfirmasi dan diselesaikan oleh ${partnerName} (Mode Sandbox).`,
      followUpGuidance: null,
      events: [
        {
          suffix: 'ev1',
          eventSource: 'INTERNAL_ORCA',
          stageType: 'INSTRUCTION',
          rawStatus: 'INSTRUCTION_CREATED',
          normalizedStatus: 'PENDING',
          responseCode: 'ORC-200',
          safeMessage: 'Instruksi dijadwalkan untuk siklus payroll',
          followUpGuidance: null,
          sourceUpdatedAt: dConfirmed,
          receivedAt: dConfirmed,
        },
        {
          suffix: 'ev2',
          eventSource: 'HRIS_SANDBOX',
          stageType: 'PAYROLL',
          rawStatus: 'PAYROLL_CONFIRMED_SANDBOX',
          normalizedStatus: 'CONFIRMED',
          responseCode: 'HRIS-200',
          safeMessage: 'Pemrosesan payroll sandbox terkonfirmasi dan dikirim ke partner',
          followUpGuidance: null,
          sourceUpdatedAt: addHours(dConfirmed, 3),
          receivedAt: addHours(dConfirmed, 3),
        },
        {
          suffix: 'ev3',
          eventSource: 'PARTNER_WEBHOOK',
          stageType: 'PARTNER_TRANSACTION',
          rawStatus: 'SUBSCRIPTION_SETTLED',
          normalizedStatus: 'CONFIRMED',
          responseCode: 'PRT-200',
          safeMessage: `Terkonfirmasi oleh ${partnerName}`,
          followUpGuidance: null,
          sourceUpdatedAt: addHours(dConfirmed, 14),
          receivedAt: addHours(dConfirmed, 14),
        },
      ],
    },
    {
      key: 'failed_af06',
      referenceCode: `ORT-${baseYear}-${shortKey}-06`,
      externalTransactionRef: `SBX-TX-${shortKey}-06`,
      transactionSource: 'ORCA_STREAM_PAYROLL',
      instructionStatusSnapshot: activeInstruction.status,
      payrollStatus: 'PAYROLL_FAILED',
      partnerTransactionStatus: 'FAILED',
      isPartnerConfirmed: false,
      productId: activeInstruction.productId,
      productNameSnapshot: productName,
      requestedAmount: nominalIdr != null ? new Prisma.Decimal(nominalIdr) : new Prisma.Decimal(500000),
      confirmedAmount: null,
      unitCount: null,
      navPerUnit: null,
      periodYearMonth: formatPeriodYearMonth(dFailed),
      scheduledDate: dFailed,
      payrollProcessedAt: addHours(dFailed, 4),
      transactionDate: null,
      settledAt: null,
      rawPartnerStatus: 'PAYROLL_DEDUCTION_REJECTED',
      rawResponseCode: 'HRIS-ERR-422',
      statusSource: 'HRIS_SANDBOX',
      sourceUpdatedAt: addHours(dFailed, 4),
      lastReceivedAt: addHours(dFailed, 4),
      statusSummary:
        'Instruksi tidak dapat diproses pada siklus payroll perusahaan karena batas potongan periode terkait tidak terpenuhi (Mode Sandbox).',
      followUpGuidance:
        'Hubungi tim HR perusahaan Anda untuk verifikasi payroll atau sesuaikan nominal instruksi melalui menu Orca Stream.',
      events: [
        {
          suffix: 'ev1',
          eventSource: 'INTERNAL_ORCA',
          stageType: 'INSTRUCTION',
          rawStatus: 'INSTRUCTION_CREATED',
          normalizedStatus: 'PENDING',
          responseCode: 'ORC-200',
          safeMessage: 'Instruksi dijadwalkan untuk siklus payroll',
          followUpGuidance: null,
          sourceUpdatedAt: dFailed,
          receivedAt: dFailed,
        },
        {
          suffix: 'ev2',
          eventSource: 'HRIS_SANDBOX',
          stageType: 'PAYROLL',
          rawStatus: 'PAYROLL_DEDUCTION_REJECTED',
          normalizedStatus: 'FAILED',
          responseCode: 'HRIS-ERR-422',
          safeMessage: 'Pemrosesan payroll gagal pada siklus sandbox',
          followUpGuidance:
            'Hubungi tim HR perusahaan Anda atau tinjau nominal instruksi Anda di Orca Stream.',
          sourceUpdatedAt: addHours(dFailed, 4),
          receivedAt: addHours(dFailed, 4),
        },
      ],
    },
  ];

  let createdCount = 0;
  let skippedCount = 0;

  for (const scenario of scenarios) {
    const idempotencyKey = `pb19-sandbox:${activeInstruction.id}:${scenario.key}`;
    const existing = await prisma.investmentTransaction.findUnique({
      where: { idempotencyKey },
      select: { id: true },
    });

    if (existing) {
      skippedCount += 1;
      continue;
    }

    await prisma.$transaction(async (tx) => {
      const createdTx = await tx.investmentTransaction.create({
        data: {
          referenceCode: scenario.referenceCode,
          userId,
          instructionId: activeInstruction.id,
          instructionVersion: activeInstruction.version,
          employeeProfileId: activeInstruction.employeeProfileId,
          companyId: activeInstruction.companyId,
          partnerId,
          productId: scenario.productId,
          productNameSnapshot: scenario.productNameSnapshot,
          transactionSource: scenario.transactionSource,
          instructionStatusSnapshot: scenario.instructionStatusSnapshot,
          payrollStatus: scenario.payrollStatus,
          partnerTransactionStatus: scenario.partnerTransactionStatus,
          isPartnerConfirmed: scenario.isPartnerConfirmed,
          currency: 'IDR',
          requestedAmount: scenario.requestedAmount,
          confirmedAmount: scenario.confirmedAmount,
          unitCount: scenario.unitCount,
          navPerUnit: scenario.navPerUnit,
          periodYearMonth: scenario.periodYearMonth,
          scheduledDate: scenario.scheduledDate,
          payrollProcessedAt: scenario.payrollProcessedAt,
          transactionDate: scenario.transactionDate,
          settledAt: scenario.settledAt,
          externalTransactionRef: scenario.externalTransactionRef,
          rawPartnerStatus: scenario.rawPartnerStatus,
          rawResponseCode: scenario.rawResponseCode,
          statusSource: scenario.statusSource,
          sourceUpdatedAt: scenario.sourceUpdatedAt,
          lastReceivedAt: scenario.lastReceivedAt,
          statusSummary: scenario.statusSummary,
          followUpGuidance: scenario.followUpGuidance,
          idempotencyKey,
        },
        select: { id: true },
      });

      for (const ev of scenario.events) {
        const externalEventId = `pb19-sbx:${activeInstruction.id}:${scenario.key}:${ev.suffix}`;
        await tx.investmentTransactionEvent.upsert({
          where: {
            eventSource_externalEventId: {
              eventSource: ev.eventSource,
              externalEventId,
            },
          },
          update: {},
          create: {
            transactionId: createdTx.id,
            partnerId,
            eventSource: ev.eventSource,
            stageType: ev.stageType,
            externalEventId,
            externalReference: scenario.externalTransactionRef,
            rawStatus: ev.rawStatus,
            normalizedStatus: ev.normalizedStatus,
            responseCode: ev.responseCode,
            safeMessage: ev.safeMessage,
            followUpGuidance: ev.followUpGuidance,
            ingestionStatus: 'APPLIED',
            sourceUpdatedAt: ev.sourceUpdatedAt,
            receivedAt: ev.receivedAt,
          },
        });
      }
    });

    createdCount += 1;
  }

  return {
    createdCount,
    skippedCount,
    instructionId: activeInstruction.id,
    instructionReferenceCode: activeInstruction.referenceCode,
  };
}
