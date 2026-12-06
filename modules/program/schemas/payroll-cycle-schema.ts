import { z } from 'zod';

const payrollPeriodRegex = /^\d{4}-(0[1-9]|1[0-2])$/;

export const payrollCycleQuerySchema = z.object({
  companyId: z.string().trim().min(1).max(64).optional(),
  orgId: z.string().trim().min(1).max(64).optional(),
  period: z
    .string()
    .trim()
    .regex(payrollPeriodRegex, 'Format periode payroll harus YYYY-MM (contoh: 2026-12).')
    .optional(),
});

export const executePayrollCycleSchema = z.object({
  companyId: z.string().trim().min(1, 'Organisasi wajib dipilih.').max(64),
  payrollPeriod: z
    .string()
    .trim()
    .regex(payrollPeriodRegex, 'Format periode payroll harus YYYY-MM (contoh: 2026-12).'),
  integrationId: z.string().trim().min(1).max(64).optional(),
  simulationScenario: z
    .enum(['normal', 'amount_mismatch', 'sandbox_failed', 'sandbox_delayed', 'mixed_demo'])
    .optional()
    .default('normal'),
  idempotencyKey: z.string().trim().min(4).max(128).optional(),
});

export const revalidatePayrollContributionSchema = z.object({
  companyId: z.string().trim().min(1, 'Organisasi wajib dipilih.').max(64),
  contributionId: z.string().trim().min(1, 'Kontribusi wajib dipilih.').max(64),
});

export const payrollSettlementQuerySchema = z.object({
  companyId: z.string().trim().min(1).max(64).optional(),
  orgId: z.string().trim().min(1).max(64).optional(),
  batchId: z.string().trim().min(1).max(64).optional(),
});

export const disbursePayrollBatchSchema = z.object({
  companyId: z.string().trim().min(1, 'Organisasi wajib dipilih.').max(64),
  batchId: z.string().trim().min(1, 'Batch siklus payroll wajib dipilih.').max(64),
  settlementScenario: z
    .enum([
      'settled',
      'processing',
      'amount_mismatch',
      'reference_mismatch',
      'failed',
      'timeout',
    ])
    .optional()
    .default('settled'),
  idempotencyKey: z.string().trim().min(4).max(128).optional(),
});

export const checkPayrollSettlementStatusSchema = z.object({
  companyId: z.string().trim().min(1, 'Organisasi wajib dipilih.').max(64),
  settlementId: z.string().trim().min(1, 'Referensi penyelesaian dana wajib dipilih.').max(64),
});

export type ExecutePayrollCycleInput = z.infer<typeof executePayrollCycleSchema>;
export type RevalidatePayrollContributionInput = z.infer<
  typeof revalidatePayrollContributionSchema
>;
export type DisbursePayrollBatchInput = z.infer<typeof disbursePayrollBatchSchema>;
export type CheckPayrollSettlementStatusInput = z.infer<
  typeof checkPayrollSettlementStatusSchema
>;
