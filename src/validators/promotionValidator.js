const { z } = require('zod');
const { emptyToUndefined, parseBooleanInput } = require('../utils/helpers');

const ALLOWED_ACTION_TYPES = ['CATALOG', 'CATEGORY', 'PRODUCT'];

const optionalDateSchema = z.preprocess(
  (val) => {
    if (val === undefined || val === null || val === '') return null;
    const d = new Date(val);
    return Number.isNaN(d.getTime()) ? val : d;
  },
  z.date({ invalid_type_error: 'Format tanggal tidak valid.' }).nullable().optional()
);

const createPromotionSchema = {
  body: z.preprocess(
    (raw = {}) => ({
      title: emptyToUndefined(raw.title),
      subtitle: raw.subtitle === '' ? null : raw.subtitle,
      imageUrl: emptyToUndefined(raw.imageUrl ?? raw.image_url),
      actionType: emptyToUndefined(raw.actionType ?? raw.action_type) || 'CATALOG',
      actionValue:
        raw.actionValue === '' || raw.action_value === ''
          ? null
          : raw.actionValue ?? raw.action_value ?? null,
      isActive:
        raw.isActive !== undefined || raw.is_active !== undefined
          ? parseBooleanInput(raw.isActive ?? raw.is_active)
          : true,
      sendPush:
        raw.sendPush !== undefined || raw.send_push !== undefined
          ? parseBooleanInput(raw.sendPush ?? raw.send_push)
          : false,
      startDate: raw.startDate ?? raw.start_date ?? null,
      endDate: raw.endDate ?? raw.end_date ?? null,
      sortOrder:
        raw.sortOrder !== undefined || raw.sort_order !== undefined
          ? Number(raw.sortOrder ?? raw.sort_order)
          : 0,
    }),
    z.object({
      title: z
        .string({ required_error: 'Judul promo wajib diisi.' })
        .trim()
        .min(3, 'Judul promo minimal 3 karakter.')
        .max(120, 'Judul promo maksimal 120 karakter.'),
      subtitle: z.string().trim().max(255, 'Subtitle maksimal 255 karakter.').nullable().optional(),
      imageUrl: z.string().trim().url('Format URL gambar promo tidak valid.').nullable().optional(),
      actionType: z.enum(ALLOWED_ACTION_TYPES, {
        errorMap: () => ({ message: 'actionType harus CATALOG, CATEGORY, atau PRODUCT.' }),
      }),
      actionValue: z.string().trim().max(100).nullable().optional(),
      isActive: z.boolean().default(true),
      sendPush: z.boolean().default(false),
      startDate: optionalDateSchema,
      endDate: optionalDateSchema,
      sortOrder: z.number().int().min(0).default(0),
    })
  ),
};

const updatePromotionSchema = {
  params: z.object({
    id: z.coerce.number().int().positive('ID promo tidak valid.'),
  }),
  body: z.preprocess(
    (raw = {}) => ({
      title: emptyToUndefined(raw.title),
      subtitle: raw.subtitle === '' ? null : raw.subtitle,
      imageUrl:
        raw.imageUrl === '' || raw.image_url === ''
          ? null
          : emptyToUndefined(raw.imageUrl ?? raw.image_url),
      actionType: emptyToUndefined(raw.actionType ?? raw.action_type),
      actionValue:
        raw.actionValue === '' || raw.action_value === ''
          ? null
          : raw.actionValue ?? raw.action_value,
      isActive:
        raw.isActive !== undefined || raw.is_active !== undefined
          ? parseBooleanInput(raw.isActive ?? raw.is_active)
          : undefined,
      startDate:
        raw.startDate !== undefined || raw.start_date !== undefined
          ? raw.startDate ?? raw.start_date
          : undefined,
      endDate:
        raw.endDate !== undefined || raw.end_date !== undefined
          ? raw.endDate ?? raw.end_date
          : undefined,
      sortOrder:
        raw.sortOrder !== undefined || raw.sort_order !== undefined
          ? Number(raw.sortOrder ?? raw.sort_order)
          : undefined,
    }),
    z.object({
      title: z
        .string()
        .trim()
        .min(3, 'Judul promo minimal 3 karakter.')
        .max(120, 'Judul promo maksimal 120 karakter.')
        .optional(),
      subtitle: z.string().trim().max(255).nullable().optional(),
      imageUrl: z.string().trim().url('Format URL gambar promo tidak valid.').nullable().optional(),
      actionType: z.enum(ALLOWED_ACTION_TYPES).optional(),
      actionValue: z.string().trim().max(100).nullable().optional(),
      isActive: z.boolean().optional(),
      startDate: optionalDateSchema,
      endDate: optionalDateSchema,
      sortOrder: z.number().int().min(0).optional(),
    })
  ),
};

const promotionIdParamSchema = {
  params: z.object({
    id: z.coerce.number().int().positive('ID promo tidak valid.'),
  }),
};

module.exports = {
  ALLOWED_ACTION_TYPES,
  createPromotionSchema,
  updatePromotionSchema,
  promotionIdParamSchema,
};
