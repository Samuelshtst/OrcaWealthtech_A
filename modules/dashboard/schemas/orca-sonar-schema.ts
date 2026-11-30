import { z } from 'zod';
import { SONAR_TRIGGER_CONTEXTS } from '../constants/orca-sonar';

export const markSonarContentReadSchema = z.object({
  contentId: z.string().trim().min(1, 'ID materi tidak valid.'),
  reminderLogId: z.string().trim().min(1).optional().nullable(),
  triggerContext: z.enum(SONAR_TRIGGER_CONTEXTS).optional().nullable(),
});

export const dismissSonarReminderSchema = z.object({
  contentId: z.string().trim().min(1, 'ID materi tidak valid.'),
  reminderLogId: z.string().trim().min(1).optional().nullable(),
  triggerContext: z.enum(SONAR_TRIGGER_CONTEXTS).optional().nullable(),
});

export const updateSonarPreferenceSchema = z.object({
  sonarRemindersEnabled: z.boolean(),
});

export type MarkSonarContentReadInput = z.infer<typeof markSonarContentReadSchema>;
export type DismissSonarReminderInput = z.infer<typeof dismissSonarReminderSchema>;
export type UpdateSonarPreferenceInput = z.infer<typeof updateSonarPreferenceSchema>;
