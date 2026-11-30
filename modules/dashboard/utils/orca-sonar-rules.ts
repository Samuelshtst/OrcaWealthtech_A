import type { AccountType } from '@/modules/auth/types/register';
import { ORCA_SONAR_COPY, SONAR_TRIGGER_META } from '../constants/orca-sonar';
import type {
  SonarContentStatus,
  SonarTargetAudience,
  SonarTriggerContext,
} from '../types/orca-sonar';

export interface SonarRuleContentInput {
  id: string;
  slug: string;
  title: string;
  status: SonarContentStatus;
  targetAudience: SonarTargetAudience;
  effectiveUntil: Date | null;
}

export interface SonarBehavioralEvaluationContext {
  accountType: Extract<AccountType, 'employee' | 'individual'>;
  now: Date;
  /** Tanggal batas cut-off terdekat dari instruksi Orca Stream aktif karyawan (jika ada). */
  nearestPayrollCutoffDate: Date | null;
  /** Tanggal eksekusi siklus payroll terdekat dari instruksi aktif (jika ada). */
  nearestPayrollExecutionDate: Date | null;
  /** Hari eksekusi bulanan instruksi aktif (1-28), jika ada. */
  activeInstructionScheduleDay: number | null;
  hasActiveInstruction: boolean;
  /** Jumlah bulan beruntun (streak) atau transaksi terkonfirmasi partner pada PB-19. */
  confirmedTransactionCount: number;
  consecutiveConfirmedMonths: number;
  /** Apakah pengguna memiliki tujuan finansial aktif di Orca Goals (PB-21). */
  activeGoalCount: number;
  /** Apakah pengguna sudah pernah membaca materi literasi risiko RDPU. */
  hasReadRiskLiteracy: boolean;
}

export interface SonarReminderCandidate {
  triggerContext: SonarTriggerContext;
  contentSlug: string;
  badgeLabel: string;
  title: string;
  message: string;
  nonBlockingNote: string;
  /** Kunci periode deterministik untuk idempotensi log & notifikasi PB-24 (misal "2026-11"). */
  periodKey: string;
  priority: number;
}

const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Daftar frasa perintah transaksi / jaminan hasil yang DILARANG muncul
 * pada konten pengingat perilaku PB-22 (AC-2 & Aturan Bisnis us22).
 */
const PROHIBITED_ADVISORY_PATTERNS: readonly RegExp[] = [
  /\bbeli sekarang\b/i,
  /\bjual sekarang\b/i,
  /\bcairkan sekarang\b/i,
  /\bjaminan imbal hasil\b/i,
  /\bpasti untung\b/i,
  /\bdijamin untung\b/i,
  /\bsegera beli\b/i,
  /\bsegera jual\b/i,
];

export function isValidNeutralReminderCopy(text: string): boolean {
  return !PROHIBITED_ADVISORY_PATTERNS.some((pattern) => pattern.test(text));
}

function getWibYearMonthKey(date: Date): string {
  const wib = new Date(date.getTime() + WIB_OFFSET_MS);
  const year = wib.getUTCFullYear();
  const month = String(wib.getUTCMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

function getWibDayOfMonth(date: Date): number {
  const wib = new Date(date.getTime() + WIB_OFFSET_MS);
  return wib.getUTCDate();
}

function computeWholeDaysUntil(now: Date, target: Date | null): number | null {
  if (!target) return null;
  const diffMs = target.getTime() - now.getTime();
  return Math.ceil(diffMs / DAY_MS);
}

/**
 * Menghitung panjang streak bulan beruntun dari daftar periode "YYYY-MM"
 * transaksi terkonfirmasi partner (PB-19).
 */
export function computeConsecutiveConfirmedMonths(periodYearMonths: readonly string[]): number {
  const uniquePeriods = Array.from(
    new Set(
      periodYearMonths
        .map((item) => item.trim())
        .filter((item) => /^\d{4}-(0[1-9]|1[0-2])$/.test(item))
    )
  ).sort((a, b) => b.localeCompare(a));

  if (uniquePeriods.length === 0) {
    return 0;
  }

  let streak = 1;
  for (let i = 1; i < uniquePeriods.length; i += 1) {
    const [prevYear, prevMonth] = uniquePeriods[i - 1].split('-').map(Number);
    const [currYear, currMonth] = uniquePeriods[i].split('-').map(Number);
    const prevTotal = prevYear * 12 + (prevMonth - 1);
    const currTotal = currYear * 12 + (currMonth - 1);

    if (prevTotal - currTotal === 1) {
      streak += 1;
    } else {
      break;
    }
  }

  return streak;
}

/**
 * Memeriksa kelayakan tayang materi edukasi sesuai status publikasi, masa berlaku (A5),
 * dan audiens akun (employee vs individual).
 */
export function isSonarContentAvailableForUser(
  content: Pick<SonarRuleContentInput, 'status' | 'targetAudience' | 'effectiveUntil'>,
  accountType: Extract<AccountType, 'employee' | 'individual'>,
  now: Date = new Date()
): boolean {
  if (content.status !== 'PUBLISHED') {
    return false;
  }

  if (content.effectiveUntil && content.effectiveUntil.getTime() <= now.getTime()) {
    return false;
  }

  if (content.targetAudience === 'EMPLOYEE_ONLY' && accountType !== 'employee') {
    return false;
  }

  if (content.targetAudience === 'INDIVIDUAL_ONLY' && accountType !== 'individual') {
    return false;
  }

  return true;
}

/**
 * Mengevaluasi aturan pemicu pengingat perilaku netral PB-22 berdasarkan konteks aktivitas pengguna:
 * 1. PRE_PAYROLL_CYCLE: Pengingat menjelang batas cut-off / siklus payroll karyawan.
 * 2. INVESTMENT_STREAK_APPRECIATION: Apresiasi konsistensi kebiasaan investasi berkala.
 * 3. RDPU_RISK_LITERACY_TIP: Tips literasi profil risiko RDPU untuk peserta baru / belum membaca materi risiko.
 * 4. GOAL_HABIT_CHECKIN: Pengingat berkala meninjau tujuan finansial (selaras wf22 & mo22).
 *
 * Seluruh pengingat bersifat edukatif, netral, tidak memerintahkan transaksi tertentu,
 * dan tidak pernah memblokir instruksi/transaksi yang valid (AC-2 & AC-3).
 */
export function evaluateSonarBehavioralTriggers(
  ctx: SonarBehavioralEvaluationContext
): SonarReminderCandidate[] {
  const candidates: SonarReminderCandidate[] = [];
  const periodKey = getWibYearMonthKey(ctx.now);
  const wibDay = getWibDayOfMonth(ctx.now);

  // Aturan 1: Pengingat menjelang siklus payroll / cut-off (khusus karyawan dengan instruksi aktif)
  if (ctx.accountType === 'employee' && ctx.hasActiveInstruction) {
    const daysToCutoff = computeWholeDaysUntil(ctx.now, ctx.nearestPayrollCutoffDate);
    const daysToExecution = computeWholeDaysUntil(ctx.now, ctx.nearestPayrollExecutionDate);
    const scheduleDay = ctx.activeInstructionScheduleDay ?? 25;
    const isNearMonthlyCycleWindow = wibDay >= Math.max(1, scheduleDay - 10) && wibDay <= scheduleDay;

    const isPrePayrollWindow =
      (daysToCutoff !== null && daysToCutoff >= 0 && daysToCutoff <= 7) ||
      (daysToExecution !== null && daysToExecution >= 0 && daysToExecution <= 10) ||
      isNearMonthlyCycleWindow;

    if (isPrePayrollWindow) {
      const timingNote =
        daysToCutoff !== null && daysToCutoff >= 0 && daysToCutoff <= 7
          ? daysToCutoff === 0
            ? 'Hari ini bertepatan dengan batas cut-off siklus payroll berjalan.'
            : `Batas cut-off siklus payroll berikutnya sekitar ${daysToCutoff} hari lagi.`
          : `Siklus payroll berkala dijadwalkan pada tanggal ${scheduleDay} setiap bulan.`;

      candidates.push({
        triggerContext: 'PRE_PAYROLL_CYCLE',
        contentSlug: 'persiapan-menjelang-siklus-payroll',
        badgeLabel: SONAR_TRIGGER_META.PRE_PAYROLL_CYCLE.badgeLabel,
        title: SONAR_TRIGGER_META.PRE_PAYROLL_CYCLE.shortTitle,
        message: `${timingNote} Anda dapat meninjau kembali rencana anggaran maupun instruksi berkala kapan saja sesuai kebutuhan Anda.`,
        nonBlockingNote: ORCA_SONAR_COPY.nonBlockingNote,
        periodKey,
        priority: 100,
      });
    }
  }

  // Aturan 2: Apresiasi konsistensi / streak investasi berkala
  if (ctx.consecutiveConfirmedMonths >= 2 || ctx.confirmedTransactionCount >= 2) {
    const streakCount = Math.max(ctx.consecutiveConfirmedMonths, ctx.confirmedTransactionCount);
    const streakLabel =
      ctx.consecutiveConfirmedMonths >= 2
        ? `${ctx.consecutiveConfirmedMonths} bulan berturut-turut`
        : `${streakCount} transaksi terkonfirmasi`;

    candidates.push({
      triggerContext: 'INVESTMENT_STREAK_APPRECIATION',
      contentSlug: 'menjaga-konsistensi-kebiasaan-berkala',
      badgeLabel: SONAR_TRIGGER_META.INVESTMENT_STREAK_APPRECIATION.badgeLabel,
      title: SONAR_TRIGGER_META.INVESTMENT_STREAK_APPRECIATION.shortTitle,
      message: `Kebiasaan menyisihkan dana secara rutin telah berjalan (${streakLabel}). Konsistensi membantu menjaga ritme keuangan; tetap ingat bahwa nilai investasi dapat naik dan turun.`,
      nonBlockingNote: ORCA_SONAR_COPY.nonBlockingNote,
      periodKey,
      priority: 90,
    });
  }

  // Aturan 3: Tips literasi profil risiko RDPU (untuk peserta baru atau belum membaca materi risiko)
  if (!ctx.hasReadRiskLiteracy || ctx.confirmedTransactionCount === 0) {
    candidates.push({
      triggerContext: 'RDPU_RISK_LITERACY_TIP',
      contentSlug: 'mengenal-risiko-investasi-rdpu',
      badgeLabel: SONAR_TRIGGER_META.RDPU_RISK_LITERACY_TIP.badgeLabel,
      title: SONAR_TRIGGER_META.RDPU_RISK_LITERACY_TIP.shortTitle,
      message:
        'Reksa Dana Pasar Uang (RDPU) umumnya memiliki fluktuasi lebih rendah dibandingkan instrumen saham, namun tetap memiliki risiko nilai dan likuiditas. Pelajari prospektus resmi sebelum mengambil keputusan.',
      nonBlockingNote: ORCA_SONAR_COPY.nonBlockingNote,
      periodKey,
      priority: 80,
    });
  }

  // Aturan 4: Pengingat tinjauan rutin tujuan finansial (konteks PB-21 / fallback netral wf22 & mo22)
  candidates.push({
    triggerContext: 'GOAL_HABIT_CHECKIN',
    contentSlug:
      ctx.activeGoalCount > 0 ? 'tujuan-dan-kebiasaan-keuangan' : 'kebiasaan-menabung-rutin',
    badgeLabel: SONAR_TRIGGER_META.GOAL_HABIT_CHECKIN.badgeLabel,
    title: SONAR_TRIGGER_META.GOAL_HABIT_CHECKIN.shortTitle,
    message:
      'Meninjau tujuan finansial secara berkala dapat membantu menjaga konsistensi.',
    nonBlockingNote: ORCA_SONAR_COPY.nonBlockingNote,
    periodKey,
    priority: ctx.activeGoalCount > 0 ? 75 : 50,
  });

  return candidates
    .filter((item) => isValidNeutralReminderCopy(item.message))
    .sort((a, b) => b.priority - a.priority);
}

/**
 * Memilih 1 kandidat pengingat aktif yang materinya tersedia untuk pengguna
 * dan belum ditutup (DISMISSED) pada periode yang sama.
 */
export function selectPrimarySonarReminder(
  candidates: readonly SonarReminderCandidate[],
  availableContentSlugs: ReadonlySet<string>,
  dismissedIdempotencyKeys: ReadonlySet<string>,
  userId: string
): { candidate: SonarReminderCandidate; idempotencyKey: string } | null {
  for (const candidate of candidates) {
    if (!availableContentSlugs.has(candidate.contentSlug)) {
      continue;
    }

    const idempotencyKey = `sonar:${userId}:${candidate.triggerContext}:${candidate.periodKey}`;
    if (dismissedIdempotencyKeys.has(idempotencyKey)) {
      continue;
    }

    return { candidate, idempotencyKey };
  }

  return null;
}
