import { z } from 'zod';
import { ACCOUNT_TYPES } from '../types/register';
import { ACCOUNT_TYPE_ERRORS } from '../constants/account-types';

export const accountTypeSelectionSchema = z.object({
  accountType: z.enum(ACCOUNT_TYPES, { error: ACCOUNT_TYPE_ERRORS.INVALID_OPTION }),
});

export type AccountTypeSelectionInput = z.infer<typeof accountTypeSelectionSchema>;
