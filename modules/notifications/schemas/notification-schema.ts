import { z } from 'zod';
import { ACCOUNT_TYPES } from '@/modules/auth/types/register';
import {
  NOTIFICATION_CATEGORIES,
  NOTIFICATION_CLASSIFICATIONS,
  NOTIFICATION_EXTERNAL_CHANNELS,
  NOTIFICATION_READ_FILTERS,
  NOTIFICATION_SOURCE_FEATURES,
} from '../types/notification';

export const createNotificationSchema = z.object({
  userId: z.string().trim().min(1, 'ID penerima wajib diisi.'),
  companyId: z.string().trim().min(1).nullable().optional(),
  targetRole: z.enum(ACCOUNT_TYPES).nullable().optional(),
  sourceFeature: z.enum(NOTIFICATION_SOURCE_FEATURES),
  eventType: z
    .string()
    .trim()
    .min(3, 'Jenis peristiwa wajib diisi.')
    .max(120, 'Jenis peristiwa maksimal 120 karakter.')
    .regex(/^[a-z0-9._-]+$/i, 'Format jenis peristiwa tidak valid.'),
  sourceEntityType: z.string().trim().max(80).nullable().optional(),
  sourceEntityId: z.string().trim().max(120).nullable().optional(),
  classification: z.enum(NOTIFICATION_CLASSIFICATIONS).optional(),
  title: z
    .string()
    .trim()
    .min(3, 'Judul notifikasi wajib diisi.')
    .max(160, 'Judul notifikasi maksimal 160 karakter.'),
  body: z
    .string()
    .trim()
    .min(3, 'Isi notifikasi wajib diisi.')
    .max(600, 'Isi notifikasi maksimal 600 karakter.'),
  externalSafeBody: z.string().trim().max(240).nullable().optional(),
  actionPath: z.string().trim().max(240).nullable().optional(),
  idempotencyKey: z.string().trim().min(3).max(180).nullable().optional(),
  externalChannels: z.array(z.enum(NOTIFICATION_EXTERNAL_CHANNELS)).max(2).optional(),
});

export type CreateNotificationInput = z.infer<typeof createNotificationSchema>;

export const getNotificationsQuerySchema = z.object({
  readFilter: z.enum(NOTIFICATION_READ_FILTERS).default('all'),
  category: z.enum(NOTIFICATION_CATEGORIES).default('ALL'),
  limit: z.number().int().min(1).max(100).default(50),
});

export type GetNotificationsQueryInput = z.infer<typeof getNotificationsQuerySchema>;

export const markNotificationReadSchema = z.object({
  notificationId: z.string().trim().min(1, 'ID notifikasi wajib diisi.'),
});

export type MarkNotificationReadInput = z.infer<typeof markNotificationReadSchema>;

export const markAllNotificationsReadSchema = z.object({
  category: z.enum(NOTIFICATION_CATEGORIES).optional().default('ALL'),
});

export type MarkAllNotificationsReadInput = z.infer<typeof markAllNotificationsReadSchema>;

export const openNotificationDetailSchema = z.object({
  notificationId: z.string().trim().min(1, 'ID notifikasi wajib diisi.'),
});

export type OpenNotificationDetailInput = z.infer<typeof openNotificationDetailSchema>;

export const updateNotificationPreferenceSchema = z.object({
  nonEssentialInAppEnabled: z.boolean(),
  nonEssentialEmailEnabled: z.boolean().optional(),
  nonEssentialPushEnabled: z.boolean().optional(),
});

export type UpdateNotificationPreferenceInput = z.infer<
  typeof updateNotificationPreferenceSchema
>;
