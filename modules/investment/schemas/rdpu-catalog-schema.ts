import { z } from 'zod';
import type { AppliedRdpuCatalogFilter, RdpuSortOption } from '../types/rdpu-catalog';

const SORT_VALUES = ['default', 'return_desc', 'min_invest_asc', 'fee_asc'] as const;

export const rdpuCatalogFilterSchema = z.object({
  search: z
    .string()
    .trim()
    .max(100, 'Kata kunci pencarian terlalu panjang.')
    .optional()
    .default(''),
  partnerCode: z
    .string()
    .trim()
    .max(60, 'Kode partner tidak valid.')
    .optional()
    .default(''),
  maxMinInvestment: z
    .union([z.number().int().positive().max(1_000_000_000), z.null(), z.undefined()])
    .optional()
    .default(null),
  sortBy: z.enum(SORT_VALUES).optional().default('default'),
});

export const rdpuProductSlugSchema = z
  .string()
  .trim()
  .min(2, 'Identitas produk tidak valid.')
  .max(120, 'Identitas produk tidak valid.')
  .regex(/^[a-z0-9-]+$/, 'Format identitas produk tidak valid.');

export function normalizeRdpuCatalogFilter(input?: {
  search?: unknown;
  partnerCode?: unknown;
  maxMinInvestment?: unknown;
  sortBy?: unknown;
}): AppliedRdpuCatalogFilter {
  const rawMax = input?.maxMinInvestment;
  let parsedMax: number | null = null;
  if (typeof rawMax === 'number' && Number.isFinite(rawMax) && rawMax > 0) {
    parsedMax = Math.floor(rawMax);
  } else if (typeof rawMax === 'string' && rawMax.trim() !== '' && rawMax !== 'all') {
    const num = Number(rawMax);
    if (Number.isFinite(num) && num > 0) {
      parsedMax = Math.floor(num);
    }
  }

  const candidateSort =
    typeof input?.sortBy === 'string' &&
    (SORT_VALUES as readonly string[]).includes(input.sortBy)
      ? (input.sortBy as RdpuSortOption)
      : 'default';

  const result = rdpuCatalogFilterSchema.safeParse({
    search: typeof input?.search === 'string' ? input.search : '',
    partnerCode:
      typeof input?.partnerCode === 'string' && input.partnerCode !== 'all'
        ? input.partnerCode
        : '',
    maxMinInvestment: parsedMax,
    sortBy: candidateSort,
  });

  if (!result.success) {
    return {
      search: '',
      partnerCode: '',
      maxMinInvestment: null,
      sortBy: 'default',
    };
  }

  return {
    search: result.data.search,
    partnerCode: result.data.partnerCode,
    maxMinInvestment: result.data.maxMinInvestment ?? null,
    sortBy: result.data.sortBy,
  };
}
