const { z } = require('zod');
const { emptyToUndefined } = require('../utils/helpers');

const CUSTOM_REQUEST_STATUSES = [
  'SUBMITTED',
  'REVIEWING',
  'QUOTED',
  'APPROVED',
  'IN_PRODUCTION',
  'COMPLETED',
  'REJECTED',
  'CANCELLED',
];

const FINISH_TYPES = ['RAW_PRINT', 'PRIMED', 'FULL_COLOR'];

const createCustomRequestSchema = {
  body: z.preprocess(
    (raw = {}) => {
      const rawBudget = raw.budgetEstimate ?? raw.budget_estimate;
      const parsedBudget =
        rawBudget === undefined || rawBudget === null || rawBudget === ''
          ? null
          : Number(rawBudget);
      return {
        title: emptyToUndefined(raw.title),
        categoryName: emptyToUndefined(raw.categoryName ?? raw.category_name),
        scaleSize: emptyToUndefined(raw.scaleSize ?? raw.scale_size),
        finishType: emptyToUndefined(raw.finishType ?? raw.finish_type) || 'FULL_COLOR',
        budgetEstimate: parsedBudget,
        description: emptyToUndefined(raw.description),
      };
    },
    z.object({
      title: z
        .string({ required_error: 'Judul / nama karakter wajib diisi.' })
        .trim()
        .min(5, 'Judul minimal 5 karakter.')
        .max(150, 'Judul maksimal 150 karakter.'),
      categoryName: z
        .string({ required_error: 'Kategori wajib dipilih.' })
        .trim()
        .min(2, 'Kategori wajib dipilih.')
        .max(50),
      scaleSize: z
        .string({ required_error: 'Ukuran / skala wajib diisi.' })
        .trim()
        .min(2, 'Ukuran / skala wajib diisi.')
        .max(50),
      finishType: z.enum(FINISH_TYPES, {
        errorMap: () => ({ message: 'Finishing harus RAW_PRINT, PRIMED, atau FULL_COLOR.' }),
      }),
      budgetEstimate: z
        .number({ invalid_type_error: 'Perkiraan budget harus berupa angka.' })
        .int('Perkiraan budget harus bilangan bulat.')
        .positive('Perkiraan budget harus lebih dari 0.')
        .nullable()
        .optional(),
      description: z
        .string({ required_error: 'Deskripsi detail wajib diisi.' })
        .trim()
        .min(15, 'Deskripsi minimal 15 karakter.')
        .max(5000, 'Deskripsi terlalu panjang.'),
    })
  ),
};

const customRequestListQuerySchema = {
  query: z.object({
    status: z.string().trim().optional(),
    search: z.string().trim().optional(),
    page: z.coerce.number().int().positive().optional(),
    limit: z.coerce.number().int().positive().max(100).optional(),
  }),
};

const customRequestIdParamSchema = {
  params: z.object({
    id: z.coerce.number().int().positive('ID custom request tidak valid.'),
  }),
};

const respondCustomRequestSchema = {
  params: z.object({
    id: z.coerce.number().int().positive('ID custom request tidak valid.'),
  }),
  body: z.object({
    action: z.enum(['APPROVE', 'CANCEL'], {
      errorMap: () => ({ message: 'Action harus APPROVE atau CANCEL.' }),
    }),
  }),
};

const adminUpdateCustomRequestSchema = {
  params: z.object({
    id: z.coerce.number().int().positive('ID custom request tidak valid.'),
  }),
  body: z.preprocess(
    (raw = {}) => {
      const rawQuote = raw.quotedPrice ?? raw.quoted_price;
      const parsedQuote =
        rawQuote === undefined || rawQuote === null || rawQuote === ''
          ? undefined
          : Number(rawQuote);
      return {
        status: emptyToUndefined(raw.status),
        quotedPrice: parsedQuote,
        adminNote: raw.adminNote ?? raw.admin_note,
      };
    },
    z.object({
      status: z.enum(CUSTOM_REQUEST_STATUSES, {
        errorMap: () => ({ message: 'Status custom request tidak valid.' }),
      }),
      quotedPrice: z
        .number({ invalid_type_error: 'Harga penawaran harus berupa angka.' })
        .int('Harga penawaran harus bilangan bulat.')
        .positive('Harga penawaran harus lebih dari 0.')
        .optional(),
      adminNote: z.string().trim().max(2000).nullable().optional(),
    })
  ),
};

module.exports = {
  CUSTOM_REQUEST_STATUSES,
  FINISH_TYPES,
  createCustomRequestSchema,
  customRequestListQuerySchema,
  customRequestIdParamSchema,
  respondCustomRequestSchema,
  adminUpdateCustomRequestSchema,
};
