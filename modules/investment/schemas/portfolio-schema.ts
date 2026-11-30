import { z } from 'zod';

export const refreshPortfolioRequestSchema = z.object({
  forceSync: z.boolean().optional().default(false),
});

export type RefreshPortfolioRequestInput = z.infer<typeof refreshPortfolioRequestSchema>;
