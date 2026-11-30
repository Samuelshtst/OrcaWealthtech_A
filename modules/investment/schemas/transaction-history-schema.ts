import { z } from 'zod';
import { TRANSACTION_HISTORY_DEFAULT_PAGE_SIZE } from '../constants/transaction-history';
import type {
  HistoryDateRangeFilter,
  HistoryRecordTypeFilter,
  HistoryStatusFilter,
  TransactionHistoryFilterParams,
} from '../types/transaction-history';

const DATE_YMD_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export const historyRecordTypeFilterSchema = z.enum(['ALL', 'INSTRUCTION', 'TRANSACTION']);

export const historyStatusFilterSchema = z.enum([
  'ALL',
  'PENDING_PAYROLL',
  'PROCESSING',
  'UNCONFIRMED',
  'DELAYED',
  'CONFIRMED',
  'FAILED',
]);

export const historyDateRangeFilterSchema = z.enum(['ALL', '30D', '90D', '180D', 'CUSTOM']);

export const transactionHistoryFilterSchema = z
  .object({
    recordType: historyRecordTypeFilterSchema.optional().default('ALL'),
    status: historyStatusFilterSchema.optional().default('ALL'),
    dateRange: historyDateRangeFilterSchema.optional().default('ALL'),
    startDate: z
      .string()
      .trim()
      .regex(DATE_YMD_REGEX, 'Format tanggal mulai harus YYYY-MM-DD.')
      .optional()
      .nullable()
      .or(z.literal('')),
    endDate: z
      .string()
      .trim()
      .regex(DATE_YMD_REGEX, 'Format tanggal selesai harus YYYY-MM-DD.')
      .optional()
      .nullable()
      .or(z.literal('')),
    query: z.string().trim().max(120).optional().nullable(),
    page: z.coerce.number().int().min(1).max(1000).optional().default(1),
    pageSize: z.coerce
      .number()
      .int()
      .min(1)
      .max(50)
      .optional()
      .default(TRANSACTION_HISTORY_DEFAULT_PAGE_SIZE),
    selectedId: z.string().trim().max(100).optional().nullable(),
  })
  .superRefine((val, ctx) => {
    if (val.dateRange === 'CUSTOM' && val.startDate && val.endDate) {
      if (val.startDate > val.endDate) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['endDate'],
          message: 'Tanggal selesai tidak boleh lebih awal dari tanggal mulai.',
        });
      }
    }
  });

export const transactionDetailRequestSchema = z.object({
  transactionId: z.string().trim().min(1, 'ID riwayat transaksi wajib diisi.').max(128),
});

export function normalizeHistoryFilters(
  raw?: Partial<Record<string, unknown>> | null
): {
  filters: TransactionHistoryFilterParams;
  selectedId: string | null;
} {
  const parsed = transactionHistoryFilterSchema.safeParse(raw ?? {});
  if (!parsed.success) {
    return {
      filters: {
        recordType: 'ALL',
        status: 'ALL',
        dateRange: 'ALL',
        startDate: null,
        endDate: null,
        query: null,
        page: 1,
        pageSize: TRANSACTION_HISTORY_DEFAULT_PAGE_SIZE,
      },
      selectedId: null,
    };
  }

  const data = parsed.data;
  return {
    filters: {
      recordType: data.recordType as HistoryRecordTypeFilter,
      status: data.status as HistoryStatusFilter,
      dateRange: data.dateRange as HistoryDateRangeFilter,
      startDate: data.startDate ? data.startDate : null,
      endDate: data.endDate ? data.endDate : null,
      query: data.query ? data.query : null,
      page: data.page,
      pageSize: data.pageSize,
    },
    selectedId: data.selectedId ? data.selectedId : null,
  };
}
