import { z } from 'zod';
import { OTP_COPY } from '../constants/otp';
import { OTP_CHANNELS } from '../types/otp';

export const otpChannelSchema = z.enum(OTP_CHANNELS);

export const issueOtpSchema = z.object({
  channel: otpChannelSchema.optional(),
  /** Khusus mode dev/sandbox untuk menguji alur kegagalan provider (A6). */
  simulateProviderFailure: z.boolean().optional(),
});

export type IssueOtpInput = z.infer<typeof issueOtpSchema>;

export const verifyOtpSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, OTP_COPY.codeFormatError),
});

export type VerifyOtpInput = z.infer<typeof verifyOtpSchema>;
